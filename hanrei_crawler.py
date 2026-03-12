#!/usr/bin/env python3
"""
判例自動クロールスクリプト
週1回バックグラウンドで最新判例を自動取得
"""

import os
import sys
import json
import logging
from pathlib import Path
from datetime import datetime, timedelta
from typing import Optional
import argparse

# ログ設定
def setup_logging(log_dir: Path):
    log_dir.mkdir(parents=True, exist_ok=True)
    log_file = log_dir / f"crawler_{datetime.now().strftime('%Y%m%d')}.log"
    
    logging.basicConfig(
        level=logging.INFO,
        format='%(asctime)s [%(levelname)s] %(message)s',
        handlers=[
            logging.FileHandler(log_file, encoding='utf-8'),
            logging.StreamHandler()
        ]
    )
    return logging.getLogger(__name__)


class HanreiCrawler:
    """判例自動クロール"""
    
    # クロール対象カテゴリ
    CATEGORIES = {
        "supreme": ("最高裁判所", 30),    # カテゴリ名, 取得件数
        "high": ("高等裁判所", 30),
        "lower": ("下級裁判所", 20),
        "ip": ("知的財産", 30),
        "labor": ("労働事件", 20),
        "admin": ("行政事件", 20),
    }
    
    def __init__(self, storage_dir: str = "./storage/hanrei"):
        self.storage_dir = Path(storage_dir)
        self.storage_dir.mkdir(parents=True, exist_ok=True)
        
        self.log_dir = self.storage_dir / "logs"
        self.logger = setup_logging(self.log_dir)
        
        self.state_file = self.storage_dir / "crawler_state.json"
        self.state = self._load_state()
        
        self.downloader = None
    
    def _load_state(self) -> dict:
        """クローラーの状態を読み込み"""
        if self.state_file.exists():
            try:
                with open(self.state_file, 'r', encoding='utf-8') as f:
                    return json.load(f)
            except:
                pass
        return {
            "last_crawl": None,
            "crawl_history": [],
            "total_downloaded": 0
        }
    
    def _save_state(self):
        """クローラーの状態を保存"""
        with open(self.state_file, 'w', encoding='utf-8') as f:
            json.dump(self.state, f, ensure_ascii=False, indent=2)
    
    def _get_downloader(self):
        """判例ダウンローダーを取得"""
        if self.downloader is None:
            try:
                from hanrei_downloader import HanreiDownloader
                self.downloader = HanreiDownloader(
                    str(self.storage_dir), 
                    headless=True, 
                    debug=False
                )
            except ImportError as e:
                self.logger.error(f"判例ダウンローダーのインポートに失敗: {e}")
                raise
        return self.downloader
    
    def should_crawl(self, force: bool = False) -> bool:
        """クロールすべきかどうかを判定"""
        if force:
            return True
        
        last_crawl = self.state.get("last_crawl")
        if not last_crawl:
            return True
        
        try:
            last_dt = datetime.fromisoformat(last_crawl)
            # 7日以上経過していればクロール
            if datetime.now() - last_dt > timedelta(days=7):
                return True
        except:
            return True
        
        return False
    
    def crawl(self, categories: Optional[list] = None, force: bool = False) -> dict:
        """判例をクロール"""
        if not self.should_crawl(force):
            self.logger.info("前回のクロールから7日経過していません。スキップします。")
            self.logger.info(f"前回のクロール: {self.state.get('last_crawl')}")
            return {"status": "skipped", "reason": "not_due"}
        
        self.logger.info("=" * 60)
        self.logger.info("判例クロール開始")
        self.logger.info("=" * 60)
        
        start_time = datetime.now()
        results = {
            "status": "success",
            "start_time": start_time.isoformat(),
            "categories": {},
            "total_found": 0,
            "total_downloaded": 0,
            "errors": []
        }
        
        # クロール対象カテゴリ
        target_categories = categories if categories else list(self.CATEGORIES.keys())
        
        dl = self._get_downloader()
        
        for cat_key in target_categories:
            if cat_key not in self.CATEGORIES:
                continue
            
            cat_name, max_count = self.CATEGORIES[cat_key]
            self.logger.info(f"\n📂 {cat_name}の判例を取得中...")
            
            try:
                # 判例一覧を取得
                hanrei_list = dl.fetch_recent_hanrei(cat_key, max_count)
                found = len(hanrei_list)
                self.logger.info(f"  {found}件の判例が見つかりました")
                
                downloaded = 0
                for info in hanrei_list:
                    try:
                        if dl.download_hanrei(info):
                            downloaded += 1
                    except Exception as e:
                        self.logger.warning(f"  ダウンロード失敗: {e}")
                
                results["categories"][cat_key] = {
                    "name": cat_name,
                    "found": found,
                    "downloaded": downloaded
                }
                results["total_found"] += found
                results["total_downloaded"] += downloaded
                
                self.logger.info(f"  ✅ {downloaded}件をダウンロード完了")
                
            except Exception as e:
                self.logger.error(f"  ❌ {cat_name}のクロールに失敗: {e}")
                results["errors"].append({
                    "category": cat_key,
                    "error": str(e)
                })
        
        # インデックス保存
        try:
            dl._save_index()
        except:
            pass
        
        # ドライバーをクローズ
        try:
            dl._close_driver()
        except:
            pass
        
        # 結果を記録
        end_time = datetime.now()
        results["end_time"] = end_time.isoformat()
        results["duration_seconds"] = (end_time - start_time).total_seconds()
        
        # 状態を更新
        self.state["last_crawl"] = start_time.isoformat()
        self.state["total_downloaded"] = self.state.get("total_downloaded", 0) + results["total_downloaded"]
        
        # 履歴に追加（最新10件を保持）
        history_entry = {
            "date": start_time.isoformat(),
            "found": results["total_found"],
            "downloaded": results["total_downloaded"]
        }
        self.state["crawl_history"] = [history_entry] + self.state.get("crawl_history", [])[:9]
        
        self._save_state()
        
        self.logger.info("\n" + "=" * 60)
        self.logger.info("クロール完了")
        self.logger.info(f"  発見: {results['total_found']}件")
        self.logger.info(f"  ダウンロード: {results['total_downloaded']}件")
        self.logger.info(f"  所要時間: {results['duration_seconds']:.1f}秒")
        self.logger.info("=" * 60)
        
        return results
    
    def get_status(self) -> dict:
        """クローラーの状態を取得"""
        return {
            "last_crawl": self.state.get("last_crawl"),
            "total_downloaded": self.state.get("total_downloaded", 0),
            "recent_history": self.state.get("crawl_history", [])[:5],
            "next_crawl_due": self._get_next_crawl_due()
        }
    
    def _get_next_crawl_due(self) -> Optional[str]:
        """次回クロール予定日を取得"""
        last_crawl = self.state.get("last_crawl")
        if not last_crawl:
            return "未設定（今すぐ実行可能）"
        
        try:
            last_dt = datetime.fromisoformat(last_crawl)
            next_dt = last_dt + timedelta(days=7)
            return next_dt.strftime("%Y年%m月%d日")
        except:
            return "不明"


