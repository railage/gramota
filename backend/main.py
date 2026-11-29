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

# переменная экземпляра веб-приложения FastAPI
app = FastAPI(
    title="Gramota — API автоматической коррекции текстов",
    description="Бэкенд на FastAPI + SQLite: проверяет орфографию через алгоритм Вагнера-Фишера и сохраняет историю в БД.",
    version="1.0.0",
)

# переменная настройки CORS политики для взаимодействия с React
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# класс модели входного запроса на проверку текста
class CheckRequest(BaseModel):
    # переменная исходного текста для проверки
    text: str = Field(..., description="Текст, который ввел пользователь для проверки")
    # переменная режима проверки: fast (быстрый по словарю)
    mode: str = Field(default="fast", description="Режим работы")
    # переменная персонального словаря исключений
    whitelist: Optional[List[str]] = Field(default=[], description="Список исключений")
    # переменная идентификатора пользователя
    user_id: Optional[int] = Field(default=1, description="ID пользователя")


# класс модели описания одной найденной ошибки
class ErrorItem(BaseModel):
    id: str           # переменная уникального ID ошибки
    word: str         # переменная слова с опечаткой
    start: int        # переменная индекса начала слова
    end: int          # переменная индекса конца слова
    type: str         # переменная категории ошибки
    severity: str     # переменная критичности
    message: str      # переменная сообщения пользователю
    suggestions: List[str] # переменная списка предложенных замен
    replacement: str  # переменная лучшего варианта замены
    rule: str         # переменная названия правила


# класс модели итогового ответа проверки
class CheckResponse(BaseModel):
    original_text: str       # переменная исходного текста
    errors_count: int        # переменная количества найденных ошибок
    execution_time_ms: float # переменная времени работы алгоритма в миллисекундах
    algorithm: str           # переменная названия алгоритма
    session_id: Optional[int] = None # переменная ID записи в SQLite
    errors: List[ErrorItem]  # переменная массива карточек ошибок


# класс модели для добавления или удаления слова в словаре
class WordPayload(BaseModel):
    word: str
    category: Optional[str] = "термин"
    user_id: Optional[int] = 1


# класс модели запроса авторизации или регистрации пользователя
class AuthPayload(BaseModel):
    email: str
    password: Optional[str] = ""
    name: Optional[str] = ""
    role: Optional[str] = "student"


# функция эндпоинта проверки статуса сервера
@app.get("/")
def root():
    return {
        "service": "Gramota Core Engine",
        "status": "online",
        "database": "SQLite (gramota.db connected)",
        "docs_url": "/docs"
    }


# функция эндпоинта диагностики жизнеспособности ядра и размера словаря
@app.get("/api/health")
def health_check():
    return {
        "status": "healthy",
        "dictionary_size": len(BASE_DICTIONARY),
        "database_status": "ready",
        "engine": "Wagner-Fischer O(M*N) Dynamic Programming"
    }


# функция главного эндпоинта проверки орфографии текста
@app.post("/api/check", response_model=CheckResponse)
def check_text(payload: CheckRequest):
    import time
    # переменная времени старта для замера миллисекунд
    start_time = time.perf_counter()

    # переменная слов личного словаря пользователя из SQLite
    db_words = database.get_user_dictionary(payload.user_id)
    # переменная объединенного списка исключений
    combined_whitelist = set(w.lower() for w in (payload.whitelist or [])) | set(w.lower() for w in db_words)

    # переменная найденных алгоритмом Вагнера-Фишера ошибок
    found_errors = check_text_spelling(payload.text, user_whitelist=combined_whitelist)

    # переменная затраченного времени работы в мс
    elapsed_ms = round((time.perf_counter() - start_time) * 1000, 2)

    # переменная номера сохраненной сессии в базе SQLite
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


# функция эндпоинта получения журнала истории проверок из SQLite
@app.get("/api/history")
def get_history(user_id: int = 1, limit: int = 50):
    # переменная записей истории из SQLite
    records = database.get_check_sessions(user_id=user_id, limit=limit)
    return {
        "user_id": user_id,
        "count": len(records),
        "history": records
    }


# функция эндпоинта очистки истории проверок в SQLite
@app.delete("/api/history")
def clear_history(user_id: int = 1):
    database.clear_user_sessions(user_id=user_id)
    return {"status": "success", "message": "История проверок очищена"}


# функция эндпоинта получения личного словаря пользователя из SQLite
@app.get("/api/dictionary")
def get_dictionary(user_id: int = 1):
    # переменная списка слов словаря из SQLite
    words = database.get_user_dictionary(user_id=user_id)
    return {
        "user_id": user_id,
        "count": len(words),
        "words": words
    }


# функция эндпоинта добавления нового слова в словарь SQLite
@app.post("/api/dictionary/add")
def add_word(payload: WordPayload):
    success = database.add_to_user_dictionary(
        user_id=payload.user_id,
        word=payload.word,
        category=payload.category
    )
    if not success:
        raise HTTPException(status_code=400, detail="Слово уже существует или недопустимо")
    return {"status": "success", "word": payload.word}


# функция эндпоинта удаления слова из словаря SQLite
@app.delete("/api/dictionary/remove")
def remove_word(payload: WordPayload):
    success = database.remove_from_user_dictionary(
        user_id=payload.user_id,
        word=payload.word
    )
    return {"status": "success", "removed": success}


# функция эндпоинта авторизации и регистрации пользователя в SQLite
@app.post("/api/auth")
def auth_user(payload: AuthPayload):
    user = database.register_or_login_user(
        email=payload.email,
        password_hash=payload.password or "demo_hash",
        full_name=payload.name or "",
        role=payload.role or "student"
    )
    return {"status": "success", "user": user}


# функция запуска локального веб-сервера Uvicorn
if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=True)
