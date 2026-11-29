# PowerShell скрипт запуска бэкенда и фронтенда
$projectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path

Write-Host "Запуск бэкенда FastAPI (порт 8000)..." -ForegroundColor Cyan
Start-Process "D:\PyCharm\python.exe" -ArgumentList "main.py" -WorkingDirectory "$projectRoot\backend"

Write-Host "Запуск фронтенда React + Vite (порт 5173)..." -ForegroundColor Cyan
Start-Process "cmd.exe" -ArgumentList "/k npm run dev" -WorkingDirectory "$projectRoot\frontend"

Start-Sleep -Seconds 2
Write-Host "Открытие браузера..." -ForegroundColor Green
Start-Process "http://localhost:5173"

Write-Host "Все сервисы успешно запущены!" -ForegroundColor Green
