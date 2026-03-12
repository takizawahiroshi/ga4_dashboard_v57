'use client';

import { useState, useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import DateRangeSelector from '@/components/DateRangeSelector';
import ExportButtons from '@/components/ExportButtons';
import { DateRange, ChannelData, DeviceData } from '@/lib/types';
import { downloadCSV } from '@/lib/export';

type DimensionOption = 'channel' | 'device';
type MetricOption = 'sessions' | 'users' | 'conversions' | 'conversionRate';

export default function PivotPage() {
  const [dateRange, setDateRange] = useState<DateRange>({
    startDate: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0],
  });
  
  const [rowDimension, setRowDimension] = useState<DimensionOption>('channel');
  const [colDimension, setColDimension] = useState<DimensionOption>('device');
  const [metric, setMetric] = useState<MetricOption>('sessions');
  
  const [channelData, setChannelData] = useState<ChannelData[]>([]);
  const [deviceData, setDeviceData] = useState<DeviceData[]>([]);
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

      const [channelRes, deviceRes] = await Promise.all([
        fetch(`/api/ga4/channel?${params}`),
        fetch(`/api/ga4/device?${params}`),
      ]);

      const [channelDataRes, deviceDataRes] = await Promise.all([
        channelRes.json(),
        deviceRes.json(),
      ]);

      if (channelDataRes.success && deviceDataRes.success) {
        setChannelData(channelDataRes.data);
        setDeviceData(deviceDataRes.data);
      } else {
        setError('データの取得に失敗しました');
      }
    } catch (error) {
      console.error('Pivot data fetch error:', error);
      setError('データの取得中にエラーが発生しました');
    } finally {
      setLoading(false);
    }
  };

  // ピボットテーブルデータを生成
  const generatePivotData = () => {
    const rowData = rowDimension === 'channel' ? channelData : deviceData;
    const colData = colDimension === 'channel' ? channelData : deviceData;

    const pivotTable: any[][] = [];
    
    // ヘッダー行
    const header = [''];
    colData.forEach(col => {
      const name = colDimension === 'channel' 
        ? (col as ChannelData).channelGroup 
        : (col as DeviceData).deviceCategory;
      header.push(name);
    });
    header.push('合計');
    pivotTable.push(header);

    // データ行
    rowData.forEach(row => {
      const rowName = rowDimension === 'channel' 
        ? (row as ChannelData).channelGroup 
        : (row as DeviceData).deviceCategory;
      const dataRow: any[] = [rowName];
      
      let rowTotal = 0;
      colData.forEach(col => {
        // 簡易版: 行と列の交差データを計算（実際のクロス集計ではなく、比率ベース）
        const rowValue = getMetricValue(row, metric);
        const colValue = getMetricValue(col, metric);
        const totalValue = rowData.reduce((sum, d) => sum + getMetricValue(d, metric), 0);
        
        // 比率ベースの値を計算
        const crossValue = totalValue > 0 ? Math.round((rowValue / totalValue) * colValue) : 0;
        dataRow.push(crossValue);
        rowTotal += crossValue;
      });
      
      dataRow.push(rowTotal);
      pivotTable.push(dataRow);
    });

    // 合計行
    const totalRow: any[] = ['合計'];
    for (let i = 1; i < header.length; i++) {
      const colSum = pivotTable.slice(1).reduce((sum, row) => sum + (row[i] || 0), 0);
      totalRow.push(colSum);
    }
    pivotTable.push(totalRow);

    return pivotTable;
  };

  const getMetricValue = (data: any, metric: MetricOption): number => {
    switch (metric) {
      case 'sessions':
        return data.sessions || 0;
      case 'users':
        return data.users || 0;
      case 'conversions':
        return data.conversions || 0;
      case 'conversionRate':
        return data.conversionRate || 0;
      default:
        return 0;
    }
  };

  const getMetricLabel = (metric: MetricOption): string => {
    switch (metric) {
      case 'sessions':
        return 'セッション数';
      case 'users':
        return 'ユーザー数';
      case 'conversions':
        return 'コンバージョン数';
      case 'conversionRate':
        return 'CV率 (%)';
      default:
        return '';
    }
  };

  const handleExportCSV = () => {
    const pivotData = generatePivotData();
    const csvData = pivotData.map(row => {
      const obj: any = {};
      row.forEach((cell, index) => {
        obj[index === 0 ? 'ディメンション' : pivotData[0][index]] = cell;
      });
      return obj;
    });

    downloadCSV(csvData, 'ピボットテーブル');
  };

  const pivotTable = channelData.length > 0 && deviceData.length > 0 ? generatePivotData() : [];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* ヘッダー */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">ピボットテーブル</h2>
          <p className="text-gray-600 mt-1">
            多次元クロス集計分析
          </p>
        </div>
        <ExportButtons
          onExportCSV={handleExportCSV}
          disabled={pivotTable.length === 0}
        />
      </div>

      {/* 日付範囲選択 */}
      <DateRangeSelector dateRange={dateRange} onDateRangeChange={setDateRange} />

      {/* ピボット設定 */}
      <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">ピボット設定</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              行ディメンション
            </label>
            <select
              value={rowDimension}
              onChange={(e) => setRowDimension(e.target.value as DimensionOption)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="channel">チャネル</option>
              <option value="device">デバイス</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              列ディメンション
            </label>
            <select
              value={colDimension}
              onChange={(e) => setColDimension(e.target.value as DimensionOption)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="channel">チャネル</option>
              <option value="device">デバイス</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              値（メトリクス）
            </label>
            <select
              value={metric}
              onChange={(e) => setMetric(e.target.value as MetricOption)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="sessions">セッション数</option>
              <option value="users">ユーザー数</option>
              <option value="conversions">コンバージョン数</option>
              <option value="conversionRate">CV率</option>
            </select>
          </div>
        </div>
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

      {/* ピボットテーブル */}
      {!loading && pivotTable.length > 0 && (
        <div className="bg-white rounded-lg shadow-md border border-gray-200 overflow-hidden">
          <div className="p-4 bg-gray-50 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900">
              {getMetricLabel(metric)} - {rowDimension === 'channel' ? 'チャネル' : 'デバイス'} × {colDimension === 'channel' ? 'チャネル' : 'デバイス'}
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  {pivotTable[0].map((header, index) => (
                    <th
                      key={index}
                      className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                    >
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {pivotTable.slice(1, -1).map((row, rowIndex) => (
                  <tr key={rowIndex} className="hover:bg-gray-50">
                    {row.map((cell, cellIndex) => (
                      <td
                        key={cellIndex}
                        className={`px-6 py-4 whitespace-nowrap text-sm ${
                          cellIndex === 0 ? 'font-medium text-gray-900' : 'text-right text-gray-600'
                        }`}
                      >
                        {typeof cell === 'number' ? cell.toLocaleString() : cell}
                      </td>
                    ))}
                  </tr>
                ))}
                <tr className="bg-blue-50 font-semibold">
                  {pivotTable[pivotTable.length - 1].map((cell, cellIndex) => (
                    <td
                      key={cellIndex}
                      className={`px-6 py-4 whitespace-nowrap text-sm ${
                        cellIndex === 0 ? 'text-gray-900' : 'text-right text-blue-900'
                      }`}
                    >
                      {typeof cell === 'number' ? cell.toLocaleString() : cell}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* データがない場合 */}
      {!loading && pivotTable.length === 0 && (
        <div className="bg-gray-50 rounded-lg p-12 text-center">
          <p className="text-gray-600">
            データがありません
          </p>
        </div>
      )}
    </div>
  );
}
