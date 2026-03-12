import { BetaAnalyticsDataClient } from '@google-analytics/data';
import {
  FunnelStep,
  FunnelData,
  FunnelStepData,
  PivotConfig,
  PivotTableData,
  PageViewData,
  ChannelData,
  DeviceData,
  ExecutiveSummary,
  DateRange,
} from './types';

// GA4クライアントの初期化
const analyticsDataClient = new BetaAnalyticsDataClient({
  keyFilename: process.env.GOOGLE_APPLICATION_CREDENTIALS,
});

// ===========================
// ヘルパー関数
// ===========================
function getMatchType(type: string): 'EXACT' | 'BEGINS_WITH' | 'ENDS_WITH' | 'CONTAINS' | 'FULL_REGEXP' {
  switch (type) {
    case 'exact':
      return 'EXACT';
    case 'startsWith':
      return 'BEGINS_WITH';
    case 'contains':
      return 'CONTAINS';
    case 'regex':
      return 'FULL_REGEXP';
    default:
      return 'EXACT';
  }
}

// ===========================
// ファネルデータ取得
// ===========================
export async function getFunnelData(
  propertyId: string,
  steps: FunnelStep[],
  dateRange: DateRange
): Promise<FunnelData> {
  try {
    const results: FunnelStepData[] = [];
    let previousStepUsers = 0;

    for (let i = 0; i < steps.length; i++) {
      const step = steps[i];
      const isFirstStep = i === 0;

      // ステップのデータを取得
      const [response] = await analyticsDataClient.runReport({
        property: `properties/${propertyId}`,
        dateRanges: [dateRange],
        dimensions: step.type === 'pageview' 
          ? [{ name: 'pagePath' }]
          : [{ name: 'eventName' }],
        metrics: [
          { name: 'sessions' },
          { name: 'totalUsers' },
        ],
        dimensionFilter: {
          filter: {
            fieldName: step.type === 'pageview' ? 'pagePath' : 'eventName',
            stringFilter: {
              matchType: getMatchType(step.condition.type),
              value: step.condition.value,
            },
          },
        },
      });

      const entries = parseInt(response.rows?.[0]?.metricValues?.[0]?.value || '0');
      const users = parseInt(response.rows?.[0]?.metricValues?.[1]?.value || '0');

      // 次のステップへの完了数を計算
      const completions = i < steps.length - 1 ? users : users;
      const dropoffs = isFirstStep ? 0 : previousStepUsers - entries;
      const dropoffRate = isFirstStep ? 0 : ((previousStepUsers - entries) / previousStepUsers) * 100;
      const conversionRate = isFirstStep ? 100 : (entries / results[0].entries) * 100;

      results.push({
        step,
        entries,
        completions,
        dropoffs,
        dropoffRate,
        conversionRate,
      });

      previousStepUsers = users;
    }

    return {
      steps: results,
      totalEntries: results[0]?.entries || 0,
      overallConversionRate: results.length > 0 && results[0].entries > 0
        ? (results[results.length - 1].entries / results[0].entries) * 100
        : 0,
      dateRange,
    };
  } catch (error) {
    console.error('Error fetching funnel data:', error);
    // デモデータにフォールバック
    return generateDemoFunnelData(steps, dateRange);
  }
}

// ===========================
// ページビューデータ取得
// ===========================
export async function getPageViewData(
  propertyId: string,
  dateRange: DateRange,
  pagePathFilter?: string
): Promise<PageViewData[]> {
  try {
    const filters: any = {};
    
    if (pagePathFilter) {
      filters.dimensionFilter = {
        filter: {
          fieldName: 'pagePath',
          stringFilter: {
            matchType: 'CONTAINS',
            value: pagePathFilter,
          },
        },
      };
    }

    const [response] = await analyticsDataClient.runReport({
      property: `properties/${propertyId}`,
      dateRanges: [dateRange],
      dimensions: [{ name: 'pagePath' }],
      metrics: [
        { name: 'screenPageViews' },
        { name: 'sessions' },
        { name: 'averageSessionDuration' },
        { name: 'bounceRate' },
        { name: 'conversions' },
      ],
      ...filters,
      limit: 100,
      orderBys: [{ metric: { metricName: 'screenPageViews' }, desc: true }],
    });

    return (response.rows || []).map(row => {
      const pagePath = row.dimensionValues?.[0]?.value || '';
      const pageviews = parseInt(row.metricValues?.[0]?.value || '0');
      const sessions = parseInt(row.metricValues?.[1]?.value || '0');
      const avgTime = parseFloat(row.metricValues?.[2]?.value || '0');
      const bounceRate = parseFloat(row.metricValues?.[3]?.value || '0');
      const conversions = parseInt(row.metricValues?.[4]?.value || '0');

      return {
        pagePath,
        pageviews,
        uniquePageviews: sessions,
        avgTimeOnPage: avgTime,
        bounceRate: bounceRate * 100,
        exitRate: 0, // 計算が必要
        conversionRate: sessions > 0 ? (conversions / sessions) * 100 : 0,
        conversions,
      };
    });
  } catch (error) {
    console.error('Error fetching page view data:', error);
    return generateDemoPageViewData();
  }
}

