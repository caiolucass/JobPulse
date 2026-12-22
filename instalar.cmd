@echo off
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Falta o Node.js. Instale com:  winget install OpenJS.NodeJS.LTS
  echo Depois abra este arquivo de novo.
  pause
  exit /b 1
)
node instalar.mjs
pause
