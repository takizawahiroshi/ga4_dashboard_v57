// lib/cache.ts - データキャッシュ機能

import { DashboardData } from './types';

interface CacheEntry {
  data: DashboardData;
  timestamp: number;
  expiresAt: number;
}

const cache = new Map<string, CacheEntry>();

// キャッシュの有効期限（5分）
const CACHE_TTL = 5 * 60 * 1000;

// キャッシュキーを生成
export function getCacheKey(propertyId: string, startDate: string, endDate: string): string {
  return `${propertyId}:${startDate}:${endDate}`;
}

// キャッシュからデータを取得
export function getFromCache(key: string): DashboardData | null {
  const entry = cache.get(key);
  
  if (!entry) {
    return null;
  }
  
  // 有効期限切れチェック
  if (Date.now() > entry.expiresAt) {
    cache.delete(key);
    return null;
  }
  
  console.log(`[Cache] Hit: ${key}`);
  return entry.data;
}

// キャッシュにデータを保存
export function setToCache(key: string, data: DashboardData): void {
  const now = Date.now();
  cache.set(key, {
    data,
    timestamp: now,
    expiresAt: now + CACHE_TTL,
  });
  console.log(`[Cache] Set: ${key}`);
}

// キャッシュをクリア
export function clearCache(): void {
  cache.clear();
  console.log('[Cache] Cleared all entries');
}

// 特定のプロパティのキャッシュをクリア
export function clearPropertyCache(propertyId: string): void {
  const keysToDelete: string[] = [];
  cache.forEach((_, key) => {
    if (key.startsWith(propertyId + ':')) {
      keysToDelete.push(key);
    }
  });
  keysToDelete.forEach(key => cache.delete(key));
  console.log(`[Cache] Cleared entries for property: ${propertyId}`);
}

// キャッシュの統計を取得
export function getCacheStats(): { size: number; keys: string[] } {
  const keys: string[] = [];
  cache.forEach((_, key) => keys.push(key));
  return {
    size: cache.size,
    keys,
  };
}

// エイリアス（互換性のため）
export const getCache = getFromCache;
export const DataCache = {
  get: getFromCache,
  set: setToCache,
  clear: clearCache,
  stats: getCacheStats,
};

// cachedFetch関数（互換性のため）
export async function cachedFetch<T>(
  key: string, 
  fetchFn: () => Promise<T>,
  ttl: number = CACHE_TTL
): Promise<T> {
  const cached = cache.get(key);
  if (cached && Date.now() < cached.expiresAt) {
    return cached.data as T;
  }
  const data = await fetchFn();
  return data;
}
