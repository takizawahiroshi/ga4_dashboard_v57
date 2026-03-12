import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell,
} from "recharts";
import { CATEGORIES } from "../constants/categories";

const CHART_COLORS = [
  "#6366f1","#f59e0b","#10b981","#ef4444","#8b5cf6",
  "#06b6d4","#f97316","#84cc16",
];

const TT_STYLE = {
  borderRadius: "8px",
  border: "1px solid #e5e7eb",
  boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
  fontSize: 12,
};

export default function SummaryView({ rankData }) {
  const catKeys  = Object.keys(CATEGORIES);
  const topCards = catKeys.map((key, i) => {
    const { label, icon } = CATEGORIES[key];
    const items = rankData?.[key] || [];
    const top   = items[0];
    return { key, label, icon, top: top?.name || "—", topCount: top?.count || 0, color: CHART_COLORS[i] };
  });

  const barData = topCards.map((c) => ({
    name:     c.top,
    count:    c.topCount,
    catLabel: `${c.icon} ${c.label}`,
    color:    c.color,
  }));

  const total = Object.values(rankData || {})
    .flat()
    .reduce((sum, x) => sum + x.count, 0);

  return (
    <div className="space-y-4">
      {/* 合計バナー */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-500">全カテゴリ 集計記事数の合計</p>
            <p className="text-3xl font-bold text-emerald-600 mt-1">
              {total.toLocaleString()}
              <span className="text-base font-normal text-gray-500 ml-1">件</span>
            </p>
          </div>
          <p className="text-xs text-gray-400 text-right leading-relaxed">
            ※ 同一記事が複数カテゴリに<br />カウントされる場合があります
          </p>
        </div>
      </div>

      {/* カテゴリ別 首位カード */}
      <div className="grid grid-cols-2 gap-4">
        {topCards.map((c) => (
          <div
            key={c.key}
            className="bg-white rounded-xl shadow-sm border border-gray-200 p-5"
            style={{ borderTopColor: c.color, borderTopWidth: 3 }}
          >
            <p className="text-xs text-gray-500">{c.icon} {c.label} 1位</p>
            <p className="text-xl font-bold text-gray-900 mt-1 mb-0.5">{c.top}</p>
            <p className="text-sm text-gray-400">{c.topCount.toLocaleString()} 件</p>
          </div>
        ))}
      </div>

      {/* 首位キーワード比較棒グラフ */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">
          カテゴリ別 首位キーワードの記事数比較
        </h2>
        <ResponsiveContainer width="100%" height={240}>
          <BarChart data={barData} margin={{ top: 5, right: 20, left: 10, bottom: 20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
            <XAxis dataKey="name" tick={{ fontSize: 12 }} stroke="#9ca3af" />
            <YAxis tick={{ fontSize: 11 }} stroke="#9ca3af" />
            <Tooltip
              contentStyle={TT_STYLE}
              formatter={(v, _, props) => [v.toLocaleString() + " 件", props.payload.catLabel]}
            />
            <Bar dataKey="count" radius={[4, 4, 0, 0]}>
              {barData.map((d, i) => <Cell key={i} fill={d.color} />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
