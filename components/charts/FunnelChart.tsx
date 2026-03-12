'use client';

import { FunnelStepData } from '@/lib/types';

interface FunnelChartProps {
  data: FunnelStepData[];
  className?: string;
}

export default function FunnelChart({ data, className = '' }: FunnelChartProps) {
  if (!data || data.length === 0) {
    return (
      <div className={`bg-gray-50 rounded-lg p-8 text-center ${className}`}>
        <p className="text-gray-500">データがありません</p>
      </div>
    );
  }

  const maxEntries = data[0].entries;

  return (
    <div className={`bg-white p-6 rounded-lg ${className}`}>
      <div className="space-y-4">
        {data.map((step, index) => {
          const widthPercentage = (step.entries / maxEntries) * 100;
          const isLastStep = index === data.length - 1;

          return (
            <div key={step.step.id}>
              {/* ステップバー */}
              <div className="relative">
                <div
                  className="bg-gradient-to-r from-blue-500 to-blue-600 rounded-lg shadow-md transition-all hover:shadow-lg"
                  style={{ width: `${widthPercentage}%`, minWidth: '200px' }}
                >
                  <div className="p-4 text-white">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-semibold text-lg">{step.step.name}</div>
                        <div className="text-sm opacity-90">
                          {step.entries.toLocaleString()} セッション
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-2xl font-bold">
                          {step.conversionRate.toFixed(1)}%
                        </div>
                        <div className="text-xs opacity-90">CV率</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* 離脱表示 */}
              {!isLastStep && step.dropoffRate > 0 && (
                <div className="ml-4 mt-2 flex items-center space-x-2 text-sm">
                  <div className="flex items-center space-x-1 text-red-600">
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                      <path
                        fillRule="evenodd"
                        d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                        clipRule="evenodd"
                      />
                    </svg>
                    <span className="font-semibold">
                      {step.dropoffs.toLocaleString()} 離脱
                    </span>
                    <span className="text-gray-600">
                      ({step.dropoffRate.toFixed(1)}%)
                    </span>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* サマリー */}
      <div className="mt-6 pt-6 border-t border-gray-200">
        <div className="grid grid-cols-3 gap-4 text-center">
          <div>
            <div className="text-sm text-gray-600">開始</div>
            <div className="text-2xl font-bold text-gray-900">
              {data[0].entries.toLocaleString()}
            </div>
          </div>
          <div>
            <div className="text-sm text-gray-600">完了</div>
            <div className="text-2xl font-bold text-green-600">
              {data[data.length - 1].entries.toLocaleString()}
            </div>
          </div>
          <div>
            <div className="text-sm text-gray-600">全体CV率</div>
            <div className="text-2xl font-bold text-blue-600">
              {((data[data.length - 1].entries / data[0].entries) * 100).toFixed(1)}%
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
