import { useState } from "react";
import { RefreshCw, Loader2, Key } from "lucide-react";
import { CATEGORIES, PALETTE } from "../constants/categories";

export default function TokenInput({ onFetch, loading, progress, progressMsg }) {
  const [token, setToken] = useState("");

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
      <h2 className="text-lg font-semibold text-gray-900 mb-4">データ取得設定</h2>

      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            <span className="flex items-center gap-1.5">
              <Key size={14} className="text-gray-400" />
              Qiita APIトークン
              <span className="text-xs font-normal text-gray-400 ml-1">（任意）</span>
            </span>
          </label>
          <input
            type="password"
            placeholder="qiita_xxxxxxxxxxxxxxxxxxxx..."
            value={token}
            onChange={(e) => setToken(e.target.value)}
            className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent text-sm"
          />
          <p className="mt-1 text-xs text-gray-400">
            未入力: 60回/時間 ／ 入力時: 1,000回/時間。
            <a
              href="https://qiita.com/settings/tokens/new"
              target="_blank"
              rel="noopener noreferrer"
              className="text-emerald-600 hover:text-emerald-700 ml-1"
            >
              トークンを発行する →
            </a>
          </p>
        </div>

        <button
          onClick={() => onFetch(token)}
          disabled={loading}
          className="w-full px-6 py-2.5 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 disabled:opacity-50 flex items-center justify-center gap-2 transition-colors font-medium"
        >
          {loading ? (
            <>
              <Loader2 size={18} className="animate-spin" />
              処理中...（{progress}%）
            </>
          ) : (
            <>
              <RefreshCw size={18} />
              データを取得する
            </>
          )}
        </button>

        {loading && (
          <div className="space-y-2">
            <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden">
              <div
                className="bg-emerald-500 h-2 rounded-full transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="text-xs text-gray-500 text-center">{progressMsg}</p>
          </div>
        )}
      </div>

      {!loading && (
        <div className="mt-6 grid grid-cols-2 gap-3">
          {Object.entries(CATEGORIES).map(([k, c], i) => (
            <div
              key={k}
              className="p-3 rounded-lg border border-gray-100 bg-gray-50"
              style={{ borderLeftColor: PALETTE[i], borderLeftWidth: 3 }}
            >
              <div className="text-xs font-semibold text-gray-700">
                {c.icon} {c.label}
              </div>
              <div className="text-xs text-gray-400 mt-1">
                {c.keywords.slice(0, 4).join(", ")} など{c.keywords.length}件
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
