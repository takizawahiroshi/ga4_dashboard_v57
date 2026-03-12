import { NextRequest, NextResponse } from 'next/server';
import { getFunnelData } from '@/lib/ga4';
import { FunnelStep, APIResponse, FunnelData } from '@/lib/types';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { steps, startDate, endDate } = body;

    if (!steps || !Array.isArray(steps) || steps.length === 0) {
      return NextResponse.json<APIResponse<null>>({
        success: false,
        error: 'ファネルステップが指定されていません',
      }, { status: 400 });
    }

    if (!startDate || !endDate) {
      return NextResponse.json<APIResponse<null>>({
        success: false,
        error: '日付範囲が指定されていません',
      }, { status: 400 });
    }

    const propertyId = process.env.GA4_PROPERTY_ID;
    if (!propertyId) {
      return NextResponse.json<APIResponse<null>>({
        success: false,
        error: 'GA4プロパティIDが設定されていません',
      }, { status: 500 });
    }

    const funnelData = await getFunnelData(
      propertyId,
      steps as FunnelStep[],
      { startDate, endDate }
    );

    return NextResponse.json<APIResponse<FunnelData>>({
      success: true,
      data: funnelData,
      mode: 'live',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Funnel API error:', error);
    return NextResponse.json<APIResponse<null>>({
      success: false,
      error: error instanceof Error ? error.message : 'データ取得に失敗しました',
    }, { status: 500 });
  }
}
