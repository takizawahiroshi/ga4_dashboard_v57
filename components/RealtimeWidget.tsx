// components/RealtimeWidget.tsx - リアルタイムデータウィジェット

'use client';

import { useState } from 'react';
import { Activity, Users, Target, TrendingUp, RefreshCw, Play, Pause, Radio } from 'lucide-react';
import { useRealtimeData } from '@/lib/hooks/useRealtimeData';

interface RealtimeWidgetProps {
  propertyId?: string;
  refreshInterval?: number;
  showTopPages?: boolean;
  compact?: boolean;
}

export default function RealtimeWidget({
  propertyId,
  refreshInterval = 30000,
  showTopPages = true,
  compact = false,
}: RealtimeWidgetProps) {
  const [enabled, setEnabled] = useState(true);
  
  const {
    data,
    loading,
    error,
    lastUpdated,
    isDemo,
    refresh,
    startAutoRefresh,
    stopAutoRefresh,
    isAutoRefreshing,
  } = useRealtimeData({
    propertyId,
    enabled,
    refreshInterval,
  });

  // 自動更新トグル
  const handleToggleAutoRefresh = () => {
    if (isAutoRefreshing) {
      stopAutoRefresh();
    } else {
      startAutoRefresh();
    }
  };

  // コンパクトモード
  if (compact) {
    return (
      <div className="bg-gradient-to-r from-blue-600 to-indigo-600 rounded-xl p-4 text-white">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Radio className="w-4 h-4 animate-pulse" />
            <span className="text-sm font-medium">リアルタイム</span>
          </div>
          <button
            onClick={refresh}
            disabled={loading}
            className="p-1 hover:bg-white/20 rounded transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
        
        <div className="grid grid-cols-3 gap-3">
          <div className="text-center">
            <p className="text-2xl font-bold">{data?.activeUsers || 0}</p>
            <p className="text-xs text-white/70">アクティブ</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold">{data?.recentSessions || 0}</p>
            <p className="text-xs text-white/70">セッション</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold">{data?.recentConversions || 0}</p>
            <p className="text-xs text-white/70">CV</p>
          </div>
        </div>
        
        {isDemo && (
          <p className="text-xs text-white/50 mt-2 text-center">デモデータ</p>
        )}
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
      {/* ヘッダー */}
      <div className="bg-gradient-to-r from-blue-600 to-indigo-600 px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/20 rounded-lg">
              <Radio className="w-5 h-5 text-white animate-pulse" />
            </div>
            <div>
              <h3 className="text-white font-semibold">リアルタイム</h3>
              <p className="text-white/70 text-xs">
                {lastUpdated 
                  ? `最終更新: ${lastUpdated.toLocaleTimeString('ja-JP')}`
                  : '読み込み中...'}
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            {/* 自動更新トグル */}
            <button
              onClick={handleToggleAutoRefresh}
              className={`p-2 rounded-lg transition-colors ${
                isAutoRefreshing
                  ? 'bg-white/20 text-white'
                  : 'bg-white/10 text-white/70 hover:bg-white/20 hover:text-white'
              }`}
              title={isAutoRefreshing ? '自動更新を停止' : '自動更新を開始'}
            >
              {isAutoRefreshing ? (
                <Pause className="w-4 h-4" />
              ) : (
                <Play className="w-4 h-4" />
              )}
            </button>
            
            {/* 手動更新 */}
            <button
              onClick={refresh}
              disabled={loading}
              className="p-2 bg-white/10 hover:bg-white/20 rounded-lg transition-colors"
              title="更新"
            >
              <RefreshCw className={`w-4 h-4 text-white ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>
      </div>

      {/* コンテンツ */}
      <div className="p-6">
        {error ? (
          <div className="text-center py-4">
            <p className="text-red-600 text-sm">{error}</p>
            <button
              onClick={refresh}
              className="mt-2 text-blue-600 text-sm hover:underline"
            >
              再試行
            </button>
          </div>
        ) : (
          <>
            {/* メトリクス */}
            <div className="grid grid-cols-3 gap-4 mb-6">
              <div className="text-center p-4 bg-blue-50 rounded-xl">
                <div className="flex items-center justify-center gap-2 text-blue-600 mb-2">
                  <Users className="w-5 h-5" />
                </div>
                <p className="text-3xl font-bold text-blue-700">
                  {data?.activeUsers || 0}
                </p>
                <p className="text-xs text-blue-600 mt-1">アクティブユーザー</p>
              </div>
              
              <div className="text-center p-4 bg-green-50 rounded-xl">
                <div className="flex items-center justify-center gap-2 text-green-600 mb-2">
                  <Activity className="w-5 h-5" />
                </div>
                <p className="text-3xl font-bold text-green-700">
                  {data?.recentSessions || 0}
                </p>
                <p className="text-xs text-green-600 mt-1">セッション (30分)</p>
              </div>
              
              <div className="text-center p-4 bg-purple-50 rounded-xl">
                <div className="flex items-center justify-center gap-2 text-purple-600 mb-2">
                  <Target className="w-5 h-5" />
                </div>
                <p className="text-3xl font-bold text-purple-700">
                  {data?.recentConversions || 0}
                </p>
                <p className="text-xs text-purple-600 mt-1">コンバージョン</p>
              </div>
            </div>

            {/* トップページ */}
            {showTopPages && data?.topPages && data.topPages.length > 0 && (
              <div>
                <h4 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
                  <TrendingUp className="w-4 h-4" />
                  人気ページ (直近30分)
                </h4>
                <div className="space-y-2">
                  {data.topPages.map((page, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-sm font-medium text-gray-500 w-5">
                          {index + 1}
                        </span>
                        <span className="text-sm text-gray-700 truncate max-w-[200px]">
                          {page.path}
                        </span>
                      </div>
                      <span className="text-sm font-semibold text-gray-900">
                        {page.views}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* デモデータ警告 */}
            {isDemo && (
              <div className="mt-4 p-3 bg-amber-50 rounded-lg border border-amber-200">
                <p className="text-xs text-amber-700 text-center">
                  ⚠️ リアルタイムデータが取得できないためデモデータを表示しています
                </p>
              </div>
            )}
          </>
        )}
      </div>

      {/* フッター */}
      <div className="px-6 py-3 bg-gray-50 border-t border-gray-100">
        <div className="flex items-center justify-between text-xs text-gray-500">
          <span>
            {isAutoRefreshing 
              ? `自動更新: ${refreshInterval / 1000}秒間隔` 
              : '自動更新: 停止中'}
          </span>
          <span>
            {loading ? '更新中...' : 'データ取得完了'}
          </span>
        </div>
      </div>
    </div>
  );
}
