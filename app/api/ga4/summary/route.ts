import { NextRequest, NextResponse } from 'next/server';
import { getExecutiveSummary } from '@/lib/ga4';
import { APIResponse, ExecutiveSummary } from '@/lib/types';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');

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

    const summary = await getExecutiveSummary(propertyId, { startDate, endDate });

    return NextResponse.json<APIResponse<ExecutiveSummary>>({
      success: true,
      data: summary,
      mode: 'live',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Summary API error:', error);
    return NextResponse.json<APIResponse<null>>({
      success: false,
      error: error instanceof Error ? error.message : 'データ取得に失敗しました',
    }, { status: 500 });
  }
}
