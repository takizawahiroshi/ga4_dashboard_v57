import { useState, useMemo } from "react";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer,
} from "recharts";
import { Trash2, Calendar, TrendingUp, TrendingDown, Minus } from "lucide-react";
import { CATEGORIES, PALETTE } from "../constants/categories";
import { filterByRange, buildTimeSeries } from "../hooks/useHistory";

// ─── 定数 ────────────────────────────────────────────────────────────────────
const LINE_COLORS = [
  "#6366f1","#ef4444","#f59e0b","#10b981","#f97316",
  "#06b6d4","#a78bfa","#ec4899","#84cc16","#14b8a6",
  "#f43f5e","#8b5cf6",
];

const TT_STYLE = {
  borderRadius: "8px",
  border: "1px solid #e5e7eb",
  boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
  fontSize: 12,
};

const PRESET_DAYS = [
  { label: "7日",  value: 7  },
  { label: "14日", value: 14 },
  { label: "30日", value: 30 },
  { label: "カスタム", value: "custom" },
];

const fmtDate = (iso) =>
  new Date(iso).toLocaleString("ja-JP", {
    month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit",
  });

// ─── 差分バッジ ───────────────────────────────────────────────────────────────
const DiffBadge = ({ before, after }) => {
  if (before === null || after === null)
    return <span className="text-xs text-gray-300">—</span>;
  const diff = after - before;
  if (diff === 0)
    return <span className="inline-flex items-center gap-0.5 text-xs text-gray-400"><Minus size={11}/> 0</span>;
  if (diff > 0) {
    const pct = before > 0 ? ((diff / before) * 100).toFixed(1) : "—";
    return (
      <span className="inline-flex items-center gap-0.5 text-xs font-medium text-green-600 bg-green-50 px-1.5 py-0.5 rounded-full">
        <TrendingUp size={11}/> +{diff} ({pct}%)
      </span>
    );
  }
  const pct = before > 0 ? ((Math.abs(diff) / before) * 100).toFixed(1) : "—";
  return (
    <span className="inline-flex items-center gap-0.5 text-xs font-medium text-red-500 bg-red-50 px-1.5 py-0.5 rounded-full">
      <TrendingDown size={11}/> {diff} ({pct}%)
    </span>
  );
};

