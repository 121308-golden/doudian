@echo off
setlocal
set "OPENSPEC_TELEMETRY=0"
set "DO_NOT_TRACK=1"
set "OPENSPEC_SKILLS_SCOPE=project"
set "XDG_CONFIG_HOME=%~dp0.tools\openspec\config"
set "XDG_DATA_HOME=%~dp0.tools\openspec\data"
node "%~dp0.tools\openspec\node_modules\@fission-ai\openspec\bin\openspec.js" %*
exit /b %errorlevel%
