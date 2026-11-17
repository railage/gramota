"""
database.py
Модуль работы с базой данных SQLite для проекта Gramota.
Использует стандартную библиотеку sqlite3 (без сторонних зависимостей).
Реализует 4 таблицы из ER-диаграммы:
1. users — пользователи системы
2. user_dictionary — персональный словарь исключений
3. check_sessions — журнал сессий проверки текстов
4. error_logs — детальный лог найденных ошибок
"""
import os
import sqlite3
from datetime import datetime
from typing import List, Dict, Optional, Any

# Путь к файлу базы данных в каталоге backend/
DB_PATH = os.path.join(os.path.dirname(__file__), "gramota.db")


def get_connection() -> sqlite3.Connection:
    """Возвращает соединение с SQLite с поддержкой именованных колонок (Row)."""
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    # Включаем поддержку внешних ключей в SQLite
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn


def init_db():
    """
    Создает таблицы базы данных строго по ER-диаграмме и заполняет
    начальными данными пользователя по умолчанию, если база новая.
    """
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

        # Создаем дефолтного студента, если таблица users пустая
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


# --- Методы для работы с историей проверок ---

def save_check_session(user_id: int, raw_text: str, mode: str, exec_time_ms: float, errors: List[Dict[str, Any]]) -> int:
    """Сохраняет новую сессию проверки и все найденные в ней ошибки."""
    char_count = len(raw_text)
    word_count = len(raw_text.strip().split()) if raw_text.strip() else 0

    with get_connection() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            INSERT INTO check_sessions (user_id, raw_text, char_count, word_count, mode, exec_time_ms, created_at)
            VALUES (?, ?, ?, ?, ?, ?, datetime('now', 'localtime'))
        """, (user_id, raw_text, char_count, word_count, mode, exec_time_ms))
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


def get_check_sessions(user_id: int = 1, limit: int = 50) -> List[Dict[str, Any]]:
    """Возвращает историю проверок пользователя с подсчетом найденных ошибок."""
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


def clear_user_sessions(user_id: int = 1):
    """Очищает историю проверок пользователя."""
    with get_connection() as conn:
        cursor = conn.cursor()
        cursor.execute("DELETE FROM check_sessions WHERE user_id = ?", (user_id,))
        conn.commit()


# --- Методы для работы со словарем исключений ---

def get_user_dictionary(user_id: int = 1) -> List[str]:
    """Возвращает список слов из личного словаря пользователя."""
    with get_connection() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            SELECT word FROM user_dictionary 
            WHERE user_id = ? 
            ORDER BY added_at DESC
        """, (user_id,))
        return [row["word"] for row in cursor.fetchall()]


def add_to_user_dictionary(user_id: int, word: str, category: str = "термин") -> bool:
    """Добавляет слово в личный словарь пользователя."""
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


def remove_from_user_dictionary(user_id: int, word: str) -> bool:
    """Удаляет слово из личного словаря пользователя."""
    with get_connection() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            DELETE FROM user_dictionary 
            WHERE user_id = ? AND lower(word) = lower(?)
        """, (user_id, word.strip()))
        conn.commit()
        return cursor.rowcount > 0


# Инициализируем БД при загрузке модуля
init_db()
