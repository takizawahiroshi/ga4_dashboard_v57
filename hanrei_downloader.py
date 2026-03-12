#!/usr/bin/env python3
"""
判例ダウンロードアプリ
裁判所の判例検索システムから判例を取得してMarkdown形式で保存
Selenium版（JavaScriptレンダリング対応）
"""

import os
import re
import time
import json
import argparse
from pathlib import Path
from datetime import datetime
from typing import Optional, List, Dict
from urllib.parse import urljoin, quote

# Selenium関連
try:
    from selenium import webdriver
    from selenium.webdriver.common.by import By
    from selenium.webdriver.support.ui import WebDriverWait
    from selenium.webdriver.support import expected_conditions as EC
    from selenium.webdriver.chrome.options import Options
    from selenium.webdriver.chrome.service import Service
    from selenium.common.exceptions import TimeoutException, NoSuchElementException
    from selenium.webdriver.common.keys import Keys
    SELENIUM_AVAILABLE = True
except ImportError:
    SELENIUM_AVAILABLE = False

# BeautifulSoup
try:
    from bs4 import BeautifulSoup
    BS4_AVAILABLE = True
except ImportError:
    BS4_AVAILABLE = False


class HanreiDownloader:
    """裁判所判例検索システムから判例をダウンロード（Selenium版）"""
    
    BASE_URL = "https://www.courts.go.jp"
    
    # 最近の判例URL（新形式）
    RECENT_URLS = {
        "supreme": "https://www.courts.go.jp/hanrei/search2/index.html?courtCaseType=1&filter[recent]=1#searched",
        "lower": "https://www.courts.go.jp/hanrei/search4/index.html?courtCaseType=3&filter[recent]=1#searched",
        "ip": "https://www.courts.go.jp/hanrei/search7/index.html?courtCaseType=6%207&filter[recent]=1&view=main#searched",
        "high": "https://www.courts.go.jp/hanrei/search3/index.html?filter[recent]=1#searched",
        "admin": "https://www.courts.go.jp/hanrei/search5/index.html?filter[recent]=1#searched",
        "labor": "https://www.courts.go.jp/hanrei/search6/index.html?filter[recent]=1#searched",
    }
    
    # 検索ページベースURL
    SEARCH_BASE_URLS = {
        "all": "https://www.courts.go.jp/hanrei/search1/index.html",
        "supreme": "https://www.courts.go.jp/hanrei/search2/index.html",
        "high": "https://www.courts.go.jp/hanrei/search3/index.html",
        "lower": "https://www.courts.go.jp/hanrei/search4/index.html",
        "admin": "https://www.courts.go.jp/hanrei/search5/index.html",
        "labor": "https://www.courts.go.jp/hanrei/search6/index.html",
        "ip": "https://www.courts.go.jp/hanrei/search7/index.html",
    }
    
    def __init__(self, storage_dir: str = "./storage/hanrei", headless: bool = True, debug: bool = False):
        self.storage_dir = Path(storage_dir)
        self.storage_dir.mkdir(parents=True, exist_ok=True)
        
        self.index_file = self.storage_dir / "hanrei_index.json"
        self.index = self._load_index()
        
        self.headless = headless
        self.debug = debug
        self.driver = None
    
    def _load_index(self) -> Dict:
        if self.index_file.exists():
            with open(self.index_file, 'r', encoding='utf-8') as f:
                return json.load(f)
        return {"hanrei": {}, "last_updated": None, "by_law": {}}
    
    def _save_index(self):
        self.index["last_updated"] = datetime.now().isoformat()
        with open(self.index_file, 'w', encoding='utf-8') as f:
            json.dump(self.index, f, ensure_ascii=False, indent=2)
    
    def _init_driver(self):
        if not SELENIUM_AVAILABLE:
            raise RuntimeError("Seleniumがインストールされていません。\npip install selenium webdriver-manager")
        
        if self.driver is not None:
            return
        
        options = Options()
        if self.headless:
            options.add_argument('--headless=new')
        options.add_argument('--no-sandbox')
        options.add_argument('--disable-dev-shm-usage')
        options.add_argument('--disable-gpu')
        options.add_argument('--window-size=1920,1080')
        options.add_argument('--lang=ja-JP')
        options.add_argument('user-agent=Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36')
        
        try:
            from webdriver_manager.chrome import ChromeDriverManager
            service = Service(ChromeDriverManager().install())
            self.driver = webdriver.Chrome(service=service, options=options)
        except ImportError:
            self.driver = webdriver.Chrome(options=options)
        
        self.driver.implicitly_wait(10)
    
    def _close_driver(self):
        if self.driver:
            self.driver.quit()
            self.driver = None
    
    def _debug_print(self, msg):
        if self.debug:
            print(f"  [DEBUG] {msg}")
    
    def _save_debug_html(self, filename="debug_page.html"):
        if self.debug and self.driver:
            filepath = self.storage_dir / filename
            with open(filepath, 'w', encoding='utf-8') as f:
                f.write(self.driver.page_source)
            print(f"  [DEBUG] HTML saved to {filepath}")
    
    def fetch_recent_hanrei(self, category: str = "supreme", max_count: int = 50) -> List[Dict]:
        """最近の判例一覧を取得"""
        self._init_driver()
        results = []
        
        url = self.RECENT_URLS.get(category, self.RECENT_URLS["supreme"])
        print(f"🔍 最近の判例を取得中: {category}")
        print(f"   URL: {url}")
        
        try:
            self.driver.get(url)
            print("   ページ読み込み中...")
            time.sleep(8)
            
            # スクロールしてコンテンツを読み込ませる
            self.driver.execute_script("window.scrollTo(0, document.body.scrollHeight);")
            time.sleep(2)
            self.driver.execute_script("window.scrollTo(0, 0);")
            time.sleep(2)
            
            self._save_debug_html("recent_page.html")
            self._debug_print(f"Page title: {self.driver.title}")
            
            results = self._parse_search_results(category=category)
            
            if len(results) > max_count:
                results = results[:max_count]
            
            print(f"✅ {len(results)}件の判例が見つかりました")
            
        except Exception as e:
            print(f"❌ エラー: {e}")
            import traceback
            traceback.print_exc()
        
        return results
    
    def search_hanrei(self, keyword: str, category: str = "all", max_count: int = 50) -> List[Dict]:
        """キーワードで判例を検索（JavaScript直接操作方式）"""
        self._init_driver()
        results = []
        
        base_url = self.SEARCH_BASE_URLS.get(category, self.SEARCH_BASE_URLS["all"])
        print(f"🔍 判例を検索中: {keyword}")
        print(f"   URL: {base_url}")
        
        try:
            self.driver.get(base_url)
            print("   ページ読み込み中...")
            time.sleep(5)
            
            # ページ上部にスクロール
            self.driver.execute_script("window.scrollTo(0, 0);")
            time.sleep(1)
            
            # JavaScriptで直接入力フィールドに値を設定
            js_set_value = f"""
            var input = document.querySelector('input[name="query1"]');
            if (input) {{
                input.value = '{keyword}';
                input.dispatchEvent(new Event('input', {{ bubbles: true }}));
                input.dispatchEvent(new Event('change', {{ bubbles: true }}));
                return true;
            }}
            return false;
            """
            
            result = self.driver.execute_script(js_set_value)
            if result:
                print(f"   検索欄にキーワードを入力: {keyword}")
                self._debug_print("Successfully set keyword via JavaScript")
            else:
                print("  ⚠️ 検索欄が見つかりませんでした")
                self._save_debug_html("search_page_no_input.html")
                return results
            
            time.sleep(1)
            
            # JavaScriptでフォームを送信
            js_submit = """
            var form = document.querySelector('form');
            if (form) {
                form.submit();
                return true;
            }
            var btn = document.querySelector('button.btn-primary[type="submit"]');
            if (btn) {
                btn.click();
                return true;
            }
            return false;
            """
            
            submit_result = self.driver.execute_script(js_submit)
            if submit_result:
                print("   検索を実行中...")
            else:
                # フォーム送信できない場合、Enterキーを試す
                search_input = self.driver.find_element(By.NAME, "query1")
                search_input.send_keys(Keys.RETURN)
                print("   Enterキーで検索...")
            
            print("   検索結果を待機中...")
            time.sleep(10)
            
            self._save_debug_html("search_result.html")
            results = self._parse_search_results(category=category)
            
            if len(results) > max_count:
                results = results[:max_count]
            
            print(f"✅ {len(results)}件の判例が見つかりました")
            
        except Exception as e:
            print(f"❌ エラー: {e}")
            import traceback
            traceback.print_exc()
        
        return results
    
    def _parse_search_results(self, category: str = "") -> List[Dict]:
        """検索結果ページを解析（詳細情報付き）"""
        results = []
        
        page_source = self.driver.page_source
        self._debug_print("Parsing search results...")
        
        # カテゴリから裁判所名を推測
        category_court_map = {
            "supreme": "最高裁判所",
            "high": "高等裁判所",
            "lower": "下級裁判所",
            "ip": "知的財産高等裁判所",
            "labor": "労働事件",
            "admin": "行政事件",
        }
        expected_court = category_court_map.get(category, "")
        
        if BS4_AVAILABLE:
            soup = BeautifulSoup(page_source, 'html.parser')
            
            # 検索結果のコンテナを探す（複数のパターンに対応）
            result_containers = soup.select('.search-result, .hanrei-list, .result-list, table tbody, [class*="result"]')
            self._debug_print(f"Result containers found: {len(result_containers)}")
            
            # 全体からdetailリンクを探す
            all_detail_links = soup.select('a[href*="detail"]')
            self._debug_print(f"Detail links found: {len(all_detail_links)}")
            
            for link in all_detail_links:
                href = link.get('href', '')
                if not href or 'detail' not in href:
                    continue
                
                # IDを抽出
                id_match = re.search(r'/(\d+)/', href)
                if not id_match:
                    id_match = re.search(r'id=(\d+)', href)
                if not id_match:
                    continue
                
                hanrei_id = id_match.group(1)
                full_url = urljoin(self.BASE_URL, href)
                
                # 親要素から情報を取得
                parent = link.find_parent('tr') or link.find_parent('div', class_=True) or link.find_parent('li')
                if not parent:
                    parent = link.parent
                
                case_info = {
                    'id': hanrei_id,
                    'detail_url': full_url,
                    'case_name': '',      # 事件名（損害賠償請求事件など）
                    'case_number': '',    # 事件番号（令和X年(あ)第XXX号）
                    'court_name': '',     # 裁判所名
                    'trial_date': '',     # 裁判年月日
                    'category': category, # カテゴリ
                }
                
                # 親要素全体のテキストを取得
                parent_text = parent.get_text(' ', strip=True) if parent else ''
                link_text = link.get_text(strip=True)
                
                # テーブルのセルから情報を抽出
                cells = parent.select('td') if parent else []
                all_text = []
                
                for cell in cells:
                    cell_text = cell.get_text(strip=True)
                    if cell_text:
                        all_text.append(cell_text)
                    
                    # 事件番号パターン（令和X年(X)第XXX号、平成X年(X)第XXX号など）
                    case_num_patterns = [
                        r'(令和|平成|昭和)\d+年[（(][^)）]+[)）]第?\d+号?',
                        r'[（(][^)）]+[)）]第?\d+号',
                    ]
                    for pattern in case_num_patterns:
                        case_num_match = re.search(pattern, cell_text)
                        if case_num_match and not case_info['case_number']:
                            case_info['case_number'] = case_num_match.group(0)
                            break
                    
                    # 日付パターン（令和X年X月X日）
                    date_match = re.search(r'(令和|平成|昭和)\d+年\d+月\d+日', cell_text)
                    if date_match and not case_info['trial_date']:
                        case_info['trial_date'] = date_match.group(0)
                    
                    # 裁判所名（より詳細なパターン）
                    court_patterns = [
                        r'(最高裁判所[第一二三小法廷]*)',
                        r'(知的財産高等裁判所)',
                        r'([^\s]+高等裁判所)',
                        r'([^\s]+地方裁判所)',
                        r'([^\s]+家庭裁判所)',
                        r'([^\s]+簡易裁判所)',
                        r'(最高裁|高裁|地裁|家裁|簡裁)',
                    ]
                    for pattern in court_patterns:
                        court_match = re.search(pattern, cell_text)
                        if court_match and not case_info['court_name']:
                            case_info['court_name'] = court_match.group(1)
                            break
                    
                    # 事件名パターン（〜事件、〜請求、〜申立て）
                    case_name_patterns = [
                        r'([^\s]{2,}(事件|請求|申立|取消|無効|確認|訴訟))',
                        r'(損害賠償[^\s]*)',
                        r'(不当利得[^\s]*)',
                        r'(著作権[^\s]*)',
                        r'(特許権[^\s]*)',
                        r'(商標権[^\s]*)',
                    ]
                    for pattern in case_name_patterns:
                        name_match = re.search(pattern, cell_text)
                        if name_match and not case_info['case_name']:
                            case_info['case_name'] = name_match.group(1)
                            break
                
                # リンクテキストから事件名を取得（優先）
                if link_text and len(link_text) > 5:
                    # リンクテキストが事件名っぽければ使用
                    if any(kw in link_text for kw in ['事件', '請求', '申立', '判例', '裁判']):
                        case_info['case_name'] = link_text[:60]
                    elif not case_info['case_name']:
                        case_info['case_name'] = link_text[:60]
                
                # 事件名がまだない場合、親テキストから抽出を試みる
                if not case_info['case_name'] and parent_text:
                    # 不要部分を除去して事件名を抽出
                    name_text = parent_text
                    for remove in [case_info['case_number'], case_info['trial_date'], 
                                   case_info['court_name'], 'PDF', '詳細', '全文', hanrei_id]:
                        if remove:
                            name_text = name_text.replace(remove, '')
                    name_text = re.sub(r'\s+', ' ', name_text).strip()
                    if name_text and len(name_text) > 3:
                        case_info['case_name'] = name_text[:60]
                
                # 裁判所名がない場合、カテゴリから推測
                if not case_info['court_name'] and expected_court:
                    case_info['court_name'] = expected_court
                
                # 事件名のフォールバック
                if not case_info['case_name']:
                    case_info['case_name'] = f"判例 ID:{hanrei_id}"
                
                # 表示用の名前を作成（より見やすく）
                display_parts = []
                if case_info['trial_date']:
                    display_parts.append(case_info['trial_date'])
                if case_info['court_name']:
                    display_parts.append(case_info['court_name'])
                if case_info['case_number']:
                    display_parts.append(case_info['case_number'])
                
                if display_parts:
                    case_info['display_name'] = ' / '.join(display_parts)
                else:
                    case_info['display_name'] = f"ID:{hanrei_id}"
                
                self._debug_print(f"  Found: {case_info['case_name']} ({case_info['display_name']}) -> {hanrei_id}")
                results.append(case_info)
        
        # 重複除去
        seen = set()
        unique = []
        for r in results:
            if r['id'] not in seen:
                seen.add(r['id'])
                unique.append(r)
        
        self._debug_print(f"Unique results: {len(unique)}")
        return unique
    
    def get_hanrei_detail(self, hanrei_id: str, detail_url: str = None) -> Optional[Dict]:
        """判例の詳細情報を取得"""
        if not detail_url:
            detail_url = f"{self.BASE_URL}/hanrei/search2/detail2/{hanrei_id}/index.html"
        
        self._init_driver()
        detail = {'id': hanrei_id, 'url': detail_url}
        
        try:
            self._debug_print(f"Fetching detail: {detail_url}")
            self.driver.get(detail_url)
            time.sleep(5)
            
            page_source = self.driver.page_source
            
            if BS4_AVAILABLE:
                soup = BeautifulSoup(page_source, 'html.parser')
                
                # テーブルから情報を抽出
                for table in soup.select('table'):
                    for row in table.select('tr'):
                        cells = row.select('th, td')
                        if len(cells) >= 2:
                            key = cells[0].get_text(strip=True)
                            val = cells[1].get_text(strip=True)
                            
                            if '事件番号' in key:
                                detail['case_number'] = val
                            elif '事件名' in key:
                                detail['case_name'] = val
                            elif '裁判年月日' in key:
                                detail['trial_date'] = val
                            elif '裁判所' in key or '法廷' in key:
                                detail['court_name'] = detail.get('court_name', '') + ' ' + val
                            elif '判示事項' in key:
                                detail['summary'] = val
                            elif '裁判要旨' in key:
                                detail['gist'] = val
                            elif '参照法条' in key:
                                detail['ref_laws'] = val
                
                # 定義リストからも情報を抽出
                for dl in soup.select('dl'):
                    dts = dl.select('dt')
                    dds = dl.select('dd')
                    for dt, dd in zip(dts, dds):
                        key = dt.get_text(strip=True)
                        val = dd.get_text(strip=True)
                        if '事件番号' in key and 'case_number' not in detail:
                            detail['case_number'] = val
                        elif '事件名' in key and 'case_name' not in detail:
                            detail['case_name'] = val
                        elif '裁判年月日' in key and 'trial_date' not in detail:
                            detail['trial_date'] = val
                
                pdf_link = soup.select_one('a[href*=".pdf"]')
                if pdf_link:
                    detail['pdf_url'] = urljoin(self.BASE_URL, pdf_link.get('href', ''))
            
        except Exception as e:
            self._debug_print(f"Detail fetch error: {e}")
        
        return detail if detail.get('case_name') or detail.get('case_number') else None
    
    def hanrei_to_markdown(self, hanrei: Dict) -> str:
        """判例情報をMarkdown形式に変換"""
        md = []
        md.append(f"# {hanrei.get('case_name', '不明')}")
        md.append("")
        md.append("---")
        
        for key, label in [('case_number', '事件番号'), ('trial_date', '裁判年月日'),
                          ('court_name', '裁判所'), ('ref_laws', '参照法条'),
                          ('url', '詳細URL'), ('pdf_url', '判決文PDF')]:
            if hanrei.get(key):
                val = hanrei[key].strip() if isinstance(hanrei[key], str) else hanrei[key]
                md.append(f"- **{label}**: {val}")
        
        md.append(f"- **取得日時**: {datetime.now().strftime('%Y年%m月%d日 %H:%M:%S')}")
        md.append("---")
        md.append("")
        
        if hanrei.get('summary'):
            md.append("## 判示事項\n")
            md.append(hanrei['summary'])
            md.append("")
        
        if hanrei.get('gist'):
            md.append("## 裁判要旨\n")
            md.append(hanrei['gist'])
            md.append("")
        
        return "\n".join(md)
    
    def _sanitize_filename(self, name: str) -> str:
        """ファイル名として使用可能な文字列に変換"""
        sanitized = re.sub(r'[<>:"/\\|?*\x00-\x1f]', '_', name)
        sanitized = re.sub(r'_+', '_', sanitized).strip('_')
        return sanitized[:80] if len(sanitized) > 80 else sanitized
    
    def download_hanrei(self, hanrei_info: Dict) -> bool:
        """判例をダウンロードしてMarkdownで保存"""
        hanrei_id = hanrei_info.get('id')
        if not hanrei_id:
            return False
        
        if hanrei_id in self.index.get("hanrei", {}):
            print(f"  ⏭️ スキップ（既存）")
            return True
        
        detail = self.get_hanrei_detail(hanrei_id, hanrei_info.get('detail_url'))
        if not detail:
            detail = hanrei_info.copy()
        else:
            for k, v in hanrei_info.items():
                if k not in detail or not detail[k]:
                    detail[k] = v
        
        case_name = detail.get('case_name', f'判例_{hanrei_id}')
        filename = f"{self._sanitize_filename(case_name)}_{hanrei_id}.md"
        filepath = self.storage_dir / filename
        
        try:
            with open(filepath, 'w', encoding='utf-8') as f:
                f.write(self.hanrei_to_markdown(detail))
            
            self.index["hanrei"][hanrei_id] = {
                "case_name": detail.get('case_name'),
                "case_number": detail.get('case_number'),
                "trial_date": detail.get('trial_date'),
                "court_name": detail.get('court_name'),
                "ref_laws": detail.get('ref_laws'),
                "filename": filename,
                "downloaded_at": datetime.now().isoformat(),
            }
            
            if detail.get('ref_laws'):
                for law in re.findall(r'[^\s、,]+法', detail['ref_laws']):
                    if law not in self.index["by_law"]:
                        self.index["by_law"][law] = []
                    if hanrei_id not in self.index["by_law"][law]:
                        self.index["by_law"][law].append(hanrei_id)
            
            print(f"  ✅ 保存完了")
            return True
        except IOError as e:
            print(f"❌ ファイル保存エラー: {e}")
            return False
    
    def download_recent(self, category: str = "supreme", max_count: int = 50, delay: float = 2.0):
        """最近の判例をダウンロード"""
        print(f"🚀 最近の判例ダウンロードを開始: {category}")
        
        try:
            results = self.fetch_recent_hanrei(category, max_count)
            
            if not results:
                print("❌ 判例が見つかりませんでした")
                print("   デバッグモードで再実行してHTMLを確認してください:")
                print(f"   python hanrei_downloader.py recent --category {category} --debug")
                return
            
            total = len(results)
            success = failed = 0
            
            print(f"📦 {total}件の判例をダウンロードします...")
            
            for i, info in enumerate(results, 1):
                print(f"[{i}/{total}] {info.get('case_name', '不明')[:40]}...")
                
                if self.download_hanrei(info):
                    success += 1
                else:
                    failed += 1
                
                if i < total:
                    time.sleep(delay)
                if i % 10 == 0:
                    self._save_index()
            
            self._save_index()
            print(f"\n✅ 完了! 成功: {success}件, 失敗: {failed}件")
            print(f"   保存先: {self.storage_dir}")
            
        finally:
            self._close_driver()
    
    def download_by_keyword(self, keyword: str, category: str = "all", 
                           max_count: int = 50, delay: float = 2.0):
        """キーワードで検索してダウンロード"""
        print(f"🚀 判例ダウンロード開始: 「{keyword}」")
        
        try:
            results = self.search_hanrei(keyword, category, max_count)
            
            if not results:
                print("❌ 判例が見つかりませんでした")
                print("   ヒント: 「最近の判例」からダウンロードしてみてください:")
                print(f"   python hanrei_downloader.py recent --category {category} --max {max_count}")
                return
            
            total = len(results)
            success = failed = 0
            
            print(f"📦 {total}件の判例をダウンロードします...")
            
            for i, info in enumerate(results, 1):
                print(f"[{i}/{total}] {info.get('case_name', '不明')[:40]}...")
                
                if self.download_hanrei(info):
                    success += 1
                else:
                    failed += 1
                
                if i < total:
                    time.sleep(delay)
                if i % 10 == 0:
                    self._save_index()
            
            self._save_index()
            print(f"\n✅ 完了! 成功: {success}件, 失敗: {failed}件")
            
        finally:
            self._close_driver()
    
    def search_downloaded(self, keyword: str) -> List[Dict]:
        """ダウンロード済み判例を検索"""
        results = []
        for hid, info in self.index.get("hanrei", {}).items():
            text = f"{info.get('case_name', '')} {info.get('case_number', '')} {info.get('ref_laws', '')}"
            if keyword.lower() in text.lower():
                r = info.copy()
                r['id'] = hid
                results.append(r)
        return results
    
    def search_by_law(self, law_name: str) -> List[Dict]:
        """法令名で関連判例を検索"""
        results = []
        for law, ids in self.index.get("by_law", {}).items():
            if law_name in law:
                for hid in ids:
                    if hid in self.index["hanrei"]:
                        r = self.index["hanrei"][hid].copy()
                        r['id'] = hid
                        r['matched_law'] = law
                        results.append(r)
        return results
    
    def list_downloaded(self) -> List[Dict]:
        """ダウンロード済み判例一覧を取得"""
        results = []
        for hid, info in self.index.get("hanrei", {}).items():
            r = info.copy()
            r['id'] = hid
            results.append(r)
        return sorted(results, key=lambda x: x.get('trial_date', ''), reverse=True)


