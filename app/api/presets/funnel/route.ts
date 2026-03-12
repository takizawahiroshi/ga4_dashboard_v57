import { NextRequest, NextResponse } from 'next/server';
import {
  loadFunnelPresets,
  saveFunnelPreset,
  updateFunnelPreset,
  deleteFunnelPreset,
} from '@/lib/preset-manager';
import { APIResponse, FunnelPreset } from '@/lib/types';

// プリセット一覧取得
export async function GET() {
  try {
    const presets = loadFunnelPresets();

    return NextResponse.json<APIResponse<FunnelPreset[]>>({
      success: true,
      data: presets,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Funnel preset list error:', error);
    return NextResponse.json<APIResponse<null>>({
      success: false,
      error: error instanceof Error ? error.message : 'プリセット一覧取得に失敗しました',
    }, { status: 500 });
  }
}

// プリセット保存
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, description, steps } = body;

    if (!name || !steps || !Array.isArray(steps)) {
      return NextResponse.json<APIResponse<null>>({
        success: false,
        error: '名前とステップを指定してください',
      }, { status: 400 });
    }

    const preset = saveFunnelPreset({
      name,
      description: description || '',
      steps,
      lastUsed: new Date().toISOString(),
    });

    return NextResponse.json<APIResponse<FunnelPreset>>({
      success: true,
      data: preset,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Funnel preset save error:', error);
    return NextResponse.json<APIResponse<null>>({
      success: false,
      error: error instanceof Error ? error.message : 'プリセットの保存に失敗しました',
    }, { status: 500 });
  }
}

// プリセット更新
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, name, description, steps } = body;

    if (!id) {
      return NextResponse.json<APIResponse<null>>({
        success: false,
        error: 'プリセットIDが指定されていません',
      }, { status: 400 });
    }

    updateFunnelPreset(id, { name, description, steps });

    return NextResponse.json<APIResponse<{ message: string }>>({
      success: true,
      data: { message: 'プリセットを更新しました' },
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Funnel preset update error:', error);
    return NextResponse.json<APIResponse<null>>({
      success: false,
      error: error instanceof Error ? error.message : 'プリセットの更新に失敗しました',
    }, { status: 500 });
  }
}

// プリセット削除
export async function DELETE(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json<APIResponse<null>>({
        success: false,
        error: 'プリセットIDが指定されていません',
      }, { status: 400 });
    }

    deleteFunnelPreset(id);

    return NextResponse.json<APIResponse<{ message: string }>>({
      success: true,
      data: { message: 'プリセットを削除しました' },
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Funnel preset delete error:', error);
    return NextResponse.json<APIResponse<null>>({
      success: false,
      error: error instanceof Error ? error.message : 'プリセットの削除に失敗しました',
    }, { status: 500 });
  }
}
