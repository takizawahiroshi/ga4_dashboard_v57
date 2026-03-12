// app/api/ga4/realtime/route.ts - リアルタイムデータ取得API

import { NextRequest, NextResponse } from 'next/server';
import { fetchRealtimeData } from '@/lib/bigquery-client';
import { getCurrentPropertyId } from '@/lib/property-manager';
import { RealtimeData } from '@/lib/types';

export const dynamic = 'force-dynamic';

// リアルタイムデータのメモリキャッシュ（30秒）
let realtimeCache: { data: RealtimeData; timestamp: number } | null = null;
const REALTIME_CACHE_TTL = 30 * 1000; // 30秒

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const propertyId = searchParams.get('propertyId') || getCurrentPropertyId();
    const noCache = searchParams.get('noCache') === 'true';

    console.log(`[Realtime API] Fetching for property: ${propertyId}`);

    // キャッシュチェック
    if (!noCache && realtimeCache && Date.now() - realtimeCache.timestamp < REALTIME_CACHE_TTL) {
      console.log('[Realtime API] Returning cached data');
      return NextResponse.json({
        success: true,
        data: realtimeCache.data,
        cached: true,
      });
    }

    try {
      const rawData = await fetchRealtimeData(propertyId);
      
      const data: RealtimeData = {
        ...rawData,
        lastUpdated: new Date().toISOString(),
      };

      // キャッシュを更新
      realtimeCache = { data, timestamp: Date.now() };

      return NextResponse.json({
        success: true,
        data,
        propertyId,
      });
    } catch (error) {
      console.error('[Realtime API] Error fetching realtime data:', error);
      
      // エラー時はデモデータを返す
      const demoData: RealtimeData = {
        activeUsers: Math.floor(Math.random() * 50) + 10,
        recentSessions: Math.floor(Math.random() * 100) + 20,
        recentConversions: Math.floor(Math.random() * 10),
        topPages: [
          { path: 'ホーム', views: Math.floor(Math.random() * 50) + 10 },
          { path: '製品一覧', views: Math.floor(Math.random() * 30) + 5 },
          { path: 'お問い合わせ', views: Math.floor(Math.random() * 20) + 3 },
        ],
        lastUpdated: new Date().toISOString(),
      };

      return NextResponse.json({
        success: true,
        data: demoData,
        isDemo: true,
        message: 'リアルタイムデータが取得できないためデモデータを表示',
      });
    }
  } catch (error) {
    console.error('[Realtime API] Error:', error);
    
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
