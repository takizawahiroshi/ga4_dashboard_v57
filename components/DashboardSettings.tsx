// components/DashboardSettings.tsx - ダッシュボード設定パネル

'use client';

import { useState, useEffect } from 'react';
import {
  Settings,
  X,
  Database,
  RefreshCw,
  Clock,
  Eye,
  Save,
  RotateCcw,
} from 'lucide-react';
import { DataSource, DashboardSettings } from '@/lib/types';

interface DashboardSettingsProps {
  onSettingsChange?: (settings: DashboardSettings) => void;
}

const DEFAULT_SETTINGS: DashboardSettings = {
  dataSource: 'auto',
  cacheEnabled: true,
  realtimeEnabled: true,
  refreshInterval: 30,
};

export default function DashboardSettingsPanel({
  onSettingsChange,
}: DashboardSettingsProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [settings, setSettings] = useState<DashboardSettings>(DEFAULT_SETTINGS);
  const [hasChanges, setHasChanges] = useState(false);

  // ローカルストレージから設定を読み込む
  useEffect(() => {
    const savedSettings = localStorage.getItem('dashboardSettings');
    if (savedSettings) {
      try {
        const parsed = JSON.parse(savedSettings);
        setSettings(parsed);
      } catch (e) {
        console.error('[Settings] Failed to parse saved settings:', e);
      }
    }
  }, []);

  // 設定を更新
  const updateSetting = <K extends keyof DashboardSettings>(
    key: K,
    value: DashboardSettings[K]
  ) => {
    setSettings((prev) => ({
      ...prev,
      [key]: value,
    }));
    setHasChanges(true);
  };

  // 設定を保存
  const saveSettings = () => {
    localStorage.setItem('dashboardSettings', JSON.stringify(settings));
    setHasChanges(false);
    onSettingsChange?.(settings);
    setIsOpen(false);
  };

  // デフォルトにリセット
  const resetToDefault = () => {
    setSettings(DEFAULT_SETTINGS);
    setHasChanges(true);
  };

  return (
    <>
      {/* 設定ボタン */}
      <button
        onClick={() => setIsOpen(true)}
        className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
        title="ダッシュボード設定"
      >
        <Settings className="w-5 h-5" />
      </button>

      {/* モーダル */}
      {isOpen && (
        <div className="modal-overlay" onClick={() => setIsOpen(false)}>
          <div
            className="modal-content w-full max-w-md mx-4"
            onClick={(e) => e.stopPropagation()}
          >
            {/* ヘッダー */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <Settings className="w-5 h-5 text-blue-600" />
                </div>
                <h2 className="text-lg font-semibold text-gray-900">
                  ダッシュボード設定
                </h2>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="p-2 text-gray-400 hover:text-gray-600 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* コンテンツ */}
            <div className="px-6 py-4 space-y-6">
              {/* データソース */}
              <div>
                <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-3">
                  <Database className="w-4 h-4" />
                  データソース
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { value: 'auto', label: '自動' },
                    { value: 'ga4api', label: 'GA4 API' },
                    { value: 'bigquery', label: 'BigQuery' },
                  ].map((option) => (
                    <button
                      key={option.value}
                      onClick={() => updateSetting('dataSource', option.value as DataSource)}
                      className={`px-4 py-2 text-sm rounded-lg border-2 transition-all ${
                        settings.dataSource === option.value
                          ? 'border-blue-500 bg-blue-50 text-blue-700'
                          : 'border-gray-200 text-gray-600 hover:border-gray-300'
                      }`}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
                <p className="mt-2 text-xs text-gray-500">
                  「自動」は利用可能なソースを自動選択します
                </p>
              </div>

              {/* キャッシュ設定 */}
              <div>
                <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-3">
                  <RefreshCw className="w-4 h-4" />
                  キャッシュ
                </label>
                <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div>
                    <p className="text-sm text-gray-700">データキャッシュを有効化</p>
                    <p className="text-xs text-gray-500 mt-1">
                      同じ期間のデータを5分間キャッシュします
                    </p>
                  </div>
                  <button
                    onClick={() => updateSetting('cacheEnabled', !settings.cacheEnabled)}
                    className={`relative w-12 h-6 rounded-full transition-colors ${
                      settings.cacheEnabled ? 'bg-blue-600' : 'bg-gray-300'
                    }`}
                  >
                    <span
                      className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform ${
                        settings.cacheEnabled ? 'translate-x-6' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              </div>

              {/* リアルタイム設定 */}
              <div>
                <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-3">
                  <Eye className="w-4 h-4" />
                  リアルタイムデータ
                </label>
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                    <div>
                      <p className="text-sm text-gray-700">リアルタイムウィジェットを表示</p>
                      <p className="text-xs text-gray-500 mt-1">
                        直近30分のアクティブデータを表示
                      </p>
                    </div>
                    <button
                      onClick={() => updateSetting('realtimeEnabled', !settings.realtimeEnabled)}
                      className={`relative w-12 h-6 rounded-full transition-colors ${
                        settings.realtimeEnabled ? 'bg-blue-600' : 'bg-gray-300'
                      }`}
                    >
                      <span
                        className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform ${
                          settings.realtimeEnabled ? 'translate-x-6' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>

                  {settings.realtimeEnabled && (
                    <div className="p-4 bg-gray-50 rounded-lg animate-fade-in">
                      <div className="flex items-center gap-2 mb-2">
                        <Clock className="w-4 h-4 text-gray-500" />
                        <p className="text-sm text-gray-700">更新間隔</p>
                      </div>
                      <select
                        value={settings.refreshInterval}
                        onChange={(e) => updateSetting('refreshInterval', Number(e.target.value))}
                        className="w-full custom-select"
                      >
                        <option value={15}>15秒</option>
                        <option value={30}>30秒</option>
                        <option value={60}>1分</option>
                        <option value={120}>2分</option>
                        <option value={300}>5分</option>
                      </select>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* フッター */}
            <div className="flex items-center justify-between px-6 py-4 border-t border-gray-100 bg-gray-50">
              <button
                onClick={resetToDefault}
                className="flex items-center gap-2 px-4 py-2 text-sm text-gray-600 hover:text-gray-900 transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                デフォルトに戻す
              </button>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-200 rounded-lg transition-colors"
                >
                  キャンセル
                </button>
                <button
                  onClick={saveSettings}
                  disabled={!hasChanges}
                  className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Save className="w-4 h-4" />
                  保存
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
