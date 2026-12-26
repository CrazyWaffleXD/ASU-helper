@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"

echo ==================================================
echo   Сборка Windows EXE: Документы практики
echo ==================================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo [ОШИБКА] Node.js не найден.
  echo Установите Node.js 22.12 или новее ^(рекомендуется 24 LTS^) с https://nodejs.org/
  echo.
  pause
  exit /b 1
)

for /f "tokens=*" %%v in ('node -v') do echo Найдена версия Node.js: %%v
echo.

echo [1/2] Установка зависимостей...
if exist package-lock.json (
  call npm ci
  if errorlevel 1 (
    echo npm ci не удался, пробую npm install...
    call npm install
  )
) else (
  call npm install
)
if errorlevel 1 (
  echo.
  echo [ОШИБКА] Не удалось установить зависимости. Проверьте подключение к интернету.
  pause
  exit /b 1
)

echo.
echo [2/2] Сборка portable EXE и установщика...
set CSC_IDENTITY_AUTO_DISCOVERY=false
call npm run dist:win
if errorlevel 1 (
  echo.
  echo [ОШИБКА] Сборка завершилась с ошибкой.
  pause
  exit /b 1
)

echo.
echo Готово! Собранные файлы находятся в папке dist:
echo   - Practika-Portable-1.0.0.exe  ^(один файл, работает на любом ПК без установки^)
echo   - Practika-Setup-1.0.0.exe     ^(установщик с ярлыками^)
echo.
pause
