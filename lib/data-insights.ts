// lib/data-insights.ts - データ分析・示唆生成ロジック

import { DashboardData, DirectoryData, SessionData, MonthlyData, Insight } from './types';

// アイコンマッピング
const ICONS = {
  success: ['📈', '🎯', '🔄', '📊', '✅', '🚀'],
  warning: ['⚠️', '💡', '📌', '🔔', '👀'],
  danger: ['📉', '💡', '🔻', '⚡'],
  info: ['📊', '🔄', 'ℹ️', '📋', '🔍'],
};

function getRandomIcon(type: Insight['type']): string {
  const icons = ICONS[type];
  return icons[Math.floor(Math.random() * icons.length)];
}

// トレンドを計算（増加/減少/安定）
function calculateTrend(data: number[]): { trend: 'up' | 'down' | 'stable'; percentage: number } {
  if (data.length < 2) return { trend: 'stable', percentage: 0 };

  const halfLength = Math.floor(data.length / 2);
  const firstHalf = data.slice(0, halfLength);
  const secondHalf = data.slice(halfLength);

  const firstAvg = firstHalf.reduce((a, b) => a + b, 0) / firstHalf.length;
  const secondAvg = secondHalf.reduce((a, b) => a + b, 0) / secondHalf.length;

  if (firstAvg === 0) return { trend: 'stable', percentage: 0 };

  const changePercent = ((secondAvg - firstAvg) / firstAvg) * 100;

  if (changePercent >= 10) return { trend: 'up', percentage: changePercent };
  if (changePercent <= -10) return { trend: 'down', percentage: changePercent };
  return { trend: 'stable', percentage: changePercent };
}

// 直近7日と前週を比較
function compareRecentWeeks(dailyData: SessionData[]): { 
  sessionTrend: number; 
  conversionTrend: number 
} {
  if (dailyData.length < 14) {
    return { sessionTrend: 0, conversionTrend: 0 };
  }

  const recent7 = dailyData.slice(-7);
  const previous7 = dailyData.slice(-14, -7);

  const recent7Sessions = recent7.reduce((sum, d) => sum + d.sessions, 0);
  const previous7Sessions = previous7.reduce((sum, d) => sum + d.sessions, 0);
  const recent7Conversions = recent7.reduce((sum, d) => sum + d.conversions, 0);
  const previous7Conversions = previous7.reduce((sum, d) => sum + d.conversions, 0);

  const sessionTrend = previous7Sessions > 0 
    ? ((recent7Sessions - previous7Sessions) / previous7Sessions) * 100 
    : 0;
  const conversionTrend = previous7Conversions > 0 
    ? ((recent7Conversions - previous7Conversions) / previous7Conversions) * 100 
    : 0;

  return { sessionTrend, conversionTrend };
}

