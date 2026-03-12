import { TrendingUp } from "lucide-react";

export default function Header({ lastUpdated }) {
  const fmt = (d) =>
    d
      ? new Date(d).toLocaleString("ja-JP", {
          year: "numeric", month: "2-digit", day: "2-digit",
          hour: "2-digit", minute: "2-digit",
        })
      : null;

  return (
    <div className="bg-white border-b border-gray-200 px-6 py-4">
      <div className="max-w-6xl mx-auto flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-emerald-50 rounded-lg">
            <TrendingUp size={20} className="text-emerald-600" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-gray-900">
              Qiita AI トレンドランキング
            </h1>
            <p className="text-xs text-gray-500 mt-0.5">
              Qiita API v2 でAI関連タグの記事数を集計・ランキング化
            </p>
          </div>
        </div>
        {lastUpdated && (
          <div className="text-right">
            <p className="text-xs text-gray-400">最終更新</p>
            <p className="text-sm font-medium text-gray-700">{fmt(lastUpdated)}</p>
          </div>
        )}
      </div>
    </div>
  );
}
