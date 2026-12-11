@echo off
setlocal
cd /d "%~dp0"
set "GITEXE="
for /f "delims=" %%G in ('where git.exe 2^>nul') do if not defined GITEXE set "GITEXE=%%G"
if defined GITEXE goto run
set "VSWHERE=%ProgramFiles(x86)%\Microsoft Visual Studio\Installer\vswhere.exe"
if exist "%VSWHERE%" for /f "usebackq delims=" %%V in (`"%VSWHERE%" -all -products * -property installationPath`) do if not defined GITEXE if exist "%%V\Common7\IDE\CommonExtensions\Microsoft\TeamFoundation\Team Explorer\Git\cmd\git.exe" set "GITEXE=%%V\Common7\IDE\CommonExtensions\Microsoft\TeamFoundation\Team Explorer\Git\cmd\git.exe"
if not defined GITEXE (
 echo Nie znaleziono Git w PATH ani Visual Studio.
 exit /b 1
)
:run
"%GITEXE%" pull --ff-only origin main
exit /b %errorlevel%
