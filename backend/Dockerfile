# Сборка легковесного Docker-контейнера для бэкенда FastAPI на базе Linux Alpine
FROM python:3.12-alpine

WORKDIR /app

# Install build dependencies if needed
RUN apk add --no-cache gcc musl-dev

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

# Run database setup on startup
RUN python -c "import database; print('Database ready')"

EXPOSE 8000

CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
