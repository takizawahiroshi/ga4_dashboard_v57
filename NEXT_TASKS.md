# NEXT_TASKS.md — 次回セッション開始時の確認リスト

> このファイルは毎回セッション開始時に必ず読むこと

## 現在の状態
- フェーズ1（初期構築）完了
- **フェーズ2（機能拡張）完了** — 2026-03-11
  - [x] CSV ダウンロード機能（`DownloadButton.jsx`）
  - [x] 週次比較 前週比 ▲▼% 表示（`RankTable.jsx` + `useQiitaFetch.js` localStorage連携）
  - [x] カスタムキーワード追加 UI（`KeywordManager.jsx`）

## 次にやること（フェーズ3 候補）

1. **履歴グラフ（週次推移の折れ線グラフ）**
   - localStorage に複数週のデータを蓄積する
   - `src/hooks/useHistory.js` を新規作成
   - Recharts の LineChart で週次推移を可視化

2. **キャッシュ機能（同一セッション内）**
   - 取得済みデータを sessionStorage に保存
   - 再取得ボタンを押さなくても前回結果を即時表示する

3. **GitHub Actions 自動化**
   - `.github/workflows/weekly.yml` で毎週月曜 9:00 に自動実行
   - 取得結果を `data/history.json` に追記してコミット

## 確認事項（フェーズ2）
- [ ] `npm run dev` で正常起動するか
- [ ] カスタムキーワード追加 → 取得ボタン → 追加キーワードがランキングに反映されるか
- [ ] 2回目の取得後、順位表に「前週比」列が表示されるか
- [ ] CSV ダウンロードで Excel が文字化けしないか（BOM付きUTF-8）

## 再開時のコマンド（PowerShell）
```powershell
cd C:\Users\hiroshi_takizawa\qiita
cat NEXT_TASKS.md
npm run dev
```

