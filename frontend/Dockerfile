# Этап 1: Сборка статических файлов React на Node.js
FROM node:20-alpine AS builder

WORKDIR /app

# Копируем манифесты зависимостей
COPY package*.json ./
RUN npm install

# Копируем исходный код фронтенда
COPY . .

# Собираем продакшн-бандл (директория dist)
RUN npm run build

# Этап 2: Раздача статики через легковесный веб-сервер Nginx
FROM nginx:alpine

# Копируем конфигурацию Nginx для поддержки SPA-роутинга (React Router)
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Копируем скомпилированные файлы из первого этапа
COPY --from=builder /app/dist /usr/share/nginx/html

# Открываем порт 80 (или 5173 при пробросе)
EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
