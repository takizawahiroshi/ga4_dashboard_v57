// lib/ga4-service.ts - GA4データ取得サービス

import { BetaAnalyticsDataClient } from '@google-analytics/data';
import { DashboardData, SessionData, MonthlyData, DirectoryData } from './types';

// GA4クライアントの初期化
function getGA4Client(): BetaAnalyticsDataClient {
  const credentialsPath = process.env.GOOGLE_APPLICATION_CREDENTIALS || './service-account.json';
  return new BetaAnalyticsDataClient({
    keyFilename: credentialsPath,
  });
}

// 日付をフォーマット
function formatDate(date: Date): string {
  return date.toISOString().split('T')[0];
}

// 日別データを月別に集約
function aggregateToMonthly(dailyData: SessionData[]): MonthlyData[] {
  const monthlyMap = new Map<string, { sessions: number; conversions: number }>();

  dailyData.forEach((day) => {
    const month = day.date.substring(0, 7); // YYYY-MM
    const existing = monthlyMap.get(month) || { sessions: 0, conversions: 0 };
    monthlyMap.set(month, {
      sessions: existing.sessions + day.sessions,
      conversions: existing.conversions + day.conversions,
    });
  });

  return Array.from(monthlyMap.entries())
    .map(([month, data]) => ({
      month,
      sessions: data.sessions,
      conversions: data.conversions,
    }))
    .sort((a, b) => a.month.localeCompare(b.month));
}

// ディレクトリパスを抽出
function extractDirectory(pagePath: string): string {
  if (!pagePath || pagePath === '/') return '/';
  const parts = pagePath.split('/').filter(Boolean);
  if (parts.length === 0) return '/';
  return '/' + parts[0];
}

export async function fetchGA4Data(
  propertyId: string,
  startDate: string,
  endDate: string
): Promise<DashboardData> {
  const client = getGA4Client();
  const property = `properties/${propertyId}`;

  console.log(`[GA4] Fetching data for property: ${propertyId}`);
  console.log(`[GA4] Date range: ${startDate} to ${endDate}`);

  try {
    // 日別セッション・コンバージョンデータ
    const [dailyResponse] = await client.runReport({
      property,
      dateRanges: [{ startDate, endDate }],
      dimensions: [{ name: 'date' }],
      metrics: [
        { name: 'sessions' },
        { name: 'conversions' },
        { name: 'activeUsers' },
      ],
      orderBys: [{ dimension: { dimensionName: 'date' } }],
    });

    // ページパス別データ
    const [pageResponse] = await client.runReport({
      property,
      dateRanges: [{ startDate, endDate }],
      dimensions: [{ name: 'pagePath' }],
      metrics: [
        { name: 'sessions' },
        { name: 'conversions' },
        { name: 'screenPageViews' },
      ],
      orderBys: [{ metric: { metricName: 'sessions' }, desc: true }],
      limit: 1000,
    });

    // 日別データの処理
    const dailyData: SessionData[] = [];
    let totalSessions = 0;
    let totalConversions = 0;
    let totalUsers = 0;

    if (dailyResponse.rows) {
      for (const row of dailyResponse.rows) {
        const date = row.dimensionValues?.[0]?.value || '';
        const sessions = parseInt(row.metricValues?.[0]?.value || '0', 10);
        const conversions = parseInt(row.metricValues?.[1]?.value || '0', 10);
        const users = parseInt(row.metricValues?.[2]?.value || '0', 10);

        // 日付フォーマットを YYYYMMDD から YYYY-MM-DD に変換
        const formattedDate = date.length === 8
          ? `${date.substring(0, 4)}-${date.substring(4, 6)}-${date.substring(6, 8)}`
          : date;

        dailyData.push({
          date: formattedDate,
          sessions,
          conversions,
        });

        totalSessions += sessions;
        totalConversions += conversions;
        totalUsers += users;
      }
    }

    // ディレクトリ別データの処理
    const directoryMap = new Map<string, { sessions: number; conversions: number; pageviews: number }>();

    if (pageResponse.rows) {
      for (const row of pageResponse.rows) {
        const pagePath = row.dimensionValues?.[0]?.value || '/';
        const sessions = parseInt(row.metricValues?.[0]?.value || '0', 10);
        const conversions = parseInt(row.metricValues?.[1]?.value || '0', 10);
        const pageviews = parseInt(row.metricValues?.[2]?.value || '0', 10);

        const directory = extractDirectory(pagePath);
        const existing = directoryMap.get(directory) || { sessions: 0, conversions: 0, pageviews: 0 };
        directoryMap.set(directory, {
          sessions: existing.sessions + sessions,
          conversions: existing.conversions + conversions,
          pageviews: existing.pageviews + pageviews,
        });
      }
    }

    const directoryData: DirectoryData[] = Array.from(directoryMap.entries())
      .map(([path, data]) => ({
        path,
        sessions: data.sessions,
        conversions: data.conversions,
        conversionRate: data.sessions > 0 ? (data.conversions / data.sessions) * 100 : 0,
        pageviews: data.pageviews,
      }))
      .sort((a, b) => b.sessions - a.sessions);

    // 月別データの集約
    const monthlyData = aggregateToMonthly(dailyData);

    // コンバージョン率の計算
    const conversionRate = totalSessions > 0 ? (totalConversions / totalSessions) * 100 : 0;

    console.log(`[GA4] Data fetched successfully. Sessions: ${totalSessions}, Conversions: ${totalConversions}`);

    return {
      dateRange: { startDate, endDate },
      totalKPIs: {
        totalSessions,
        totalConversions,
        conversionRate,
        totalUsers,
      },
      dailyData,
      monthlyData,
      directoryData,
    };
  } catch (error) {
    console.error('[GA4] Error fetching data:', error);
    throw error;
  }
}

// デモデータを生成（API接続エラー時のフォールバック用）
export function generateDemoData(startDate: string, endDate: string): DashboardData {
  const start = new Date(startDate);
  const end = new Date(endDate);
  const dailyData: SessionData[] = [];

  let currentDate = new Date(start);
  while (currentDate <= end) {
    const baseSessions = 100 + Math.floor(Math.random() * 200);
    const baseConversions = Math.floor(baseSessions * (0.02 + Math.random() * 0.05));

    dailyData.push({
      date: formatDate(currentDate),
      sessions: baseSessions,
      conversions: baseConversions,
    });

    currentDate.setDate(currentDate.getDate() + 1);
  }

  const monthlyData = aggregateToMonthly(dailyData);
  const totalSessions = dailyData.reduce((sum, d) => sum + d.sessions, 0);
  const totalConversions = dailyData.reduce((sum, d) => sum + d.conversions, 0);
  const totalUsers = Math.floor(totalSessions * 0.7);

  const directories = ['/', '/products', '/blog', '/about', '/contact', '/services', '/pricing', '/docs'];
  const directoryData: DirectoryData[] = directories.map((path, i) => {
    const sessions = Math.floor(totalSessions * (0.3 - i * 0.03));
    const conversions = Math.floor(sessions * (0.03 + Math.random() * 0.02));
    return {
      path,
      sessions: Math.max(sessions, 10),
      conversions,
      conversionRate: sessions > 0 ? (conversions / sessions) * 100 : 0,
      pageviews: Math.floor(sessions * 1.5),
    };
  });

  return {
    dateRange: { startDate, endDate },
    totalKPIs: {
      totalSessions,
      totalConversions,
      conversionRate: totalSessions > 0 ? (totalConversions / totalSessions) * 100 : 0,
      totalUsers,
    },
    dailyData,
    monthlyData,
    directoryData,
  };
}
