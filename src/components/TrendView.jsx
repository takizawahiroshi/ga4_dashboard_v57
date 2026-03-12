import { ExternalLink } from "lucide-react";

const BADGE = { 1: "🥇", 2: "🥈", 3: "🥉" };
const badge = (r) => BADGE[r] ?? `${r}位`;

export default function TrendView({ trendList }) {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200">
      <div className="p-6 border-b border-gray-100">
        <h2 className="text-lg font-semibold text-gray-900">直近7日間のAI関連人気記事</h2>
        <p className="text-xs text-gray-400 mt-1">
          生成AI / LLM / ChatGPT / AIエージェント / Gemini / Claude のいずれかを含む記事（いいね数順）
        </p>
      </div>

      {!trendList?.length ? (
        <div className="p-12 text-center text-sm text-gray-400">データがありません</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 w-14">順位</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500">タイトル</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500">投稿者</th>
                <th className="text-right py-3 px-4 text-xs font-medium text-gray-500">❤️</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500">タグ</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500">日付</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {trendList.map((a) => (
                <tr key={a.rank} className="hover:bg-gray-50 transition-colors">
                  <td className="py-3 px-4 whitespace-nowrap">{badge(a.rank)}</td>
                  <td className="py-3 px-4">
                    <a
                      href={a.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-indigo-600 hover:text-indigo-700 flex items-center gap-1 hover:underline"
                    >
                      {a.title}
                      <ExternalLink size={12} className="flex-shrink-0 text-gray-400" />
                    </a>
                  </td>
                  <td className="py-3 px-4 text-xs text-gray-500 whitespace-nowrap">@{a.user}</td>
                  <td className="py-3 px-4 text-right font-semibold text-emerald-600 whitespace-nowrap">
                    {a.likes}
                  </td>
                  <td className="py-3 px-4 text-xs text-gray-400">{a.tags}</td>
                  <td className="py-3 px-4 text-xs text-gray-400 whitespace-nowrap">{a.date}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
