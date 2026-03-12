// lib/bigquery-client.ts - BigQueryクライアント

import { BigQuery } from '@google-cloud/bigquery';
import { DashboardData, SessionData, MonthlyData, DirectoryData } from './types';

// BigQueryクライアントの初期化
function getBigQueryClient(): BigQuery {
  const projectId = process.env.BQ_PROJECT_ID || 'fluid-firefly-471605-n3';
  const credentialsPath = process.env.GOOGLE_APPLICATION_CREDENTIALS || './service-account.json';
  
  return new BigQuery({
    projectId,
    keyFilename: credentialsPath,
  });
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

  const result: MonthlyData[] = [];
  monthlyMap.forEach((data, month) => {
    result.push({
      month,
      sessions: data.sessions,
      conversions: data.conversions,
    });
  });

  return result.sort((a, b) => a.month.localeCompare(b.month));
}

// ディレクトリパスを抽出
function extractDirectory(pagePath: string): string {
  if (!pagePath || pagePath === '/') return '/';
  const parts = pagePath.split('/').filter(Boolean);
  if (parts.length === 0) return '/';
  return '/' + parts[0];
}

// BigQueryからGA4データを取得
export async function fetchBigQueryData(
  propertyId: string,
  startDate: string,
  endDate: string
): Promise<DashboardData> {
  const client = getBigQueryClient();
  const datasetId = process.env.BQ_DATASET_ID || `analytics_${propertyId}`;
  const projectId = process.env.BQ_PROJECT_ID || 'fluid-firefly-471605-n3';

  console.log(`[BigQuery] Fetching data from ${projectId}.${datasetId}`);
  console.log(`[BigQuery] Date range: ${startDate} to ${endDate}`);

  // 日付をBigQuery形式に変換 (YYYY-MM-DD → YYYYMMDD)
  const startDateBQ = startDate.replace(/-/g, '');
  const endDateBQ = endDate.replace(/-/g, '');

  try {
    // 日別セッション・コンバージョンデータを取得
    const dailyQuery = `
      SELECT
        event_date,
        COUNT(DISTINCT CONCAT(user_pseudo_id, CAST((SELECT value.int_value FROM UNNEST(event_params) WHERE key = 'ga_session_id') AS STRING))) as sessions,
        COUNTIF(event_name = 'conversion' OR event_name = 'purchase') as conversions,
        COUNT(DISTINCT user_pseudo_id) as users
      FROM \`${projectId}.${datasetId}.events_*\`
      WHERE _TABLE_SUFFIX BETWEEN '${startDateBQ}' AND '${endDateBQ}'
      GROUP BY event_date
      ORDER BY event_date
    `;

    const [dailyRows] = await client.query({ query: dailyQuery });

    // ページパス別データを取得
    const pageQuery = `
      SELECT
        (SELECT value.string_value FROM UNNEST(event_params) WHERE key = 'page_location') as page_path,
        COUNT(DISTINCT CONCAT(user_pseudo_id, CAST((SELECT value.int_value FROM UNNEST(event_params) WHERE key = 'ga_session_id') AS STRING))) as sessions,
        COUNTIF(event_name = 'conversion' OR event_name = 'purchase') as conversions,
        COUNT(*) as pageviews
      FROM \`${projectId}.${datasetId}.events_*\`
      WHERE _TABLE_SUFFIX BETWEEN '${startDateBQ}' AND '${endDateBQ}'
        AND event_name = 'page_view'
      GROUP BY page_path
      ORDER BY sessions DESC
      LIMIT 1000
    `;

    const [pageRows] = await client.query({ query: pageQuery });

    // 日別データの処理
    const dailyData: SessionData[] = [];
    let totalSessions = 0;
    let totalConversions = 0;
    let totalUsers = 0;

    for (const row of dailyRows) {
      const eventDate = String(row.event_date);
      const formattedDate = eventDate.length === 8
        ? `${eventDate.substring(0, 4)}-${eventDate.substring(4, 6)}-${eventDate.substring(6, 8)}`
        : eventDate;

      const sessions = Number(row.sessions) || 0;
      const conversions = Number(row.conversions) || 0;
      const users = Number(row.users) || 0;

      dailyData.push({
        date: formattedDate,
        sessions,
        conversions,
      });

      totalSessions += sessions;
      totalConversions += conversions;
      totalUsers += users;
    }

    // ディレクトリ別データの処理
    const directoryMap = new Map<string, { sessions: number; conversions: number; pageviews: number }>();

    for (const row of pageRows) {
      const pagePath = String(row.page_path || '/');
      // URLからパスを抽出
      let path = '/';
      try {
        const url = new URL(pagePath);
        path = url.pathname;
      } catch {
        path = pagePath.startsWith('/') ? pagePath : '/' + pagePath;
      }

      const directory = extractDirectory(path);
      const sessions = Number(row.sessions) || 0;
      const conversions = Number(row.conversions) || 0;
      const pageviews = Number(row.pageviews) || 0;

      const existing = directoryMap.get(directory) || { sessions: 0, conversions: 0, pageviews: 0 };
      directoryMap.set(directory, {
        sessions: existing.sessions + sessions,
        conversions: existing.conversions + conversions,
        pageviews: existing.pageviews + pageviews,
      });
    }

    const directoryData: DirectoryData[] = [];
    directoryMap.forEach((data, path) => {
      directoryData.push({
        path,
        sessions: data.sessions,
        conversions: data.conversions,
        conversionRate: data.sessions > 0 ? (data.conversions / data.sessions) * 100 : 0,
        pageviews: data.pageviews,
      });
    });
    directoryData.sort((a, b) => b.sessions - a.sessions);

    // 月別データの集約
    const monthlyData = aggregateToMonthly(dailyData);

    // コンバージョン率の計算
    const conversionRate = totalSessions > 0 ? (totalConversions / totalSessions) * 100 : 0;

    console.log(`[BigQuery] Data fetched successfully. Sessions: ${totalSessions}, Conversions: ${totalConversions}`);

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
    console.error('[BigQuery] Error fetching data:', error);
    throw error;
  }
}

