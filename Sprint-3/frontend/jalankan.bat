@echo off
rem Menjalankan BorrowMate dengan satu klik (Windows).
rem Pertama kali: membuat lingkungan virtual dan memasang paket. Selanjutnya langsung jalan.
cd /d "%~dp0"
if not exist ".venv\Scripts\activate.bat" (
  echo Membuat lingkungan virtual...
  python -m venv .venv
)
call .venv\Scripts\activate.bat
pip install -q -r requirements.txt
python manage.py migrate
echo.
echo Buka http://127.0.0.1:8000/   (tekan Ctrl+C untuk berhenti)
python manage.py runserver
pause
