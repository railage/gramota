# Запуск всего проекта Gramota (Бэкенд + Фронтенд) одним кликом
import subprocess
import sys
import os
import time
import webbrowser

ROOT_DIR = os.path.dirname(os.path.abspath(__file__))
# Используем рабочий интерпретатор Python со всеми библиотеками
PYTHON_EXE = r"D:\PyCharm\python.exe" if os.path.exists(r"D:\PyCharm\python.exe") else sys.executable

print("=" * 60)
print("  Запуск проекта Gramota: Бэкенд (FastAPI) + Фронтенд (React)")
print("=" * 60)

# 1. Запуск бэкенда в отдельном процессе
backend_dir = os.path.join(ROOT_DIR, "backend")
backend_cmd = [PYTHON_EXE, "main.py"]
print(f"[*] Запуск бэкенда на http://127.0.0.1:8000 ...")
backend_proc = subprocess.Popen(
    backend_cmd,
    cwd=backend_dir,
    creationflags=subprocess.CREATE_NEW_CONSOLE if os.name == 'nt' else 0
)

# 2. Запуск фронтенда в отдельном процессе
frontend_dir = os.path.join(ROOT_DIR, "frontend")
npm_cmd = "npm.cmd" if os.name == 'nt' else "npm"
print(f"[*] Запуск фронтенда на http://localhost:5173 ...")
frontend_proc = subprocess.Popen(
    [npm_cmd, "run", "dev"],
    cwd=frontend_dir,
    creationflags=subprocess.CREATE_NEW_CONSOLE if os.name == 'nt' else 0
)

print("[✓] Бэкенд и фронтенд успешно запущены в фоновых окнах!")
print("[*] Открываю браузер через 2 секунды...")
time.sleep(2)
webbrowser.open("http://localhost:5173")

print("\nСерверы работают. Чтобы остановить, просто закройте открывшиеся окна консоли.")
try:
    backend_proc.wait()
except KeyboardInterrupt:
    backend_proc.terminate()
    frontend_proc.terminate()
