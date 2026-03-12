// components/DataSourceSelector.tsx - データソース選択コンポーネント

'use client';

import { useState } from 'react';
import { Database, Cloud, Zap, Settings, Check } from 'lucide-react';
import { DataSource } from '@/lib/types';

interface DataSourceSelectorProps {
  currentSource: DataSource;
  onSourceChange: (source: DataSource) => void;
  disabled?: boolean;
}

export default function DataSourceSelector({
  currentSource,
  onSourceChange,
  disabled = false,
}: DataSourceSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);

  const sources: { value: DataSource; label: string; icon: typeof Database; description: string }[] = [
    {
      value: 'auto',
      label: '自動選択',
      icon: Zap,
      description: 'BigQuery優先、フォールバックでGA4 API',
    },
    {
      value: 'bigquery',
      label: 'BigQuery',
      icon: Database,
      description: 'Google BigQueryから直接データ取得',
    },
    {
      value: 'ga4api',
      label: 'GA4 Data API',
      icon: Cloud,
      description: 'Google Analytics Data APIを使用',
    },
  ];

  const currentSourceInfo = sources.find((s) => s.value === currentSource);

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        disabled={disabled}
        className={`
          flex items-center gap-2 px-3 py-2 rounded-lg border transition-colors
          ${disabled 
            ? 'bg-gray-100 text-gray-400 cursor-not-allowed' 
            : 'bg-white text-gray-700 border-gray-200 hover:border-blue-300 hover:text-blue-600'
          }
        `}
      >
        {currentSourceInfo && (
          <>
            <currentSourceInfo.icon className="w-4 h-4" />
            <span className="text-sm font-medium">{currentSourceInfo.label}</span>
          </>
        )}
        <Settings className="w-4 h-4 ml-1" />
      </button>

      {isOpen && (
        <>
          {/* オーバーレイ */}
          <div
            className="fixed inset-0 z-40"
            onClick={() => setIsOpen(false)}
          />

          {/* ドロップダウン */}
          <div className="absolute right-0 mt-2 w-72 bg-white rounded-xl shadow-lg border border-gray-200 z-50 overflow-hidden">
            <div className="px-4 py-3 bg-gray-50 border-b border-gray-100">
              <h4 className="font-semibold text-gray-900 text-sm">データソース</h4>
              <p className="text-xs text-gray-500 mt-0.5">データの取得元を選択</p>
            </div>

            <div className="p-2">
              {sources.map((source) => {
                const isSelected = currentSource === source.value;
                return (
                  <button
                    key={source.value}
                    onClick={() => {
                      onSourceChange(source.value);
                      setIsOpen(false);
                    }}
                    className={`
                      w-full flex items-start gap-3 p-3 rounded-lg text-left transition-colors
                      ${isSelected 
                        ? 'bg-blue-50 border border-blue-200' 
                        : 'hover:bg-gray-50 border border-transparent'
                      }
                    `}
                  >
                    <div className={`
                      p-2 rounded-lg flex-shrink-0
                      ${isSelected ? 'bg-blue-100 text-blue-600' : 'bg-gray-100 text-gray-600'}
                    `}>
                      <source.icon className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className={`font-medium text-sm ${isSelected ? 'text-blue-700' : 'text-gray-900'}`}>
                          {source.label}
                        </span>
                        {isSelected && <Check className="w-4 h-4 text-blue-600" />}
                      </div>
                      <p className="text-xs text-gray-500 mt-0.5">
                        {source.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="px-4 py-3 bg-gray-50 border-t border-gray-100">
              <p className="text-xs text-gray-500">
                💡 BigQueryはより高速で詳細なデータを提供しますが、設定が必要です
              </p>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
