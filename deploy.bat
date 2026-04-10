@echo off
chcp 65001 >nul
echo ========================================
echo   TikTok LIVE 泡泡大作戰 - 部署腳本
echo ========================================
echo.

:: 檢查 Node.js
where node >nul 2>&1
if %errorlevel% neq 0 (
    echo [錯誤] 未偵測到 Node.js！
    echo 請先安裝 Node.js: https://nodejs.org/
    echo 建議下載 LTS 版本
    pause
    exit /b 1
)

echo [OK] Node.js 版本:
node -v
echo.

:: 安裝依賴
echo [1/3] 安裝依賴套件...
npm install
if %errorlevel% neq 0 (
    echo [錯誤] npm install 失敗
    pause
    exit /b 1
)
echo [OK] 依賴安裝完成
echo.

:: 提示輸入 TikTok 用戶名
echo [2/3] 設定 TikTok 連接
echo.
set /p TIKTOK_USER="請輸入 TikTok 用戶名 (留空=Demo模式): "
echo.

:: 啟動伺服器
echo [3/3] 啟動伺服器...
echo.
echo ========================================
if "%TIKTOK_USER%"=="" (
    echo   啟動 Demo 模式
    echo   遊戲網址: http://localhost:3000
    echo   區網網址: http://YOUR_HOST_IP:3000
    echo ========================================
    echo.
    node server.js
) else (
    echo   連接 TikTok: @%TIKTOK_USER%
    echo   遊戲網址: http://localhost:3000
    echo   區網網址: http://YOUR_HOST_IP:3000
    echo ========================================
    echo.
    node server.js %TIKTOK_USER%
)

pause
