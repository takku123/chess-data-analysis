@echo off
title Chess.com Rapid Country Analytics
cd /d "%~dp0"
echo Starting Chess.com Country Analytics Dashboard...
python server.py --open
if errorlevel 1 (
    echo.
    echo Python server failed to start. Opening static dashboard directly...
    start "" "%~dp0index.html"
    pause
)