def main():
    parser = argparse.ArgumentParser(description="判例自動クロール")
    parser.add_argument("command", choices=["crawl", "status", "force"],
                        help="実行コマンド (crawl:通常実行, force:強制実行, status:状態確認)")
    parser.add_argument("--storage", type=str, default="./storage/hanrei",
                        help="保存先ディレクトリ")
    parser.add_argument("--categories", type=str, nargs="+",
                        choices=["supreme", "high", "lower", "ip", "labor", "admin"],
                        help="クロール対象カテゴリ（指定しない場合は全カテゴリ）")
    
    args = parser.parse_args()
    
    crawler = HanreiCrawler(args.storage)
    
    if args.command == "status":
        status = crawler.get_status()
        print("\n📊 クローラー状態")
        print("=" * 50)
        print(f"前回のクロール: {status['last_crawl'] or '未実行'}")
        print(f"累計ダウンロード: {status['total_downloaded']}件")
        print(f"次回クロール予定: {status['next_crawl_due']}")
        
        if status['recent_history']:
            print("\n📜 最近のクロール履歴:")
            for h in status['recent_history']:
                print(f"  - {h['date'][:10]}: 発見{h['found']}件, DL{h['downloaded']}件")
    
    elif args.command == "crawl":
        crawler.crawl(categories=args.categories, force=False)
    
    elif args.command == "force":
        crawler.crawl(categories=args.categories, force=True)


if __name__ == "__main__":
    main()
