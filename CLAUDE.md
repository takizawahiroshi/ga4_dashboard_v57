# CLAUDE.md — Qiitaトレンドランキング プロジェクト指示書

## プロジェクト概要
Qiita API v2 を使い、AIブームで注目される技術・ツール・モデル・企業・用途を
タグ別記事数でランキング化し、毎週の動向を可視化するWebアプリ。

## 技術スタック
- フロント: React + Vite
- グラフ: Recharts
- 通信: Fetch API（Qiita API v2 HTTPS）
- スタイル: CSS-in-JS（インラインスタイル統一）

## ディレクトリ構成
```
qiita/
├── CLAUDE.md           ← 本ファイル（指示書）
├── MEMORY.md           ← AIが学んだことの蓄積
├── NEXT_TASKS.md       ← 次回セッション開始時の確認リスト
├── tasks/
│   ├── todo.md         ← チェックリスト形式の作業記録
│   └── lessons.md      ← ミスパターンと改善ルール
├── src/
│   ├── main.jsx
│   ├── App.jsx         ← ルートコンポーネント
│   ├── constants/
│   │   └── categories.js   ← 検索カテゴリ定義
│   ├── hooks/
│   │   └── useQiitaFetch.js ← API通信ロジック
│   └── components/
│       ├── Header.jsx
│       ├── TokenInput.jsx
│       ├── SummaryView.jsx
│       ├── CategoryView.jsx
│       ├── TrendView.jsx
│       └── RankTable.jsx
├── index.html
├── package.json
└── vite.config.js
```

## 実装ルール
1. APIリクエストは320ms間隔を厳守（レート制限60回/時間対策）
2. APIトークンは localStorage に保存しない（セッション内メモリのみ）
3. エラーはユーザーに分かる日本語で表示する
4. コンポーネントはSingle Responsibility原則を守る
5. 新しいカテゴリ追加は `src/constants/categories.js` のみ編集で完結させる

## 起動方法（Windows PowerShell）
```powershell
cd C:\Users\hiroshi_takizawa\qiita
npm install
npm run dev
```
ブラウザで http://localhost:5173 を開く

## Qiita API v2 仕様メモ
- BaseURL: https://qiita.com/api/v2
- タグ別記事数: GET /items?query=tag:XXX&per_page=1 → レスポンスヘッダー Total-Count
- 週次記事: GET /items?query=...&per_page=20 → JSON配列
- 認証なし: 60回/時間 / Bearer Token: 1000回/時間
