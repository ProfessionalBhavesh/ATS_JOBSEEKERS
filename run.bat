@echo off
title ATS Buddy Launcher
setlocal

echo ======================================================
echo           Starting ATS Buddy System
echo ======================================================
echo.

cd /d "%~dp0"

:: 1. Check Node.js and dependencies
echo [1/4] Checking Node.js and dependencies...
where node >nul 2>&1
if %errorlevel% neq 0 (
    echo       [Error] Node.js is not installed or not in PATH.
    echo       Please install Node.js 22.13+ and try again.
    pause
    exit /b 1
)

if not exist "node_modules" (
    echo       Installing frontend dependencies...
    call npm install
)
if not exist "server\node_modules" (
    echo       Installing backend dependencies...
    pushd server
    call npm install
    popd
)
echo       Dependencies ready.

:: 2. Hybrid ATS Engine & Optional Ollama Check
echo [2/4] Checking Hybrid ATS Engine (NLP + optional LLM)...
echo       Built-in TF-IDF / NLP ATS Engine is active (no LLM required).
curl -s http://127.0.0.1:11434/api/tags >nul 2>&1
if %errorlevel% neq 0 (
    where ollama >nul 2>&1
    if %errorlevel% equ 0 (
        echo       Starting optional Ollama service for LLM enrichment...
        start "Ollama Service" /min ollama serve
        timeout /t 2 /nobreak >nul
    ) else (
        echo       Optional Ollama not detected; running in pure NLP mode.
    )
) else (
    echo       Optional Ollama service connected for LLM enrichment!
)

:: 3. Start Backend Server (Port 3005)
echo [3/4] Starting Backend Server (Port 3005)...
netstat -aon | findstr /r ":3005.*LISTENING" >nul 2>&1
if %errorlevel% equ 0 (
    echo       Backend is already listening on port 3005.
) else (
    start "ATS Buddy - Backend (Port 3005)" cmd /k "cd /d "%~dp0" && npm run server"
    timeout /t 2 /nobreak >nul
)

:: 4. Start Frontend Server (Port 5173)
echo [4/4] Starting Frontend Dev Server (Port 5173)...
netstat -aon | findstr /r ":5173.*LISTENING" >nul 2>&1
if %errorlevel% equ 0 (
    echo       Frontend is already listening on port 5173.
) else (
    start "ATS Buddy - Frontend (Port 5173)" cmd /k "cd /d "%~dp0" && npm run dev"
    timeout /t 3 /nobreak >nul
)

echo.
echo Opening http://localhost:5173 in your browser...
start http://localhost:5173

echo.
echo ======================================================
echo   ATS Buddy is now running!
echo   - Frontend:  http://localhost:5173
echo   - Backend:   http://localhost:3005
echo   - ATS Mode:  Hybrid (Deterministic NLP + Optional LLM)
echo   - Stop all:  Run stop.bat
echo ======================================================
echo.
echo The servers are running in separate background windows.
echo You can close this launcher window at any time.
echo.
pause
