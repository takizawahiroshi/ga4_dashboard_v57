'use client';

import { useState, useEffect } from 'react';
import { Loader2, Monitor, Smartphone, Tablet } from 'lucide-react';
import DateRangeSelector from '@/components/DateRangeSelector';
import PieChart from '@/components/charts/PieChart';
import InsightsCard from '@/components/InsightsCard';
import ExportButtons from '@/components/ExportButtons';
import KPICard from '@/components/KPICard';
import { DeviceData, Insight, DateRange } from '@/lib/types';
import { generateDeviceInsights } from '@/lib/insights-generator';
import { downloadCSV } from '@/lib/export';

export default function EnvironmentPage() {
  const [dateRange, setDateRange] = useState<DateRange>({
    startDate: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0],
  });
  
  const [deviceData, setDeviceData] = useState<DeviceData[]>([]);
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

      const response = await fetch(`/api/ga4/device?${params}`);
      const data = await response.json();
      
      if (data.success) {
        setDeviceData(data.data);
        setInsights(generateDeviceInsights(data.data));
      } else {
        setError(data.error || 'データの取得に失敗しました');
      }
    } catch (error) {
      console.error('Device data fetch error:', error);
      setError('データの取得中にエラーが発生しました');
    } finally {
      setLoading(false);
    }
  };

  const handleExportCSV = () => {
    const csvData = deviceData.map(device => ({
      デバイス: device.deviceCategory,
      セッション: device.sessions,
      ユーザー: device.users,
      直帰率: `${device.bounceRate.toFixed(1)}%`,
      平均セッション時間: `${device.avgSessionDuration.toFixed(1)}秒`,
      CV数: device.conversions,
      CV率: `${device.conversionRate.toFixed(2)}%`,
    }));

    downloadCSV(csvData, 'デバイス別分析', insights);
  };

  const totalSessions = deviceData.reduce((sum, d) => sum + d.sessions, 0);

  const chartData = deviceData.map(d => ({
    name: d.deviceCategory,
    sessions: d.sessions,
  }));

  const getDeviceIcon = (category: string) => {
    const normalized = category.toLowerCase();
    if (normalized.includes('mobile')) return <Smartphone className="w-5 h-5" />;
    if (normalized.includes('tablet')) return <Tablet className="w-5 h-5" />;
    return <Monitor className="w-5 h-5" />;
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* ヘッダー */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">デバイス・環境分析</h2>
          <p className="text-gray-600 mt-1">
            デバイス/ブラウザ/OS別の最適化ポイント発見
          </p>
        </div>
        <ExportButtons
          onExportCSV={handleExportCSV}
          disabled={!deviceData || deviceData.length === 0}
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
      {!loading && deviceData.length > 0 && (
        <>
          {/* KPIカード */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {deviceData.map((device) => (
              <KPICard
                key={device.deviceCategory}
                title={device.deviceCategory}
                value={device.sessions}
                icon={getDeviceIcon(device.deviceCategory)}
                suffix="セッション"
                change={((device.sessions / totalSessions) * 100)}
                changeLabel="構成比"
              />
            ))}
          </div>

          {/* グラフ */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <PieChart
              data={chartData}
              dataKey="sessions"
              nameKey="name"
              title="デバイス別セッション構成比"
              height={350}
            />

            <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                デバイス別パフォーマンス
              </h3>
              <div className="space-y-4">
                {deviceData.map((device) => (
                  <div key={device.deviceCategory} className="border-b border-gray-200 pb-4 last:border-0">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center space-x-2">
                        {getDeviceIcon(device.deviceCategory)}
                        <span className="font-medium text-gray-900">
                          {device.deviceCategory}
                        </span>
                      </div>
                      <span className="text-sm font-semibold text-blue-600">
                        CV率: {device.conversionRate.toFixed(2)}%
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-sm">
                      <div>
                        <span className="text-gray-600">直帰率:</span>
                        <span className="ml-1 font-medium">{device.bounceRate.toFixed(1)}%</span>
                      </div>
                      <div>
                        <span className="text-gray-600">ユーザー:</span>
                        <span className="ml-1 font-medium">{device.users.toLocaleString()}</span>
                      </div>
                      <div>
                        <span className="text-gray-600">CV数:</span>
                        <span className="ml-1 font-medium">{device.conversions.toLocaleString()}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* データテーブル */}
          <div className="bg-white rounded-lg shadow-md border border-gray-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      デバイス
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
                      平均時間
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
                  {deviceData.map((device, index) => (
                    <tr key={index}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        <div className="flex items-center space-x-2">
                          {getDeviceIcon(device.deviceCategory)}
                          <span>{device.deviceCategory}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-gray-900">
                        {device.sessions.toLocaleString()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-gray-600">
                        {device.users.toLocaleString()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-gray-600">
                        {device.bounceRate.toFixed(1)}%
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-gray-600">
                        {device.avgSessionDuration.toFixed(1)}秒
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-gray-900">
                        {device.conversions.toLocaleString()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-right font-semibold text-blue-600">
                        {device.conversionRate.toFixed(2)}%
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
      {!loading && deviceData.length === 0 && (
        <div className="bg-gray-50 rounded-lg p-12 text-center">
          <p className="text-gray-600">
            データがありません
          </p>
        </div>
      )}
    </div>
  );
}
