@echo off
rem TURBO 237 - course par internet : serveur local + tunnel Cloudflare (gratuit, sans ouvrir de ports)
cd /d "%~dp0"
where node >nul 2>nul || (echo Installe d'abord Node.js : https://nodejs.org & pause & exit /b 1)

if not exist tools mkdir tools
if not exist tools\cloudflared.exe (
  echo Telechargement du tunnel Cloudflare ^(une seule fois, ~60 Mo^)...
  powershell -NoProfile -Command "[Net.ServicePointManager]::SecurityProtocol='Tls12'; Invoke-WebRequest -Uri 'https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.exe' -OutFile 'tools\cloudflared.exe'"
  if not exist tools\cloudflared.exe (echo Echec du telechargement. Verifie ta connexion. & pause & exit /b 1)
)

start "TURBO 237 - serveur" cmd /k node server.js 3000

echo Creation de l'adresse publique...
del /q tools\tunnel.log 2>nul
start "TURBO 237 - tunnel" /min cmd /c "tools\cloudflared.exe tunnel --url http://localhost:3000 2> tools\tunnel.log"

set /a tries=0
:wait
timeout /t 1 /nobreak >nul
set /a tries+=1
if %tries% gtr 30 (echo Le tunnel met trop de temps. Regarde tools\tunnel.log & pause & exit /b 1)
findstr /c:"trycloudflare.com" tools\tunnel.log >nul 2>nul || goto wait

for /f "usebackq delims=" %%a in (`powershell -NoProfile -Command "(Select-String -Path 'tools\tunnel.log' -Pattern 'https://[a-z0-9-]+\.trycloudflare\.com' | Select-Object -First 1).Matches.Value"`) do set URL=%%a

echo.
echo  ==========================================================
echo    TURBO 237 est EN LIGNE !
echo.
echo    Adresse a envoyer a tes amis (n'importe ou dans le monde) :
echo.
echo       %URL%
echo.
echo    Toi, joue sur :  http://localhost:3000
echo    Laisse cette fenetre et les 2 autres ouvertes.
echo  ==========================================================
echo.
pause
