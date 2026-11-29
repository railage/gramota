# База данных SQLite (gramota.db) для хранения пользователей, словарей и сессий проверок
import os
import sqlite3
from datetime import datetime
from typing import List, Dict, Optional, Any

# переменная пути к файлу базы данных SQLite на диске
DB_PATH = os.path.join(os.path.dirname(__file__), "gramota.db")


# функция создания подключения к SQLite с поддержкой внешних ключей и строк Row
def get_connection() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn


# функция инициализации 4 таблиц БД и создания дефолтного пользователя
def init_db():
    with get_connection() as conn:
        cursor = conn.cursor()

        # 1. Таблица пользователей (users)
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                email VARCHAR(255) UNIQUE NOT NULL,
                password_hash VARCHAR(255) NOT NULL,
                full_name VARCHAR(100),
                role VARCHAR(50) DEFAULT 'student',
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                last_login DATETIME
            );
        """)

        # 2. Таблица личного словаря (user_dictionary)
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS user_dictionary (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                word VARCHAR(100) NOT NULL,
                category VARCHAR(50) DEFAULT 'термин',
                added_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
                UNIQUE(user_id, word)
            );
        """)

        # 3. Таблица сессий проверок (check_sessions)
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS check_sessions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                raw_text TEXT NOT NULL,
                char_count INTEGER NOT NULL,
                word_count INTEGER NOT NULL,
                mode VARCHAR(20) DEFAULT 'fast',
                exec_time_ms FLOAT NOT NULL,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            );
        """)

        # 4. Таблица найденных ошибок (error_logs)
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS error_logs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                session_id INTEGER NOT NULL,
                wrong_token VARCHAR(100) NOT NULL,
                suggestion VARCHAR(100) NOT NULL,
                error_type VARCHAR(50) DEFAULT 'spelling',
                offset_start INTEGER NOT NULL,
                offset_end INTEGER NOT NULL,
                is_accepted BOOLEAN DEFAULT 0,
                FOREIGN KEY (session_id) REFERENCES check_sessions(id) ON DELETE CASCADE
            );
        """)

        # Проверяем, есть ли уже тестовый студент
        cursor.execute("SELECT id FROM users WHERE email = 'student@knrtu.ru'")
        row = cursor.fetchone()
        if not row:
            cursor.execute("""
                INSERT INTO users (email, password_hash, full_name, role)
                VALUES ('student@knrtu.ru', 'demo_hash_knrtu', 'Студент ПМИ (КНИТУ)', 'student')
            """)
            default_user_id = cursor.lastrowid

            # Начальные слова для словаря дефолтного пользователя
            default_words = ['КНИТУ', 'ПМИ', 'FastAPI', 'Левенштейн', 'N-граммы', 'Ollama', 'React']
            for w in default_words:
                cursor.execute("""
                    INSERT OR IGNORE INTO user_dictionary (user_id, word, category)
                    VALUES (?, ?, 'термин')
                """, (default_user_id, w))

            # Стартовая демонстрационная запись в историю
            cursor.execute("""
                INSERT INTO check_sessions (user_id, raw_text, char_count, word_count, mode, exec_time_ms, created_at)
                VALUES (?, 'Студент пришол на лекцыю вовремя, но забыл дома свою тетрать.', 62, 9, 'fast', 4.48, '2026-11-16 11:15:00')
            """, (default_user_id,))
            demo_session_id = cursor.lastrowid

            demo_errors = [
                ('пришол', 'пришёл', 'Опечатка', 8, 14),
                ('лекцыю', 'лекцию', 'Орфография (-ция)', 18, 24),
                ('тетрать', 'тетрадь', 'Парная согласная', 54, 61),
            ]
            for w, fix, err_type, start, end in demo_errors:
                cursor.execute("""
                    INSERT INTO error_logs (session_id, wrong_token, suggestion, error_type, offset_start, offset_end)
                    VALUES (?, ?, ?, ?, ?, ?)
                """, (demo_session_id, w, fix, err_type, start, end))

        conn.commit()


