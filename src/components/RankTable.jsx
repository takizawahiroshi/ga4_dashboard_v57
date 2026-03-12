/**
 * RankTable
 * props:
 *   items     - { name, count, rank }[]
 *   prevItems - { name, count }[] | null  前回データ
 */
const BADGE = { 1: "🥇", 2: "🥈", 3: "🥉" };
const badge = (r) => BADGE[r] ?? `${r}位`;

const diffCell = (current, prevMap, name) => {
  if (!prevMap) return null;
  const prev = prevMap[name];
  if (prev === undefined) return { text: "NEW", cls: "text-emerald-600 bg-emerald-50" };
  if (prev === 0)         return { text: "±0%", cls: "text-gray-400 bg-gray-50" };
  const pct = ((current - prev) / prev) * 100;
  if (Math.abs(pct) < 0.1) return { text: "±0%",                           cls: "text-gray-400 bg-gray-50" };
  if (pct > 0)              return { text: `▲ ${pct.toFixed(1)}%`,          cls: "text-green-600 bg-green-50" };
  return                           { text: `▼ ${Math.abs(pct).toFixed(1)}%`, cls: "text-red-600 bg-red-50" };
};

export default function RankTable({ items, prevItems }) {
  if (!items?.length) {
    return <p className="text-sm text-gray-400 py-4 text-center">データがありません</p>;
  }

  const prevMap = prevItems
    ? Object.fromEntries(prevItems.map((x) => [x.name, x.count]))
    : null;

  return (
    <div className="overflow-hidden">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-gray-100">
            <th className="text-left py-2 px-3 text-xs font-medium text-gray-500 w-14">順位</th>
            <th className="text-left py-2 px-3 text-xs font-medium text-gray-500">キーワード</th>
            <th className="text-right py-2 px-3 text-xs font-medium text-gray-500">記事数</th>
            {prevMap && (
              <th className="text-right py-2 px-3 text-xs font-medium text-gray-500">前週比</th>
            )}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-50">
          {items.map((item) => {
            const diff = diffCell(item.count, prevMap, item.name);
            return (
              <tr key={item.name} className="hover:bg-gray-50 transition-colors">
                <td className="py-2.5 px-3 text-sm">{badge(item.rank)}</td>
                <td className="py-2.5 px-3 text-sm font-medium text-gray-800">{item.name}</td>
                <td className="py-2.5 px-3 text-sm text-right font-semibold text-emerald-600">
                  {item.count.toLocaleString()}
                </td>
                {prevMap && diff && (
                  <td className="py-2.5 px-3 text-right">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${diff.cls}`}>
                      {diff.text}
                    </span>
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
