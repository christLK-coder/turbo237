@echo off
title TURBO 237 - serveur
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js n'est pas installe. Telecharge-le sur https://nodejs.org puis relance. & pause & exit /b)
if not exist node_modules\ws (echo Installation... & call npm install --silent)
start "" http://localhost:3000
node server.js
pause
