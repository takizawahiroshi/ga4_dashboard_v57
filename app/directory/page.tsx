// app/directory/page.tsx - ディレクトリ別分析ページ

'use client';

import { useState, useRef, useEffect } from 'react';
import { Loader2, Database, Cloud, Zap } from 'lucide-react';
import { DashboardData, DateRange, Insight, DataSource } from '@/lib/types';
import { generateDirectoryInsights } from '@/lib/data-insights';
import BarChart from '@/components/BarChart';
import DirectoryTable from '@/components/DirectoryTable';
import DateRangeSelector from '@/components/DateRangeSelector';
import DataSourceSelector from '@/components/DataSourceSelector';
import ExportButtons from '@/components/ExportButtons';
import InsightsCard from '@/components/InsightsCard';
import { DashboardSkeleton } from '@/components/LoadingSkeleton';
import { ErrorBoundary, InlineError } from '@/components/ErrorBoundary';

export default function DirectoryPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [insights, setInsights] = useState<Insight[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dateRange, setDateRange] = useState<DateRange | null>(null);
  const [dataSource, setDataSource] = useState<DataSource>('auto');
  const [usedSource, setUsedSource] = useState<string>('');
  const [isDemo, setIsDemo] = useState(false);

  const chartRef1 = useRef<HTMLDivElement>(null);
  const chartRef2 = useRef<HTMLDivElement>(null);
  const chartRef3 = useRef<HTMLDivElement>(null);

  // データを取得
  const fetchData = async (range: DateRange, source: DataSource) => {
    setLoading(true);
    setError(null);

    console.log(`[Directory] Fetching data: ${range.startDate} to ${range.endDate}, source: ${source}`);

    try {
      const params = new URLSearchParams({
        startDate: range.startDate,
        endDate: range.endDate,
        source,
      });

      const response = await fetch(`/api/ga4/dashboard?${params}`);
      const result = await response.json();

      if (result.success) {
        setData(result.data);
        setUsedSource(result.source || 'unknown');
        setIsDemo(result.isDemo || false);
        const generatedInsights = generateDirectoryInsights(
          result.data.directoryData,
          result.data.dateRange
        );
        setInsights(generatedInsights);
        console.log(`[Directory] Data fetched from: ${result.source}`);
      } else {
        throw new Error(result.error || 'データの取得に失敗しました');
      }
    } catch (err) {
      console.error('[Directory] Error fetching data:', err);
      setError(err instanceof Error ? err.message : 'エラーが発生しました');
    } finally {
      setLoading(false);
    }
  };

  // 日付範囲が変更されたとき
  const handleDateRangeChange = (range: DateRange) => {
    console.log(`[Directory] Date range changed: ${range.startDate} to ${range.endDate}`);
    setDateRange(range);
    fetchData(range, dataSource);
  };

  // データソースが変更されたとき
  const handleDataSourceChange = (source: DataSource) => {
    console.log(`[Directory] Data source changed: ${source}`);
    setDataSource(source);
    if (dateRange) {
      fetchData(dateRange, source);
    }
  };

  // 初期データ取得
  useEffect(() => {
    const end = new Date();
    const start = new Date();
    start.setDate(start.getDate() - 90);
    
    const initialRange: DateRange = {
      startDate: start.toISOString().split('T')[0],
      endDate: end.toISOString().split('T')[0],
      label: '90日',
    };
    
    console.log(`[Directory] Initial fetch: ${initialRange.startDate} to ${initialRange.endDate}`);
    setDateRange(initialRange);
    fetchData(initialRange, dataSource);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ディレクトリデータをグラフ用に変換（上位10件）
  const directoryChartData = data?.directoryData.slice(0, 10).map((item) => ({
    name: item.path.length > 15 ? item.path.substring(0, 15) + '...' : item.path,
    sessions: item.sessions,
    conversions: item.conversions,
  })) || [];

  // データソースアイコンを取得
  const getSourceIcon = () => {
    switch (usedSource) {
      case 'bigquery': return <Database className="w-4 h-4" />;
      case 'ga4api': return <Cloud className="w-4 h-4" />;
      default: return <Zap className="w-4 h-4" />;
    }
  };

  if (loading && !data) {
    return <DashboardSkeleton />;
  }

  if (error && !data) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <InlineError
          message={error}
          onRetry={() => dateRange && fetchData(dateRange, dataSource)}
        />
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <div className="space-y-6 animate-fade-in">
        {/* ヘッダー */}
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h2 className="text-2xl font-bold text-gray-900">ディレクトリ別分析</h2>
              {usedSource && (
                <span className={`
                  inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium
                  ${isDemo 
                    ? 'bg-amber-100 text-amber-700' 
                    : usedSource === 'bigquery' 
                      ? 'bg-purple-100 text-purple-700' 
                      : 'bg-blue-100 text-blue-700'
                  }
                `}>
                  {getSourceIcon()}
                  {isDemo ? 'デモ' : usedSource === 'bigquery' ? 'BigQuery' : 'GA4 API'}
                </span>
              )}
            </div>
            <p className="text-gray-600 mt-1">
              {dateRange && `${dateRange.startDate} ～ ${dateRange.endDate}`}
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3">
            <DateRangeSelector onDateRangeChange={handleDateRangeChange} />
            <DataSourceSelector
              currentSource={dataSource}
              onSourceChange={handleDataSourceChange}
              disabled={loading}
            />
            <ExportButtons
              data={data}
              insights={insights}
              pageName="ディレクトリ別分析"
              chartRefs={[chartRef1, chartRef2, chartRef3]}
            />
          </div>
        </div>

        {/* ローディングオーバーレイ */}
        {loading && data && (
          <div className="fixed inset-0 bg-white/50 backdrop-blur-sm flex items-center justify-center z-40">
            <div className="bg-white rounded-xl shadow-lg p-6 flex items-center gap-4">
              <Loader2 className="w-6 h-6 text-blue-600 animate-spin" />
              <span className="text-gray-700">データを更新中...</span>
            </div>
          </div>
        )}

        {/* ディレクトリテーブル */}
        <DirectoryTable data={data?.directoryData || []} />

        {/* グラフエリア */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div ref={chartRef1}>
            <BarChart
              data={directoryChartData}
              bars={[
                { dataKey: 'sessions', name: 'セッション', color: '#3b82f6' },
              ]}
              title="セッション数（上位10ディレクトリ）"
              height={350}
              layout="vertical"
            />
          </div>
          <div ref={chartRef2}>
            <BarChart
              data={directoryChartData}
              bars={[
                { dataKey: 'conversions', name: 'コンバージョン', color: '#22c55e' },
              ]}
              title="コンバージョン数（上位10ディレクトリ）"
              height={350}
              layout="vertical"
            />
          </div>
        </div>

        {/* セッション vs コンバージョン比較グラフ */}
        <div ref={chartRef3}>
          <BarChart
            data={directoryChartData}
            bars={[
              { dataKey: 'sessions', name: 'セッション', color: '#3b82f6' },
              { dataKey: 'conversions', name: 'コンバージョン', color: '#22c55e' },
            ]}
            title="セッション vs コンバージョン比較"
            height={350}
          />
        </div>

        {/* 示唆カード */}
        <InsightsCard insights={insights} />
      </div>
    </ErrorBoundary>
  );
}
