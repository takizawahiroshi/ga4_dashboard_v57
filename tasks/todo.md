# tasks/todo.md — タスク管理

## フェーズ1: 初期構築 ✅

- [x] プロジェクトディレクトリ設計
- [x] CLAUDE.md 作成
- [x] MEMORY.md 作成
- [x] NEXT_TASKS.md 作成
- [x] package.json / vite.config.js 作成
- [x] src/constants/categories.js 作成
- [x] src/hooks/useQiitaFetch.js 作成
- [x] src/components/* 作成（6コンポーネント）
- [x] src/App.jsx 作成
- [x] index.html / main.jsx 作成

## フェーズ2: 機能拡張 ✅（2026-03-11 完了）

- [x] CSV ダウンロード機能（`src/components/DownloadButton.jsx`）
- [x] 週次比較（前週比 ▲▼% 表示）— `RankTable.jsx` + `useQiitaFetch.js` localStorage
- [x] カスタムキーワード追加 UI（`src/components/KeywordManager.jsx`）

## フェーズ3: 自動化（将来）

- [ ] GitHub Actions で毎週月曜 9:00 に自動取得 → JSON保存
- [ ] 履歴グラフ（週次推移の折れ線グラフ）
- [ ] Qiita 記事への自動投稿連携

## レビューセクション
- セッション#1完了: Vite + React のローカルアプリとして全ファイル生成済み
- 次回開始時は NEXT_TASKS.md を確認すること
