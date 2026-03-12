import { NextRequest, NextResponse } from 'next/server';
import { updatePropertyName, deleteProperty } from '@/lib/property-manager';
import { APIResponse } from '@/lib/types';

// プロパティ名更新
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { propertyId, name } = body;

    if (!propertyId || !name) {
      return NextResponse.json<APIResponse<null>>({
        success: false,
        error: 'プロパティIDと名前を指定してください',
      }, { status: 400 });
    }

    if (name.length > 30) {
      return NextResponse.json<APIResponse<null>>({
        success: false,
        error: 'プロパティ名は30文字以内で指定してください',
      }, { status: 400 });
    }

    updatePropertyName(propertyId, name);

    return NextResponse.json<APIResponse<{ message: string }>>({
      success: true,
      data: { message: 'プロパティ名を更新しました' },
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Property update error:', error);
    return NextResponse.json<APIResponse<null>>({
      success: false,
      error: error instanceof Error ? error.message : 'プロパティ名の更新に失敗しました',
    }, { status: 500 });
  }
}

// プロパティ削除
export async function DELETE(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const propertyId = searchParams.get('propertyId');

    if (!propertyId) {
      return NextResponse.json<APIResponse<null>>({
        success: false,
        error: 'プロパティIDが指定されていません',
      }, { status: 400 });
    }

    deleteProperty(propertyId);

    return NextResponse.json<APIResponse<{ message: string }>>({
      success: true,
      data: { message: 'プロパティを削除しました' },
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Property delete error:', error);
    return NextResponse.json<APIResponse<null>>({
      success: false,
      error: error instanceof Error ? error.message : 'プロパティの削除に失敗しました',
    }, { status: 500 });
  }
}
