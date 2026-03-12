# 法令・判例ダウンロードスキル

## 概要
e-Gov法令APIと裁判所判例検索システムから法令・判例をダウンロードし、Markdown形式でローカルに保存するスキル。週次自動クロール機能付き。

## 使用場面
1. 法令のキーワード検索とダウンロード
2. 判例のカテゴリ別取得とダウンロード
3. 週1回の判例自動クロール設定
4. ダウンロード済みファイルの検索・参照

## ファイル構成

```
hourei-download-app/
├── hourei_gui.py          # GUI版アプリ（メイン）
├── hourei_downloader.py   # 法令ダウンローダー
├── hanrei_downloader.py   # 判例ダウンローダー（Selenium）
├── hanrei_crawler.py      # 判例自動クロールスクリプト
├── setup_scheduler.py     # スケジューラー設定
├── requirements.txt       # 依存パッケージ
├── start.bat              # Windows起動スクリプト
└── storage/               # 保存先ディレクトリ
    ├── hourei/            # 法令Markdownファイル
    └── hanrei/            # 判例Markdownファイル
        └── logs/          # クロールログ
```

## セットアップ

### 1. 依存パッケージのインストール
```bash
pip install requests beautifulsoup4 customtkinter selenium webdriver-manager
```

### 2. GUIアプリの起動
```bash
python hourei_gui.py
```

### 3. 週次自動クロールの設定
```bash
python setup_scheduler.py
```

## コマンドライン使用法

### 法令ダウンロード
```bash
# キーワード検索
python hourei_downloader.py search --keyword "労働"

# カテゴリ一括ダウンロード
python hourei_downloader.py download --category 2  # 憲法・法律

# キャッシュ更新（法令一覧）
python hourei_downloader.py refresh
```

### 判例ダウンロード
```bash
# 最近の判例を取得
python hanrei_downloader.py recent --category supreme --max 50

# キーワード検索（不安定な場合あり）
python hanrei_downloader.py download --keyword "著作権" --category ip --max 20
```

### 自動クロール
```bash
# 状態確認
python hanrei_crawler.py status

# 通常実行（7日経過後のみ）
python hanrei_crawler.py crawl

# 強制実行
python hanrei_crawler.py force
```

## APIリファレンス

### HoureiDownloader（法令）
```python
from hourei_downloader import HoureiDownloader

dl = HoureiDownloader("./storage/hourei")

# 法令検索（キャッシュ使用で高速）
results = dl.search_laws("労働 基準", max_results=200)

# 法令ダウンロード
dl.download_law(law_id)

# 一括ダウンロード
dl.download_all_by_category("constitution")  # constitution, cabinet_order, ministry_order
```

### HanreiDownloader（判例）
```python
from hanrei_downloader import HanreiDownloader

dl = HanreiDownloader("./storage/hanrei", headless=True)

# 最近の判例を取得
results = dl.fetch_recent_hanrei("supreme", max_count=50)
# カテゴリ: supreme, high, lower, admin, labor, ip

# 判例ダウンロード
for info in results:
    dl.download_hanrei(info)

dl._save_index()
dl._close_driver()
```

### HanreiCrawler（自動クロール）
```python
from hanrei_crawler import HanreiCrawler

crawler = HanreiCrawler("./storage/hanrei")

# 状態確認
status = crawler.get_status()
print(status["last_crawl"])
print(status["total_downloaded"])

# クロール実行
results = crawler.crawl(force=True)
print(results["total_downloaded"])
```

## データ形式

### 法令Markdown
```markdown
# 民法

---
- **法令番号**: 明治二十九年法律第八十九号
- **法令ID**: 129AC0000000089
- **公布日**: 1896年04月27日
- **取得日時**: 2024年12月25日 10:00:00
---

## 第一編 総則
### 第一章 通則

### 第一条 （基本原則）
**１** 私権は、公共の福祉に適合しなければならない。
...
```

### 判例Markdown
```markdown
# 損害賠償請求事件

---
- **事件番号**: 令和5年(オ)第123号
- **裁判年月日**: 令和6年1月15日
- **裁判所**: 最高裁判所第一小法廷
- **参照法条**: 民法709条
- **詳細URL**: https://www.courts.go.jp/...
---

## 判示事項
...

## 裁判要旨
...
```

## 保存先構造
```
storage/
├── hourei/
│   ├── index.json              # ダウンロード済み法令インデックス
│   ├── law_list_cache.json     # 法令一覧キャッシュ（24時間有効）
│   ├── constitution/           # 憲法・法律
│   │   ├── 民法.md
│   │   └── ...
│   ├── cabinet_order/          # 政令・勅令
│   └── ministry_order/         # 府省令・規則
│
└── hanrei/
    ├── hanrei_index.json       # 判例インデックス
    ├── crawler_state.json      # クローラー状態
    ├── 最高裁判例_95265.md
    ├── ...
    └── logs/
        └── crawler_YYYYMMDD.log
```

## 週次クロール設定

### Windows（タスクスケジューラ）
```bash
# 設定スクリプトを実行
python setup_scheduler.py

# 生成されたXMLをインポート
schtasks /create /tn "HanreiCrawler" /xml "hanrei_crawler_task.xml"
```

### Linux/macOS（cron）
```bash
# crontab編集
crontab -e

# 以下を追加（毎週日曜3時）
0 3 * * 0 /path/to/run_crawler.sh
```

## 注意事項

1. **判例検索の制限**: 裁判所サイトはVue.jsで動的に生成されるため、キーワード検索が不安定な場合があります。「最近の判例」からの取得が最も確実です。

2. **APIレート制限**: e-Gov APIは連続リクエストに制限があるため、ダウンロード間に0.5秒の遅延を入れています。

3. **Selenium必須**: 判例ダウンロードにはSelenium + Chrome/Chromiumが必要です。

4. **キャッシュ**: 法令一覧は24時間キャッシュされます。強制更新は `refresh` コマンドで。

## トラブルシューティング

### 法令検索が遅い
→ 初回はAPIから全法令一覧を取得するため時間がかかります（約10秒）。2回目以降はキャッシュを使用し高速です。

### 判例が取得できない
→ `--no-headless --debug` オプションでブラウザを表示し、動作を確認してください。

### クロールが実行されない
→ `python hanrei_crawler.py status` で状態を確認。前回から7日経過していないとスキップされます。
