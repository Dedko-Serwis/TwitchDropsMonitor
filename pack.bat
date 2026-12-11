@echo off
cd /d "%~dp0"
if not exist DIST mkdir DIST
powershell -NoProfile -Command "Compress-Archive -Path manifest.json,parser.js,inventory.js,popup.html,popup.js -DestinationPath DIST/TwitchDropsMonitor.zip -Force"
