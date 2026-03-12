#!/bin/bash

echo "==============================================="
echo "  法令ダウンロードアプリ"
echo "  e-Gov法令APIから法令をMarkdownで保存"
echo "==============================================="
echo ""

# Pythonの確認
if ! command -v python3 &> /dev/null; then
    echo "[エラー] Python3がインストールされていません"
    echo "Pythonをインストールしてください"
    exit 1
fi

# 依存パッケージのインストール
echo "依存パッケージを確認中..."
pip3 install -r requirements.txt -q 2>/dev/null || pip install -r requirements.txt -q

show_menu() {
    echo ""
    echo "使い方:"
    echo "  1. download - 法令をダウンロード"
    echo "  2. search   - 法令を検索"
    echo "  3. list     - ダウンロード済み一覧"
    echo "  4. gui      - GUIを起動"
    echo "  5. exit     - 終了"
    echo ""
}

show_menu

while true; do
    read -p "選択してください (1-5): " choice
    
    case $choice in
        1)
            echo ""
            echo "法令種別を選択:"
            echo "  1: 全法令"
            echo "  2: 憲法・法律"
            echo "  3: 政令・勅令"
            echo "  4: 府省令・規則"
            read -p "種別 (1-4): " category
            read -p "ダウンロード数制限 (空欄で全件): " limit
            
            if [ -z "$limit" ]; then
                python3 hourei_downloader.py download --category "$category"
            else
                python3 hourei_downloader.py download --category "$category" --limit "$limit"
            fi
            show_menu
            ;;
        2)
            read -p "検索キーワード: " keyword
            python3 hourei_downloader.py search --keyword "$keyword"
            show_menu
            ;;
        3)
            python3 hourei_downloader.py list
            show_menu
            ;;
        4)
            echo "GUIを起動します..."
            python3 hourei_gui.py
            show_menu
            ;;
        5)
            echo "終了します"
            exit 0
            ;;
        *)
            echo "1-5の数字を入力してください"
            ;;
    esac
done
