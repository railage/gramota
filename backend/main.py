# Главный REST API сервер на FastAPI для проверки текстов и работы с историей/словарем
from typing import List, Optional
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

import sys
import os
sys.path.append(os.path.dirname(__file__))

# Импортируем алгоритм и словарь
from levenshtein import check_text_spelling, BASE_DICTIONARY

# Импортируем методы базы данных SQLite
import database

# Создаем само приложение FastAPI
app = FastAPI(
    title="Gramota — API автоматической коррекции текстов",
    description="Бэкенд на FastAPI + SQLite: проверяет орфографию через алгоритм Вагнера-Фишера и сохраняет историю в БД.",
    version="1.0.0",
)

# Настройка CORS: чтобы фронтенд на React (localhost:5173) мог без проблем делать запросы к бэкенду
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- Модели данных (Pydantic) ---

class CheckRequest(BaseModel):
    text: str = Field(..., description="Текст, который ввел пользователь для проверки")
    mode: str = Field(default="fast", description="Режим работы: fast (быстрый по словарю) или exact")
    whitelist: Optional[List[str]] = Field(default=[], description="Список личных слов-исключений пользователя")
    user_id: Optional[int] = Field(default=1, description="ID пользователя в системе")

class ErrorItem(BaseModel):
    id: str           # уникальный ID ошибки
    word: str         # слово с опечаткой
    start: int        # индекс начала слова в исходном тексте
    end: int          # индекс конца слова в исходном тексте
    type: str         # категория (например, Опечатка)
    severity: str     # критичность ошибки
    message: str      # пояснение для пользователя
    suggestions: List[str] # список предложенных замен
    replacement: str  # лучший вариант замены (d=1)
    rule: str         # название правила

class CheckResponse(BaseModel):
    original_text: str       # текст без изменений
    errors_count: int        # сколько ошибок нашли
    execution_time_ms: float # время проверки в миллисекундах
    algorithm: str           # какой алгоритм использовался
    session_id: Optional[int] = None # ID сохраненной записи в SQLite
    errors: List[ErrorItem]  # массив карточек ошибок

class WordPayload(BaseModel):
    word: str
    category: Optional[str] = "термин"
    user_id: Optional[int] = 1

# --- Эндпоинты API ---

@app.get("/")
def root():
    """Корневой эндпоинт статуса сервиса."""
    return {
        "service": "Gramota Core Engine",
        "status": "online",
        "database": "SQLite (gramota.db connected)",
        "docs_url": "/docs"
    }

@app.get("/api/health")
def health_check():
    """Проверка жизнеспособности ядра и объема словаря."""
    return {
        "status": "healthy",
        "dictionary_size": len(BASE_DICTIONARY),
        "database_status": "ready",
        "engine": "Wagner-Fischer O(M*N) Dynamic Programming"
    }

@app.post("/api/check", response_model=CheckResponse)
def check_text(payload: CheckRequest):
    """
    Главный аналитический эндпоинт:
    1. Берет личный словарь пользователя из базы SQLite (или из запроса).
    2. Прогоняет текст через алгоритм Вагнера-Фишера.
    3. Автоматически сохраняет результат в таблицу check_sessions и error_logs.
    """
    import time
    start_time = time.perf_counter()

    # Объединяем словарь из базы и переданный в запросе
    db_words = database.get_user_dictionary(payload.user_id)
    combined_whitelist = set(w.lower() for w in (payload.whitelist or [])) | set(w.lower() for w in db_words)

    # Запускаем сам алгоритм поиска ошибок
    found_errors = check_text_spelling(payload.text, user_whitelist=combined_whitelist)

    elapsed_ms = round((time.perf_counter() - start_time) * 1000, 2)

    # Сохраняем сессию в SQLite
    session_id = None
    try:
        session_id = database.save_check_session(
            user_id=payload.user_id,
            raw_text=payload.text,
            mode=payload.mode,
            exec_time_ms=elapsed_ms,
            errors=found_errors
        )
    except Exception as e:
        print(f"Warning: Failed to save session to DB: {e}")

    return CheckResponse(
        original_text=payload.text,
        errors_count=len(found_errors),
        execution_time_ms=elapsed_ms,
        algorithm="Алгоритм Вагнера-Фишера (дистанция Левенштейна)",
        session_id=session_id,
        errors=found_errors
    )

# --- Эндпоинты истории проверок (SQLite) ---

@app.get("/api/history")
def get_history(user_id: int = 1, limit: int = 50):
    """Возвращает сохраненный журнал проверок из базы SQLite."""
    records = database.get_check_sessions(user_id=user_id, limit=limit)
    return {
        "user_id": user_id,
        "count": len(records),
        "history": records
    }

@app.delete("/api/history")
def clear_history(user_id: int = 1):
    """Очищает историю проверок в базе SQLite."""
    database.clear_user_sessions(user_id=user_id)
    return {"status": "success", "message": "История проверок очищена"}

# --- Эндпоинты личного словаря (SQLite) ---

@app.get("/api/dictionary")
def get_dictionary(user_id: int = 1):
    """Возвращает личный словарь исключений пользователя из базы SQLite."""
    words = database.get_user_dictionary(user_id=user_id)
    return {
        "user_id": user_id,
        "count": len(words),
        "words": words
    }

@app.post("/api/dictionary/add")
def add_word(payload: WordPayload):
    """Добавляет новое слово в персональный словарь пользователя в SQLite."""
    success = database.add_to_user_dictionary(
        user_id=payload.user_id,
        word=payload.word,
        category=payload.category
    )
    if not success:
        raise HTTPException(status_code=400, detail="Слово уже существует или недопустимо")
    return {"status": "success", "word": payload.word}

@app.delete("/api/dictionary/remove")
def remove_word(payload: WordPayload):
    """Удаляет слово из персонального словаря в SQLite."""
    success = database.remove_from_user_dictionary(
        user_id=payload.user_id,
        word=payload.word
    )
    return {"status": "success", "removed": success}

# Запуск локального сервера разработки при прямом вызове python main.py
if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=True)