// サマリーページの示唆生成
export function generateSummaryInsights(data: DashboardData): Insight[] {
  const insights: Insight[] = [];
  const { totalKPIs, dailyData, monthlyData } = data;

  // 1. セッショントレンド分析
  const weekComparison = compareRecentWeeks(dailyData);

  if (weekComparison.sessionTrend >= 10) {
    insights.push({
      type: 'success',
      title: 'セッション数が増加傾向',
      description: `直近7日間のセッション数は前週比で+${weekComparison.sessionTrend.toFixed(1)}%増加しています。トラフィック獲得施策が効果を発揮しています。`,
      icon: getRandomIcon('success'),
    });
  } else if (weekComparison.sessionTrend <= -10) {
    insights.push({
      type: 'danger',
      title: 'セッション数が減少傾向',
      description: `直近7日間のセッション数は前週比で${weekComparison.sessionTrend.toFixed(1)}%減少しています。流入チャネルの確認をお勧めします。`,
      icon: getRandomIcon('danger'),
    });
  } else {
    insights.push({
      type: 'info',
      title: 'セッション数は安定',
      description: `セッション数は安定して推移しています（前週比${weekComparison.sessionTrend >= 0 ? '+' : ''}${weekComparison.sessionTrend.toFixed(1)}%）。`,
      icon: getRandomIcon('info'),
    });
  }

  // 2. コンバージョン率分析
  if (totalKPIs.conversionRate >= 5) {
    insights.push({
      type: 'success',
      title: '高いコンバージョン率',
      description: `コンバージョン率${totalKPIs.conversionRate.toFixed(2)}%は業界平均（2-3%）を大きく上回っています。現在のUX設計が効果的です。`,
      icon: getRandomIcon('success'),
    });
  } else if (totalKPIs.conversionRate < 2) {
    insights.push({
      type: 'warning',
      title: 'コンバージョン率の改善余地',
      description: `コンバージョン率${totalKPIs.conversionRate.toFixed(2)}%は業界平均（2-3%）を下回っています。CTA配置やページ導線の見直しを検討してください。`,
      icon: getRandomIcon('warning'),
    });
  } else {
    insights.push({
      type: 'info',
      title: 'コンバージョン率は適正',
      description: `コンバージョン率${totalKPIs.conversionRate.toFixed(2)}%は業界平均水準です。さらなる向上を目指してA/Bテストを検討してください。`,
      icon: getRandomIcon('info'),
    });
  }

  // 3. リピート率分析
  const repeatRate = totalKPIs.totalUsers > 0 
    ? totalKPIs.totalSessions / totalKPIs.totalUsers 
    : 0;

  if (repeatRate >= 2) {
    insights.push({
      type: 'success',
      title: '高いリピート率',
      description: `ユーザーあたり平均${repeatRate.toFixed(1)}回のセッションがあります。コンテンツがユーザーを引き付けています。`,
      icon: getRandomIcon('success'),
    });
  } else if (repeatRate < 1.3) {
    insights.push({
      type: 'warning',
      title: 'リピート率の改善余地',
      description: `ユーザーあたり平均${repeatRate.toFixed(1)}回のセッションです。リエンゲージメント施策を検討してください。`,
      icon: getRandomIcon('warning'),
    });
  } else {
    insights.push({
      type: 'info',
      title: 'リピート率は標準的',
      description: `ユーザーあたり平均${repeatRate.toFixed(1)}回のセッションで、標準的な水準です。`,
      icon: getRandomIcon('info'),
    });
  }

  return insights.slice(0, 3);
}

// ディレクトリ別分析ページの示唆生成
export function generateDirectoryInsights(
  directoryData: DirectoryData[],
  dateRange: { startDate: string; endDate: string }
): Insight[] {
  const insights: Insight[] = [];

  if (directoryData.length === 0) {
    return [{
      type: 'info',
      title: 'データなし',
      description: '選択期間のディレクトリデータがありません。',
      icon: getRandomIcon('info'),
    }];
  }

  const totalSessions = directoryData.reduce((sum, d) => sum + d.sessions, 0);
  const totalConversions = directoryData.reduce((sum, d) => sum + d.conversions, 0);

  // 1. トラフィック分布の偏り
  const topDirectory = directoryData[0];
  const topDirectoryShare = totalSessions > 0 
    ? (topDirectory.sessions / totalSessions) * 100 
    : 0;

  if (topDirectoryShare >= 40) {
    insights.push({
      type: 'warning',
      title: 'トラフィック集中の傾向',
      description: `「${topDirectory.path}」にトラフィックの${topDirectoryShare.toFixed(1)}%が集中しています。他ページへの誘導を強化することでリスク分散が可能です。`,
      icon: getRandomIcon('warning'),
    });
  } else {
    insights.push({
      type: 'success',
      title: 'バランスの取れたトラフィック',
      description: `トラフィックが複数のディレクトリに分散されています。サイト全体が効果的に機能しています。`,
      icon: getRandomIcon('success'),
    });
  }

  // 2. 高パフォーマンスページの特定
  const highPerformers = directoryData.filter(d => d.conversionRate >= 5 && d.sessions >= 10);
  if (highPerformers.length > 0) {
    const topPerformer = highPerformers[0];
    insights.push({
      type: 'success',
      title: '高パフォーマンスページ発見',
      description: `「${topPerformer.path}」はCV率${topPerformer.conversionRate.toFixed(2)}%と高い成果を上げています。このページの成功要因を他ページにも展開してください。`,
      icon: getRandomIcon('success'),
    });
  }

  // 3. 改善が必要なページの抽出
  const lowPerformers = directoryData.filter(
    d => d.sessions >= 50 && d.conversionRate < 1
  );
  if (lowPerformers.length > 0) {
    insights.push({
      type: 'danger',
      title: '改善が必要なページ',
      description: `「${lowPerformers[0].path}」は多くのトラフィック（${lowPerformers[0].sessions}セッション）があるにもかかわらず、CV率が${lowPerformers[0].conversionRate.toFixed(2)}%と低いです。優先的に改善を検討してください。`,
      icon: getRandomIcon('danger'),
    });
  } else {
    // セッション数上位でCV率が低いものを探す
    const topBySession = directoryData.slice(0, 5);
    const avgCVRate = topBySession.reduce((sum, d) => sum + d.conversionRate, 0) / topBySession.length;
    
    insights.push({
      type: 'info',
      title: 'ページパフォーマンス概況',
      description: `上位5ディレクトリの平均CV率は${avgCVRate.toFixed(2)}%です。全体的なパフォーマンスは良好です。`,
      icon: getRandomIcon('info'),
    });
  }

  return insights.slice(0, 3);
}

