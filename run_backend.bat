@echo off
chcp 65001 > nul
title Gramota Backend (FastAPI + SQLite)
echo ==========================================================
echo   Запуск бэкенда Gramota на http://127.0.0.1:8000
echo ==========================================================
cd /d "%~dp0backend"
"D:\PyCharm\python.exe" main.py
if errorlevel 1 (
    echo.
    echo [ОШИБКА] Произошел сбой при запуске бэкенда.
    pause
)
