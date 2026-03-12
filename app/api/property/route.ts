import { NextResponse } from 'next/server';
import { loadPropertyHistory, getCurrentPropertyId } from '@/lib/property-manager';
import { APIResponse } from '@/lib/types';

export async function GET() {
  try {
    const history = loadPropertyHistory();
    const currentId = getCurrentPropertyId();

    return NextResponse.json<APIResponse<{ currentId: string | null; history: any[] }>>({
      success: true,
      data: {
        currentId,
        history,
      },
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Property list error:', error);
    return NextResponse.json<APIResponse<null>>({
      success: false,
      error: error instanceof Error ? error.message : 'プロパティ一覧取得に失敗しました',
    }, { status: 500 });
  }
}
