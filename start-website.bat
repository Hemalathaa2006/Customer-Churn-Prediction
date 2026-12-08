@echo off
title Customer Churn Prediction Launcher
echo Starting Backend (FastAPI on port 8000)...
start "ChurnGuard Backend" cmd /k "cd /d "%~dp0backend" && .\.venv\Scripts\uvicorn main:app --reload --host 127.0.0.1 --port 8000"
echo Starting Frontend (React + Vite on port 5173)...
start "ChurnGuard Frontend" cmd /k "cd /d "%~dp0frontend" && npm run dev -- --host 127.0.0.1 --port 5173"
timeout /t 4 /nobreak >nul
start "" http://127.0.0.1:5173/
