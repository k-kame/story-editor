@echo off
cd /d "%~dp0"

where npm >nul 2>&1
if errorlevel 1 (
  if exist "C:\Program Files\nodejs\npm.cmd" (
    set "PATH=C:\Program Files\nodejs;%PATH%"
  )
)

if not exist "node_modules\.bin\vite.cmd" (
  echo Running initial setup: npm install...
  call npm install
  if errorlevel 1 (
    echo npm install failed. Please make sure Node.js is installed.
    pause
    exit /b 1
  )
)

echo Starting Story Editor...
call npm run dev -- --open %*
if errorlevel 1 (
  echo Failed to start Story Editor.
  pause
  exit /b 1
)