# функция сохранения новой сессии проверки текста и найденных ошибок в SQLite
def save_check_session(user_id: int, raw_text: str, mode: str, exec_time_ms: float, errors: List[Dict[str, Any]]) -> int:
    # переменная количества символов в тексте
    char_count = len(raw_text)
    # переменная количества слов в тексте
    word_count = len(raw_text.strip().split()) if raw_text.strip() else 0

    with get_connection() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            INSERT INTO check_sessions (user_id, raw_text, char_count, word_count, mode, exec_time_ms, created_at)
            VALUES (?, ?, ?, ?, ?, ?, datetime('now', 'localtime'))
        """, (user_id, raw_text, char_count, word_count, mode, exec_time_ms))
        # переменная ID только что созданной сессии
        session_id = cursor.lastrowid

        for err in errors:
            cursor.execute("""
                INSERT INTO error_logs (session_id, wrong_token, suggestion, error_type, offset_start, offset_end)
                VALUES (?, ?, ?, ?, ?, ?)
            """, (
                session_id,
                err.get('word', ''),
                err.get('replacement', ''),
                err.get('type', 'spelling'),
                err.get('start', 0),
                err.get('end', 0)
            ))

        conn.commit()
        return session_id


# функция получения списка сессий проверок пользователя с подсчетом ошибок
def get_check_sessions(user_id: int = 1, limit: int = 50) -> List[Dict[str, Any]]:
    with get_connection() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            SELECT 
                cs.id,
                cs.raw_text,
                cs.char_count,
                cs.word_count,
                cs.mode,
                cs.exec_time_ms,
                cs.created_at,
                COUNT(el.id) as errors_count
            FROM check_sessions cs
            LEFT JOIN error_logs el ON cs.id = el.session_id
            WHERE cs.user_id = ?
            GROUP BY cs.id
            ORDER BY cs.created_at DESC
            LIMIT ?
        """, (user_id, limit))

        results = []
        for r in cursor.fetchall():
            results.append({
                "id": r["id"],
                "text": r["raw_text"],
                "chars": r["char_count"],
                "words": r["word_count"],
                "mode": r["mode"],
                "exec_time_ms": r["exec_time_ms"],
                "date": r["created_at"],
                "errors_count": r["errors_count"]
            })
        return results


# функция полной очистки истории проверок пользователя
def clear_user_sessions(user_id: int = 1):
    with get_connection() as conn:
        cursor = conn.cursor()
        cursor.execute("DELETE FROM check_sessions WHERE user_id = ?", (user_id,))
        conn.commit()


# функция получения списка слов из личного словаря исключений
def get_user_dictionary(user_id: int = 1) -> List[str]:
    with get_connection() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            SELECT word FROM user_dictionary 
            WHERE user_id = ? 
            ORDER BY added_at DESC
        """, (user_id,))
        return [row["word"] for row in cursor.fetchall()]


# функция добавления нового термина в словарь исключений
def add_to_user_dictionary(user_id: int, word: str, category: str = "термин") -> bool:
    clean_word = word.strip()
    if not clean_word:
        return False
    with get_connection() as conn:
        cursor = conn.cursor()
        try:
            cursor.execute("""
                INSERT OR IGNORE INTO user_dictionary (user_id, word, category)
                VALUES (?, ?, ?)
            """, (user_id, clean_word, category))
            conn.commit()
            return cursor.rowcount > 0
        except sqlite3.Error:
            return False


# функция удаления термина из личного словаря пользователя
def remove_from_user_dictionary(user_id: int, word: str) -> bool:
    with get_connection() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            DELETE FROM user_dictionary 
            WHERE user_id = ? AND lower(word) = lower(?)
        """, (user_id, word.strip()))
        conn.commit()
        return cursor.rowcount > 0


# функция авторизации или регистрации пользователя по email
def register_or_login_user(email: str, password_hash: str = "demo_hash", full_name: str = "", role: str = "student") -> Dict[str, Any]:
    clean_email = email.strip().lower()
    clean_name = full_name.strip() or clean_email.split("@")[0]
    with get_connection() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT id, email, full_name, role FROM users WHERE lower(email) = ?", (clean_email,))
        row = cursor.fetchone()
        if row:
            cursor.execute("UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = ?", (row["id"],))
            conn.commit()
            return dict(row)
        
        # Если пользователя еще нет — регистрируем нового
        cursor.execute("""
            INSERT INTO users (email, password_hash, full_name, role, created_at, last_login)
            VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
        """, (clean_email, password_hash, clean_name, role))
        new_id = cursor.lastrowid
        conn.commit()
        return {
            "id": new_id,
            "email": clean_email,
            "full_name": clean_name,
            "role": role
        }


# автоматический запуск инициализации БД при импорте модуля
init_db()
