import fs from 'fs';
import path from 'path';
import { FunnelPreset, PivotPreset, FunnelStep, PivotConfig } from './types';

const FUNNEL_PRESETS_FILE = path.join(process.cwd(), 'funnel-presets.json');
const PIVOT_PRESETS_FILE = path.join(process.cwd(), 'pivot-presets.json');

// ===========================
// ファネルプリセット管理
// ===========================
export function loadFunnelPresets(): FunnelPreset[] {
  try {
    if (fs.existsSync(FUNNEL_PRESETS_FILE)) {
      const data = fs.readFileSync(FUNNEL_PRESETS_FILE, 'utf-8');
      return JSON.parse(data);
    }
    return getDefaultFunnelPresets();
  } catch (error) {
    console.error('Error loading funnel presets:', error);
    return getDefaultFunnelPresets();
  }
}

export function saveFunnelPreset(preset: Omit<FunnelPreset, 'id' | 'createdAt'>): FunnelPreset {
  const presets = loadFunnelPresets();
  const newPreset: FunnelPreset = {
    ...preset,
    id: `funnel_${Date.now()}`,
    createdAt: new Date().toISOString(),
  };
  presets.push(newPreset);
  fs.writeFileSync(FUNNEL_PRESETS_FILE, JSON.stringify(presets, null, 2));
  return newPreset;
}

export function updateFunnelPreset(id: string, updates: Partial<FunnelPreset>): void {
  const presets = loadFunnelPresets();
  const index = presets.findIndex(p => p.id === id);
  if (index !== -1) {
    presets[index] = { ...presets[index], ...updates, lastUsed: new Date().toISOString() };
    fs.writeFileSync(FUNNEL_PRESETS_FILE, JSON.stringify(presets, null, 2));
  }
}

export function deleteFunnelPreset(id: string): void {
  const presets = loadFunnelPresets();
  const filtered = presets.filter(p => p.id !== id);
  fs.writeFileSync(FUNNEL_PRESETS_FILE, JSON.stringify(filtered, null, 2));
}

function getDefaultFunnelPresets(): FunnelPreset[] {
  return [
    {
      id: 'default_purchase',
      name: '購入ファネル（標準）',
      description: 'ECサイトの標準的な購入ファネル',
      steps: [
        {
          id: 'step_1',
          name: '商品ページ閲覧',
          type: 'pageview',
          condition: { type: 'contains', value: '/product/' },
          order: 1,
        },
        {
          id: 'step_2',
          name: 'カート追加',
          type: 'event',
          condition: { type: 'exact', value: 'add_to_cart' },
          order: 2,
        },
        {
          id: 'step_3',
          name: 'カート確認',
          type: 'pageview',
          condition: { type: 'exact', value: '/cart/' },
          order: 3,
        },
        {
          id: 'step_4',
          name: '情報入力',
          type: 'pageview',
          condition: { type: 'contains', value: '/checkout/info/' },
          order: 4,
        },
        {
          id: 'step_5',
          name: '決済',
          type: 'pageview',
          condition: { type: 'contains', value: '/checkout/payment/' },
          order: 5,
        },
        {
          id: 'step_6',
          name: '完了',
          type: 'pageview',
          condition: { type: 'contains', value: '/checkout/success/' },
          order: 6,
        },
      ],
      createdAt: new Date().toISOString(),
      lastUsed: new Date().toISOString(),
    },
    {
      id: 'default_registration',
      name: '会員登録ファネル',
      description: '会員登録の基本的なファネル',
      steps: [
        {
          id: 'step_1',
          name: '登録ページ',
          type: 'pageview',
          condition: { type: 'contains', value: '/register/' },
          order: 1,
        },
        {
          id: 'step_2',
          name: '情報入力',
          type: 'pageview',
          condition: { type: 'exact', value: '/contact/' },
          order: 2,
        },
        {
          id: 'step_3',
          name: '確認画面',
          type: 'pageview',
          condition: { type: 'exact', value: '/confirm/' },
          order: 3,
        },
        {
          id: 'step_4',
          name: '完了',
          type: 'pageview',
          condition: { type: 'exact', value: '/thanks/' },
          order: 4,
        },
      ],
      createdAt: new Date().toISOString(),
      lastUsed: new Date().toISOString(),
    },
    {
      id: 'default_contact',
      name: 'お問い合わせファネル',
      description: 'お問い合わせフォームのファネル',
      steps: [
        {
          id: 'step_1',
          name: 'お問い合わせページ',
          type: 'pageview',
          condition: { type: 'contains', value: '/contact/' },
          order: 1,
        },
        {
          id: 'step_2',
          name: '入力開始',
          type: 'event',
          condition: { type: 'exact', value: 'form_start' },
          order: 2,
        },
        {
          id: 'step_3',
          name: '確認画面',
          type: 'pageview',
          condition: { type: 'contains', value: '/confirm/' },
          order: 3,
        },
        {
          id: 'step_4',
          name: '送信完了',
          type: 'event',
          condition: { type: 'exact', value: 'form_submit' },
          order: 4,
        },
      ],
      createdAt: new Date().toISOString(),
      lastUsed: new Date().toISOString(),
    },
  ];
}

