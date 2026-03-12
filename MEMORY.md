# MEMORY.md — AIメモ蓄積

## セッション #1（初期構築）
**日付**: 2026-03-11

### 決定事項
- Qiita API v2 の Total-Count ヘッダーで累計記事数を取得する方針を確定
- タグ検索クエリは `tag:キーワード` 形式を使用
- 週次トレンドは `created:>YYYY-MM-DD` フィルタ + `likes_count` ソートで実現
- コンポーネント分割: Header / TokenInput / SummaryView / CategoryView / TrendView / RankTable

### 学んだこと
- Qiita API は認証なしだと 60回/時間 の厳しい制限がある
- per_page=1 にすることで取得データを最小化しつつ Total-Count だけを得られる
- 320ms の sleep は 60回/時間 = 1000ms/回 に対して余裕があるが、
  40キーワード × 320ms = 約13秒 で全件取得できる現実的なバランス

### 技術的注意点
- Recharts の ResponsiveContainer は height を数値で指定しないと機能しない
- XAxis の angle=-35 + textAnchor="end" で長いラベルが重ならない

## セッション #2（フェーズ2機能拡張）
**日付**: 2026-03-11

### 実装した機能
1. **CSV ダウンロード**: `DownloadButton.jsx` — BOM付きUTF-8で出力しExcelの文字化けを防ぐ
2. **前週比 ▲▼ 表示**: `RankTable.jsx` — prevItems を受け取り name→count マップで O(1) 比較
3. **カスタムキーワード追加 UI**: `KeywordManager.jsx` — 折りたたみUI、スペース区切り複数入力対応

### 設計判断
- 前回データの保存は `localStorage` を使用（キー: `qiita_prev_rankdata`, `qiita_prev_date`）
- `useQiitaFetch` は `extraKeywords` 引数でカスタムキーワードを受け取り、Set で重複除去
- `prevData` は useState の初期値として localStorage から読み込むことでリロード後も維持

### ファイル変更サマリー
| ファイル | 変更種別 |
|---|---|
| `src/hooks/useQiitaFetch.js` | 改修（extraKeywords対応 / localStorage保存） |
| `src/components/RankTable.jsx` | 改修（prevItems / 前週比列追加） |
| `src/components/CategoryView.jsx` | 改修（prevItems をRankTableに渡す） |
| `src/components/DownloadButton.jsx` | 新規 |
| `src/components/KeywordManager.jsx` | 新規 |
| `src/App.jsx` | 改修（全機能を結線） |
