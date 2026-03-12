@echo off
chcp 65001 > nul
echo ========================================
echo   法令・判例ダウンロードアプリ
echo ========================================
echo.

REM 必要なパッケージをインストール
echo 必要なパッケージを確認中...
pip install customtkinter requests beautifulsoup4 selenium webdriver-manager -q

echo.
echo アプリを起動します...
python hourei_gui.py

pause