// ===========================
// チャネルデータ取得
// ===========================
export async function getChannelData(
  propertyId: string,
  dateRange: DateRange
): Promise<ChannelData[]> {
  try {
    const [response] = await analyticsDataClient.runReport({
      property: `properties/${propertyId}`,
      dateRanges: [dateRange],
      dimensions: [{ name: 'sessionDefaultChannelGroup' }],
      metrics: [
        { name: 'sessions' },
        { name: 'totalUsers' },
        { name: 'newUsers' },
        { name: 'bounceRate' },
        { name: 'averageSessionDuration' },
        { name: 'conversions' },
      ],
      orderBys: [{ metric: { metricName: 'sessions' }, desc: true }],
    });

    return (response.rows || []).map(row => {
      const channelGroup = row.dimensionValues?.[0]?.value || 'Unknown';
      const sessions = parseInt(row.metricValues?.[0]?.value || '0');
      const users = parseInt(row.metricValues?.[1]?.value || '0');
      const newUsers = parseInt(row.metricValues?.[2]?.value || '0');
      const bounceRate = parseFloat(row.metricValues?.[3]?.value || '0');
      const avgDuration = parseFloat(row.metricValues?.[4]?.value || '0');
      const conversions = parseInt(row.metricValues?.[5]?.value || '0');

      return {
        channelGroup,
        sessions,
        users,
        newUsers,
        bounceRate: bounceRate * 100,
        avgSessionDuration: avgDuration,
        conversions,
        conversionRate: sessions > 0 ? (conversions / sessions) * 100 : 0,
      };
    });
  } catch (error) {
    console.error('Error fetching channel data:', error);
    return generateDemoChannelData();
  }
}

// ===========================
// デバイスデータ取得
// ===========================
export async function getDeviceData(
  propertyId: string,
  dateRange: DateRange
): Promise<DeviceData[]> {
  try {
    const [response] = await analyticsDataClient.runReport({
      property: `properties/${propertyId}`,
      dateRanges: [dateRange],
      dimensions: [{ name: 'deviceCategory' }],
      metrics: [
        { name: 'sessions' },
        { name: 'totalUsers' },
        { name: 'bounceRate' },
        { name: 'averageSessionDuration' },
        { name: 'conversions' },
      ],
    });

    return (response.rows || []).map(row => {
      const deviceCategory = row.dimensionValues?.[0]?.value || 'Unknown';
      const sessions = parseInt(row.metricValues?.[0]?.value || '0');
      const users = parseInt(row.metricValues?.[1]?.value || '0');
      const bounceRate = parseFloat(row.metricValues?.[2]?.value || '0');
      const avgDuration = parseFloat(row.metricValues?.[3]?.value || '0');
      const conversions = parseInt(row.metricValues?.[4]?.value || '0');

      return {
        deviceCategory,
        sessions,
        users,
        bounceRate: bounceRate * 100,
        avgSessionDuration: avgDuration,
        conversions,
        conversionRate: sessions > 0 ? (conversions / sessions) * 100 : 0,
      };
    });
  } catch (error) {
    console.error('Error fetching device data:', error);
    return generateDemoDeviceData();
  }
}

