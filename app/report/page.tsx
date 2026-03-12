'use client';

import { useState, useEffect } from 'react';
import { Loader2, Users, Target, MousePointer, Timer } from 'lucide-react';
import DateRangeSelector from '@/components/DateRangeSelector';
import KPICard from '@/components/KPICard';
import PieChart from '@/components/charts/PieChart';
import InsightsCard from '@/components/InsightsCard';
import ExportButtons from '@/components/ExportButtons';
import { ExecutiveSummary, ChannelData, DeviceData, Insight, DateRange } from '@/lib/types';
import { generateExecutiveInsights } from '@/lib/insights-generator';
import { downloadCSV, downloadPPT } from '@/lib/export';

export default function ReportPage() {
  const [dateRange, setDateRange] = useState<DateRange>({
    startDate: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0],
  });
  
  const [summary, setSummary] = useState<ExecutiveSummary | null>(null);
  const [channelData, setChannelData] = useState<ChannelData[]>([]);
  const [deviceData, setDeviceData] = useState<DeviceData[]>([]);
  const [insights, setInsights] = useState<Insight[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchAllData();
  }, [dateRange]);

  const fetchAllData = async () => {
    setLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams({
        startDate: dateRange.startDate,
        endDate: dateRange.endDate,
      });

      // 並行でデータ取得
      const [summaryRes, channelRes, deviceRes] = await Promise.all([
        fetch(`/api/ga4/summary?${params}`),
        fetch(`/api/ga4/channel?${params}`),
        fetch(`/api/ga4/device?${params}`),
      ]);

      const [summaryData, channelDataRes, deviceDataRes] = await Promise.all([
        summaryRes.json(),
        channelRes.json(),
        deviceRes.json(),
      ]);

      if (summaryData.success) {
        setSummary(summaryData.data);
        setChannelData(channelDataRes.success ? channelDataRes.data : []);
        setDeviceData(deviceDataRes.success ? deviceDataRes.data : []);
        setInsights(generateExecutiveInsights(summaryData.data));
      } else {
        setError(summaryData.error || 'データの取得に失敗しました');
      }
    } catch (error) {
      console.error('Report data fetch error:', error);
      setError('データの取得中にエラーが発生しました');
    } finally {
      setLoading(false);
    }
  };

  const handleExportCSV = () => {
    if (!summary) return;

    const csvData = [
      {
        項目: '総セッション数',
        値: summary.totalSessions || 0,
      },
      {
        項目: '総ユーザー数',
        値: summary.totalUsers || 0,
      },
      {
        項目: '総コンバージョン数',
        値: summary.totalConversions || 0,
      },
      {
        項目: 'コンバージョン率',
        値: `${(summary.overallConversionRate || 0).toFixed(2)}%`,
      },
      {
        項目: '平均直帰率',
        値: `${(summary.avgBounceRate || 0).toFixed(1)}%`,
      },
      {
        項目: '平均セッション時間',
        値: `${(summary.avgSessionDuration || 0).toFixed(1)}秒`,
      },
    ];

    downloadCSV(csvData, '統合レポート', insights);
  };

  const handleExportPPT = () => {
    if (!summary) return;

    downloadPPT(
      '統合レポート',
      summary,
      undefined,
      channelData,
      deviceData,
      insights
    );
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* ヘッダー */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">統合レポート</h2>
          <p className="text-gray-600 mt-1">
            全分析結果の統合表示
          </p>
        </div>
        <ExportButtons
          onExportCSV={handleExportCSV}
          onExportPPT={handleExportPPT}
          disabled={!summary}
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
      {!loading && summary && (
        <>
          {/* エグゼクティブサマリー */}
          <div>
            <h3 className="text-xl font-semibold text-gray-900 mb-4">
              エグゼクティブサマリー
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <KPICard
                title="総セッション数"
                value={summary.totalSessions}
                icon={<MousePointer className="w-5 h-5" />}
              />
              <KPICard
                title="総ユーザー数"
                value={summary.totalUsers}
                icon={<Users className="w-5 h-5" />}
              />
              <KPICard
                title="総コンバージョン数"
                value={summary.totalConversions}
                icon={<Target className="w-5 h-5" />}
              />
              <KPICard
                title="コンバージョン率"
                value={(summary.overallConversionRate || 0).toFixed(2)}
                suffix="%"
              />
              <KPICard
                title="平均直帰率"
                value={(summary.avgBounceRate || 0).toFixed(1)}
                suffix="%"
              />
              <KPICard
                title="平均セッション時間"
                value={(summary.avgSessionDuration || 0).toFixed(1)}
                suffix="秒"
                icon={<Timer className="w-5 h-5" />}
              />
            </div>
          </div>

          {/* チャネル・デバイス別構成 */}
          {(channelData.length > 0 || deviceData.length > 0) && (
            <div>
              <h3 className="text-xl font-semibold text-gray-900 mb-4">
                チャネル・デバイス別構成
              </h3>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {channelData.length > 0 && (
                  <PieChart
                    data={channelData.map(ch => ({
                      name: ch.channelGroup,
                      sessions: ch.sessions,
                    }))}
                    dataKey="sessions"
                    nameKey="name"
                    title="チャネル別構成比"
                    height={350}
                  />
                )}
                {deviceData.length > 0 && (
                  <PieChart
                    data={deviceData.map(d => ({
                      name: d.deviceCategory,
                      sessions: d.sessions,
                    }))}
                    dataKey="sessions"
                    nameKey="name"
                    title="デバイス別構成比"
                    height={350}
                  />
                )}
              </div>
            </div>
          )}

          {/* トップパフォーマンス */}
          {channelData.length > 0 && (
            <div>
              <h3 className="text-xl font-semibold text-gray-900 mb-4">
                トップパフォーマンス チャネル
              </h3>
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
                          CV数
                        </th>
                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                          CV率
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200 table-striped">
                      {channelData.slice(0, 5).map((channel, index) => (
                        <tr key={index}>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                            {channel.channelGroup}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-gray-900">
                            {channel.sessions.toLocaleString()}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-gray-900">
                            {channel.conversions.toLocaleString()}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-right font-semibold text-blue-600">
                            {(channel.conversionRate || 0).toFixed(2)}%
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* インサイト */}
          <InsightsCard insights={insights} title="主要な示唆" />

          {/* レポート生成日時 */}
          <div className="text-center text-sm text-gray-500 border-t border-gray-200 pt-4">
            <p>レポート生成日時: {new Date().toLocaleString('ja-JP')}</p>
            <p className="mt-1">
              分析期間: {new Date(dateRange.startDate).toLocaleDateString('ja-JP')} 〜{' '}
              {new Date(dateRange.endDate).toLocaleDateString('ja-JP')}
            </p>
          </div>
        </>
      )}

      {/* データがない場合 */}
      {!loading && !summary && (
        <div className="bg-gray-50 rounded-lg p-12 text-center">
          <p className="text-gray-600">
            データがありません
          </p>
        </div>
      )}
    </div>
  );
}
