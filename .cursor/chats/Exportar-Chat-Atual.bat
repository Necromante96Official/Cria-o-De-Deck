@echo off
setlocal EnableExtensions
set "GLOBAL_TOOL=%USERPROFILE%\.cursor\tools\export-chat\Exportar-Chat-Atual.bat"
set "WORKSPACE=%~dp0..\.."

if not exist "%GLOBAL_TOOL%" (
  echo.
  echo Ferramenta global nao instalada.
  echo Execute primeiro:
  echo %USERPROFILE%\.cursor\tools\export-chat\Instalar.bat
  echo.
  pause
  exit /b 1
)

call "%GLOBAL_TOOL%" "%WORKSPACE%"
exit /b %ERRORLEVEL%
