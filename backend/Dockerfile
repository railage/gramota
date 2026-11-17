# Используем легковесный официальный образ Python 3.12
FROM python:3.12-slim

# Отключаем буферизацию вывода и генерацию .pyc файлов
ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1

# Рабочая директория внутри контейнера
WORKDIR /app

# Копируем список зависимостей и устанавливаем их
COPY requirements.txt /app/
RUN pip install --no-cache-dir -r requirements.txt

# Копируем весь исходный код бэкенда, словарь и базу данных
COPY . /app/

# Открываем порт для FastAPI
EXPOSE 8000

# Команда запуска Uvicorn
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
