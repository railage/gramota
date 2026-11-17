# 02. ER-диаграмма базы данных (Gramota)

## 1. Назначение
Реляционная структура данных предназначена для локального хранения пользователей, истории проверок текста, персонального словаря исключений и статистики выявленных опечаток.

В качестве СУБД используется легковесная встраиваемая **SQLite** (без необходимости развертывания отдельного сервера баз данных).

---

## 2. Спецификация таблиц

### 2.1. Таблица `users` (Пользователи системы)
* `id` (INTEGER, PRIMARY KEY, AUTOINCREMENT) — уникальный идентификатор пользователя.
* `email` (VARCHAR(255), UNIQUE, NOT NULL) — корпоративная или личная почта.
* `password_hash` (VARCHAR(255), NOT NULL) — хеш пароля (bcrypt).
* `full_name` (VARCHAR(100)) — ФИО студента/преподавателя.
* `role` (VARCHAR(50), DEFAULT 'student') — роль в системе.
* `created_at` (DATETIME, DEFAULT CURRENT_TIMESTAMP) — дата регистрации.
* `last_login` (DATETIME) — дата последней авторизации.

### 2.2. Таблица `user_dictionary` (Личный словарь исключений)
* `id` (INTEGER, PRIMARY KEY, AUTOINCREMENT) — идентификатор записи.
* `user_id` (INTEGER, FOREIGN KEY -> users.id) — владелец словаря.
* `word` (VARCHAR(100), NOT NULL) — термин, аббревиатура или фамилия.
* `category` (VARCHAR(50)) — категория (термин, фамилия, сокращение).
* `added_at` (DATETIME, DEFAULT CURRENT_TIMESTAMP) — время добавления.

### 2.3. Таблица `check_sessions` (Журнал проверок текста)
* `id` (INTEGER, PRIMARY KEY, AUTOINCREMENT) — номер сессии.
* `user_id` (INTEGER, FOREIGN KEY -> users.id) — автор проверки.
* `raw_text` (TEXT, NOT NULL) — исходный текст фрагмента.
* `char_count` (INTEGER) — число символов.
* `word_count` (INTEGER) — число слов.
* `mode` (VARCHAR(20), DEFAULT 'fast') — режим анализа (fast / exact).
* `exec_time_ms` (FLOAT) — длительность верификации в миллисекундах.
* `created_at` (DATETIME, DEFAULT CURRENT_TIMESTAMP) — дата и время проверки.

### 2.4. Таблица `error_logs` (Детализация найденных ошибок)
* `id` (INTEGER, PRIMARY KEY, AUTOINCREMENT) — идентификатор ошибки.
* `session_id` (INTEGER, FOREIGN KEY -> check_sessions.id) — ссылка на сессию.
* `wrong_token` (VARCHAR(100)) — ошибочное слово.
* `suggestion` (VARCHAR(100)) — рекомендованная автозамена.
* `error_type` (VARCHAR(50)) — тип ошибки (spelling / typo).
* `offset_start` (INTEGER) — начальный индекс в тексте.
* `offset_end` (INTEGER) — конечный индекс в тексте.
* `is_accepted` (BOOLEAN, DEFAULT FALSE) — принял ли пользователь замену.

---

## 3. Реляционные связи
* `users` $\to$ `user_dictionary` — отношение **1 : N** (один пользователь имеет множество личных терминов).
* `users` $\to$ `check_sessions` — отношение **1 : N** (один пользователь сохраняет множество проверок в истории).
* `check_sessions` $\to$ `error_logs` — отношение **1 : N** (одна сессия проверки содержит от 0 до N зафиксированных ошибок).
