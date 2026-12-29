@echo off
rem Liquid Glass - run the installed skill on this computer only.
where node.exe >nul 2>nul
if errorlevel 1 (
  echo Please install Node.js 20 or later.
  pause
  exit /b 1
)
node.exe "%~dp0studio.cjs"
if errorlevel 1 pause
