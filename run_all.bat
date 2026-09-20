@echo off
title AEGIS PhishShield Launcher
echo ========================================================
echo   Launching AEGIS PhishShield Full-Stack Platform
echo ========================================================
echo.
echo 1. Starting Backend API on http://localhost:8000 ...
start "AEGIS Backend API" cmd /k "cd /d "%~dp0backend" && python -m uvicorn main:app --reload --port 8000"

echo 2. Starting Frontend Web App on http://localhost:3000 ...
start "AEGIS Frontend Web App" cmd /k "cd /d "%~dp0frontend" && npm run dev"

echo.
echo Application started!
echo Open your browser to http://localhost:3000
echo.
echo Note: If Port 8000 is occupied, you can run run_backend.bat to auto-use Port 8080.
echo.
pause
