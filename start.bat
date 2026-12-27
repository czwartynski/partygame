@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Zainstaluj Node.js ze strony https://nodejs.org i uruchom ten plik ponownie. & pause & exit /b 1)
if not exist node_modules call npm install --omit=dev
start "" http://localhost:3000
node server/index.js
pause