// ─── メインコンポーネント ─────────────────────────────────────────────────────
export default function HistoryView({ history, onDelete }) {
  // ── 期間設定 ──
  const [preset,    setPreset]    = useState(7);
  const [customFrom,setCustomFrom]= useState(() => {
    const d = new Date(); d.setDate(d.getDate() - 7);
    return d.toISOString().slice(0, 10);
  });
  const [customTo,  setCustomTo]  = useState(() => new Date().toISOString().slice(0, 10));

  // ── カテゴリ・キーワード選択 ──
  const [activeCat, setActiveCat] = useState("tools");
  const allKws = CATEGORIES[activeCat]?.keywords ?? [];
  const [selectedKws, setSelectedKws] = useState(allKws.slice(0, 6));
  const toggleKw = (kw) =>
    setSelectedKws((p) => p.includes(kw) ? p.filter((x) => x !== kw) : [...p, kw]);

  // ── 期間内スナップショット ──
  const rangeSnapshots = useMemo(() => {
    const to   = preset === "custom" ? new Date(customTo + "T23:59:59") : new Date();
    const from = preset === "custom"
      ? new Date(customFrom + "T00:00:00")
      : (() => { const d = new Date(); d.setDate(d.getDate() - preset); return d; })();
    return filterByRange(history, from, to);
  }, [history, preset, customFrom, customTo]);

  // ── 時系列データ ──
  const series = useMemo(
    () => buildTimeSeries(rangeSnapshots, activeCat, selectedKws),
    [rangeSnapshots, activeCat, selectedKws]
  );

  // Recharts 用: ラベル軸でまとめる
  const chartData = useMemo(() => {
    if (!rangeSnapshots.length) return [];
    return rangeSnapshots.map((snap, i) => {
      const row = { label: fmtDate(snap.fetchedAt), _idx: i };
      selectedKws.forEach((kw) => {
        row[kw] = series[kw]?.[i]?.count ?? 0;
      });
      return row;
    });
  }, [rangeSnapshots, series, selectedKws]);

  // ── 差分テーブル（期間先頭 vs 末尾） ──
  const diffRows = useMemo(() => {
    if (rangeSnapshots.length < 1) return [];
    const first = rangeSnapshots[0];
    const last  = rangeSnapshots[rangeSnapshots.length - 1];
    return selectedKws.map((kw) => {
      const getCount = (snap) =>
        snap.rankData?.[activeCat]?.find((x) => x.name === kw)?.count ?? null;
      return { kw, before: getCount(first), after: getCount(last) };
    });
  }, [rangeSnapshots, activeCat, selectedKws]);

  // ── キーワード選択をカテゴリ切替に追従 ──
  const handleCatChange = (cat) => {
    setActiveCat(cat);
    setSelectedKws((CATEGORIES[cat]?.keywords ?? []).slice(0, 6));
  };

  // ─── 空状態 ───────────────────────────────────────────────────────────────
  if (!history.length) {
    return (
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
        <Calendar size={40} className="mx-auto text-gray-200 mb-3" />
        <p className="text-gray-400 text-sm">
          データがまだ保存されていません。
        </p>
        <p className="text-gray-300 text-xs mt-1">
          「データを取得する」を実行するたびに自動でスナップショットが保存されます。
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">

      {/* ── 期間 + カテゴリ 設定パネル ── */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 space-y-5">
        <h2 className="text-lg font-semibold text-gray-900">集計設定</h2>

        {/* 期間プリセット */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">集計期間</label>
          <div className="flex bg-gray-100 rounded-lg p-1 w-fit gap-1">
            {PRESET_DAYS.map(({ label, value }) => (
              <button
                key={value}
                onClick={() => setPreset(value)}
                className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
                  preset === value
                    ? "bg-white text-gray-800 shadow-sm"
                    : "text-gray-400 hover:text-gray-600"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* カスタム日付 */}
          {preset === "custom" && (
            <div className="flex items-center gap-3 mt-3">
              <input
                type="date"
                value={customFrom}
                onChange={(e) => setCustomFrom(e.target.value)}
                className="px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <span className="text-gray-400 text-sm">〜</span>
              <input
                type="date"
                value={customTo}
                onChange={(e) => setCustomTo(e.target.value)}
                className="px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          )}
          <p className="text-xs text-gray-400 mt-1.5">
            期間内のスナップショット:{" "}
            <strong className="text-gray-600">{rangeSnapshots.length}件</strong>
            （全 {history.length}件 保存済み）
          </p>
        </div>

        {/* カテゴリ選択 */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">カテゴリ</label>
          <div className="flex gap-2 flex-wrap">
            {Object.entries(CATEGORIES).map(([key, { label, icon }]) => (
              <button
                key={key}
                onClick={() => handleCatChange(key)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border-2 text-sm font-medium transition-all ${
                  activeCat === key
                    ? "border-emerald-500 bg-emerald-50 text-emerald-700"
                    : "border-gray-200 text-gray-500 hover:border-gray-300"
                }`}
              >
                {icon} {label}
              </button>
            ))}
          </div>
        </div>

        {/* キーワード選択 */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            表示キーワード（複数選択可）
          </label>
          <div className="flex flex-wrap gap-2">
            {(CATEGORIES[activeCat]?.keywords ?? []).map((kw, i) => {
              const active = selectedKws.includes(kw);
              return (
                <button
                  key={kw}
                  onClick={() => toggleKw(kw)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
                    active
                      ? "text-white border-transparent"
                      : "bg-white text-gray-500 border-gray-200 hover:border-gray-400"
                  }`}
                  style={active ? { background: LINE_COLORS[i % LINE_COLORS.length] } : {}}
                >
                  {kw}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* ── スナップショットがない場合 ── */}
      {rangeSnapshots.length === 0 && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 text-center">
          <p className="text-gray-400 text-sm">
            選択した期間にデータがありません。期間を変更してください。
          </p>
        </div>
      )}

      {/* ── 折れ線グラフ ── */}
      {rangeSnapshots.length >= 2 && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-1">記事数推移</h2>
          <p className="text-xs text-gray-400 mb-4">
            {fmtDate(rangeSnapshots[0].fetchedAt)} 〜 {fmtDate(rangeSnapshots[rangeSnapshots.length - 1].fetchedAt)}
          </p>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={chartData} margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="label" tick={{ fontSize: 10 }} stroke="#9ca3af" />
              <YAxis tick={{ fontSize: 11 }} stroke="#9ca3af" />
              <Tooltip contentStyle={TT_STYLE} formatter={(v, name) => [v.toLocaleString() + " 件", name]} />
              <Legend wrapperStyle={{ fontSize: 12, paddingTop: 12 }} iconType="circle" />
              {selectedKws.map((kw, i) => (
                <Line
                  key={kw}
                  type="monotone"
                  dataKey={kw}
                  stroke={LINE_COLORS[i % LINE_COLORS.length]}
                  strokeWidth={2}
                  dot={{ r: 4 }}
                  activeDot={{ r: 6 }}
                  connectNulls
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* ── 差分サマリーテーブル ── */}
      {rangeSnapshots.length >= 1 && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200">
          <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-gray-900">期間内の変化</h2>
              <p className="text-xs text-gray-400 mt-0.5">
                {rangeSnapshots.length === 1
                  ? `${fmtDate(rangeSnapshots[0].fetchedAt)} 時点のデータ`
                  : `${fmtDate(rangeSnapshots[0].fetchedAt)} → ${fmtDate(rangeSnapshots[rangeSnapshots.length - 1].fetchedAt)}`
                }
              </p>
            </div>
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100">
                <th className="text-left px-6 py-3 text-xs font-semibold text-gray-600">キーワード</th>
                <th className="text-right px-4 py-3 text-xs font-semibold text-gray-600">期間開始</th>
                <th className="text-right px-4 py-3 text-xs font-semibold text-gray-600">最新</th>
                <th className="text-right px-6 py-3 text-xs font-semibold text-gray-600">増減</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {diffRows.map(({ kw, before, after }, i) => (
                <tr key={kw} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-3">
                    <span className="flex items-center gap-2 font-medium text-gray-800">
                      <span
                        className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                        style={{ background: LINE_COLORS[i % LINE_COLORS.length] }}
                      />
                      {kw}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right text-gray-500">
                    {before !== null ? before.toLocaleString() : "—"}
                  </td>
                  <td className="px-4 py-3 text-right font-semibold text-emerald-600">
                    {after !== null ? after.toLocaleString() : "—"}
                  </td>
                  <td className="px-6 py-3 text-right">
                    <DiffBadge before={rangeSnapshots.length >= 2 ? before : null} after={after} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ── スナップショット一覧 ── */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        <div className="px-6 py-4 border-b border-gray-100">
          <h2 className="text-lg font-semibold text-gray-900">保存済みスナップショット</h2>
          <p className="text-xs text-gray-400 mt-0.5">最大50件。超過すると古いものから自動削除されます。</p>
        </div>
        <div className="divide-y divide-gray-50">
          {[...history]
            .sort((a, b) => new Date(b.fetchedAt) - new Date(a.fetchedAt))
            .map((snap) => {
              const inRange = rangeSnapshots.some((r) => r.id === snap.id);
              return (
                <div
                  key={snap.id}
                  className={`flex items-center justify-between px-6 py-3 ${inRange ? "bg-emerald-50" : ""}`}
                >
                  <div className="flex items-center gap-3">
                    {inRange && (
                      <span className="w-2 h-2 rounded-full bg-emerald-500 flex-shrink-0" />
                    )}
                    <span className="text-sm text-gray-700 font-medium">
                      {new Date(snap.fetchedAt).toLocaleString("ja-JP")}
                    </span>
                    {inRange && (
                      <span className="text-xs text-emerald-600 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                        期間内
                      </span>
                    )}
                  </div>
                  <button
                    onClick={() => onDelete(snap.id)}
                    className="p-1.5 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                    title="削除"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              );
            })}
        </div>
      </div>
    </div>
  );
}