def main():
    parser = argparse.ArgumentParser(description="裁判所判例ダウンロード（Selenium版）")
    parser.add_argument("command", choices=["download", "recent", "search", "list", "by-law"])
    parser.add_argument("--keyword", type=str, default="")
    parser.add_argument("--law", type=str)
    parser.add_argument("--category", type=str, default="supreme",
                        choices=["all", "supreme", "high", "lower", "admin", "labor", "ip"])
    parser.add_argument("--storage", type=str, default="./storage/hanrei")
    parser.add_argument("--delay", type=float, default=2.0)
    parser.add_argument("--max", type=int, default=50)
    parser.add_argument("--no-headless", action="store_true", help="ブラウザを表示")
    parser.add_argument("--debug", action="store_true", help="デバッグモード")
    
    args = parser.parse_args()
    
    if not SELENIUM_AVAILABLE:
        print("❌ Seleniumが必要です")
        print("  pip install selenium webdriver-manager beautifulsoup4")
        return
    
    dl = HanreiDownloader(args.storage, headless=not args.no_headless, debug=args.debug)
    
    if args.command == "recent":
        dl.download_recent(args.category, args.max, args.delay)
    elif args.command == "download":
        if not args.keyword:
            print("❌ --keyword を指定してください")
            return
        dl.download_by_keyword(args.keyword, args.category, args.max, args.delay)
    elif args.command == "search":
        if not args.keyword:
            print("❌ --keyword を指定してください")
            return
        results = dl.search_downloaded(args.keyword)
        if results:
            print(f"🔍 「{args.keyword}」の検索結果: {len(results)}件\n")
            for r in results[:20]:
                print(f"  - {r.get('case_name', '不明')}")
        else:
            print(f"「{args.keyword}」に一致する判例は見つかりませんでした")
    elif args.command == "by-law":
        if not args.law:
            print("❌ --law を指定してください")
            return
        results = dl.search_by_law(args.law)
        if results:
            print(f"🔍 「{args.law}」に関連する判例: {len(results)}件\n")
            for r in results[:20]:
                print(f"  - {r.get('case_name', '不明')}")
        else:
            print(f"「{args.law}」に関連する判例は見つかりませんでした")
    elif args.command == "list":
        results = dl.list_downloaded()
        print(f"📚 ダウンロード済み判例: {len(results)}件\n")
        for r in results[:50]:
            print(f"  - {r.get('case_name', '不明')}")


if __name__ == "__main__":
    main()
