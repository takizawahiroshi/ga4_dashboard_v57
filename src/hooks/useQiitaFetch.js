import { useState, useCallback } from "react";
import { CATEGORIES } from "../constants/categories";
import { appendSnapshot } from "./useHistory";

const QIITA_API    = "https://qiita.com/api/v2";
const SLEEP_MS     = 320;
// 前回比較用の単一スナップショット保存（従来との互換）
const LS_PREV_KEY  = "qiita_prev_rankdata";
const LS_PREV_DATE = "qiita_prev_date";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const buildHeaders = (token) => {
  const h = { Accept: "application/json" };
  if (token) h["Authorization"] = `Bearer ${token}`;
  return h;
};

const loadPrevData = () => {
  try {
    const raw  = localStorage.getItem(LS_PREV_KEY);
    const date = localStorage.getItem(LS_PREV_DATE);
    return raw ? { data: JSON.parse(raw), date } : null;
  } catch {
    return null;
  }
};

const savePrevData = (rankData, date) => {
  try {
    localStorage.setItem(LS_PREV_KEY,  JSON.stringify(rankData));
    localStorage.setItem(LS_PREV_DATE, date.toISOString());
  } catch (e) {
    console.warn("[localStorage] 保存失敗:", e.message);
  }
};

// /api/v2/tags/:id を使う（CORS-safe: レスポンスボディで items_count を取得）
const fetchTagCount = async (tag, token) => {
  const url = `${QIITA_API}/tags/${encodeURIComponent(tag)}`;
  const res = await fetch(url, { headers: buildHeaders(token) });
  if (res.status === 404) return 0;
  if (res.status === 429) {
    throw new Error(
      "APIのレート制限（60回/時間）に達しました。\n" +
      "QiitaのAPIトークンを入力するか、1時間後に再試行してください。"
    );
  }
  if (!res.ok) throw new Error(`APIエラー: ${res.status} ${res.statusText}`);
  const json = await res.json();
  return json.items_count ?? 0;
};

const fetchWeeklyTrend = async (token) => {
  const since = new Date();
  since.setDate(since.getDate() - 7);
  const dateStr = since.toISOString().slice(0, 10);
  const q   = `(ChatGPT OR LLM OR 生成AI OR AIエージェント OR Gemini OR Claude) created:>${dateStr}`;
  const url = `${QIITA_API}/items?query=${encodeURIComponent(q)}&per_page=20`;
  const res = await fetch(url, { headers: buildHeaders(token) });
  if (!res.ok) return [];
  const items = await res.json();
  return [...items]
    .sort((a, b) => b.likes_count - a.likes_count)
    .map((item, i) => ({
      rank:  i + 1,
      title: item.title.length > 54 ? item.title.slice(0, 54) + "…" : item.title,
      likes: item.likes_count,
      user:  item.user.id,
      tags:  item.tags.slice(0, 3).map((t) => t.name).join(" / "),
      url:   item.url,
      date:  item.created_at?.slice(0, 10),
    }));
};

export const useQiitaFetch = (extraKeywords = {}) => {
  const [loading,     setLoading]     = useState(false);
  const [progress,    setProgress]    = useState(0);
  const [progressMsg, setProgressMsg] = useState("");
  const [rankData,    setRankData]    = useState(null);
  const [trendList,   setTrendList]   = useState([]);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [error,       setError]       = useState(null);
  const [prevData,    setPrevData]    = useState(() => loadPrevData());

  const run = useCallback(async (apiToken) => {
    setLoading(true);
    setError(null);
    setProgress(0);
    setRankData(null);
    setTrendList([]);

    try {
      const queue = [];
      Object.entries(CATEGORIES).forEach(([cat, { keywords }]) => {
        const extra  = extraKeywords[cat] || [];
        const merged = [...new Set([...keywords, ...extra])];
        merged.forEach((kw) => queue.push({ cat, kw }));
      });

      const results = {};
      for (let i = 0; i < queue.length; i++) {
        const { cat, kw } = queue[i];
        setProgressMsg(`「${kw}」を検索中… (${i + 1} / ${queue.length})`);
        try {
          const count = await fetchTagCount(kw, apiToken);
          if (!results[cat]) results[cat] = [];
          results[cat].push({ name: kw, count });
        } catch (e) {
          if (e.message.includes("レート制限")) throw e;
          console.warn(`[skip] ${kw}:`, e.message);
        }
        await sleep(SLEEP_MS);
        setProgress(Math.round(((i + 1) / queue.length) * 85));
      }

      const sorted = {};
      Object.keys(results).forEach((cat) => {
        sorted[cat] = results[cat]
          .sort((a, b) => b.count - a.count)
          .map((x, idx) => ({ ...x, rank: idx + 1 }));
      });

      setProgressMsg("週次トレンド記事を取得中…");
      const trends = await fetchWeeklyTrend(apiToken);

      const now = new Date();

      // ① 前回比較用（従来どおり単一保存）
      savePrevData(sorted, now);
      setPrevData({ data: sorted, date: now.toISOString() });

      // ② 履歴スナップショットとして累積保存
      appendSnapshot(now, sorted);

      setRankData(sorted);
      setTrendList(trends);
      setLastUpdated(now);
      setProgress(100);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [extraKeywords]);

  return {
    run,
    loading, progress, progressMsg,
    rankData, trendList, lastUpdated, error,
    prevData,
  };
};