// ===========================
// エグゼクティブサマリー取得
// ===========================
export async function getExecutiveSummary(
  propertyId: string,
  dateRange: DateRange
): Promise<ExecutiveSummary> {
  try {
    const [response] = await analyticsDataClient.runReport({
      property: `properties/${propertyId}`,
      dateRanges: [dateRange],
      metrics: [
        { name: 'sessions' },
        { name: 'totalUsers' },
        { name: 'conversions' },
        { name: 'bounceRate' },
        { name: 'averageSessionDuration' },
      ],
    });

    const row = response.rows?.[0];
    const sessions = parseInt(row?.metricValues?.[0]?.value || '0');
    const users = parseInt(row?.metricValues?.[1]?.value || '0');
    const conversions = parseInt(row?.metricValues?.[2]?.value || '0');
    const bounceRate = parseFloat(row?.metricValues?.[3]?.value || '0');
    const avgDuration = parseFloat(row?.metricValues?.[4]?.value || '0');

    return {
      totalSessions: sessions,
      totalUsers: users,
      totalConversions: conversions,
      overallConversionRate: sessions > 0 ? (conversions / sessions) * 100 : 0,
      avgBounceRate: bounceRate * 100,
      avgSessionDuration: avgDuration,
    };
  } catch (error) {
    console.error('Error fetching executive summary:', error);
    return generateDemoExecutiveSummary();
  }
}

// ===========================
// デモデータ生成関数
// ===========================
function generateDemoFunnelData(steps: FunnelStep[], dateRange: DateRange): FunnelData {
  let currentUsers = 10000;
  const stepData: FunnelStepData[] = steps.map((step, index) => {
    const dropoffRate = index === 0 ? 0 : 25 + Math.random() * 15;
    const entries = Math.floor(currentUsers);
    const completions = index < steps.length - 1 ? Math.floor(currentUsers * (1 - dropoffRate / 100)) : entries;
    const dropoffs = index === 0 ? 0 : Math.floor(currentUsers * (dropoffRate / 100));

    currentUsers = completions;

    return {
      step,
      entries,
      completions,
      dropoffs,
      dropoffRate,
      conversionRate: (entries / 10000) * 100,
    };
  });

  return {
    steps: stepData,
    totalEntries: 10000,
    overallConversionRate: (currentUsers / 10000) * 100,
    dateRange,
  };
}

function generateDemoPageViewData(): PageViewData[] {
  const pages = ['/contact/', '/confirm/', '/thanks/', '/product/', '/cart/'];
  return pages.map(path => ({
    pagePath: path,
    pageviews: Math.floor(1000 + Math.random() * 5000),
    uniquePageviews: Math.floor(800 + Math.random() * 4000),
    avgTimeOnPage: 30 + Math.random() * 120,
    bounceRate: 20 + Math.random() * 40,
    exitRate: 15 + Math.random() * 35,
    conversionRate: 2 + Math.random() * 8,
    conversions: Math.floor(20 + Math.random() * 200),
  }));
}

function generateDemoChannelData(): ChannelData[] {
  const channels = ['Organic Search', 'Direct', 'Social', 'Paid Search', 'Referral', 'Email'];
  return channels.map(channel => ({
    channelGroup: channel,
    sessions: Math.floor(1000 + Math.random() * 10000),
    users: Math.floor(800 + Math.random() * 8000),
    newUsers: Math.floor(500 + Math.random() * 6000),
    bounceRate: 30 + Math.random() * 30,
    avgSessionDuration: 60 + Math.random() * 180,
    conversions: Math.floor(50 + Math.random() * 500),
    conversionRate: 2 + Math.random() * 6,
  }));
}

function generateDemoDeviceData(): DeviceData[] {
  const devices = ['desktop', 'mobile', 'tablet'];
  return devices.map(device => ({
    deviceCategory: device,
    sessions: Math.floor(2000 + Math.random() * 8000),
    users: Math.floor(1500 + Math.random() * 6000),
    bounceRate: 25 + Math.random() * 35,
    avgSessionDuration: 80 + Math.random() * 150,
    conversions: Math.floor(100 + Math.random() * 400),
    conversionRate: 3 + Math.random() * 5,
  }));
}

function generateDemoExecutiveSummary(): ExecutiveSummary {
  return {
    totalSessions: 25480,
    totalUsers: 18340,
    totalConversions: 1247,
    overallConversionRate: 4.89,
    avgBounceRate: 42.5,
    avgSessionDuration: 125.3,
  };
}
