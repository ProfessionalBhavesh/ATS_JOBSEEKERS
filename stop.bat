@echo off
title Stop ATS Buddy
setlocal

echo Stopping ATS Buddy services (ports 3005 and 5173)...

:: Stop any process bound to port 3005 (Backend)
for /f "tokens=5" %%a in ('netstat -aon ^| findstr /r ":3005.*LISTENING"') do (
    echo Stopping backend process (PID %%a)...
    taskkill /f /pid %%a >nul 2>&1
)

:: Stop any process bound to port 5173 (Frontend Vite)
for /f "tokens=5" %%a in ('netstat -aon ^| findstr /r ":5173.*LISTENING"') do (
    echo Stopping frontend process (PID %%a)...
    taskkill /f /pid %%a >nul 2>&1
)

echo.
echo ATS Buddy servers have been stopped.
timeout /t 2 /nobreak >nul
