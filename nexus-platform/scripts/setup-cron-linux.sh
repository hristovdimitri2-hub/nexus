#!/bin/bash
# NEXUS Cron Scanner - Linux/macOS crontab setup
# This script adds a crontab entry to run the NEXUS scan every 6 hours

PROJECT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
CRON_SCRIPT="$PROJECT_DIR/scripts/cron-scan.ts"
LOG_FILE="$PROJECT_DIR/logs/cron-scan.log"

# Detect bun or npm
if command -v bun &> /dev/null; then
    RUN_CMD="cd $PROJECT_DIR && bun run $CRON_SCRIPT"
else
    RUN_CMD="cd $PROJECT_DIR && npx tsx $CRON_SCRIPT"
fi

# Create logs directory
mkdir -p "$PROJECT_DIR/logs"

# Crontab entry: run every 6 hours at minute 0
CRON_ENTRY="0 */6 * * * $RUN_CMD >> $LOG_FILE 2>&1"

echo "=== NEXUS Cron Scanner - Crontab Setup ==="
echo "Project: $PROJECT_DIR"
echo "Script:  $CRON_SCRIPT"
echo "Log:     $LOG_FILE"
echo "Command: $RUN_CMD"
echo ""

# Check if entry already exists
if crontab -l 2>/dev/null | grep -q "cron-scan.ts"; then
    echo "[*] Crontab entry already exists. Updating..."
    (crontab -l 2>/dev/null | grep -v "cron-scan.ts"; echo "$CRON_ENTRY") | crontab -
else
    (crontab -l 2>/dev/null; echo "$CRON_ENTRY") | crontab -
fi

if [ $? -eq 0 ]; then
    echo "[+] Crontab entry added successfully!"
    echo "[+] NEXUS will automatically scan arXiv/PubMed every 6 hours."
    echo ""
    echo "Current crontab:"
    crontab -l
    echo ""
    echo "To remove: crontab -l | grep -v 'cron-scan.ts' | crontab -"
else
    echo "[-] Failed to add crontab entry."
fi
