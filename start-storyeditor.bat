@echo off
chcp 65001 > nul
cd /d "%~dp0"

if not exist "node_modules" (
  echo 初回セットアップを実行しています...
  call npm install
  if errorlevel 1 (
    echo npm install に失敗しました。Node.js がインストールされているか確認してください。
    pause
    exit /b 1
  )
)

echo Story Editor を起動しています...
call npm run dev -- --open
