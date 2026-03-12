#!/usr/bin/env python3
"""
法令ダウンロードアプリ
e-Gov法令APIから法令を取得してMarkdown形式で保存
高速検索対応版
"""

import os
import re
import time
import json
import requests
import xml.etree.ElementTree as ET
from pathlib import Path
from datetime import datetime, timedelta
from typing import Optional, List, Dict, Tuple
from concurrent.futures import ThreadPoolExecutor, as_completed
import argparse


class HoureiDownloader:
    """e-Gov法令APIから法令をダウンロードしてMarkdownに変換"""
    
    BASE_URL = "https://laws.e-gov.go.jp/api/1"
    
    # 法令種別
    CATEGORIES = {
        1: ("all", "全法令"),
        2: ("constitution", "憲法・法律"),
        3: ("cabinet_order", "政令・勅令"),
        4: ("ministry_order", "府省令・規則"),
    }
    
    # カテゴリ名からIDへのマッピング
    CATEGORY_MAP = {
        "all": 1,
        "constitution": 2,
        "act": 2,
        "cabinet_order": 3,
        "ministry_order": 4,
    }
    
    def __init__(self, storage_dir: str = "./storage"):
        self.storage_dir = Path(storage_dir)
        self.storage_dir.mkdir(parents=True, exist_ok=True)
        
        # カテゴリごとのディレクトリを作成
        for cat_id, (dir_name, _) in self.CATEGORIES.items():
            (self.storage_dir / dir_name).mkdir(exist_ok=True)
        
        # インデックスファイル
        self.index_file = self.storage_dir / "index.json"
        self.index = self._load_index()
        
        # 法令一覧キャッシュ（高速検索用）
        self.cache_file = self.storage_dir / "law_list_cache.json"
        self.law_cache = self._load_cache()
    
    def _load_index(self) -> Dict:
        """インデックスファイルを読み込み"""
        if self.index_file.exists():
            with open(self.index_file, 'r', encoding='utf-8') as f:
                return json.load(f)
        return {"laws": {}, "last_updated": None}
    
    def _save_index(self):
        """インデックスファイルを保存"""
        self.index["last_updated"] = datetime.now().isoformat()
        with open(self.index_file, 'w', encoding='utf-8') as f:
            json.dump(self.index, f, ensure_ascii=False, indent=2)
    
    def _load_cache(self) -> Dict:
        """法令一覧キャッシュを読み込み"""
        if self.cache_file.exists():
            try:
                with open(self.cache_file, 'r', encoding='utf-8') as f:
                    cache = json.load(f)
                    # キャッシュが24時間以内なら使用
                    if cache.get("updated"):
                        updated = datetime.fromisoformat(cache["updated"])
                        if datetime.now() - updated < timedelta(hours=24):
                            return cache
            except:
                pass
        return {"laws": [], "updated": None}
    
    def _save_cache(self):
        """法令一覧キャッシュを保存"""
        self.law_cache["updated"] = datetime.now().isoformat()
        with open(self.cache_file, 'w', encoding='utf-8') as f:
            json.dump(self.law_cache, f, ensure_ascii=False, indent=2)
    
    def get_law_list(self, category: int = 1, force_refresh: bool = False) -> List[Dict]:
        """法令一覧を取得（キャッシュ対応）"""
        
        # キャッシュがあればそれを使用
        if not force_refresh and self.law_cache.get("laws"):
            print(f"📋 キャッシュから法令一覧を取得（{len(self.law_cache['laws'])}件）")
            return self.law_cache["laws"]
        
        url = f"{self.BASE_URL}/lawlists/{category}"
        print(f"📋 法令一覧をAPIから取得中: {self.CATEGORIES[category][1]}...")
        
        try:
            response = requests.get(url, timeout=120)
            response.raise_for_status()
            
            root = ET.fromstring(response.content)
            
            # エラーチェック
            code = root.find(".//Code")
            if code is not None and code.text != "0":
                print(f"❌ APIエラー: {root.find('.//Message').text}")
                return []
            
            laws = []
            for law_info in root.findall(".//LawNameListInfo"):
                law_id = law_info.find("LawId")
                law_name = law_info.find("LawName")
                law_no = law_info.find("LawNo")
                promulgation_date = law_info.find("PromulgationDate")
                
                if law_id is not None and law_name is not None:
                    laws.append({
                        "law_id": law_id.text,
                        "law_name": law_name.text,
                        "law_num": law_no.text if law_no is not None else "",
                        "promulgation_date": promulgation_date.text if promulgation_date is not None else "",
                    })
            
            # キャッシュに保存
            self.law_cache["laws"] = laws
            self._save_cache()
            
            print(f"✅ {len(laws)}件の法令を取得しました")
            return laws
            
        except requests.RequestException as e:
            print(f"❌ 法令一覧取得エラー: {e}")
            # キャッシュがあればそれを返す
            if self.law_cache.get("laws"):
                print("⚠️ キャッシュを使用します")
                return self.law_cache["laws"]
            return []
    
    def search_laws(self, keyword: str, max_results: int = 200) -> List[Dict]:
        """法令をキーワード検索（高速版）
        
        複数キーワード対応（スペース区切りでOR検索）
        """
        # 法令一覧を取得（キャッシュ使用）
        all_laws = self.get_law_list(category=1)
        
        if not all_laws:
            print("⚠️ 法令一覧が取得できませんでした")
            return []
        
        # キーワードを分割（スペースまたは全角スペース）
        keywords = re.split(r'[\s　]+', keyword.strip().lower())
        keywords = [k for k in keywords if k]  # 空文字を除去
        
        if not keywords:
            return []
        
        results = []
        
        for law in all_laws:
            law_name = law.get("law_name", "").lower()
            law_num = law.get("law_num", "").lower()
            
            # いずれかのキーワードにマッチすればOK（OR検索）
            matched = False
            for kw in keywords:
                if kw in law_name or kw in law_num:
                    matched = True
                    break
            
            if matched:
                results.append(law)
                if len(results) >= max_results:
                    break
        
        return results
    
    def get_laws_by_category(self, category_name: str, max_results: int = 200) -> List[Dict]:
        """カテゴリ別の法令一覧を取得"""
        category_id = self.CATEGORY_MAP.get(category_name, 1)
        
        # 全法令一覧を取得
        all_laws = self.get_law_list(category=1)
        
        if category_name == "all":
            return all_laws[:max_results]
        
        # カテゴリでフィルタ（法令番号から推測）
        results = []
        for law in all_laws:
            law_num = law.get("law_num", "")
            
            # 憲法・法律
            if category_name in ["constitution", "act"]:
                if "憲法" in law.get("law_name", "") or \
                   "法律" in law_num or \
                   (not any(x in law_num for x in ["政令", "勅令", "省令", "府令", "規則"])):
                    results.append(law)
            
            # 政令・勅令
            elif category_name == "cabinet_order":
                if "政令" in law_num or "勅令" in law_num:
                    results.append(law)
            
            # 府省令・規則
            elif category_name == "ministry_order":
                if any(x in law_num for x in ["省令", "府令", "規則"]):
                    results.append(law)
            
            if len(results) >= max_results:
                break
        
        return results
    
    def get_popular_laws(self) -> List[Dict]:
        """よく使われる主要法令のリスト"""
        popular = [
            "憲法", "民法", "刑法", "商法", "民事訴訟法", "刑事訴訟法",
            "労働基準法", "労働契約法", "会社法", "金融商品取引法",
            "著作権法", "特許法", "商標法", "不正競争防止法",
            "個人情報保護法", "消費者契約法", "独占禁止法",
            "所得税法", "法人税法", "消費税法", "相続税法",
            "建築基準法", "道路交通法", "食品衛生法", "医薬品医療機器法",
            "行政手続法", "行政事件訴訟法", "国家公務員法", "地方自治法",
        ]
        
        all_laws = self.get_law_list(category=1)
        results = []
        
        for keyword in popular:
            for law in all_laws:
                law_name = law.get("law_name", "")
                # 完全一致または「〜法」の形式でマッチ
                if law_name == keyword or law_name == keyword + "（" or \
                   law_name.startswith(keyword + "（"):
                    results.append(law)
                    break
        
        return results
    
    def get_law_data(self, law_id: str) -> Optional[str]:
        """法令本文（XML）を取得"""
        url = f"{self.BASE_URL}/lawdata/{law_id}"
        
        try:
            response = requests.get(url, timeout=120)
            response.raise_for_status()
            return response.content.decode('utf-8')
        except requests.RequestException as e:
            print(f"❌ 法令取得エラー ({law_id}): {e}")
            return None
    
    def xml_to_markdown(self, xml_content: str, law_info: Dict) -> str:
        """XMLをMarkdown形式に変換"""
        try:
            root = ET.fromstring(xml_content.encode('utf-8'))
        except ET.ParseError as e:
            return f"# {law_info.get('law_name', '不明')}\n\n*XMLパースエラー: {e}*"
        
        md_lines = []
        
        law_name = law_info.get('law_name', law_info.get('name', '不明'))
        law_num = law_info.get('law_num', law_info.get('law_no', ''))
        law_id = law_info.get('law_id', '')
        promulgation_date = law_info.get('promulgation_date', '')
        
        # ヘッダー情報
        md_lines.append(f"# {law_name}")
        md_lines.append("")
        md_lines.append("---")
        md_lines.append(f"- **法令番号**: {law_num}")
        md_lines.append(f"- **法令ID**: {law_id}")
        if promulgation_date:
            date_str = promulgation_date
            if len(date_str) == 8:
                formatted_date = f"{date_str[:4]}年{date_str[4:6]}月{date_str[6:]}日"
                md_lines.append(f"- **公布日**: {formatted_date}")
        md_lines.append(f"- **取得日時**: {datetime.now().strftime('%Y年%m月%d日 %H:%M:%S')}")
        md_lines.append("---")
        md_lines.append("")
        
        # 法令本文を解析
        law_element = root.find(".//Law")
        if law_element is not None:
            self._parse_law_element(law_element, md_lines)
        else:
            appl_data = root.find(".//ApplData")
            if appl_data is not None:
                self._parse_element_recursive(appl_data, md_lines, 0)
        
        return "\n".join(md_lines)
    
    def _parse_law_element(self, law: ET.Element, md_lines: List[str], depth: int = 0):
        """法令要素を再帰的にパース"""
        
        law_title = law.find(".//LawTitle")
        if law_title is not None and law_title.text:
            md_lines.append(f"## {law_title.text}")
            md_lines.append("")
        
        # 前文
        preamble = law.find(".//Preamble")
        if preamble is not None:
            md_lines.append("## 前文")
            md_lines.append("")
            for para in preamble.findall(".//Paragraph"):
                self._parse_paragraph(para, md_lines)
        
        # 本文
        law_body = law.find(".//LawBody")
        if law_body is not None:
            self._parse_law_body(law_body, md_lines)
        
        # 附則
        for suppl in law.findall(".//SupplProvision"):
            label = suppl.get("AmendLawNum", "")
            if label:
                md_lines.append(f"## 附則（{label}）")
            else:
                md_lines.append("## 附則")
            md_lines.append("")
            self._parse_law_body(suppl, md_lines)
    
    def _parse_law_body(self, body: ET.Element, md_lines: List[str]):
        """法令本文をパース"""
        for child in body:
            tag = child.tag
            
            if tag == "MainProvision":
                self._parse_law_body(child, md_lines)
            elif tag == "Part":
                self._parse_part(child, md_lines, "編", 2)
            elif tag == "Chapter":
                self._parse_part(child, md_lines, "章", 3)
            elif tag == "Section":
                self._parse_part(child, md_lines, "節", 4)
            elif tag == "Subsection":
                self._parse_part(child, md_lines, "款", 5)
            elif tag == "Division":
                self._parse_part(child, md_lines, "目", 6)
            elif tag == "Article":
                self._parse_article(child, md_lines)
            elif tag == "Paragraph":
                self._parse_paragraph(child, md_lines)
            elif tag in ["TOC", "TOCLabel"]:
                pass  # 目次はスキップ
            else:
                self._parse_law_body(child, md_lines)
    
    def _parse_part(self, part: ET.Element, md_lines: List[str], type_name: str, level: int):
        """編・章・節などをパース"""
        title = part.find(f"{part.tag}Title")
        num = part.find(f"{part.tag}Num")
        
        prefix = "#" * level
        
        if num is not None and num.text:
            if title is not None and title.text:
                md_lines.append(f"{prefix} {num.text} {title.text}")
            else:
                md_lines.append(f"{prefix} {num.text}")
        elif title is not None and title.text:
            md_lines.append(f"{prefix} {title.text}")
        
        md_lines.append("")
        self._parse_law_body(part, md_lines)
    
    def _parse_article(self, article: ET.Element, md_lines: List[str]):
        """条をパース"""
        caption = article.find("ArticleCaption")
        title = article.find("ArticleTitle")
        
        header = ""
        if title is not None and title.text:
            header = title.text
        if caption is not None and caption.text:
            header += f" （{caption.text}）"
        
        if header:
            md_lines.append(f"### {header.strip()}")
            md_lines.append("")
        
        for para in article.findall("Paragraph"):
            self._parse_paragraph(para, md_lines)
    
    def _parse_paragraph(self, para: ET.Element, md_lines: List[str]):
        """項をパース"""
        num = para.find("ParagraphNum")
        sentence = para.find("ParagraphSentence")
        
        text_parts = []
        
        if num is not None and num.text:
            text_parts.append(f"**{num.text}**")
        
        if sentence is not None:
            sent_text = self._get_text_content(sentence)
            if sent_text:
                text_parts.append(sent_text)
        
        if text_parts:
            md_lines.append(" ".join(text_parts))
            md_lines.append("")
        
        # 号
        for item in para.findall(".//Item"):
            self._parse_item(item, md_lines, 1)
    
    def _parse_item(self, item: ET.Element, md_lines: List[str], level: int):
        """号をパース"""
        title = item.find("ItemTitle")
        sentence = item.find("ItemSentence")
        
        indent = "  " * level
        
        text = ""
        if title is not None and title.text:
            text = title.text + " "
        if sentence is not None:
            text += self._get_text_content(sentence)
        
        if text.strip():
            md_lines.append(f"{indent}- {text.strip()}")
        
        # サブ号
        for subitem in item.findall("Subitem1"):
            self._parse_item(subitem, md_lines, level + 1)
        for subitem in item.findall("Subitem2"):
            self._parse_item(subitem, md_lines, level + 2)
    
    def _get_text_content(self, element: ET.Element) -> str:
        """要素からテキストを抽出"""
        if element is None:
            return ""
        
        texts = []
        if element.text:
            texts.append(element.text)
        
        for child in element:
            child_text = self._get_text_content(child)
            if child_text:
                texts.append(child_text)
            if child.tail:
                texts.append(child.tail)
        
        return "".join(texts).strip()
    
    def _parse_element_recursive(self, element: ET.Element, md_lines: List[str], depth: int):
        """要素を再帰的にパース（フォールバック）"""
        text = self._get_text_content(element)
        if text and len(text) > 1:
            md_lines.append(text)
            md_lines.append("")
        
        for child in element:
            self._parse_element_recursive(child, md_lines, depth + 1)
    
    def _sanitize_filename(self, name: str) -> str:
        """ファイル名として使用可能な文字列に変換"""
        sanitized = re.sub(r'[<>:"/\\|?*\x00-\x1f]', '_', name)
        sanitized = re.sub(r'[\s　]+', '_', sanitized)
        sanitized = re.sub(r'_+', '_', sanitized)
        return sanitized[:100] if len(sanitized) > 100 else sanitized
    
    def _get_category_dir(self, law_info: Dict) -> str:
        """法令のカテゴリディレクトリを決定"""
        law_name = law_info.get("law_name", law_info.get("name", ""))
        law_num = law_info.get("law_num", law_info.get("law_no", ""))
        
        if "憲法" in law_name:
            return "constitution"
        elif "政令" in law_num or "勅令" in law_num:
            return "cabinet_order"
        elif any(x in law_num for x in ["省令", "府令", "規則"]):
            return "ministry_order"
        else:
            return "constitution"  # デフォルトは法律扱い
    
    def download_law(self, law_id: str, law_info: Dict = None) -> bool:
        """単一の法令をダウンロード"""
        if law_info is None:
            all_laws = self.get_law_list(category=1)
            for law in all_laws:
                if law["law_id"] == law_id:
                    law_info = law
                    break
        
        if law_info is None:
            print(f"❌ 法令情報が見つかりません: {law_id}")
            return False
        
        law_name = law_info.get("law_name", law_info.get("name", "不明"))
        
        # 既にダウンロード済みか確認
        if law_id in self.index["laws"]:
            print(f"⏭️ スキップ（既存）: {law_name}")
            return True
        
        # 法令本文を取得
        xml_content = self.get_law_data(law_id)
        if not xml_content:
            return False
        
        # Markdownに変換
        markdown = self.xml_to_markdown(xml_content, law_info)
        
        # 保存先を決定
        category_dir = self._get_category_dir(law_info)
        filename = f"{self._sanitize_filename(law_name)}.md"
        filepath = self.storage_dir / category_dir / filename
        
        # ファイル保存
        try:
            with open(filepath, 'w', encoding='utf-8') as f:
                f.write(markdown)
            
            # インデックス更新
            self.index["laws"][law_id] = {
                "name": law_name,
                "law_num": law_info.get("law_num", law_info.get("law_no", "")),
                "category": category_dir,
                "filename": filename,
                "downloaded_at": datetime.now().isoformat()
            }
            self._save_index()
            
            return True
            
        except IOError as e:
            print(f"❌ ファイル保存エラー: {e}")
            return False
    
    def download_all(self, category: int = 1, limit: Optional[int] = None, delay: float = 0.5):
        """カテゴリの法令を一括ダウンロード"""
        laws = self.get_law_list(category)
        
        if limit:
            laws = laws[:limit]
        
        total = len(laws)
        success = 0
        failed = 0
        
        print(f"\n📥 {total}件の法令をダウンロードします...\n")
        
        for i, law in enumerate(laws, 1):
            law_name = law["law_name"]
            print(f"[{i}/{total}] {law_name[:40]}...")
            
            if self.download_law(law["law_id"], law):
                success += 1
            else:
                failed += 1
            
            if i < total:
                time.sleep(delay)
        
        print(f"\n✅ ダウンロード完了!")
        print(f"   成功: {success}件")
        print(f"   失敗: {failed}件")
    
    def download_all_by_category(self, category_name: str, delay: float = 0.5):
        """カテゴリ名を指定してダウンロード"""
        category_id = self.CATEGORY_MAP.get(category_name, 1)
        self.download_all(category_id, delay=delay)
    
    def search(self, keyword: str) -> List[Dict]:
        """インデックスからキーワード検索（ダウンロード済みのみ）"""
        results = []
        keyword_lower = keyword.lower()
        
        for law_id, info in self.index["laws"].items():
            if keyword_lower in info["name"].lower():
                results.append({
                    "law_id": law_id,
                    **info
                })
        
        return results
    
    def get_law_filepath(self, law_id: str) -> Optional[Path]:
        """法令IDからファイルパスを取得"""
        if law_id in self.index["laws"]:
            info = self.index["laws"][law_id]
            return self.storage_dir / info["category"] / info["filename"]
        return None
    
    def list_downloaded(self, category: Optional[str] = None) -> List[Dict]:
        """ダウンロード済み法令一覧を取得"""
        results = []
        
        for law_id, info in self.index["laws"].items():
            if category is None or info["category"] == category:
                results.append({
                    "law_id": law_id,
                    **info
                })
        
        return sorted(results, key=lambda x: x["name"])
    
    def refresh_cache(self):
        """法令一覧キャッシュを強制更新"""
        print("🔄 法令一覧を更新中...")
        self.get_law_list(category=1, force_refresh=True)
        print("✅ キャッシュを更新しました")


