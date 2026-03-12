// lib/hooks/useRealtimeData.ts - リアルタイムデータ更新フック

import { useState, useEffect, useCallback, useRef } from 'react';
import { RealtimeData } from '@/lib/types';

interface UseRealtimeDataOptions {
  propertyId?: string;
  enabled?: boolean;
  refreshInterval?: number; // ミリ秒
}

interface UseRealtimeDataReturn {
  data: RealtimeData | null;
  loading: boolean;
  error: string | null;
  lastUpdated: Date | null;
  isDemo: boolean;
  refresh: () => Promise<void>;
  startAutoRefresh: () => void;
  stopAutoRefresh: () => void;
  isAutoRefreshing: boolean;
}

export function useRealtimeData({
  propertyId,
  enabled = true,
  refreshInterval = 30000, // デフォルト30秒
}: UseRealtimeDataOptions = {}): UseRealtimeDataReturn {
  const [data, setData] = useState<RealtimeData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [isDemo, setIsDemo] = useState(false);
  const [isAutoRefreshing, setIsAutoRefreshing] = useState(false);
  
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const mountedRef = useRef(true);

  // データを取得
  const fetchData = useCallback(async () => {
    if (!enabled) return;
    
    setLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams();
      if (propertyId) {
        params.append('propertyId', propertyId);
      }

      const response = await fetch(`/api/ga4/realtime?${params}`);
      const result = await response.json();

      if (!mountedRef.current) return;

      if (result.success) {
        setData(result.data);
        setLastUpdated(new Date());
        setIsDemo(result.isDemo || false);
        console.log('[Realtime] Data updated:', result.data);
      } else {
        throw new Error(result.error || 'リアルタイムデータの取得に失敗しました');
      }
    } catch (err) {
      if (!mountedRef.current) return;
      console.error('[Realtime] Error:', err);
      setError(err instanceof Error ? err.message : 'エラーが発生しました');
    } finally {
      if (mountedRef.current) {
        setLoading(false);
      }
    }
  }, [enabled, propertyId]);

  // 手動リフレッシュ
  const refresh = useCallback(async () => {
    await fetchData();
  }, [fetchData]);

  // 自動更新を開始
  const startAutoRefresh = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }

    console.log(`[Realtime] Starting auto-refresh every ${refreshInterval}ms`);
    setIsAutoRefreshing(true);
    
    // 即座に最初のフェッチ
    fetchData();
    
    // 定期的にフェッチ
    intervalRef.current = setInterval(() => {
      fetchData();
    }, refreshInterval);
  }, [fetchData, refreshInterval]);

  // 自動更新を停止
  const stopAutoRefresh = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    setIsAutoRefreshing(false);
    console.log('[Realtime] Auto-refresh stopped');
  }, []);

  // 初期フェッチ
  useEffect(() => {
    mountedRef.current = true;
    
    if (enabled) {
      fetchData();
    }

    return () => {
      mountedRef.current = false;
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [enabled, fetchData]);

  return {
    data,
    loading,
    error,
    lastUpdated,
    isDemo,
    refresh,
    startAutoRefresh,
    stopAutoRefresh,
    isAutoRefreshing,
  };
}

export default useRealtimeData;