// 日別・月別推移ページの示唆生成
export function generateTrendsInsights(
  dailyData: SessionData[],
  monthlyData: MonthlyData[],
  viewMode: 'daily' | 'monthly'
): Insight[] {
  const insights: Insight[] = [];

  const data = viewMode === 'daily' ? dailyData : monthlyData;
  
  if (data.length === 0) {
    return [{
      type: 'info',
      title: 'データなし',
      description: '選択期間のデータがありません。',
      icon: getRandomIcon('info'),
    }];
  }

  const sessions = data.map(d => d.sessions);
  const conversions = data.map(d => d.conversions);

  // 1. セッショントレンド
  const sessionTrend = calculateTrend(sessions);
  if (sessionTrend.trend === 'up') {
    insights.push({
      type: 'success',
      title: 'セッション増加トレンド',
      description: `期間中のセッション数は${Math.abs(sessionTrend.percentage).toFixed(1)}%増加しています。成長トレンドが継続しています。`,
      icon: getRandomIcon('success'),
    });
  } else if (sessionTrend.trend === 'down') {
    insights.push({
      type: 'warning',
      title: 'セッション減少トレンド',
      description: `期間中のセッション数は${Math.abs(sessionTrend.percentage).toFixed(1)}%減少しています。原因分析と対策を検討してください。`,
      icon: getRandomIcon('warning'),
    });
  } else {
    insights.push({
      type: 'info',
      title: 'セッション数は横ばい',
      description: `期間中のセッション数は安定して推移しています（変動${sessionTrend.percentage >= 0 ? '+' : ''}${sessionTrend.percentage.toFixed(1)}%）。`,
      icon: getRandomIcon('info'),
    });
  }

  // 2. 変動パターンの検出
  const maxSessions = Math.max(...sessions);
  const minSessions = Math.min(...sessions);
  const variationRatio = minSessions > 0 ? ((maxSessions - minSessions) / minSessions) * 100 : 0;

  if (variationRatio >= 100) {
    insights.push({
      type: 'warning',
      title: '大きな変動を検出',
      description: `セッション数の最大・最小差が${variationRatio.toFixed(0)}%あります。特定の日/月にスパイクやドロップがある可能性があります。`,
      icon: getRandomIcon('warning'),
    });
  } else {
    insights.push({
      type: 'success',
      title: '安定した推移',
      description: `セッション数の変動は${variationRatio.toFixed(0)}%と安定しています。予測可能なトラフィックパターンです。`,
      icon: getRandomIcon('success'),
    });
  }

  // 3. コンバージョントレンド
  const conversionTrend = calculateTrend(conversions);
  if (conversionTrend.trend === 'up') {
    insights.push({
      type: 'success',
      title: 'コンバージョン増加',
      description: `期間中のコンバージョン数は${Math.abs(conversionTrend.percentage).toFixed(1)}%増加しています。施策が成果を上げています。`,
      icon: getRandomIcon('success'),
    });
  } else if (conversionTrend.trend === 'down') {
    insights.push({
      type: 'danger',
      title: 'コンバージョン減少',
      description: `期間中のコンバージョン数は${Math.abs(conversionTrend.percentage).toFixed(1)}%減少しています。CVポイントの確認を推奨します。`,
      icon: getRandomIcon('danger'),
    });
  } else {
    insights.push({
      type: 'info',
      title: 'コンバージョンは安定',
      description: `コンバージョン数は期間を通じて安定しています（変動${conversionTrend.percentage >= 0 ? '+' : ''}${conversionTrend.percentage.toFixed(1)}%）。`,
      icon: getRandomIcon('info'),
    });
  }

  return insights.slice(0, 3);
}

