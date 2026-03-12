'use client';

import { useState, useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import DateRangeSelector from '@/components/DateRangeSelector';
import BarChart from '@/components/charts/BarChart';
import PieChart from '@/components/charts/PieChart';
import InsightsCard from '@/components/InsightsCard';
import ExportButtons from '@/components/ExportButtons';
import KPICard from '@/components/KPICard';
import { ChannelData, Insight, DateRange } from '@/lib/types';
import { generateChannelInsights } from '@/lib/insights-generator';
import { downloadCSV } from '@/lib/export';
import { Radio, Users, Target } from 'lucide-react';

export default function ChannelPage() {
  const [dateRange, setDateRange] = useState<DateRange>({
    startDate: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0],
  });
  
  const [channelData, setChannelData] = useState<ChannelData[]>([]);
  const [insights, setInsights] = useState<Insight[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchData();
  }, [dateRange]);

  const fetchData = async () => {
    setLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams({
        startDate: dateRange.startDate,
        endDate: dateRange.endDate,
      });

      const response = await fetch(`/api/ga4/channel?${params}`);
      const data = await response.json();
      
      if (data.success) {
        setChannelData(data.data);
        setInsights(generateChannelInsights(data.data));
      } else {
        setError(data.error || 'データの取得に失敗しました');
      }
    } catch (error) {
      console.error('Channel data fetch error:', error);
      setError('データの取得中にエラーが発生しました');
    } finally {
      setLoading(false);
    }
  };

  const handleExportCSV = () => {
    const csvData = channelData.map(channel => ({
      チャネル: channel.channelGroup,
      セッション: channel.sessions,
      ユーザー: channel.users,
      新規ユーザー: channel.newUsers,
      直帰率: `${channel.bounceRate.toFixed(1)}%`,
      平均セッション時間: `${channel.avgSessionDuration.toFixed(1)}秒`,
      CV数: channel.conversions,
      CV率: `${channel.conversionRate.toFixed(2)}%`,
    }));

    downloadCSV(csvData, 'チャネル別分析', insights);
  };

  const totalSessions = channelData.reduce((sum, ch) => sum + ch.sessions, 0);
  const totalConversions = channelData.reduce((sum, ch) => sum + ch.conversions, 0);
  const avgConversionRate = totalSessions > 0 ? (totalConversions / totalSessions) * 100 : 0;

  const chartData = channelData.map(ch => ({
    name: ch.channelGroup,
    sessions: ch.sessions,
    conversions: ch.conversions,
  }));

  return (
    <div className="space-y-6 animate-fade-in">
      {/* ヘッダー */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">チャネル別分析</h2>
          <p className="text-gray-600 mt-1">
            トラフィックソース別のパフォーマンス比較
          </p>
        </div>
        <ExportButtons
          onExportCSV={handleExportCSV}
          disabled={!channelData || channelData.length === 0}
        />
      </div>

      {/* 日付範囲選択 */}
      <DateRangeSelector dateRange={dateRange} onDateRangeChange={setDateRange} />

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
      {!loading && channelData.length > 0 && (
        <>
          {/* KPIカード */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <KPICard
              title="総セッション数"
              value={totalSessions}
              icon={<Radio className="w-5 h-5" />}
            />
            <KPICard
              title="総コンバージョン数"
              value={totalConversions}
              icon={<Target className="w-5 h-5" />}
            />
            <KPICard
              title="平均CV率"
              value={avgConversionRate.toFixed(2)}
              suffix="%"
              icon={<Users className="w-5 h-5" />}
            />
          </div>

          {/* グラフ */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <PieChart
              data={chartData}
              dataKey="sessions"
              nameKey="name"
              title="チャネル別セッション構成比"
              height={350}
            />
            <BarChart
              data={chartData}
              xKey="name"
              yKeys={[
                { key: 'conversions', name: 'コンバージョン', color: '#10B981' },
              ]}
              title="チャネル別コンバージョン数"
              height={350}
            />
          </div>

          {/* データテーブル */}
          <div className="bg-white rounded-lg shadow-md border border-gray-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      チャネル
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      セッション
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      ユーザー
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
                  {channelData.map((channel, index) => (
                    <tr key={index}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {channel.channelGroup}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-gray-900">
                        {channel.sessions.toLocaleString()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-gray-600">
                        {channel.users.toLocaleString()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-gray-600">
                        {channel.bounceRate.toFixed(1)}%
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-gray-900">
                        {channel.conversions.toLocaleString()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-right font-semibold text-blue-600">
                        {channel.conversionRate.toFixed(2)}%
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
      {!loading && channelData.length === 0 && (
        <div className="bg-gray-50 rounded-lg p-12 text-center">
          <p className="text-gray-600">
            データがありません
          </p>
        </div>
      )}
    </div>
  );
}
