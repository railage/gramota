@echo off
chcp 65001 > nul
title Gramota Fullstack Launcher
echo ==========================================================
echo   Запуск всего проекта Gramota (Бэкенд + Фронтенд)
echo ==========================================================
start "Gramota Backend" cmd /k "cd /d %~dp0 && run_backend.bat"
start "Gramota Frontend" cmd /k "cd /d %~dp0 && run_frontend.bat"
echo Готово! Бэкенд и фронтенд запущены в отдельных окнах.
echo Откройте в браузере: http://localhost:5173
timeout /t 3 > nul