def main():
    parser = argparse.ArgumentParser(description="e-Gov法令ダウンロードアプリ")
    parser.add_argument("command", choices=["download", "search", "list", "refresh"],
                        help="実行コマンド")
    parser.add_argument("--category", type=int, choices=[1, 2, 3, 4], default=1,
                        help="法令種別 (1:全法令, 2:憲法・法律, 3:政令・勅令, 4:府省令・規則)")
    parser.add_argument("--limit", type=int, help="ダウンロード数の制限")
    parser.add_argument("--keyword", type=str, help="検索キーワード")
    parser.add_argument("--storage", type=str, default="./storage",
                        help="保存先ディレクトリ")
    parser.add_argument("--delay", type=float, default=0.5,
                        help="API呼び出し間隔（秒）")
    
    args = parser.parse_args()
    
    downloader = HoureiDownloader(args.storage)
    
    if args.command == "download":
        downloader.download_all(args.category, args.limit, args.delay)
    
    elif args.command == "search":
        if not args.keyword:
            print("❌ --keyword オプションを指定してください")
            return
        
        results = downloader.search_laws(args.keyword)
        if results:
            print(f"🔍 「{args.keyword}」の検索結果: {len(results)}件\n")
            for r in results[:30]:
                print(f"  - {r['law_name']}")
        else:
            print(f"「{args.keyword}」に一致する法令は見つかりませんでした")
    
    elif args.command == "list":
        results = downloader.list_downloaded()
        print(f"📚 ダウンロード済み法令: {len(results)}件\n")
        for r in results[:50]:
            print(f"  - {r['name']}")
    
    elif args.command == "refresh":
        downloader.refresh_cache()


if __name__ == "__main__":
    main()