// BigQueryのデータセット存在確認
export async function checkBigQueryDataset(propertyId: string): Promise<boolean> {
  const client = getBigQueryClient();
  const datasetId = process.env.BQ_DATASET_ID || `analytics_${propertyId}`;
  const projectId = process.env.BQ_PROJECT_ID || 'fluid-firefly-471605-n3';

  try {
    const [datasets] = await client.getDatasets();
    return datasets.some((dataset) => dataset.id === datasetId);
  } catch (error) {
    console.error('[BigQuery] Error checking dataset:', error);
    return false;
  }
}

// リアルタイムに近いデータを取得（直近24時間）
export async function fetchRealtimeData(propertyId: string): Promise<{
  activeUsers: number;
  recentSessions: number;
  recentConversions: number;
  topPages: Array<{ path: string; views: number }>;
}> {
  const client = getBigQueryClient();
  const datasetId = process.env.BQ_DATASET_ID || `analytics_${propertyId}`;
  const projectId = process.env.BQ_PROJECT_ID || 'fluid-firefly-471605-n3';

  // 今日の日付
  const today = new Date().toISOString().split('T')[0].replace(/-/g, '');

  try {
    // 直近のアクティブユーザー数
    const realtimeQuery = `
      SELECT
        COUNT(DISTINCT user_pseudo_id) as active_users,
        COUNT(DISTINCT CONCAT(user_pseudo_id, CAST((SELECT value.int_value FROM UNNEST(event_params) WHERE key = 'ga_session_id') AS STRING))) as sessions,
        COUNTIF(event_name = 'conversion' OR event_name = 'purchase') as conversions
      FROM \`${projectId}.${datasetId}.events_intraday_${today}\`
      WHERE TIMESTAMP_MICROS(event_timestamp) >= TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL 30 MINUTE)
    `;

    // トップページ
    const topPagesQuery = `
      SELECT
        (SELECT value.string_value FROM UNNEST(event_params) WHERE key = 'page_title') as page_title,
        COUNT(*) as views
      FROM \`${projectId}.${datasetId}.events_intraday_${today}\`
      WHERE event_name = 'page_view'
        AND TIMESTAMP_MICROS(event_timestamp) >= TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL 30 MINUTE)
      GROUP BY page_title
      ORDER BY views DESC
      LIMIT 5
    `;

    const [[realtimeRows], [topPagesRows]] = await Promise.all([
      client.query({ query: realtimeQuery }),
      client.query({ query: topPagesQuery }),
    ]);

    const realtimeData = realtimeRows[0] || { active_users: 0, sessions: 0, conversions: 0 };
    const topPages = topPagesRows.map((row: any) => ({
      path: String(row.page_title || 'Unknown'),
      views: Number(row.views) || 0,
    }));

    return {
      activeUsers: Number(realtimeData.active_users) || 0,
      recentSessions: Number(realtimeData.sessions) || 0,
      recentConversions: Number(realtimeData.conversions) || 0,
      topPages,
    };
  } catch (error) {
    console.error('[BigQuery] Error fetching realtime data:', error);
    // イントラデイテーブルが存在しない場合はゼロデータを返す
    return {
      activeUsers: 0,
      recentSessions: 0,
      recentConversions: 0,
      topPages: [],
    };
  }
}
