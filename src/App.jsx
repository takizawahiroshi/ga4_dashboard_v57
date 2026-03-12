import { useState } from "react";
import { AlertCircle, Info } from "lucide-react";
import { CATEGORIES, TABS, MONTHLY_DEFAULT_KEYWORDS } from "./constants/categories";
import { useQiitaFetch }   from "./hooks/useQiitaFetch";
import { useMonthlyFetch } from "./hooks/useMonthlyFetch";
import { useHistory }      from "./hooks/useHistory";
import Header            from "./components/Header";
import TokenInput        from "./components/TokenInput";
import SummaryView       from "./components/SummaryView";
import CategoryView      from "./components/CategoryView";
import TrendView         from "./components/TrendView";
import MonthlyTrendView  from "./components/MonthlyTrendView";
import HistoryView       from "./components/HistoryView";
import DownloadButton    from "./components/DownloadButton";
import KeywordManager    from "./components/KeywordManager";

const INITIAL_CUSTOM = Object.fromEntries(Object.keys(CATEGORIES).map((k) => [k, []]));

export default function App() {
  const [activeTab,      setActiveTab]      = useState("summary");
  const [customKeywords, setCustomKeywords] = useState(INITIAL_CUSTOM);
  const [savedToken,     setSavedToken]     = useState("");

  const {
    run, loading, progress, progressMsg,
    rankData, trendList, lastUpdated, error,
    prevData,
  } = useQiitaFetch(customKeywords);

  const monthly = useMonthlyFetch();

  // 履歴フック：スナップショット取得完了後に refresh() で同期
  const { history, refresh: refreshHistory, remove: removeSnapshot } = useHistory();

  const getPrevItems  = (catKey) => prevData?.data?.[catKey] ?? null;
  const prevDateLabel = prevData?.date
    ? new Date(prevData.date).toLocaleString("ja-JP", {
        year: "numeric", month: "2-digit", day: "2-digit",
        hour: "2-digit", minute: "2-digit",
      })
    : null;

  const monthlyAllKeywords = [
    ...new Set([
      ...MONTHLY_DEFAULT_KEYWORDS,
      ...CATEGORIES.tools.keywords,
      ...(customKeywords.tools || []),
    ]),
  ];

  const handleFetch = (token) => {
    setSavedToken(token);
    // 取得完了後に履歴を同期するため Promise チェーン
    run(token).then?.(() => refreshHistory()).catch?.(() => {});
    // run は async なので完了を待てないが、setProgress(100) 後にタブを切り替えた
    // タイミングで useHistory の useState 初期化が走るため、
    // ここでは単純に少し遅れて refresh する
    setTimeout(refreshHistory, 500);
  };

  // 「データを取得する」押下直後 + 取得完了時に履歴を最新化
  const handleDelete = (id) => {
    removeSnapshot(id);
  };

  // タブが「履歴集計」になったときも同期
  const handleTabChange = (key) => {
    setActiveTab(key);
    if (key === "history") refreshHistory();
  };

  const showTabs = rankData || ["history", "monthly"].includes(activeTab);

  return (
    <div className="min-h-screen bg-gray-50">
      <Header lastUpdated={lastUpdated} />

      <div className="max-w-6xl mx-auto p-6 space-y-6">

        <KeywordManager customKeywords={customKeywords} onChange={setCustomKeywords} />

        <TokenInput
          onFetch={handleFetch}
          loading={loading}
          progress={progress}
          progressMsg={progressMsg}
        />

        {error && (
          <div className="flex items-start gap-3 p-4 bg-red-50 text-red-700 rounded-lg">
            <AlertCircle size={18} className="flex-shrink-0 mt-0.5" />
            <p className="text-sm whitespace-pre-line">{error}</p>
          </div>
        )}

        {prevDateLabel && (
          <div className="flex items-start gap-3 p-4 bg-blue-50 text-blue-700 rounded-lg">
            <Info size={18} className="flex-shrink-0 mt-0.5" />
            <p className="text-sm">
              前週比の基準日: <strong>{prevDateLabel}</strong>
              {" "}— 順位表の「前週比」列はこの時点との増減率です。
            </p>
          </div>
        )}

        {showTabs ? (
          <div className="space-y-4">
            {/* タブバー */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 px-4 overflow-x-auto">
              <div className="flex items-center justify-between min-w-max">
                <div className="flex">
                  {TABS.map((tab) => (
                    <button
                      key={tab.key}
                      onClick={() => handleTabChange(tab.key)}
                      className={`px-4 py-3.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                        activeTab === tab.key
                          ? "border-emerald-500 text-emerald-600"
                          : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
                <div className="pl-4 flex-shrink-0">
                  <DownloadButton rankData={rankData} lastUpdated={lastUpdated} />
                </div>
              </div>
            </div>

            {/* コンテンツ */}
            {activeTab === "summary"   && rankData && <SummaryView rankData={rankData} />}

            {Object.keys(CATEGORIES).map((catKey) =>
              activeTab === catKey && rankData ? (
                <CategoryView
                  key={catKey}
                  items={rankData?.[catKey] || []}
                  label={CATEGORIES[catKey].label}
                  prevItems={getPrevItems(catKey)}
                />
              ) : null
            )}

            {activeTab === "history" && (
              <HistoryView history={history} onDelete={handleDelete} />
            )}

            {activeTab === "monthly" && (
              <MonthlyTrendView
                allKeywords={monthlyAllKeywords}
                monthlyData={monthly.monthlyData}
                year={monthly.year}
                loading={monthly.loading}
                progress={monthly.progress}
                progressMsg={monthly.progressMsg}
                error={monthly.error}
                onFetch={monthly.run}
                apiToken={savedToken}
              />
            )}

            {activeTab === "trend" && rankData && <TrendView trendList={trendList} />}
          </div>
        ) : (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
            <p className="text-gray-400 text-sm">
              「データを取得する」を押すとランキングが表示されます
            </p>
            <p className="text-xs text-gray-300 mt-2">
              履歴集計・月次推移タブはデータ取得前でも利用できます
            </p>
            <div className="flex justify-center gap-3 mt-4">
              <button
                onClick={() => handleTabChange("history")}
                className="px-4 py-2 text-sm text-emerald-600 border border-emerald-200 rounded-lg hover:bg-emerald-50 transition-colors"
              >
                📅 履歴集計を開く
              </button>
              <button
                onClick={() => handleTabChange("monthly")}
                className="px-4 py-2 text-sm text-indigo-600 border border-indigo-200 rounded-lg hover:bg-indigo-50 transition-colors"
              >
                📈 月次推移を開く
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
