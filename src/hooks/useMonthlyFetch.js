import { useState, useCallback } from "react";

const QIITA_API = "https://qiita.com/api/v2";
const SLEEP_MS  = 350;
const MAX_PAGES = 10; // 1キーワードあたり最大1000件

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const buildHeaders = (token) => {
  const h = { Accept: "application/json" };
  if (token) h["Authorization"] = `Bearer ${token}`;
  return h;
};

/**
 * 指定タグ × 指定年の月別記事数を取得する
 *
 * CORS-safe: レスポンスヘッダーではなく、items 配列の created_at を集計する。
 * ページネーションで全件走査 (最大 MAX_PAGES * 100 件)。
 */
const fetchKeywordMonthly = async (keyword, token, year) => {
  const counts = new Array(12).fill(0);
  let page = 1;

  while (page <= MAX_PAGES) {
    const q   = `tag:${keyword} created:>=${year}-01-01 created:<=${year}-12-31`;
    const url = `${QIITA_API}/items?query=${encodeURIComponent(q)}&per_page=100&page=${page}`;
    const res = await fetch(url, { headers: buildHeaders(token) });

    if (res.status === 429) throw new Error("レート制限: しばらく待ってから再試行してください。");
    if (!res.ok) break;

    const items = await res.json();
    if (!items.length) break;

    items.forEach((item) => {
      const m = new Date(item.created_at).getMonth(); // 0-11
      counts[m]++;
    });

    if (items.length < 100) break; // 最終ページ
    page++;
    await sleep(SLEEP_MS);
  }

  return counts; // [jan, feb, ..., dec]
};

/**
 * カスタムフック: 複数キーワードの月別記事数をまとめて取得する
 */
export const useMonthlyFetch = () => {
  const [loading,     setLoading]     = useState(false);
  const [progress,    setProgress]    = useState(0);
  const [progressMsg, setProgressMsg] = useState("");
  const [monthlyData, setMonthlyData] = useState(null); // { keyword: [jan..dec], ... }
  const [year,        setYear]        = useState(new Date().getFullYear());
  const [error,       setError]       = useState(null);

  const run = useCallback(async (keywords, apiToken, targetYear) => {
    setLoading(true);
    setError(null);
    setProgress(0);
    setMonthlyData(null);
    const y = targetYear || new Date().getFullYear();
    setYear(y);

    try {
      const result = {};

      for (let i = 0; i < keywords.length; i++) {
        const kw = keywords[i];
        setProgressMsg(`「${kw}」の月別データを取得中… (${i + 1} / ${keywords.length})`);

        try {
          result[kw] = await fetchKeywordMonthly(kw, apiToken, y);
        } catch (e) {
          if (e.message.includes("レート制限")) throw e;
          result[kw] = new Array(12).fill(0);
        }

        await sleep(SLEEP_MS);
        setProgress(Math.round(((i + 1) / keywords.length) * 100));
      }

      setMonthlyData(result);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  return { run, loading, progress, progressMsg, monthlyData, year, error };
};
