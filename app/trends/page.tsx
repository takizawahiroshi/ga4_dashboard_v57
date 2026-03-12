// app/trends/page.tsx - 日別・月別推移ページ

'use client';

import { useState, useRef, useEffect } from 'react';
import { Loader2, Calendar, CalendarDays, Database, Cloud, Zap } from 'lucide-react';
import { DashboardData, DateRange, Insight, DataSource } from '@/lib/types';
import { generateTrendsInsights } from '@/lib/data-insights';
import KPICard from '@/components/KPICard';
import LineChart from '@/components/LineChart';
import DateRangeSelector from '@/components/DateRangeSelector';
import DataSourceSelector from '@/components/DataSourceSelector';
import ExportButtons from '@/components/ExportButtons';
import InsightsCard from '@/components/InsightsCard';
import { DashboardSkeleton } from '@/components/LoadingSkeleton';
import { ErrorBoundary, InlineError } from '@/components/ErrorBoundary';

type ViewMode = 'daily' | 'monthly';

export default function TrendsPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [insights, setInsights] = useState<Insight[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dateRange, setDateRange] = useState<DateRange | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('daily');
  const [dataSource, setDataSource] = useState<DataSource>('auto');
  const [usedSource, setUsedSource] = useState<string>('');
  const [isDemo, setIsDemo] = useState(false);

  const chartRef1 = useRef<HTMLDivElement>(null);
  const chartRef2 = useRef<HTMLDivElement>(null);
  const chartRef3 = useRef<HTMLDivElement>(null);

  // データを取得
  const fetchData = async (range: DateRange, source: DataSource, mode: ViewMode = viewMode) => {
    setLoading(true);
    setError(null);

    console.log(`[Trends] Fetching data: ${range.startDate} to ${range.endDate}, source: ${source}`);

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
        const generatedInsights = generateTrendsInsights(
          result.data.dailyData,
          result.data.monthlyData,
          mode
        );
        setInsights(generatedInsights);
        console.log(`[Trends] Data fetched from: ${result.source}`);
      } else {
        throw new Error(result.error || 'データの取得に失敗しました');
      }
    } catch (err) {
      console.error('[Trends] Error fetching data:', err);
      setError(err instanceof Error ? err.message : 'エラーが発生しました');
    } finally {
      setLoading(false);
    }
  };

  // 日付範囲が変更されたとき
  const handleDateRangeChange = (range: DateRange) => {
    console.log(`[Trends] Date range changed: ${range.startDate} to ${range.endDate}`);
    setDateRange(range);
    fetchData(range, dataSource);
  };

  // データソースが変更されたとき
  const handleDataSourceChange = (source: DataSource) => {
    console.log(`[Trends] Data source changed: ${source}`);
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
    
    console.log(`[Trends] Initial fetch: ${initialRange.startDate} to ${initialRange.endDate}`);
    setDateRange(initialRange);
    fetchData(initialRange, dataSource);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 表示モードが変更されたときに示唆を再生成
  const handleViewModeChange = (mode: ViewMode) => {
    setViewMode(mode);
    if (data) {
      const generatedInsights = generateTrendsInsights(
        data.dailyData,
        data.monthlyData,
        mode
      );
      setInsights(generatedInsights);
    }
  };

  // 表示するデータを選択
  const chartData = viewMode === 'daily'
    ? data?.dailyData.map((item) => ({
        name: item.date.substring(5), // MM-DD形式
        sessions: item.sessions,
        conversions: item.conversions,
      })) || []
    : data?.monthlyData.map((item) => ({
        name: item.month,
        sessions: item.sessions,
        conversions: item.conversions,
      })) || [];

  // 統計サマリーを計算
  const stats = {
    totalSessions: chartData.reduce((sum, item) => sum + item.sessions, 0),
    totalConversions: chartData.reduce((sum, item) => sum + item.conversions, 0),
    avgSessions: chartData.length > 0 
      ? Math.round(chartData.reduce((sum, item) => sum + item.sessions, 0) / chartData.length)
      : 0,
    avgConversions: chartData.length > 0
      ? Math.round(chartData.reduce((sum, item) => sum + item.conversions, 0) / chartData.length)
      : 0,
  };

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
              <h2 className="text-2xl font-bold text-gray-900">日別・月別推移</h2>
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
              pageName="日別・月別推移"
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

        {/* 表示モード切り替え */}
        <div className="flex gap-2">
          <button
            onClick={() => handleViewModeChange('daily')}
            className={`
              flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200
              ${viewMode === 'daily'
                ? 'bg-blue-600 text-white shadow-md shadow-blue-600/25'
                : 'bg-white text-gray-700 border-2 border-gray-200 hover:border-blue-300 hover:text-blue-600'
              }
            `}
          >
            <Calendar className="w-4 h-4" />
            日別
          </button>
          <button
            onClick={() => handleViewModeChange('monthly')}
            className={`
              flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200
              ${viewMode === 'monthly'
                ? 'bg-blue-600 text-white shadow-md shadow-blue-600/25'
                : 'bg-white text-gray-700 border-2 border-gray-200 hover:border-blue-300 hover:text-blue-600'
              }
            `}
          >
            <CalendarDays className="w-4 h-4" />
            月別
          </button>
        </div>

        {/* 統計サマリー */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <KPICard
            title="合計セッション"
            value={stats.totalSessions}
            icon="sessions"
            color="blue"
          />
          <KPICard
            title="合計CV"
            value={stats.totalConversions}
            icon="conversions"
            color="green"
          />
          <KPICard
            title={`平均セッション/${viewMode === 'daily' ? '日' : '月'}`}
            value={stats.avgSessions}
            icon="sessions"
            color="purple"
          />
          <KPICard
            title={`平均CV/${viewMode === 'daily' ? '日' : '月'}`}
            value={stats.avgConversions}
            icon="conversions"
            color="orange"
          />
        </div>

        {/* グラフエリア */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div ref={chartRef1}>
            <LineChart
              data={chartData}
              lines={[
                { dataKey: 'sessions', name: 'セッション', color: '#3b82f6' },
              ]}
              title={`${viewMode === 'daily' ? '日別' : '月別'}セッション推移`}
              height={300}
            />
          </div>
          <div ref={chartRef2}>
            <LineChart
              data={chartData}
              lines={[
                { dataKey: 'conversions', name: 'コンバージョン', color: '#22c55e' },
              ]}
              title={`${viewMode === 'daily' ? '日別' : '月別'}コンバージョン推移`}
              height={300}
            />
          </div>
        </div>

        {/* セッション vs コンバージョン比較グラフ */}
        <div ref={chartRef3}>
          <LineChart
            data={chartData}
            lines={[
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
