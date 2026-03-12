# GA4 Analytics Dashboard - ファネル分析

GA4データを可視化し、ファネル分析とコンバージョン最適化を実現する高機能ダッシュボードです。

## ✨ 主な機能

### 📊 6つの分析ページ

1. **ファネル探索** - ユーザーゴール達成までの行動追跡と離脱ポイント特定
2. **ページビュー分析** - 特定URLのパフォーマンス詳細分析
3. **ピボットテーブル** - 多次元クロス集計分析（準備中）
4. **チャネル別分析** - トラフィックソース別のパフォーマンス比較
5. **デバイス・環境分析** - デバイス/ブラウザ/OS別の最適化ポイント発見
6. **統合レポート** - 全分析結果の統合表示

### 🔧 豊富な機能

- ✅ プロパティ切り替え（最大20件の履歴管理）
- ✅ 日付範囲選択（30日/60日/90日/カスタム期間）
- ✅ ファネルプリセット管理（保存・読み込み）
- ✅ データから読み取れる示唆の自動生成
- ✅ エクスポート機能（CSV、PPT、PNG）
- ✅ レスポンシブデザイン（モバイル対応）
- ✅ デモデータ自動フォールバック

## 🚀 セットアップ

### 1. 依存関係のインストール

```bash
npm install
```

### 2. 環境変数の設定

`.env`ファイルを編集して、自社のGA4プロパティIDを設定してください：

```env
# GA4設定（必須）
GA4_PROPERTY_ID=485645016
GOOGLE_APPLICATION_CREDENTIALS=./service-account.json

# BigQuery設定
BQ_PROJECT_ID=fluid-firefly-471605-n3
BQ_DATASET_ID=analytics_485645016
```

### 3. サービスアカウントの配置

Google CloudのサービスアカウントJSONファイルを`service-account.json`としてプロジェクトルートに配置してください。

#### サービスアカウントの作成方法

1. [Google Cloud Console](https://console.cloud.google.com/)にアクセス
2. プロジェクトを選択または作成
3. 「IAM と管理」→「サービスアカウント」→「サービスアカウントを作成」
4. 名前を入力して作成
5. 「キー」タブ→「キーを追加」→「JSON」を選択してダウンロード
6. ダウンロードしたJSONファイルを`service-account.json`としてプロジェクトルートに配置

### 4. GA4のアクセス権限設定

1. [Google Analytics](https://analytics.google.com/)にアクセス
2. 「管理」→「プロパティのアクセス管理」
3. サービスアカウントのメールアドレス（`xxx@xxx.iam.gserviceaccount.com`）を追加
4. 「閲覧者」権限を付与

### 5. アプリケーションの起動

#### 開発モード

```bash
npm run dev
```

http://localhost:3000 でアクセスできます。

#### 本番ビルド

```bash
npm run build
npm start
```

## 📁 プロジェクト構造

```
ga4-funnel-dashboard/
├── app/                    # Next.js App Router
│   ├── api/                # APIルート
│   │   ├── ga4/            # GA4データ取得API
│   │   ├── property/       # プロパティ管理API
│   │   └── presets/        # プリセット管理API
│   ├── funnel/             # ファネル探索ページ
│   ├── pageview/           # ページビュー分析ページ
│   ├── pivot/              # ピボットテーブルページ
│   ├── channel/            # チャネル別分析ページ
│   ├── environment/        # デバイス・環境分析ページ
│   ├── report/             # 統合レポートページ
│   ├── layout.tsx          # ルートレイアウト
│   └── globals.css         # グローバルスタイル
├── components/             # Reactコンポーネント
│   ├── charts/             # チャート系コンポーネント
│   ├── funnel/             # ファネル関連コンポーネント
│   ├── Navigation.tsx      # ナビゲーション
│   ├── DateRangeSelector.tsx
│   ├── PropertySwitcher.tsx
│   ├── KPICard.tsx
│   ├── InsightsCard.tsx
│   └── ExportButtons.tsx
├── lib/                    # ユーティリティ
│   ├── types.ts            # 型定義
│   ├── ga4.ts              # GA4データ取得
│   ├── insights-generator.ts # 示唆生成
│   ├── preset-manager.ts   # プリセット管理
│   ├── property-manager.ts # プロパティ管理
│   └── export.ts           # エクスポート機能
├── .env                    # 環境変数
├── service-account.json    # Google Cloud認証キー
├── package.json
└── README.md
```

## 📊 使い方

### ファネル探索

1. 「ファネル探索」タブをクリック
2. プリセットから既存のファネルを選択、または新規作成
3. ステップを追加・編集・削除
4. 日付範囲を選択してデータを表示
5. 示唆を確認し、改善点を特定
6. CSV/PPT/PNGでエクスポート

### プロパティ切り替え

1. 画面右上のプロパティボタンをクリック
2. 新しいプロパティIDと名前を入力して追加
3. 履歴から選択して切り替え

### データエクスポート

- **CSV**: データテーブルと示唆を含む
- **PPT**: スライド形式のレポート（グラフ付き）
- **PNG**: チャート画像

## 🔍 技術スタック

- **フレームワーク**: Next.js 14 (App Router)
- **言語**: TypeScript
- **スタイリング**: Tailwind CSS
- **グラフ**: Recharts
- **データソース**: Google Analytics 4 API
- **エクスポート**: PptxGenJS, file-saver

## 🐛 トラブルシューティング

### 認証エラーが発生する場合

1. `service-account.json`が正しく配置されているか確認
2. GA4でサービスアカウントに「閲覧者」権限が付与されているか確認
3. `.env`ファイルの`GA4_PROPERTY_ID`が正しいか確認

### デモデータが表示される場合

GA4への接続に失敗すると、自動的にデモデータが表示されます。これは正常な動作です。

### ビルドエラーが発生する場合

```bash
# node_modulesを削除して再インストール
rm -rf node_modules package-lock.json
npm install
```

## 📝 ライセンス

MIT License

## 🙏 謝辞

このダッシュボードは、GA4のデータを活用してコンバージョン最適化を支援するために開発されました。
