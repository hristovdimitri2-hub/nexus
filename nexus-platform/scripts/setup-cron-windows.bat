@echo off
echo === NEXUS Cron Scanner - Windows Task Scheduler Setup ===
echo.

:: Get the project directory
set PROJECT_DIR=%~dp0..
set CRON_SCRIPT=%PROJECT_DIR%\scripts\cron-scan.ts

:: Detect bun or npm
where bun >nul 2>nul
if %errorlevel%==0 (
    set RUN_CMD=bun run "%CRON_SCRIPT%"
    set PKG=bun
) else (
    set RUN_CMD=node --import tsx "%CRON_SCRIPT%"
    set PKG=node
)

echo [*] Project directory: %PROJECT_DIR%
echo [*] Cron script:      %CRON_SCRIPT%
echo [*] Runtime:          %PKG
echo.

:: Create the scheduled task (runs every 6 hours)
echo [*] Creating Windows Scheduled Task: NEXUS_Cron_Scan (every 6 hours)...
schtasks /create /tn "NEXUS_Cron_Scan" /tr "cd /d %PROJECT_DIR% & %RUN_CMD%" /sc HOURLY /mo 6 /f

if %errorlevel%==0 (
    echo.
    echo [+] Task created successfully!
    echo [+] NEXUS will automatically scan arXiv/PubMed every 6 hours.
    echo.
    echo To run manually:  schtasks /run /tn "NEXUS_Cron_Scan"
    echo To delete:         schtasks /delete /tn "NEXUS_Cron_Scan" /f
    echo To view status:    schtasks /query /tn "NEXUS_Cron_Scan" /v
) else (
    echo.
    echo [-] Failed to create task. Try running as Administrator.
)

echo.
pause