// 統合レポートページの示唆生成
export function generateReportInsights(data: DashboardData): Insight[] {
  const insights: Insight[] = [];
  const { totalKPIs, dailyData, directoryData } = data;

  // 1. 総合的なパフォーマンス評価
  const avgDailySessions = dailyData.length > 0 
    ? totalKPIs.totalSessions / dailyData.length 
    : 0;

  if (avgDailySessions >= 200) {
    insights.push({
      type: 'success',
      title: '良好なトラフィック水準',
      description: `1日平均${avgDailySessions.toFixed(0)}セッションを獲得しています。安定したトラフィック基盤が構築されています。`,
      icon: getRandomIcon('success'),
    });
  } else if (avgDailySessions >= 50) {
    insights.push({
      type: 'info',
      title: '成長途上のトラフィック',
      description: `1日平均${avgDailySessions.toFixed(0)}セッションです。SEO強化やコンテンツ拡充でさらなる成長が期待できます。`,
      icon: getRandomIcon('info'),
    });
  } else {
    insights.push({
      type: 'warning',
      title: 'トラフィック獲得が課題',
      description: `1日平均${avgDailySessions.toFixed(0)}セッションです。集客チャネルの強化を検討してください。`,
      icon: getRandomIcon('warning'),
    });
  }

  // 2. ディレクトリ別効率分析
  if (directoryData.length > 0) {
    const efficientDirs = directoryData.filter(d => d.conversionRate >= 3 && d.sessions >= 20);
    const inefficientDirs = directoryData.filter(d => d.conversionRate < 1 && d.sessions >= 50);

    if (efficientDirs.length >= 3) {
      insights.push({
        type: 'success',
        title: '複数の高効率ページ',
        description: `${efficientDirs.length}つのディレクトリがCV率3%以上を達成しています。これらのページの成功パターンを横展開してください。`,
        icon: getRandomIcon('success'),
      });
    } else if (inefficientDirs.length >= 2) {
      insights.push({
        type: 'warning',
        title: '改善余地のあるページ',
        description: `${inefficientDirs.length}つのディレクトリで、トラフィックはあるもののCV率が1%未満です。優先的に改善を検討してください。`,
        icon: getRandomIcon('warning'),
      });
    } else {
      insights.push({
        type: 'info',
        title: 'ページパフォーマンスは標準的',
        description: `各ディレクトリのパフォーマンスは平均的な水準です。継続的な改善を心がけてください。`,
        icon: getRandomIcon('info'),
      });
    }
  }

  // 3. 総合的な改善提案
  const overallCVRate = totalKPIs.conversionRate;
  const totalConversions = totalKPIs.totalConversions;

  if (overallCVRate >= 4 && totalConversions >= 100) {
    insights.push({
      type: 'success',
      title: '優れた総合パフォーマンス',
      description: `CV率${overallCVRate.toFixed(2)}%、総CV数${totalConversions}件と優れた成果です。現状の施策を維持・強化してください。`,
      icon: getRandomIcon('success'),
    });
  } else if (overallCVRate < 2) {
    insights.push({
      type: 'danger',
      title: 'CV率改善が最優先',
      description: `CV率${overallCVRate.toFixed(2)}%は改善の余地があります。ユーザー導線の見直しとCTA最適化を優先してください。`,
      icon: getRandomIcon('danger'),
    });
  } else {
    insights.push({
      type: 'info',
      title: '継続的な改善を',
      description: `CV率${overallCVRate.toFixed(2)}%、総CV数${totalConversions}件です。A/Bテストによる継続的な改善を推奨します。`,
      icon: getRandomIcon('info'),
    });
  }

  return insights.slice(0, 3);
}
