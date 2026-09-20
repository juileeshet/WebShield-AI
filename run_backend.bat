@echo off
title AEGIS PhishShield - Backend API Server
echo ========================================================
echo   Starting FastAPI Phishing Detection Backend Engine
echo ========================================================
echo.
cd /d "%~dp0backend"
echo Attempting to start on Port 8000...
python -m uvicorn main:app --reload --host 127.0.0.1 --port 8000
if %ERRORLEVEL% NEQ 0 (
    echo.
    echo Port 8000 is currently in use or occupied.
    echo Retrying on Port 8080...
    python -m uvicorn main:app --reload --host 127.0.0.1 --port 8080
)
pause
