@echo off
echo === NEXUS Discovery Engine — Starting ===

where bun >nul 2>nul
if %errorlevel%==0 (
    set PKG=bun
    set RUN=bunx
) else (
    set PKG=npm
    set RUN=npx
    where npm >nul 2>nul
    if %errorlevel% neq 0 (
        echo ERROR: Neither bun nor npm found. Please install Node.js or Bun.
        exit /b 1
    )
)

echo [*] Installing dependencies...
%PKG% install

echo [*] Generating Prisma client...
%RUN% prisma generate

echo [*] Pushing database schema...
%RUN% prisma db push --accept-data-loss

echo [*] Seeding database...
if "%PKG%"=="bun" (
    bun run scripts/seed-nexus.ts 2>nul
) else (
    npx tsx scripts/seed-nexus.ts 2>nul
)

if not exist db mkdir db

echo [*] Starting WebSocket server on port 3003...
cd mini-services\nexus-ws
%PKG% install
start /b %PKG% run index.ts
cd ..\..

timeout /t 2 /nobreak >nul

echo [*] Starting NEXUS Discovery Engine on http://localhost:3000
echo     Demo credentials: nexus@demo.bg / nexus2025
echo.
if "%PKG%"=="bun" (
    bun run dev
) else (
    npm run dev
)
