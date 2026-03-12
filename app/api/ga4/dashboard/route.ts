// app/api/ga4/dashboard/route.ts - GA4データ取得API

import { NextRequest, NextResponse } from 'next/server';
import { fetchGA4Data, generateDemoData } from '@/lib/ga4-service';
import { fetchBigQueryData, checkBigQueryDataset } from '@/lib/bigquery-client';
import { getCurrentPropertyId } from '@/lib/property-manager';
import { getCacheKey, getFromCache, setToCache } from '@/lib/cache';
import { DataSource } from '@/lib/types';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(request: NextRequest) {
  console.log('[Dashboard API] GET request received');
  
  try {
    const searchParams = request.nextUrl.searchParams;
    
    // パラメータを取得
    const endDate = searchParams.get('endDate') || new Date().toISOString().split('T')[0];
    const startDateParam = searchParams.get('startDate');
    const noCache = searchParams.get('noCache') === 'true';
    const dataSourceParam = searchParams.get('source') as DataSource | null;
    
    let startDate: string;
    if (startDateParam) {
      startDate = startDateParam;
    } else {
      const start = new Date();
      start.setDate(start.getDate() - 90);
      startDate = start.toISOString().split('T')[0];
    }

    // プロパティIDを取得
    const propertyId = searchParams.get('propertyId') || getCurrentPropertyId();

    console.log(`[API] Fetching data for property: ${propertyId}`);
    console.log(`[API] Date range: ${startDate} to ${endDate}`);
    console.log(`[API] Data source: ${dataSourceParam || 'auto'}`);

    // キャッシュチェック
    const cacheKey = getCacheKey(propertyId, startDate, endDate);
    if (!noCache) {
      const cachedData = getFromCache(cacheKey);
      if (cachedData) {
        return NextResponse.json({
          success: true,
          data: cachedData,
          propertyId,
          fetchedAt: new Date().toISOString(),
          cached: true,
          source: 'cache',
        });
      }
    }

    // データソースの決定
    let dataSource: DataSource = dataSourceParam || 'auto';
    let usedSource: string = 'ga4api';

    // autoモードの場合、BigQueryの可用性をチェック
    if (dataSource === 'auto') {
      try {
        const hasBigQuery = await checkBigQueryDataset(propertyId);
        dataSource = hasBigQuery ? 'bigquery' : 'ga4api';
        console.log(`[API] Auto-detected source: ${dataSource}`);
      } catch {
        dataSource = 'ga4api';
      }
    }

    try {
      let data;
      
      if (dataSource === 'bigquery') {
        // BigQueryからデータを取得
        console.log('[API] Using BigQuery as data source');
        data = await fetchBigQueryData(propertyId, startDate, endDate);
        usedSource = 'bigquery';
      } else {
        // GA4 Data APIからデータを取得
        console.log('[API] Using GA4 Data API as data source');
        data = await fetchGA4Data(propertyId, startDate, endDate);
        usedSource = 'ga4api';
      }
      
      // キャッシュに保存
      setToCache(cacheKey, data);

      return NextResponse.json({
        success: true,
        data,
        propertyId,
        fetchedAt: new Date().toISOString(),
        source: usedSource,
      });
    } catch (primaryError) {
      console.error(`[API] ${usedSource} fetch error:`, primaryError);
      
      // フォールバック: 別のソースを試す
      if (dataSource === 'bigquery') {
        try {
          console.log('[API] Falling back to GA4 Data API');
          const data = await fetchGA4Data(propertyId, startDate, endDate);
          setToCache(cacheKey, data);
          
          return NextResponse.json({
            success: true,
            data,
            propertyId,
            fetchedAt: new Date().toISOString(),
            source: 'ga4api',
            fallback: true,
            message: 'BigQueryエラーのためGA4 APIを使用',
          });
        } catch (fallbackError) {
          console.error('[API] Fallback also failed:', fallbackError);
        }
      }
      
      // 最終フォールバック: デモデータ
      console.log('[API] Using demo data as final fallback');
      const demoData = generateDemoData(startDate, endDate);
      
      return NextResponse.json({
        success: true,
        data: demoData,
        propertyId,
        fetchedAt: new Date().toISOString(),
        isDemo: true,
        source: 'demo',
        message: 'データソース接続エラーのためデモデータを表示しています',
      });
    }
  } catch (error) {
    console.error('[API] Error in dashboard route:', error);
    
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
