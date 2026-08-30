@echo off
setlocal
cd /d "%~dp0"
title NEXUS Discovery Engine

echo.
echo  ============================================
echo    NEXUS Discovery Engine - Updated Build
echo  ============================================
echo.

REM ---- 1. WebSocket server (realtime notifications, port 3003) ----
powershell -NoProfile -Command "$l = Get-NetTCPConnection -LocalPort 3003 -State Listen -ErrorAction SilentlyContinue; if ($l) { exit 0 } else { exit 1 }"
if %errorlevel%==0 (
  echo  [ok] WebSocket server already running on port 3003
) else (
  echo  [..] Starting WebSocket server on port 3003...
  start "NEXUS-WS" /min cmd /c "cd mini-services\nexus-ws && npx -y tsx index.ts"
)

REM ---- 2. Dashboard server (production build, port 3000) ----
powershell -NoProfile -Command "$l = Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue; if ($l) { exit 0 } else { exit 1 }"
if %errorlevel%==0 (
  echo  [ok] NEXUS dashboard already running on port 3000
) else (
  echo  [..] Starting NEXUS production server on port 3000...
  start "NEXUS-APP" /min cmd /c "set NODE_ENV=production&& set DATABASE_URL=file:C:/Users/AlienWare/.cline/data/workspaces/chat/nexus/nexus-platform/prisma/db/nexus.db&& set SESSION_SECRET=change-me-to-a-random-secret-key-in-production-min-32-chars&& set WS_EMIT_URL=http://localhost:3003/api/emit&& node .next\standalone\server.js"
)

REM ---- 3. Wait until the dashboard responds, then open the browser ----
echo  [..] Waiting for the dashboard to come online...
powershell -NoProfile -Command "for ($i = 0; $i -lt 90; $i++) { try { $r = Invoke-WebRequest -Uri 'http://localhost:3000' -UseBasicParsing -TimeoutSec 2; if ($r.StatusCode -eq 200) { break } } catch { Start-Sleep -Milliseconds 1000 } }; Start-Process 'http://localhost:3000'"

echo.
echo  [done] NEXUS Discovery Engine is opening in your browser:
echo         http://localhost:3000
echo         Demo login: nexus@demo.bg / nexus2025
echo.
echo  (You can close this window - the servers keep running minimized.)
timeout /t 4 /nobreak >nul
exit /b 0
