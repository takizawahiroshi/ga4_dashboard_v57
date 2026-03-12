import { NextRequest, NextResponse } from 'next/server';
import { switchProperty } from '@/lib/property-manager';
import { APIResponse, PropertyEntry } from '@/lib/types';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { propertyId, name } = body;

    if (!propertyId) {
      return NextResponse.json<APIResponse<null>>({
        success: false,
        error: 'プロパティIDが指定されていません',
      }, { status: 400 });
    }

    if (!name || name.length > 30) {
      return NextResponse.json<APIResponse<null>>({
        success: false,
        error: 'プロパティ名は1〜30文字で指定してください',
      }, { status: 400 });
    }

    // プロパティIDが数字のみかチェック
    if (!/^\d+$/.test(propertyId)) {
      return NextResponse.json<APIResponse<null>>({
        success: false,
        error: 'プロパティIDは数字のみで指定してください',
      }, { status: 400 });
    }

    const entry = switchProperty(propertyId, name);

    return NextResponse.json<APIResponse<PropertyEntry>>({
      success: true,
      data: entry,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Property switch error:', error);
    return NextResponse.json<APIResponse<null>>({
      success: false,
      error: error instanceof Error ? error.message : 'プロパティ切り替えに失敗しました',
    }, { status: 500 });
  }
}
