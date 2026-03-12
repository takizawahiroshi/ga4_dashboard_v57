import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell,
} from "recharts";
import { PALETTE } from "../constants/categories";
import RankTable from "./RankTable";

const CHART_COLORS = [
  "#6366f1","#f59e0b","#10b981","#ef4444","#8b5cf6",
  "#06b6d4","#f97316","#84cc16","#ec4899","#14b8a6",
  "#a78bfa","#fbbf24",
];

const TT_STYLE = {
  borderRadius: "8px",
  border: "1px solid #e5e7eb",
  boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
  fontSize: 12,
};

export default function CategoryView({ items, label, prevItems }) {
  const pieData = items.slice(0, 7);

  return (
    <div className="space-y-4">
      {/* 棒グラフ */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">
          {label} — 累計記事数（タグ別）
        </h2>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={items} margin={{ top: 5, right: 20, left: 10, bottom: 65 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
            <XAxis
              dataKey="name"
              tick={{ fontSize: 11 }}
              stroke="#9ca3af"
              angle={-35}
              textAnchor="end"
              interval={0}
            />
            <YAxis tick={{ fontSize: 11 }} stroke="#9ca3af" />
            <Tooltip contentStyle={TT_STYLE} formatter={(v) => [v.toLocaleString() + " 件", "記事数"]} />
            <Bar dataKey="count" radius={[4, 4, 0, 0]}>
              {items.map((_, i) => (
                <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* 円グラフ + 順位表 */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">構成比（上位7件）</h2>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie
                data={pieData}
                dataKey="count"
                nameKey="name"
                cx="50%"
                cy="50%"
                outerRadius={75}
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                labelLine={false}
                fontSize={10}
              >
                {pieData.map((_, i) => (
                  <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip contentStyle={TT_STYLE} formatter={(v) => [v.toLocaleString() + " 件"]} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            順位表{prevItems ? <span className="text-xs font-normal text-gray-400 ml-2">前週比あり</span> : ""}
          </h2>
          <RankTable items={items} prevItems={prevItems} />
        </div>
      </div>
    </div>
  );
}
