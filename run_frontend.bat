@echo off
chcp 65001 > nul
title Gramota Frontend (React 19 + Vite)
echo ==========================================================
echo   Запуск фронтенда Gramota на http://localhost:5173
echo ==========================================================
cd /d "%~dp0frontend"
call npm run dev
if errorlevel 1 (
    echo.
    echo [ОШИБКА] Произошел сбой при запуске фронтенда.
    pause
)
