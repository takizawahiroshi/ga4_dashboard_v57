'use client';

import { useState, useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import DateRangeSelector from '@/components/DateRangeSelector';
import BarChart from '@/components/charts/BarChart';
import PieChart from '@/components/charts/PieChart';
import InsightsCard from '@/components/InsightsCard';
import ExportButtons from '@/components/ExportButtons';
import { PageViewData, Insight, DateRange } from '@/lib/types';
import { generatePageViewInsights } from '@/lib/insights-generator';
import { downloadCSV } from '@/lib/export';

export default function PageViewPage() {
  const [dateRange, setDateRange] = useState<DateRange>({
    startDate: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0],
  });
  
  const [pageViewData, setPageViewData] = useState<PageViewData[]>([]);
  const [insights, setInsights] = useState<Insight[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pageFilter, setPageFilter] = useState('');

  useEffect(() => {
    fetchData();
  }, [dateRange, pageFilter]);

  const fetchData = async () => {
    setLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams({
        startDate: dateRange.startDate,
        endDate: dateRange.endDate,
      });

      if (pageFilter) {
        params.append('pagePath', pageFilter);
      }

      const response = await fetch(`/api/ga4/pageview?${params}`);
      const data = await response.json();
      
      if (data.success) {
        setPageViewData(data.data);
        setInsights(generatePageViewInsights(data.data));
      } else {
        setError(data.error || 'データの取得に失敗しました');
      }
    } catch (error) {
      console.error('PageView data fetch error:', error);
      setError('データの取得中にエラーが発生しました');
    } finally {
      setLoading(false);
    }
  };

  const handleExportCSV = () => {
    const csvData = pageViewData.map(page => ({
      ページパス: page.pagePath,
      ページビュー: page.pageviews,
      ユニークPV: page.uniquePageviews,
      平均滞在時間: `${page.avgTimeOnPage.toFixed(1)}秒`,
      直帰率: `${page.bounceRate.toFixed(1)}%`,
      離脱率: `${page.exitRate.toFixed(1)}%`,
      CV数: page.conversions,
      CV率: `${page.conversionRate.toFixed(2)}%`,
    }));

    downloadCSV(csvData, 'ページビュー分析', insights);
  };

  const top10Pages = pageViewData.slice(0, 10);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* ヘッダー */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">ページビュー分析</h2>
          <p className="text-gray-600 mt-1">
            特定URLのパフォーマンス詳細分析
          </p>
        </div>
        <ExportButtons
          onExportCSV={handleExportCSV}
          disabled={!pageViewData || pageViewData.length === 0}
        />
      </div>

      {/* 日付範囲選択 */}
      <DateRangeSelector dateRange={dateRange} onDateRangeChange={setDateRange} />

      {/* ページフィルター */}
      <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          ページパスでフィルター:
        </label>
        <input
          type="text"
          value={pageFilter}
          onChange={(e) => setPageFilter(e.target.value)}
          placeholder="/contact/, /product/ など"
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
        />
      </div>

      {/* エラー表示 */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-800">{error}</p>
        </div>
      )}

      {/* ローディング */}
      {loading && (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
          <span className="ml-3 text-gray-600">データを読み込んでいます...</span>
        </div>
      )}

      {/* データ表示 */}
      {!loading && pageViewData.length > 0 && (
        <>
          {/* グラフ */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <BarChart
              data={top10Pages}
              xKey="pagePath"
              yKeys={[
                { key: 'pageviews', name: 'ページビュー', color: '#3B82F6' },
              ]}
              title="トップ10ページ - ページビュー数"
              height={300}
            />
            <BarChart
              data={top10Pages}
              xKey="pagePath"
              yKeys={[
                { key: 'conversions', name: 'コンバージョン', color: '#10B981' },
              ]}
              title="トップ10ページ - コンバージョン数"
              height={300}
            />
          </div>

          {/* データテーブル */}
          <div className="bg-white rounded-lg shadow-md border border-gray-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      ページパス
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      PV数
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      滞在時間
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      直帰率
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      CV数
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      CV率
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200 table-striped">
                  {pageViewData.map((page, index) => (
                    <tr key={index}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {page.pagePath}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-gray-900">
                        {page.pageviews.toLocaleString()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-gray-600">
                        {page.avgTimeOnPage.toFixed(1)}秒
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-gray-600">
                        {page.bounceRate.toFixed(1)}%
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-gray-900">
                        {page.conversions.toLocaleString()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-right font-semibold text-blue-600">
                        {page.conversionRate.toFixed(2)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* インサイト */}
          <InsightsCard insights={insights} />
        </>
      )}

      {/* データがない場合 */}
      {!loading && pageViewData.length === 0 && (
        <div className="bg-gray-50 rounded-lg p-12 text-center">
          <p className="text-gray-600">
            データがありません
          </p>
        </div>
      )}
    </div>
  );
}
