import { useState } from "react";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer,
} from "recharts";
import { Loader2, RefreshCw, TrendingUp } from "lucide-react";

const MONTHS = ["1月","2月","3月","4月","5月","6月","7月","8月","9月","10月","11月","12月"];

// 画像と同系統のカラーパレット
const LINE_COLORS = [
  "#6366f1","#ef4444","#f59e0b","#10b981",
  "#f97316","#06b6d4","#a78bfa","#ec4899",
  "#84cc16","#14b8a6","#f43f5e","#8b5cf6",
];

const TT_STYLE = {
  borderRadius: "8px",
  border: "1px solid #e5e7eb",
  boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
  fontSize: 12,
};

/**
 * MonthlyTrendView
 * props:
 *   allKeywords    - string[] 選択可能なキーワード一覧
 *   monthlyData    - { keyword: [jan..dec] } | null
 *   year           - number
 *   loading        - bool
 *   progress       - number
 *   progressMsg    - string
 *   error          - string | null
 *   onFetch        - (selectedKws, token, year) => void
 *   apiToken       - string
 */
export default function MonthlyTrendView({
  allKeywords,
  monthlyData,
  year,
  loading,
  progress,
  progressMsg,
  error,
  onFetch,
  apiToken,
}) {
  const currentYear = new Date().getFullYear();
  const [selectedYear, setSelectedYear]   = useState(currentYear);
  const [selectedKws,  setSelectedKws]    = useState(allKeywords.slice(0, 8));

  const toggleKw = (kw) => {
    setSelectedKws((prev) =>
      prev.includes(kw) ? prev.filter((x) => x !== kw) : [...prev, kw]
    );
  };

  // Recharts 用データ整形
  const chartData = MONTHS.map((m, i) => {
    const row = { month: m };
    if (monthlyData) {
      selectedKws.forEach((kw) => {
        row[kw] = monthlyData[kw]?.[i] ?? 0;
      });
    }
    return row;
  });

  // テーブル用：最大値セルにハイライト
  const maxVal = (kw) =>
    monthlyData ? Math.max(...(monthlyData[kw] || [0])) : 0;

  return (
    <div className="space-y-4">
      {/* 設定パネル */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">
          <TrendingUp size={18} className="inline mr-2 text-emerald-600" />
          月次推移 設定
        </h2>

        {/* 年選択 */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-1">対象年</label>
          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(Number(e.target.value))}
            className="px-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm"
          >
            {[currentYear, currentYear - 1, currentYear - 2].map((y) => (
              <option key={y} value={y}>{y}年</option>
            ))}
          </select>
        </div>

        {/* キーワード選択 */}
        <div className="mb-5">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            表示するキーワード（複数選択可）
          </label>
          <div className="flex flex-wrap gap-2">
            {allKeywords.map((kw, i) => {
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
          <p className="mt-1 text-xs text-gray-400">
            ※ 取得ごとに選択済みキーワードの月別データを全ページ走査します（最大1キーワード1000件）
          </p>
        </div>

        {/* 取得ボタン */}
        <button
          onClick={() => onFetch(selectedKws, apiToken, selectedYear)}
          disabled={loading || selectedKws.length === 0}
          className="px-6 py-2.5 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 disabled:opacity-50 flex items-center gap-2 transition-colors font-medium text-sm"
        >
          {loading ? (
            <><Loader2 size={16} className="animate-spin" />処理中...（{progress}%）</>
          ) : (
            <><RefreshCw size={16} />月次データを取得する（{selectedKws.length}件）</>
          )}
        </button>

        {loading && (
          <div className="mt-3 space-y-1">
            <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden">
              <div
                className="bg-emerald-500 h-2 rounded-full transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="text-xs text-gray-500">{progressMsg}</p>
          </div>
        )}

        {error && (
          <p className="mt-3 text-sm text-red-600 bg-red-50 rounded-lg px-4 py-2">{error}</p>
        )}
      </div>

      {/* 折れ線グラフ */}
      {monthlyData && (
        <>
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-1">
              Qiitaにおける記事投稿数推移（{year}年）
            </h2>
            <p className="text-xs text-gray-400 mb-5">
              {selectedKws.join("、")}
            </p>
            <ResponsiveContainer width="100%" height={340}>
              <LineChart data={chartData} margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} stroke="#9ca3af" />
                <YAxis tick={{ fontSize: 11 }} stroke="#9ca3af" />
                <Tooltip contentStyle={TT_STYLE} formatter={(v, name) => [v + " 件", name]} />
                <Legend
                  wrapperStyle={{ fontSize: 12, paddingTop: 16 }}
                  iconType="circle"
                />
                {selectedKws.map((kw, i) => (
                  <Line
                    key={kw}
                    type="monotone"
                    dataKey={kw}
                    stroke={LINE_COLORS[i % LINE_COLORS.length]}
                    strokeWidth={2}
                    dot={{ r: 3 }}
                    activeDot={{ r: 5 }}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* データテーブル */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100">
              <h2 className="text-lg font-semibold text-gray-900">月別データ（{year}年）</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-100">
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-600 w-32 sticky left-0 bg-gray-50">
                      キーワード
                    </th>
                    {MONTHS.map((m) => (
                      <th key={m} className="text-right px-3 py-3 text-xs font-semibold text-gray-600 min-w-[52px]">
                        {m}
                      </th>
                    ))}
                    <th className="text-right px-4 py-3 text-xs font-semibold text-emerald-600 min-w-[56px]">
                      合計
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {selectedKws.map((kw, ki) => {
                    const counts = monthlyData[kw] || new Array(12).fill(0);
                    const total  = counts.reduce((a, b) => a + b, 0);
                    const mx     = maxVal(kw);
                    const color  = LINE_COLORS[ki % LINE_COLORS.length];
                    return (
                      <tr key={kw} className="hover:bg-gray-50 transition-colors">
                        <td className="px-4 py-2.5 sticky left-0 bg-white">
                          <span className="flex items-center gap-2 font-medium text-gray-800">
                            <span
                              className="inline-block w-2.5 h-2.5 rounded-full flex-shrink-0"
                              style={{ background: color }}
                            />
                            {kw}
                          </span>
                        </td>
                        {counts.map((v, mi) => (
                          <td
                            key={mi}
                            className="text-right px-3 py-2.5 text-sm transition-colors"
                            style={
                              v === mx && mx > 0
                                ? { background: color + "22", color, fontWeight: 700 }
                                : { color: v > 0 ? "#374151" : "#d1d5db" }
                            }
                          >
                            {v}
                          </td>
                        ))}
                        <td className="text-right px-4 py-2.5 font-bold text-emerald-600">
                          {total.toLocaleString()}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
