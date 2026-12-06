#!/usr/bin/env bash
# Menjalankan BorrowMate dengan satu perintah (macOS / Linux).  Pakai:  bash jalankan.sh
cd "$(dirname "$0")" || exit 1
if [ ! -d ".venv" ]; then
  echo "Membuat lingkungan virtual..."
  python3 -m venv .venv
fi
source .venv/bin/activate
pip install -q -r requirements.txt
python manage.py migrate
echo
echo "Buka http://127.0.0.1:8000/   (tekan Ctrl+C untuk berhenti)"
python manage.py runserver
