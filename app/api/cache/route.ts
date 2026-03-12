// app/api/cache/route.ts - キャッシュ管理API

import { NextRequest, NextResponse } from 'next/server';
import { getCacheStats, clearCache, getCache } from '@/lib/cache';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

// キャッシュ統計を取得
export async function GET(request: NextRequest) {
  try {
    const stats = getCacheStats();
    
    return NextResponse.json({
      success: true,
      data: stats,
    });
  } catch (error) {
    console.error('[Cache API] Error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to get cache stats' },
      { status: 500 }
    );
  }
}

// キャッシュをクリア
export async function DELETE(request: NextRequest) {
  try {
    clearCache();
    
    return NextResponse.json({
      success: true,
      message: 'Cache cleared',
    });
  } catch (error) {
    console.error('[Cache API] Error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to clear cache' },
      { status: 500 }
    );
  }
}
