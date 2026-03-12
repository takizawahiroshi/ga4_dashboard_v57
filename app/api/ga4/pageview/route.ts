import { NextRequest, NextResponse } from 'next/server';
import { getPageViewData } from '@/lib/ga4';
import { APIResponse, PageViewData } from '@/lib/types';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const pagePathFilter = searchParams.get('pagePath') || undefined;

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

    const pageViewData = await getPageViewData(
      propertyId,
      { startDate, endDate },
      pagePathFilter
    );

    return NextResponse.json<APIResponse<PageViewData[]>>({
      success: true,
      data: pageViewData,
      mode: 'live',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('PageView API error:', error);
    return NextResponse.json<APIResponse<null>>({
      success: false,
      error: error instanceof Error ? error.message : 'データ取得に失敗しました',
    }, { status: 500 });
  }
}
