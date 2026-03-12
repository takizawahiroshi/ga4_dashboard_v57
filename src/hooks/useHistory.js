/**
 * useHistory.js
 *
 * 取得データをスナップショットとして localStorage に蓄積し、
 * 期間・カテゴリ・キーワードで集計・フィルタリングするフック。
 *
 * ストレージ構造:
 *   key: "qiita_snapshots"
 *   value: SnapshotRecord[]
 *
 * SnapshotRecord:
 *   { id: string (ISO), fetchedAt: string (ISO), rankData: RankData }
 *
 * RankData:
 *   { tools: [{name, count, rank}], models: [...], ... }
 */

import { useState, useCallback } from "react";

const LS_KEY      = "qiita_snapshots";
const MAX_RECORDS = 50; // これを超えたら古いものを削除

// ---- localStorage helpers ----

export const loadHistory = () => {
  try {
    const raw = localStorage.getItem(LS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

const saveHistory = (records) => {
  try {
    // 新しい順に並べ直してから MAX_RECORDS に切り詰める
    const sorted = [...records].sort(
      (a, b) => new Date(b.fetchedAt) - new Date(a.fetchedAt)
    );
    localStorage.setItem(LS_KEY, JSON.stringify(sorted.slice(0, MAX_RECORDS)));
  } catch (e) {
    console.warn("[History] 保存失敗:", e.message);
  }
};

/**
 * スナップショットを追加して localStorage に保存する。
 * 同一 fetchedAt が既に存在する場合は上書きしない（冪等）。
 */
export const appendSnapshot = (fetchedAt, rankData) => {
  const history = loadHistory();
  const id      = fetchedAt instanceof Date ? fetchedAt.toISOString() : fetchedAt;

  // 同一IDが既にあればスキップ
  if (history.some((r) => r.id === id)) return;

  history.push({ id, fetchedAt: id, rankData });
  saveHistory(history);
};

/**
 * スナップショットを1件削除する
 */
export const deleteSnapshot = (id) => {
  const history = loadHistory().filter((r) => r.id !== id);
  saveHistory(history);
};

// ---- フィルタリングヘルパー ----

/**
 * 期間内のスナップショットを返す
 * @param {SnapshotRecord[]} history
 * @param {Date} from
 * @param {Date} to
 */
export const filterByRange = (history, from, to) =>
  history.filter((r) => {
    const d = new Date(r.fetchedAt);
    return d >= from && d <= to;
  }).sort((a, b) => new Date(a.fetchedAt) - new Date(b.fetchedAt));

/**
 * 指定カテゴリ・キーワードの時系列データを作る
 * returns: { keyword: [{fetchedAt, count}] }
 */
export const buildTimeSeries = (snapshots, catKey, keywords) => {
  const series = {};
  keywords.forEach((kw) => { series[kw] = []; });

  snapshots.forEach((snap) => {
    const items = snap.rankData?.[catKey] || [];
    keywords.forEach((kw) => {
      const found = items.find((x) => x.name === kw);
      series[kw].push({
        fetchedAt: snap.fetchedAt,
        label:     fmtShort(snap.fetchedAt),
        count:     found?.count ?? null,
      });
    });
  });
  return series;
};

const fmtShort = (iso) => {
  const d = new Date(iso);
  return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
};

// ---- カスタムフック ----

export const useHistory = () => {
  const [history, setHistory] = useState(() => loadHistory());

  /** 外部でスナップショットが追加された後に同期する */
  const refresh = useCallback(() => {
    setHistory(loadHistory());
  }, []);

  const remove = useCallback((id) => {
    deleteSnapshot(id);
    setHistory(loadHistory());
  }, []);

  return { history, refresh, remove };
};
