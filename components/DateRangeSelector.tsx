'use client';

import { useState } from 'react';
import { Calendar } from 'lucide-react';
import { DateRange } from '@/lib/types';

interface DateRangeSelectorProps {
  dateRange: DateRange;
  onDateRangeChange: (dateRange: DateRange) => void;
}

type PresetPeriod = 30 | 60 | 90 | 'custom';

export default function DateRangeSelector({ dateRange, onDateRangeChange }: DateRangeSelectorProps) {
  const [selectedPeriod, setSelectedPeriod] = useState<PresetPeriod>(90);
  const [showCustom, setShowCustom] = useState(false);
  const [customStart, setCustomStart] = useState(dateRange.startDate);
  const [customEnd, setCustomEnd] = useState(dateRange.endDate);

  const handlePresetChange = (days: number) => {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(endDate.getDate() - days);

    const newDateRange = {
      startDate: startDate.toISOString().split('T')[0],
      endDate: endDate.toISOString().split('T')[0],
    };

    setSelectedPeriod(days as PresetPeriod);
    setShowCustom(false);
    onDateRangeChange(newDateRange);
  };

  const handleCustomApply = () => {
    if (customStart && customEnd) {
      onDateRangeChange({
        startDate: customStart,
        endDate: customEnd,
      });
      setSelectedPeriod('custom');
      setShowCustom(false);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('ja-JP', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  return (
    <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center space-x-2">
          <Calendar className="w-5 h-5 text-gray-400" />
          <span className="text-sm font-medium text-gray-700">期間選択:</span>
        </div>

        <div className="flex items-center space-x-2 flex-wrap">
          <button
            onClick={() => handlePresetChange(30)}
            className={`px-4 py-2 text-sm font-medium rounded-lg border-2 transition-colors ${
              selectedPeriod === 30
                ? 'bg-blue-600 text-white border-blue-600'
                : 'bg-white text-gray-700 border-gray-300 hover:border-blue-400'
            }`}
          >
            30日
          </button>

          <button
            onClick={() => handlePresetChange(60)}
            className={`px-4 py-2 text-sm font-medium rounded-lg border-2 transition-colors ${
              selectedPeriod === 60
                ? 'bg-blue-600 text-white border-blue-600'
                : 'bg-white text-gray-700 border-gray-300 hover:border-blue-400'
            }`}
          >
            60日
          </button>

          <button
            onClick={() => handlePresetChange(90)}
            className={`px-4 py-2 text-sm font-medium rounded-lg border-2 transition-colors ${
              selectedPeriod === 90
                ? 'bg-blue-600 text-white border-blue-600'
                : 'bg-white text-gray-700 border-gray-300 hover:border-blue-400'
            }`}
          >
            90日
          </button>

          <button
            onClick={() => setShowCustom(!showCustom)}
            className={`px-4 py-2 text-sm font-medium rounded-lg border-2 transition-colors ${
              selectedPeriod === 'custom'
                ? 'bg-blue-600 text-white border-blue-600'
                : 'bg-white text-gray-700 border-gray-300 hover:border-blue-400'
            }`}
          >
            カスタム
          </button>
        </div>

        <div className="text-sm text-gray-600 bg-blue-50 px-3 py-1 rounded-full border border-blue-200">
          <span className="font-medium">選択中: </span>
          {selectedPeriod === 'custom' ? 'カスタム期間' : `過去${selectedPeriod}日`}
          <span className="text-gray-500 ml-2">
            ({formatDate(dateRange.startDate)} 〜 {formatDate(dateRange.endDate)})
          </span>
        </div>
      </div>

      {showCustom && (
        <div className="mt-4 p-4 bg-gray-50 rounded-lg border border-gray-200">
          <div className="flex items-center space-x-4 flex-wrap">
            <div className="flex items-center space-x-2">
              <label className="text-sm font-medium text-gray-700">開始日:</label>
              <input
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            <div className="flex items-center space-x-2">
              <label className="text-sm font-medium text-gray-700">終了日:</label>
              <input
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            <button
              onClick={handleCustomApply}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
            >
              適用
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
