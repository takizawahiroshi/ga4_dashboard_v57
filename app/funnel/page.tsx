'use client';

import { useState, useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import DateRangeSelector from '@/components/DateRangeSelector';
import FunnelBuilder from '@/components/funnel/FunnelBuilder';
import FunnelChart from '@/components/charts/FunnelChart';
import InsightsCard from '@/components/InsightsCard';
import ExportButtons from '@/components/ExportButtons';
import { FunnelStep, FunnelData, FunnelPreset, Insight, DateRange } from '@/lib/types';
import { generateFunnelInsights } from '@/lib/insights-generator';
import { downloadCSV, downloadPPT } from '@/lib/export';

export default function FunnelPage() {
  const [dateRange, setDateRange] = useState<DateRange>({
    startDate: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0],
  });
  
  const [steps, setSteps] = useState<FunnelStep[]>([]);
  const [funnelData, setFunnelData] = useState<FunnelData | null>(null);
  const [insights, setInsights] = useState<Insight[]>([]);
  const [presets, setPresets] = useState<FunnelPreset[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // プリセット読み込み
  useEffect(() => {
    loadPresets();
  }, []);

  // 初期ファネルを設定
  useEffect(() => {
    if (presets.length > 0 && steps.length === 0) {
      setSteps(presets[0].steps);
    }
  }, [presets]);

  // データ取得
  useEffect(() => {
    if (steps.length > 0) {
      fetchFunnelData();
    }
  }, [steps, dateRange]);

  const loadPresets = async () => {
    try {
      const response = await fetch('/api/presets/funnel');
      const data = await response.json();
      if (data.success) {
        setPresets(data.data);
      }
    } catch (error) {
      console.error('Failed to load presets:', error);
    }
  };

  const fetchFunnelData = async () => {
    if (steps.length === 0) return;

    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/ga4/funnel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          steps,
          startDate: dateRange.startDate,
          endDate: dateRange.endDate,
        }),
      });

      const data = await response.json();
      
      if (data.success) {
        setFunnelData(data.data);
        setInsights(generateFunnelInsights(data.data));
      } else {
        setError(data.error || 'データの取得に失敗しました');
      }
    } catch (error) {
      console.error('Funnel data fetch error:', error);
      setError('データの取得中にエラーが発生しました');
    } finally {
      setLoading(false);
    }
  };

  const handleLoadPreset = (preset: FunnelPreset) => {
    setSteps(preset.steps);
  };

  const handleExportCSV = () => {
    if (!funnelData) return;

    const csvData = funnelData.steps.map(step => ({
      ステップ名: step.step.name,
      タイプ: step.step.type === 'pageview' ? 'ページビュー' : 'イベント',
      条件: step.step.condition.value,
      流入数: step.entries,
      完了数: step.completions,
      離脱数: step.dropoffs,
      離脱率: `${step.dropoffRate.toFixed(1)}%`,
      CV率: `${step.conversionRate.toFixed(1)}%`,
    }));

    downloadCSV(csvData, 'ファネル分析', insights);
  };

  const handleExportPPT = () => {
    if (!funnelData) return;

    downloadPPT(
      'ファネル分析レポート',
      {
        totalSessions: funnelData.totalEntries,
        totalUsers: funnelData.totalEntries,
        totalConversions: funnelData.steps[funnelData.steps.length - 1].entries,
        overallConversionRate: funnelData.overallConversionRate,
        avgBounceRate: 0,
        avgSessionDuration: 0,
      },
      funnelData,
      undefined,
      undefined,
      insights
    );
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* ヘッダー */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">ファネル探索</h2>
          <p className="text-gray-600 mt-1">
            ユーザーゴール達成までの行動追跡と離脱ポイントの特定
          </p>
        </div>
        <ExportButtons
          onExportCSV={handleExportCSV}
          onExportPPT={handleExportPPT}
          disabled={!funnelData}
        />
      </div>

      {/* 日付範囲選択 */}
      <DateRangeSelector dateRange={dateRange} onDateRangeChange={setDateRange} />

      {/* ファネルビルダー */}
      <FunnelBuilder
        steps={steps}
        onStepsChange={setSteps}
        onLoadPreset={handleLoadPreset}
        presets={presets}
      />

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

      {/* ファネルチャート */}
      {!loading && funnelData && (
        <>
          <FunnelChart data={funnelData.steps} />
          
          {/* インサイト */}
          <InsightsCard insights={insights} />
        </>
      )}

      {/* データがない場合 */}
      {!loading && !funnelData && steps.length === 0 && (
        <div className="bg-gray-50 rounded-lg p-12 text-center">
          <p className="text-gray-600">
            ファネルステップを設定してください
          </p>
        </div>
      )}
    </div>
  );
}