// ===========================
// ピボットプリセット管理
// ===========================
export function loadPivotPresets(): PivotPreset[] {
  try {
    if (fs.existsSync(PIVOT_PRESETS_FILE)) {
      const data = fs.readFileSync(PIVOT_PRESETS_FILE, 'utf-8');
      return JSON.parse(data);
    }
    return getDefaultPivotPresets();
  } catch (error) {
    console.error('Error loading pivot presets:', error);
    return getDefaultPivotPresets();
  }
}

export function savePivotPreset(preset: Omit<PivotPreset, 'id' | 'createdAt'>): PivotPreset {
  const presets = loadPivotPresets();
  const newPreset: PivotPreset = {
    ...preset,
    id: `pivot_${Date.now()}`,
    createdAt: new Date().toISOString(),
  };
  presets.push(newPreset);
  fs.writeFileSync(PIVOT_PRESETS_FILE, JSON.stringify(presets, null, 2));
  return newPreset;
}

export function updatePivotPreset(id: string, updates: Partial<PivotPreset>): void {
  const presets = loadPivotPresets();
  const index = presets.findIndex(p => p.id === id);
  if (index !== -1) {
    presets[index] = { ...presets[index], ...updates, lastUsed: new Date().toISOString() };
    fs.writeFileSync(PIVOT_PRESETS_FILE, JSON.stringify(presets, null, 2));
  }
}

export function deletePivotPreset(id: string): void {
  const presets = loadPivotPresets();
  const filtered = presets.filter(p => p.id !== id);
  fs.writeFileSync(PIVOT_PRESETS_FILE, JSON.stringify(filtered, null, 2));
}

function getDefaultPivotPresets(): PivotPreset[] {
  return [
    {
      id: 'default_channel_device',
      name: 'チャネル × デバイス',
      description: 'チャネルとデバイスのクロス集計',
      config: {
        rows: ['sessionDefaultChannelGroup'],
        columns: ['deviceCategory'],
        values: [
          { metric: 'sessions', aggregation: 'sum', label: 'セッション数' },
          { metric: 'conversions', aggregation: 'sum', label: 'CV数' },
        ],
        filters: [],
      },
      createdAt: new Date().toISOString(),
      lastUsed: new Date().toISOString(),
    },
    {
      id: 'default_page_source',
      name: 'ページ × 参照元',
      description: 'ページパスと参照元のクロス集計',
      config: {
        rows: ['pagePath'],
        columns: ['sessionSource'],
        values: [
          { metric: 'screenPageViews', aggregation: 'sum', label: 'ページビュー' },
          { metric: 'averageSessionDuration', aggregation: 'avg', label: '平均滞在時間' },
        ],
        filters: [],
      },
      createdAt: new Date().toISOString(),
      lastUsed: new Date().toISOString(),
    },
  ];
}
