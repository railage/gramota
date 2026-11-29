@echo off
start "Gramota Backend" /D "%~dp0backend" "D:\PyCharm\python.exe" main.py
start "Gramota Frontend" /D "%~dp0frontend" cmd /k "npm run dev"
timeout /t 2 > nul
start http://localhost:5173
