#!/usr/bin/env python3
"""
法令・判例ダウンロードアプリ - モダンUI版
CustomTkinterを使用したモダンなインターフェース
Appleスタイルのフォント
"""

import customtkinter as ctk
from tkinter import messagebox, filedialog
import threading
import os
import sys
import subprocess
from pathlib import Path
from datetime import datetime

# アプリのモジュールをインポート
from hourei_downloader import HoureiDownloader

# 判例ダウンローダー（オプション）
try:
    from hanrei_downloader import HanreiDownloader, SELENIUM_AVAILABLE
    HANREI_AVAILABLE = SELENIUM_AVAILABLE
except ImportError:
    HANREI_AVAILABLE = False

# テーマ設定
ctk.set_appearance_mode("dark")
ctk.set_default_color_theme("blue")

def get_system_font():
    """OSに応じたシステムフォントを取得"""
    if sys.platform == "darwin":
        return "Hiragino Sans"
    elif sys.platform == "win32":
        return "Yu Gothic UI"
    else:
        return "Noto Sans CJK JP"

FONT_FAMILY = get_system_font()


class ModernHoureiApp(ctk.CTk):
    """モダンな法令・判例ダウンロードアプリ"""
    
    def __init__(self):
        super().__init__()
        
        self.title("📚 法令・判例ダウンロードアプリ")
        self.geometry("1100x850")
        self.minsize(950, 750)
        
        # 保存先パス
        self.base_storage = Path("./storage").absolute()
        self.hourei_storage = self.base_storage / "hourei"
        self.hanrei_storage = self.base_storage / "hanrei"
        
        self.hourei_storage.mkdir(parents=True, exist_ok=True)
        self.hanrei_storage.mkdir(parents=True, exist_ok=True)
        
        # ダウンローダー初期化
        self.hourei_downloader = HoureiDownloader(str(self.hourei_storage))
        self.hanrei_downloader = None
        
        # UI構築
        self._setup_ui()
    
    def _font(self, size=14, weight="normal"):
        return ctk.CTkFont(family=FONT_FAMILY, size=size, weight=weight)
        
    def _setup_ui(self):
        self.grid_columnconfigure(0, weight=1)
        self.grid_rowconfigure(0, weight=1)
        
        # タブビュー
        self.tabview = ctk.CTkTabview(self, corner_radius=12)
        self.tabview.grid(row=0, column=0, padx=20, pady=(20, 10), sticky="nsew")
        
        self.tab_hourei = self.tabview.add("📜 法令ダウンロード")
        self.tab_hanrei = self.tabview.add("⚖️ 判例ダウンロード")
        self.tab_files = self.tabview.add("📁 ダウンロード済み")
        self.tab_settings = self.tabview.add("⚙️ 設定")
        
        self._setup_hourei_tab()
        self._setup_hanrei_tab()
        self._setup_files_tab()
        self._setup_settings_tab()
        
        # ステータスバー
        self.status_frame = ctk.CTkFrame(self, height=60, corner_radius=12)
        self.status_frame.grid(row=1, column=0, sticky="ew", padx=20, pady=(0, 20))
        self.status_frame.grid_columnconfigure(1, weight=1)
        
        ctk.CTkLabel(
            self.status_frame, text="📁 保存先:", font=self._font(13, "bold")
        ).grid(row=0, column=0, padx=15, pady=12, sticky="w")
        
        ctk.CTkLabel(
            self.status_frame, text=str(self.base_storage),
            font=self._font(12), text_color="#4da6ff"
        ).grid(row=0, column=1, padx=5, pady=12, sticky="w")
        
        ctk.CTkButton(
            self.status_frame, text="📂 フォルダを開く",
            width=140, height=36, corner_radius=8,
            fg_color="#636366", hover_color="#48484a",
            font=self._font(13), command=self._open_storage_folder
        ).grid(row=0, column=2, padx=15, pady=12)
        
        self.progress = ctk.CTkProgressBar(self.status_frame, width=150, corner_radius=4)
        self.progress.grid(row=0, column=3, padx=15, pady=12)
        self.progress.set(0)
    
    # ==================== 法令タブ ====================
    
    def _setup_hourei_tab(self):
        tab = self.tab_hourei
        tab.grid_columnconfigure(0, weight=1)
        tab.grid_rowconfigure(4, weight=1)
        
        # ヘッダー
        header_frame = ctk.CTkFrame(tab, fg_color="transparent")
        header_frame.grid(row=0, column=0, sticky="ew", pady=(10, 5))
        header_frame.grid_columnconfigure(1, weight=1)
        
        ctk.CTkLabel(
            header_frame, text="e-Gov法令APIから法令をダウンロード",
            font=self._font(18, "bold")
        ).grid(row=0, column=0, sticky="w")
        
        ctk.CTkLabel(
            header_frame, text=f"💾 {self.hourei_storage}",
            font=self._font(11), text_color="#8e8e93"
        ).grid(row=0, column=1, sticky="e", padx=10)
        
        # 検索フレーム
        search_frame = ctk.CTkFrame(tab, corner_radius=12)
        search_frame.grid(row=1, column=0, sticky="ew", pady=10)
        search_frame.grid_columnconfigure(1, weight=1)
        
        ctk.CTkLabel(search_frame, text="🔍 キーワード:", font=self._font(14)).grid(
            row=0, column=0, padx=15, pady=15, sticky="w"
        )
        
        self.hourei_keyword = ctk.CTkEntry(
            search_frame,
            placeholder_text="法令名で検索（例：民法、著作権法、労働基準）Enterで検索",
            height=42, corner_radius=10, font=self._font(14)
        )
        self.hourei_keyword.grid(row=0, column=1, padx=10, pady=15, sticky="ew")
        self.hourei_keyword.bind("<Return>", lambda e: self._search_hourei())
        
        self.hourei_search_btn = ctk.CTkButton(
            search_frame, text="検索", width=100, height=42,
            corner_radius=10, font=self._font(14, "bold"),
            command=self._search_hourei
        )
        self.hourei_search_btn.grid(row=0, column=2, padx=15, pady=15)
        
        # カテゴリ選択
        category_frame = ctk.CTkFrame(tab, corner_radius=12)
        category_frame.grid(row=2, column=0, sticky="ew", pady=5)
        
        ctk.CTkLabel(category_frame, text="📂 カテゴリ:", font=self._font(14)).grid(
            row=0, column=0, padx=15, pady=12, sticky="w"
        )
        
        self.hourei_category = ctk.CTkComboBox(
            category_frame, values=["すべて", "憲法", "法律", "政令", "府省令"],
            width=150, height=36, corner_radius=8, font=self._font(13)
        )
        self.hourei_category.grid(row=0, column=1, padx=10, pady=12, sticky="w")
        self.hourei_category.set("すべて")
        
        self.hourei_bulk_btn = ctk.CTkButton(
            category_frame, text="📥 カテゴリ一括ダウンロード",
            width=200, height=36, corner_radius=8,
            fg_color="#34c759", hover_color="#30b350",
            font=self._font(13), command=self._bulk_download_hourei
        )
        self.hourei_bulk_btn.grid(row=0, column=2, padx=15, pady=12)
        
        # 検索結果ヘッダー
        result_header = ctk.CTkFrame(tab, fg_color="transparent")
        result_header.grid(row=3, column=0, sticky="ew", pady=(10, 5))
        result_header.grid_columnconfigure(1, weight=1)
        
        self.hourei_result_label = ctk.CTkLabel(
            result_header, text="📋 検索結果: キーワードを入力して検索",
            font=self._font(14, "bold")
        )
        self.hourei_result_label.grid(row=0, column=0, sticky="w")
        
        self.hourei_select_all_btn = ctk.CTkButton(
            result_header, text="全選択", width=80, height=30,
            corner_radius=6, fg_color="#636366", hover_color="#48484a",
            font=self._font(12), command=self._toggle_hourei_select_all
        )
        self.hourei_select_all_btn.grid(row=0, column=1, sticky="e", padx=5)
        
        # 検索結果リスト
        self.hourei_result_frame = ctk.CTkScrollableFrame(tab, height=220, corner_radius=12)
        self.hourei_result_frame.grid(row=4, column=0, sticky="nsew", pady=5)
        
        # ダウンロードボタン
        btn_frame = ctk.CTkFrame(tab, fg_color="transparent")
        btn_frame.grid(row=5, column=0, pady=10, sticky="ew")
        btn_frame.grid_columnconfigure(0, weight=1)
        
        self.hourei_download_btn = ctk.CTkButton(
            btn_frame, text="📥 選択した法令をダウンロード",
            width=280, height=46, corner_radius=10,
            font=self._font(14, "bold"), command=self._download_selected_hourei
        )
        self.hourei_download_btn.grid(row=0, column=0, sticky="e")
        
        self.hourei_results = []
        self.hourei_checkboxes = []
        self.hourei_all_selected = False
    
    # ==================== 判例タブ ====================
    
    def _setup_hanrei_tab(self):
        tab = self.tab_hanrei
        tab.grid_columnconfigure(0, weight=1)
        tab.grid_rowconfigure(5, weight=1)
        
        # ヘッダー
        header_frame = ctk.CTkFrame(tab, fg_color="transparent")
        header_frame.grid(row=0, column=0, sticky="ew", pady=(10, 5))
        header_frame.grid_columnconfigure(1, weight=1)
        
        ctk.CTkLabel(
            header_frame, text="裁判所判例検索システムから判例をダウンロード",
            font=self._font(18, "bold")
        ).grid(row=0, column=0, sticky="w")
        
        ctk.CTkLabel(
            header_frame, text=f"💾 {self.hanrei_storage}",
            font=self._font(11), text_color="#8e8e93"
        ).grid(row=0, column=1, sticky="e", padx=10)
        
        if not HANREI_AVAILABLE:
            ctk.CTkLabel(
                tab, text="⚠️ Seleniumがインストールされていません。pip install selenium webdriver-manager",
                font=self._font(13), text_color="#ff9f0a"
            ).grid(row=1, column=0, pady=10, sticky="w")
        
        # 検索オプション
        option_frame = ctk.CTkFrame(tab, corner_radius=12)
        option_frame.grid(row=2, column=0, sticky="ew", pady=10)
        
        ctk.CTkLabel(option_frame, text="📂 カテゴリ:", font=self._font(14)).grid(
            row=0, column=0, padx=15, pady=15, sticky="w"
        )
        
        self.hanrei_category = ctk.CTkComboBox(
            option_frame,
            values=["最高裁判所", "高等裁判所", "下級裁判所", "行政事件", "労働事件", "知的財産"],
            width=150, height=36, corner_radius=8, font=self._font(13)
        )
        self.hanrei_category.grid(row=0, column=1, padx=10, pady=15)
        self.hanrei_category.set("最高裁判所")
        
        ctk.CTkLabel(option_frame, text="取得件数:", font=self._font(14)).grid(
            row=0, column=2, padx=(20, 5), pady=15
        )
        
        self.hanrei_count = ctk.CTkComboBox(
            option_frame, values=["10", "20", "50", "100"],
            width=80, height=36, corner_radius=8, font=self._font(13)
        )
        self.hanrei_count.grid(row=0, column=3, padx=5, pady=15)
        self.hanrei_count.set("20")
        
        # 一覧取得ボタン
        self.hanrei_fetch_btn = ctk.CTkButton(
            option_frame, text="🔍 判例一覧を取得",
            width=180, height=42, corner_radius=10,
            fg_color="#007aff", hover_color="#0056b3",
            font=self._font(13, "bold"), command=self._fetch_hanrei_list
        )
        self.hanrei_fetch_btn.grid(row=0, column=4, padx=15, pady=15)
        
        # キーワード検索
        search_frame = ctk.CTkFrame(tab, corner_radius=12)
        search_frame.grid(row=3, column=0, sticky="ew", pady=5)
        search_frame.grid_columnconfigure(1, weight=1)
        
        ctk.CTkLabel(search_frame, text="🔍 キーワード:", font=self._font(14)).grid(
            row=0, column=0, padx=15, pady=12, sticky="w"
        )
        
        self.hanrei_keyword = ctk.CTkEntry(
            search_frame,
            placeholder_text="キーワード検索（例：著作権、損害賠償）",
            height=38, corner_radius=10, font=self._font(13)
        )
        self.hanrei_keyword.grid(row=0, column=1, padx=10, pady=12, sticky="ew")
        
        self.hanrei_search_btn = ctk.CTkButton(
            search_frame, text="キーワードで検索",
            width=160, height=38, corner_radius=8,
            font=self._font(13), command=self._search_hanrei
        )
        self.hanrei_search_btn.grid(row=0, column=2, padx=15, pady=12)
        
        # 検索結果ヘッダー
        result_header = ctk.CTkFrame(tab, fg_color="transparent")
        result_header.grid(row=4, column=0, sticky="ew", pady=(10, 5))
        result_header.grid_columnconfigure(1, weight=1)
        
        self.hanrei_result_label = ctk.CTkLabel(
            result_header, text="📋 判例一覧: カテゴリを選択して「判例一覧を取得」をクリック",
            font=self._font(14, "bold")
        )
        self.hanrei_result_label.grid(row=0, column=0, sticky="w")
        
        self.hanrei_select_all_btn = ctk.CTkButton(
            result_header, text="全選択", width=80, height=30,
            corner_radius=6, fg_color="#636366", hover_color="#48484a",
            font=self._font(12), command=self._toggle_hanrei_select_all
        )
        self.hanrei_select_all_btn.grid(row=0, column=1, sticky="e", padx=5)
        
        # 検索結果リスト
        self.hanrei_result_frame = ctk.CTkScrollableFrame(tab, height=200, corner_radius=12)
        self.hanrei_result_frame.grid(row=5, column=0, sticky="nsew", pady=5)
        
        # ダウンロードボタン
        btn_frame = ctk.CTkFrame(tab, fg_color="transparent")
        btn_frame.grid(row=6, column=0, pady=10, sticky="ew")
        btn_frame.grid_columnconfigure(0, weight=1)
        
        self.hanrei_download_btn = ctk.CTkButton(
            btn_frame, text="📥 選択した判例をダウンロード",
            width=280, height=46, corner_radius=10,
            fg_color="#34c759", hover_color="#30b350",
            font=self._font(14, "bold"), command=self._download_selected_hanrei
        )
        self.hanrei_download_btn.grid(row=0, column=0, sticky="e")
        
        self.hanrei_results = []
        self.hanrei_checkboxes = []
        self.hanrei_all_selected = False
    
    # ==================== ダウンロード済みタブ ====================
    
    def _setup_files_tab(self):
        tab = self.tab_files
        tab.grid_columnconfigure(0, weight=1)
        tab.grid_rowconfigure(3, weight=1)
        
        ctk.CTkLabel(
            tab, text="ダウンロード済みの法令・判例ファイル",
            font=self._font(18, "bold")
        ).grid(row=0, column=0, pady=(10, 15), sticky="w")
        
        # フィルター
        filter_frame = ctk.CTkFrame(tab, corner_radius=12)
        filter_frame.grid(row=1, column=0, sticky="ew", pady=10)
        filter_frame.grid_columnconfigure(1, weight=1)
        
        ctk.CTkLabel(filter_frame, text="🔍 絞り込み:", font=self._font(14)).grid(
            row=0, column=0, padx=15, pady=12, sticky="w"
        )
        
        self.files_filter = ctk.CTkEntry(
            filter_frame, placeholder_text="ファイル名で絞り込み",
            height=38, corner_radius=10, font=self._font(13)
        )
        self.files_filter.grid(row=0, column=1, padx=10, pady=12, sticky="ew")
        self.files_filter.bind("<KeyRelease>", self._filter_files)
        
        self.files_type = ctk.CTkSegmentedButton(
            filter_frame, values=["すべて", "法令のみ", "判例のみ"],
            font=self._font(13), corner_radius=8, command=self._on_file_type_change
        )
        self.files_type.grid(row=0, column=2, padx=10, pady=12)
        self.files_type.set("すべて")
        
        ctk.CTkButton(
            filter_frame, text="🔄 更新", width=80, height=36,
            corner_radius=8, font=self._font(13), command=self._refresh_files
        ).grid(row=0, column=3, padx=15, pady=12)
        
        # 統計情報
        stats_frame = ctk.CTkFrame(tab, corner_radius=12)
        stats_frame.grid(row=2, column=0, sticky="ew", pady=10)
        
        self.stats_label = ctk.CTkLabel(
            stats_frame, text="📊 統計: 読み込み中...", font=self._font(13)
        )
        self.stats_label.grid(row=0, column=0, padx=15, pady=12, sticky="w")
        
        ctk.CTkButton(
            stats_frame, text="📂 法令フォルダ", width=130, height=32,
            corner_radius=8, fg_color="#007aff", hover_color="#0056b3",
            font=self._font(12), command=lambda: self._open_folder(self.hourei_storage)
        ).grid(row=0, column=1, padx=10, pady=12)
        
        ctk.CTkButton(
            stats_frame, text="📂 判例フォルダ", width=130, height=32,
            corner_radius=8, fg_color="#007aff", hover_color="#0056b3",
            font=self._font(12), command=lambda: self._open_folder(self.hanrei_storage)
        ).grid(row=0, column=2, padx=10, pady=12)
        
        # ファイルリスト
        self.files_list = ctk.CTkScrollableFrame(tab, corner_radius=12)
        self.files_list.grid(row=3, column=0, sticky="nsew", pady=5)
        self.files_list.grid_columnconfigure(0, weight=1)
        
        self.all_files = []
        self._refresh_files()
    
    # ==================== 設定タブ ====================
    
    def _setup_settings_tab(self):
        tab = self.tab_settings
        tab.grid_columnconfigure(0, weight=1)
        
        ctk.CTkLabel(
            tab, text="アプリケーション設定", font=self._font(18, "bold")
        ).grid(row=0, column=0, pady=(10, 20), sticky="w")
        
        # 保存先
        storage_frame = ctk.CTkFrame(tab, corner_radius=12)
        storage_frame.grid(row=1, column=0, sticky="ew", pady=10)
        
        ctk.CTkLabel(storage_frame, text="📁 保存先:", font=self._font(14)).grid(
            row=0, column=0, padx=15, pady=15, sticky="nw"
        )
        
        storage_info = ctk.CTkFrame(storage_frame, fg_color="transparent")
        storage_info.grid(row=0, column=1, padx=10, pady=15, sticky="w")
        
        ctk.CTkLabel(
            storage_info, text=f"📜 法令: {self.hourei_storage}",
            font=self._font(12), text_color="#4da6ff"
        ).pack(anchor="w", pady=2)
        
        ctk.CTkLabel(
            storage_info, text=f"⚖️ 判例: {self.hanrei_storage}",
            font=self._font(12), text_color="#4da6ff"
        ).pack(anchor="w", pady=2)
        
        # テーマ
        theme_frame = ctk.CTkFrame(tab, corner_radius=12)
        theme_frame.grid(row=2, column=0, sticky="ew", pady=10)
        
        ctk.CTkLabel(theme_frame, text="🎨 テーマ:", font=self._font(14)).grid(
            row=0, column=0, padx=15, pady=15, sticky="w"
        )
        
        self.theme_switch = ctk.CTkSegmentedButton(
            theme_frame, values=["ダーク", "ライト", "システム"],
            font=self._font(13), corner_radius=8, command=self._change_theme
        )
        self.theme_switch.grid(row=0, column=1, padx=10, pady=15, sticky="w")
        self.theme_switch.set("ダーク")
        
        # 判例設定
        hanrei_frame = ctk.CTkFrame(tab, corner_radius=12)
        hanrei_frame.grid(row=3, column=0, sticky="ew", pady=10)
        
        ctk.CTkLabel(hanrei_frame, text="⚖️ 判例取得:", font=self._font(14)).grid(
            row=0, column=0, padx=15, pady=15, sticky="w"
        )
        
        self.headless_var = ctk.BooleanVar(value=True)
        ctk.CTkCheckBox(
            hanrei_frame, text="ヘッドレスモード（ブラウザを非表示）",
            variable=self.headless_var, font=self._font(13), corner_radius=4
        ).grid(row=0, column=1, padx=10, pady=15, sticky="w")
        
        # バージョン
        info_frame = ctk.CTkFrame(tab, corner_radius=12)
        info_frame.grid(row=4, column=0, sticky="ew", pady=10)
        
        ctk.CTkLabel(
            info_frame, font=self._font(12), justify="left",
            text="""📚 法令・判例ダウンロードアプリ v2.0

🔹 法令: e-Gov法令API
🔹 判例: 裁判所判例検索システム
🔹 形式: Markdown (.md)

© 2024 - MIT License"""
        ).pack(padx=15, pady=15, anchor="w")
    
    # ==================== ユーティリティ ====================
    
    def _open_folder(self, path: Path):
        try:
            if sys.platform == "win32":
                os.startfile(str(path))
            elif sys.platform == "darwin":
                subprocess.run(["open", str(path)])
            else:
                subprocess.run(["xdg-open", str(path)])
        except Exception as e:
            messagebox.showerror("エラー", f"フォルダを開けませんでした: {e}")
    
    def _open_storage_folder(self):
        self._open_folder(self.base_storage)
    
    def _change_theme(self, value):
        theme_map = {"ダーク": "dark", "ライト": "light", "システム": "system"}
        ctk.set_appearance_mode(theme_map.get(value, "dark"))
    
    # ==================== ファイル管理 ====================
    
    def _refresh_files(self):
        self.all_files = []
        
        if self.hourei_storage.exists():
            for f in self.hourei_storage.glob("**/*.md"):
                self.all_files.append({
                    "type": "法令", "name": f.name, "path": f,
                    "size": f.stat().st_size,
                    "mtime": datetime.fromtimestamp(f.stat().st_mtime)
                })
        
        if self.hanrei_storage.exists():
            for f in self.hanrei_storage.glob("*.md"):
                self.all_files.append({
                    "type": "判例", "name": f.name, "path": f,
                    "size": f.stat().st_size,
                    "mtime": datetime.fromtimestamp(f.stat().st_mtime)
                })
        
        self.all_files.sort(key=lambda x: x["mtime"], reverse=True)
        self._update_stats()
        self._filter_files()
    
    def _update_stats(self):
        hourei_count = len([f for f in self.all_files if f["type"] == "法令"])
        hanrei_count = len([f for f in self.all_files if f["type"] == "判例"])
        total_size = sum(f["size"] for f in self.all_files) / 1024
        self.stats_label.configure(
            text=f"📊 法令 {hourei_count}件 / 判例 {hanrei_count}件 / 合計 {total_size:.1f} KB"
        )
    
    def _filter_files(self, event=None):
        keyword = self.files_filter.get().lower()
        file_type = self.files_type.get()
        
        for widget in self.files_list.winfo_children():
            widget.destroy()
        
        filtered = [f for f in self.all_files
                    if (file_type == "すべて" or 
                        (file_type == "法令のみ" and f["type"] == "法令") or
                        (file_type == "判例のみ" and f["type"] == "判例"))
                    and (not keyword or keyword in f["name"].lower())]
        
        for i, f in enumerate(filtered[:100]):
            self._create_file_item(f, i)
        
        if len(filtered) > 100:
            ctk.CTkLabel(
                self.files_list, text=f"...他 {len(filtered) - 100} 件",
                font=self._font(12), text_color="#8e8e93"
            ).grid(row=100, column=0, pady=10)
    
    def _create_file_item(self, file_info: dict, row: int):
        frame = ctk.CTkFrame(self.files_list, corner_radius=8, height=45)
        frame.grid(row=row, column=0, sticky="ew", padx=5, pady=2)
        frame.grid_columnconfigure(1, weight=1)
        
        icon = "📜" if file_info["type"] == "法令" else "⚖️"
        ctk.CTkLabel(frame, text=icon, font=self._font(16), width=30).grid(
            row=0, column=0, padx=10, pady=8
        )
        
        name = file_info["name"][:50] + ("..." if len(file_info["name"]) > 50 else "")
        ctk.CTkLabel(frame, text=name, font=self._font(12), anchor="w").grid(
            row=0, column=1, padx=5, pady=8, sticky="w"
        )
        
        ctk.CTkLabel(
            frame, text=file_info["mtime"].strftime("%Y/%m/%d %H:%M"),
            font=self._font(11), text_color="#8e8e93", width=120
        ).grid(row=0, column=2, padx=5, pady=8)
        
        ctk.CTkButton(
            frame, text="開く", width=60, height=28, corner_radius=6,
            font=self._font(11),
            command=lambda p=file_info["path"]: self._open_file(p)
        ).grid(row=0, column=3, padx=10, pady=8)
    
    def _open_file(self, path: Path):
        try:
            if sys.platform == "win32":
                os.startfile(str(path))
            elif sys.platform == "darwin":
                subprocess.run(["open", str(path)])
            else:
                subprocess.run(["xdg-open", str(path)])
        except Exception as e:
            messagebox.showerror("エラー", str(e))
    
    def _on_file_type_change(self, value):
        self._filter_files()
    
    # ==================== 法令機能 ====================
    
    def _search_hourei(self):
        keyword = self.hourei_keyword.get().strip()
        if not keyword:
            messagebox.showwarning("入力エラー", "キーワードを入力してください")
            return
        
        self.hourei_result_label.configure(text="📋 検索中...")
        self.hourei_search_btn.configure(state="disabled")
        
        def search_thread():
            try:
                # より多くの結果を取得（最大300件）
                results = self.hourei_downloader.search_laws(keyword, max_results=300)
                self.after(0, lambda: self._display_hourei_results(results, keyword))
            except Exception as e:
                self.after(0, lambda: messagebox.showerror("エラー", str(e)))
            finally:
                self.after(0, lambda: self.hourei_search_btn.configure(state="normal"))
        
        threading.Thread(target=search_thread, daemon=True).start()
    
    def _display_hourei_results(self, results, keyword=""):
        for widget in self.hourei_result_frame.winfo_children():
            widget.destroy()
        
        self.hourei_results = results
        self.hourei_checkboxes = []
        self.hourei_all_selected = False
        self.hourei_select_all_btn.configure(text="全選択")
        
        if not results:
            self.hourei_result_label.configure(text=f"📋 「{keyword}」の検索結果: 0件")
            ctk.CTkLabel(
                self.hourei_result_frame, 
                text="検索結果がありません\n\n別のキーワードを試してください\n（例：労働、著作、民、商、税）", 
                font=self._font(13)
            ).pack(pady=20)
            return
        
        self.hourei_result_label.configure(text=f"📋 検索結果: {len(results)}件（チェックして選択）")
        
        for law in results:
            var = ctk.BooleanVar(value=False)
            frame = ctk.CTkFrame(self.hourei_result_frame, corner_radius=8)
            frame.pack(fill="x", padx=5, pady=2)
            frame.grid_columnconfigure(1, weight=1)
            
            ctk.CTkCheckBox(frame, text="", variable=var, width=24, corner_radius=4).grid(
                row=0, column=0, padx=10, pady=8
            )
            
            name = law.get('law_name', '不明')[:50]
            ctk.CTkLabel(
                frame, text=name, font=self._font(12, "bold"), anchor="w"
            ).grid(row=0, column=1, padx=5, pady=8, sticky="w")
            
            # 法令番号
            num = law.get('law_num', '')[:30]
            ctk.CTkLabel(
                frame, text=num, font=self._font(10), 
                text_color="#8e8e93", width=180
            ).grid(row=0, column=2, padx=10, pady=8, sticky="e")
            
            self.hourei_checkboxes.append((var, law))
    
    def _toggle_hourei_select_all(self):
        self.hourei_all_selected = not self.hourei_all_selected
        for var, _ in self.hourei_checkboxes:
            var.set(self.hourei_all_selected)
        self.hourei_select_all_btn.configure(
            text="全解除" if self.hourei_all_selected else "全選択"
        )
    
    def _download_selected_hourei(self):
        selected = [(v, l) for v, l in self.hourei_checkboxes if v.get()]
        if not selected:
            messagebox.showwarning("選択エラー", "ダウンロードする法令を選択してください")
            return
        
        if not messagebox.askyesno("確認", f"{len(selected)}件の法令をダウンロードしますか？"):
            return
        
        self.hourei_download_btn.configure(state="disabled")
        
        def download_thread():
            success = 0
            for i, (var, law) in enumerate(selected):
                try:
                    self.after(0, lambda v=i: self.progress.set((v + 1) / len(selected)))
                    self.hourei_downloader.download_law(law['law_id'])
                    success += 1
                except Exception as e:
                    print(f"Error: {e}")
            
            self.after(0, lambda: messagebox.showinfo(
                "完了", f"{success}件の法令をダウンロードしました\n\n保存先:\n{self.hourei_storage}"
            ))
            self.after(0, lambda: self.hourei_download_btn.configure(state="normal"))
            self.after(0, lambda: self.progress.set(0))
            self.after(0, self._refresh_files)
        
        threading.Thread(target=download_thread, daemon=True).start()
    
    def _bulk_download_hourei(self):
        category_map = {
            "すべて": "all", "憲法": "constitution", "法律": "act",
            "政令": "cabinet_order", "府省令": "ministry_order"
        }
        category = category_map.get(self.hourei_category.get(), "all")
        
        if not messagebox.askyesno("確認", f"{self.hourei_category.get()}を一括ダウンロードしますか？\n（時間がかかる場合があります）"):
            return
        
        self.hourei_bulk_btn.configure(state="disabled")
        
        def bulk_thread():
            try:
                self.hourei_downloader.download_all_by_category(category, delay=0.5)
                self.after(0, lambda: messagebox.showinfo(
                    "完了", f"一括ダウンロード完了\n\n保存先:\n{self.hourei_storage}"
                ))
            except Exception as e:
                self.after(0, lambda: messagebox.showerror("エラー", str(e)))
            finally:
                self.after(0, lambda: self.hourei_bulk_btn.configure(state="normal"))
                self.after(0, self._refresh_files)
        
        threading.Thread(target=bulk_thread, daemon=True).start()
    
    # ==================== 判例機能 ====================
    
    def _get_hanrei_downloader(self):
        if not HANREI_AVAILABLE:
            messagebox.showerror("エラー", "Seleniumがインストールされていません\npip install selenium webdriver-manager")
            return None
        if self.hanrei_downloader is None:
            self.hanrei_downloader = HanreiDownloader(
                str(self.hanrei_storage), headless=self.headless_var.get()
            )
        return self.hanrei_downloader
    
    def _fetch_hanrei_list(self):
        """判例一覧を取得して表示（ダウンロードはまだしない）"""
        dl = self._get_hanrei_downloader()
        if not dl:
            return
        
        category_map = {
            "最高裁判所": "supreme", "高等裁判所": "high", "下級裁判所": "lower",
            "行政事件": "admin", "労働事件": "labor", "知的財産": "ip"
        }
        category = category_map.get(self.hanrei_category.get(), "supreme")
        count = int(self.hanrei_count.get())
        
        self.hanrei_result_label.configure(text="📋 判例一覧を取得中...")
        self.hanrei_fetch_btn.configure(state="disabled")
        
        def fetch_thread():
            try:
                results = dl.fetch_recent_hanrei(category, count)
                self.after(0, lambda: self._display_hanrei_results(results))
            except Exception as e:
                self.after(0, lambda: messagebox.showerror("エラー", str(e)))
                self.after(0, lambda: self.hanrei_result_label.configure(
                    text="📋 判例一覧: 取得に失敗しました"
                ))
            finally:
                self.after(0, lambda: self.hanrei_fetch_btn.configure(state="normal"))
        
        threading.Thread(target=fetch_thread, daemon=True).start()
    
    def _search_hanrei(self):
        """キーワードで判例を検索"""
        keyword = self.hanrei_keyword.get().strip()
        if not keyword:
            messagebox.showwarning("入力エラー", "キーワードを入力してください")
            return
        
        dl = self._get_hanrei_downloader()
        if not dl:
            return
        
        count = int(self.hanrei_count.get())
        
        self.hanrei_result_label.configure(text=f"📋 「{keyword}」で検索中...")
        self.hanrei_search_btn.configure(state="disabled")
        
        def search_thread():
            try:
                results = dl.search_hanrei(keyword, "all", count)
                self.after(0, lambda: self._display_hanrei_results(results))
            except Exception as e:
                self.after(0, lambda: messagebox.showerror("エラー", str(e)))
            finally:
                self.after(0, lambda: self.hanrei_search_btn.configure(state="normal"))
        
        threading.Thread(target=search_thread, daemon=True).start()
    
    def _display_hanrei_results(self, results):
        """判例検索結果を表示（詳細情報付き）"""
        for widget in self.hanrei_result_frame.winfo_children():
            widget.destroy()
        
        self.hanrei_results = results
        self.hanrei_checkboxes = []
        self.hanrei_all_selected = False
        self.hanrei_select_all_btn.configure(text="全選択")
        
        if not results:
            self.hanrei_result_label.configure(text="📋 判例一覧: 0件")
            ctk.CTkLabel(
                self.hanrei_result_frame, 
                text="判例が見つかりませんでした\n\n別のカテゴリを試してください", 
                font=self._font(13)
            ).pack(pady=20)
            return
        
        self.hanrei_result_label.configure(text=f"📋 判例一覧: {len(results)}件（チェックして選択）")
        
        for info in results:
            var = ctk.BooleanVar(value=False)
            frame = ctk.CTkFrame(self.hanrei_result_frame, corner_radius=8)
            frame.pack(fill="x", padx=5, pady=3)
            frame.grid_columnconfigure(1, weight=1)
            
            # チェックボックス
            ctk.CTkCheckBox(frame, text="", variable=var, width=24, corner_radius=4).grid(
                row=0, column=0, rowspan=2, padx=10, pady=8, sticky="n"
            )
            
            # メイン情報（事件名）
            case_name = info.get('case_name', '不明')[:55]
            main_label = ctk.CTkLabel(
                frame, text=case_name, font=self._font(13, "bold"), anchor="w"
            )
            main_label.grid(row=0, column=1, padx=5, pady=(8, 2), sticky="w")
            
            # サブ情報（裁判年月日・裁判所・事件番号）
            sub_parts = []
            if info.get('trial_date'):
                sub_parts.append(info['trial_date'])
            if info.get('court_name'):
                sub_parts.append(info['court_name'])
            if info.get('case_number'):
                sub_parts.append(info['case_number'])
            
            sub_text = ' / '.join(sub_parts) if sub_parts else info.get('display_name', '')
            if sub_text:
                sub_label = ctk.CTkLabel(
                    frame, text=sub_text[:65], font=self._font(11), 
                    text_color="#8e8e93", anchor="w"
                )
                sub_label.grid(row=1, column=1, padx=5, pady=(0, 8), sticky="w")
            
            # ID表示
            hanrei_id = info.get('id', '')
            ctk.CTkLabel(
                frame, text=f"ID:{hanrei_id}", font=self._font(10), 
                text_color="#636366", width=70
            ).grid(row=0, column=2, rowspan=2, padx=10, pady=8, sticky="e")
            
            self.hanrei_checkboxes.append((var, info))
    
    def _toggle_hanrei_select_all(self):
        self.hanrei_all_selected = not self.hanrei_all_selected
        for var, _ in self.hanrei_checkboxes:
            var.set(self.hanrei_all_selected)
        self.hanrei_select_all_btn.configure(
            text="全解除" if self.hanrei_all_selected else "全選択"
        )
    
    def _download_selected_hanrei(self):
        """選択した判例をダウンロード"""
        selected = [(v, info) for v, info in self.hanrei_checkboxes if v.get()]
        if not selected:
            messagebox.showwarning("選択エラー", "ダウンロードする判例を選択してください")
            return
        
        if not messagebox.askyesno("確認", f"{len(selected)}件の判例をダウンロードしますか？"):
            return
        
        dl = self._get_hanrei_downloader()
        if not dl:
            return
        
        self.hanrei_download_btn.configure(state="disabled")
        
        def download_thread():
            success = 0
            total = len(selected)
            
            for i, (var, info) in enumerate(selected):
                try:
                    self.after(0, lambda v=i: self.progress.set((v + 1) / total))
                    if dl.download_hanrei(info):
                        success += 1
                except Exception as e:
                    print(f"Error: {e}")
            
            dl._save_index()
            
            self.after(0, lambda: messagebox.showinfo(
                "完了", f"{success}件の判例をダウンロードしました\n\n保存先:\n{self.hanrei_storage}"
            ))
            self.after(0, lambda: self.hanrei_download_btn.configure(state="normal"))
            self.after(0, lambda: self.progress.set(0))
            self.after(0, self._refresh_files)
        
        threading.Thread(target=download_thread, daemon=True).start()


def main():
    app = ModernHoureiApp()
    app.mainloop()


if __name__ == "__main__":
    main()
