// ===========================
// 日付範囲
// ===========================
export interface DateRange {
  startDate: string;
  endDate: string;
}

// ===========================
// ファネル関連
// ===========================
export interface FunnelStep {
  id: string;
  name: string;
  type: 'pageview' | 'event';
  condition: {
    type: 'exact' | 'contains' | 'regex' | 'startsWith';
    value: string;
  };
  order: number;
}

export interface FunnelStepData {
  step: FunnelStep;
  entries: number;
  completions: number;
  dropoffs: number;
  dropoffRate: number;
  conversionRate: number;
  avgTimeToComplete?: number;
}

export interface FunnelData {
  steps: FunnelStepData[];
  totalEntries: number;
  overallConversionRate: number;
  dateRange: DateRange;
}

export interface FunnelPreset {
  id: string;
  name: string;
  description: string;
  steps: FunnelStep[];
  createdAt: string;
  lastUsed: string;
}

// ===========================
// ピボットテーブル関連
// ===========================
export interface PivotConfig {
  rows: string[];
  columns: string[];
  values: PivotValue[];
  filters: PivotFilter[];
}

export interface PivotValue {
  metric: string;
  aggregation: 'sum' | 'avg' | 'min' | 'max' | 'count';
  label?: string;
}

export interface PivotFilter {
  dimension: string;
  operator: 'equals' | 'contains' | 'greaterThan' | 'lessThan' | 'notEquals';
  value: string | number;
}

export interface PivotTableData {
  headers: string[];
  rows: PivotRow[];
  config: PivotConfig;
}

export interface PivotRow {
  rowKey: string;
  cells: PivotCell[];
  level: number;
  isExpanded?: boolean;
  children?: PivotRow[];
}

export interface PivotCell {
  value: number;
  formatted: string;
  percentage?: number;
  rawData?: any;
}

export interface PivotPreset {
  id: string;
  name: string;
  description: string;
  config: PivotConfig;
  createdAt: string;
  lastUsed: string;
}

// ===========================
// ページビュー分析関連
// ===========================
export interface PageViewData {
  pagePath: string;
  pageviews: number;
  uniquePageviews: number;
  avgTimeOnPage: number;
  bounceRate: number;
  exitRate: number;
  conversionRate: number;
  conversions: number;
}

export interface PageViewTrend {
  date: string;
  pagePath: string;
  pageviews: number;
  uniquePageviews: number;
}

export interface DeviceBreakdown {
  deviceCategory: string;
  sessions: number;
  pageviews: number;
  conversionRate: number;
  percentage: number;
}

export interface SourceBreakdown {
  source: string;
  medium: string;
  sessions: number;
  pageviews: number;
  conversionRate: number;
  percentage: number;
}

// ===========================
// チャネル分析関連
// ===========================
export interface ChannelData {
  channelGroup: string;
  sessions: number;
  users: number;
  newUsers: number;
  bounceRate: number;
  avgSessionDuration: number;
  conversions: number;
  conversionRate: number;
  revenue?: number;
}

export interface ChannelTrend {
  date: string;
  channelGroup: string;
  sessions: number;
  conversions: number;
}

export interface ChannelDeviceCross {
  channelGroup: string;
  deviceCategory: string;
  sessions: number;
  conversionRate: number;
}

export interface ConversionPath {
  path: string[];
  conversions: number;
  percentage: number;
}

// ===========================
// デバイス・環境分析関連
// ===========================
export interface DeviceData {
  deviceCategory: string;
  sessions: number;
  users: number;
  bounceRate: number;
  avgSessionDuration: number;
  conversions: number;
  conversionRate: number;
}

export interface BrowserData {
  browser: string;
  browserVersion: string;
  sessions: number;
  conversionRate: number;
  bounceRate: number;
}

export interface OSData {
  operatingSystem: string;
  operatingSystemVersion: string;
  sessions: number;
  conversionRate: number;
  bounceRate: number;
}

export interface ScreenResolution {
  screenResolution: string;
  sessions: number;
  percentage: number;
}

export interface PageSpeedMetrics {
  pagePath: string;
  avgPageLoadTime: number;
  avgDomContentLoadedTime: number;
  avgServerResponseTime: number;
}

// ===========================
// 統合レポート関連
// ===========================
export interface ExecutiveSummary {
  totalSessions: number;
  totalUsers: number;
  totalConversions: number;
  overallConversionRate: number;
  avgBounceRate: number;
  avgSessionDuration: number;
  previousPeriod?: {
    totalSessions: number;
    totalUsers: number;
    totalConversions: number;
    overallConversionRate: number;
  };
}

export interface TopPage {
  pagePath: string;
  sessions: number;
  conversions: number;
  conversionRate: number;
  rank: number;
}

// ===========================
// 示唆・インサイト関連
// ===========================
export interface Insight {
  type: 'success' | 'warning' | 'danger' | 'info';
  title: string;
  description: string;
  icon: string;
  priority: number;
  actionable?: string;
}

// ===========================
// プロパティ管理関連
// ===========================
export interface PropertyEntry {
  id: string;
  name: string;
  lastUsed: string;
  addedAt: string;
}

// ===========================
// GA4ディメンション・メトリクス
// ===========================
export type GA4Dimension = 
  | 'date'
  | 'pagePath'
  | 'eventName'
  | 'deviceCategory'
  | 'sessionSource'
  | 'sessionMedium'
  | 'sessionCampaignName'
  | 'sessionDefaultChannelGroup'
  | 'country'
  | 'city'
  | 'language'
  | 'browser'
  | 'operatingSystem'
  | 'screenResolution'
  | 'dayOfWeek'
  | 'hour';

export type GA4Metric =
  | 'sessions'
  | 'totalUsers'
  | 'newUsers'
  | 'screenPageViews'
  | 'conversions'
  | 'bounceRate'
  | 'averageSessionDuration'
  | 'eventCount';

// ===========================
// エクスポート関連
// ===========================
export interface ExportOptions {
  format: 'csv' | 'excel' | 'ppt' | 'png';
  includeInsights: boolean;
  includeCharts: boolean;
  dateRange: DateRange;
}

// ===========================
// API レスポンス
// ===========================
export interface APIResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  mode?: 'live' | 'demo';
  timestamp?: string;
}
