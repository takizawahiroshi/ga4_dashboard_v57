import {
  Insight,
  FunnelData,
  PageViewData,
  ChannelData,
  DeviceData,
  ExecutiveSummary,
} from './types';

// ===========================
// ファネル分析のインサイト生成
// ===========================
export function generateFunnelInsights(funnelData: FunnelData): Insight[] {
  const insights: Insight[] = [];

  // 最大離脱ポイントを特定
  const maxDropoffStep = funnelData.steps
    .filter(step => step.dropoffRate > 0)
    .sort((a, b) => b.dropoffRate - a.dropoffRate)[0];

  if (maxDropoffStep && maxDropoffStep.dropoffRate > 30) {
    insights.push({
      type: 'danger',
      title: '重大な離脱ポイント検出',
      description: `${maxDropoffStep.step.name}で${maxDropoffStep.dropoffRate.toFixed(1)}%のユーザーが離脱しています。このステップの改善が最優先事項です。`,
      icon: 'AlertTriangle',
      priority: 1,
      actionable: 'ページのUX改善、フォーム最適化、エラーメッセージの見直しを実施してください。',
    });
  }

  // 全体のコンバージョン率を評価
  if (funnelData.overallConversionRate < 10) {
    insights.push({
      type: 'warning',
      title: 'コンバージョン率が低い',
      description: `全体のコンバージョン率は${funnelData.overallConversionRate.toFixed(1)}%です。業界平均（15-20%）と比較して改善の余地があります。`,
      icon: 'TrendingDown',
      priority: 2,
      actionable: '各ステップでの離脱要因を詳細に分析し、段階的な改善を実施してください。',
    });
  } else if (funnelData.overallConversionRate > 25) {
    insights.push({
      type: 'success',
      title: '優れたコンバージョン率',
      description: `全体のコンバージョン率${funnelData.overallConversionRate.toFixed(1)}%は業界平均を大きく上回っています。`,
      icon: 'TrendingUp',
      priority: 3,
      actionable: 'この成功パターンを他のファネルにも展開することを検討してください。',
    });
  }

  // 連続する離脱を検出
  const consecutiveDropoffs = funnelData.steps.filter(
    (step, index) => index > 0 && step.dropoffRate > 20 && funnelData.steps[index - 1].dropoffRate > 20
  );

  if (consecutiveDropoffs.length > 0) {
    insights.push({
      type: 'warning',
      title: '連続する離脱パターン',
      description: '複数のステップで連続して高い離脱率が発生しています。ユーザージャーニー全体の見直しが必要です。',
      icon: 'AlertCircle',
      priority: 2,
      actionable: 'ユーザーテストを実施し、ファネル設計そのものを再検討してください。',
    });
  }

  return insights.sort((a, b) => a.priority - b.priority).slice(0, 5);
}

// ===========================
// ページビュー分析のインサイト生成
// ===========================
export function generatePageViewInsights(pageViewData: PageViewData[]): Insight[] {
  const insights: Insight[] = [];

  if (pageViewData.length === 0) return insights;

  // 高直帰率ページを特定
  const highBouncePages = pageViewData.filter(page => page.bounceRate > 60);
  if (highBouncePages.length > 0) {
    const topBounce = highBouncePages.sort((a, b) => b.pageviews - a.pageviews)[0];
    insights.push({
      type: 'warning',
      title: '高直帰率ページ検出',
      description: `${topBounce.pagePath}の直帰率は${topBounce.bounceRate.toFixed(1)}%です。コンテンツの見直しが必要です。`,
      icon: 'UserX',
      priority: 2,
      actionable: 'ページの読み込み速度、コンテンツの関連性、CTAの配置を改善してください。',
    });
  }

  // 高パフォーマンスページを特定
  const highConversionPages = pageViewData
    .filter(page => page.conversionRate > 5 && page.pageviews > 100)
    .sort((a, b) => b.conversionRate - a.conversionRate);

  if (highConversionPages.length > 0) {
    const topConverter = highConversionPages[0];
    insights.push({
      type: 'success',
      title: '高コンバージョンページ発見',
      description: `${topConverter.pagePath}のCV率は${topConverter.conversionRate.toFixed(1)}%と優秀です。`,
      icon: 'Award',
      priority: 3,
      actionable: 'このページの成功要因を分析し、他のページにも適用してください。',
    });
  }

  // 滞在時間が短いページ
  const shortDurationPages = pageViewData.filter(page => page.avgTimeOnPage < 30 && page.pageviews > 100);
  if (shortDurationPages.length > 0) {
    insights.push({
      type: 'info',
      title: '滞在時間が短いページ',
      description: `複数のページで平均滞在時間が30秒未満です。コンテンツの充実が必要です。`,
      icon: 'Clock',
      priority: 3,
      actionable: 'コンテンツの質と量を見直し、ユーザーエンゲージメントを高めてください。',
    });
  }

  return insights.sort((a, b) => a.priority - b.priority).slice(0, 5);
}

// ===========================
// チャネル分析のインサイト生成
// ===========================
export function generateChannelInsights(channelData: ChannelData[]): Insight[] {
  const insights: Insight[] = [];

  if (channelData.length === 0) return insights;

  // 最もパフォーマンスの高いチャネル
  const topChannel = channelData.sort((a, b) => b.conversionRate - a.conversionRate)[0];
  insights.push({
    type: 'success',
    title: `${topChannel.channelGroup}が最高のパフォーマンス`,
    description: `CV率${topChannel.conversionRate.toFixed(1)}%で、${topChannel.conversions}件のコンバージョンを獲得しています。`,
    icon: 'Trophy',
    priority: 3,
    actionable: 'このチャネルへの投資を強化し、他のチャネルでも同様の戦略を展開してください。',
  });

  // トラフィック集中の警告
  const totalSessions = channelData.reduce((sum, ch) => sum + ch.sessions, 0);
  const topTrafficChannel = channelData.sort((a, b) => b.sessions - a.sessions)[0];
  const trafficShare = (topTrafficChannel.sessions / totalSessions) * 100;

  if (trafficShare > 50) {
    insights.push({
      type: 'warning',
      title: 'トラフィックの集中リスク',
      description: `${topTrafficChannel.channelGroup}が全体の${trafficShare.toFixed(1)}%を占めています。チャネル多様化が必要です。`,
      icon: 'AlertTriangle',
      priority: 2,
      actionable: '他のチャネルへの投資を増やし、トラフィックソースを分散させてください。',
    });
  }

  // パフォーマンスの低いチャネル
  const poorChannels = channelData.filter(ch => ch.conversionRate < 1 && ch.sessions > 100);
  if (poorChannels.length > 0) {
    insights.push({
      type: 'danger',
      title: 'パフォーマンスの低いチャネル',
      description: `${poorChannels.length}個のチャネルでCV率が1%未満です。改善または予算見直しが必要です。`,
      icon: 'XCircle',
      priority: 1,
      actionable: 'これらのチャネルの費用対効果を見直し、改善または停止を検討してください。',
    });
  }

  return insights.sort((a, b) => a.priority - b.priority).slice(0, 5);
}

// ===========================
// デバイス分析のインサイト生成
// ===========================
export function generateDeviceInsights(deviceData: DeviceData[]): Insight[] {
  const insights: Insight[] = [];

  if (deviceData.length === 0) return insights;

  // デバイス間のCV率の差を分析
  const sortedByConversion = [...deviceData].sort((a, b) => b.conversionRate - a.conversionRate);
  const best = sortedByConversion[0];
  const worst = sortedByConversion[sortedByConversion.length - 1];

  if (best.conversionRate > worst.conversionRate * 2) {
    insights.push({
      type: 'warning',
      title: 'デバイス間のCV率格差',
      description: `${best.deviceCategory}のCV率は${best.conversionRate.toFixed(1)}%ですが、${worst.deviceCategory}は${worst.conversionRate.toFixed(1)}%です。`,
      icon: 'Smartphone',
      priority: 2,
      actionable: `${worst.deviceCategory}向けのUX最適化を実施してください。`,
    });
  }

  // モバイルトラフィックの評価
  const mobileData = deviceData.find(d => d.deviceCategory.toLowerCase() === 'mobile');
  if (mobileData) {
    const totalSessions = deviceData.reduce((sum, d) => sum + d.sessions, 0);
    const mobileShare = (mobileData.sessions / totalSessions) * 100;

    if (mobileShare > 60) {
      insights.push({
        type: 'info',
        title: 'モバイルトラフィック優勢',
        description: `モバイルが全体の${mobileShare.toFixed(1)}%を占めています。モバイルファーストの最適化が重要です。`,
        icon: 'Smartphone',
        priority: 3,
        actionable: 'モバイルUXの継続的な改善とテストを実施してください。',
      });
    }
  }

  return insights.sort((a, b) => a.priority - b.priority).slice(0, 5);
}

// ===========================
// 統合レポートのインサイト生成
// ===========================
export function generateExecutiveInsights(
  summary: ExecutiveSummary,
  funnelData?: FunnelData,
  channelData?: ChannelData[]
): Insight[] {
  const insights: Insight[] = [];

  // 全体的なCV率の評価
  if (summary.overallConversionRate < 3) {
    insights.push({
      type: 'danger',
      title: 'コンバージョン率が著しく低い',
      description: `全体のCV率${summary.overallConversionRate.toFixed(2)}%は業界平均を大きく下回っています。`,
      icon: 'AlertTriangle',
      priority: 1,
      actionable: 'ファネル全体の見直しとユーザー行動分析を実施してください。',
    });
  } else if (summary.overallConversionRate > 5) {
    insights.push({
      type: 'success',
      title: '優れた全体パフォーマンス',
      description: `CV率${summary.overallConversionRate.toFixed(2)}%は業界平均を上回っています。`,
      icon: 'TrendingUp',
      priority: 3,
    });
  }

  // 直帰率の評価
  if (summary.avgBounceRate > 60) {
    insights.push({
      type: 'warning',
      title: '直帰率が高い',
      description: `平均直帰率${summary.avgBounceRate.toFixed(1)}%は改善の余地があります。`,
      icon: 'UserX',
      priority: 2,
      actionable: 'ランディングページの関連性とエンゲージメントを改善してください。',
    });
  }

  // 前期比較（もしデータがあれば）
  if (summary.previousPeriod) {
    const sessionGrowth = ((summary.totalSessions - summary.previousPeriod.totalSessions) / summary.previousPeriod.totalSessions) * 100;
    const conversionGrowth = ((summary.totalConversions - summary.previousPeriod.totalConversions) / summary.previousPeriod.totalConversions) * 100;

    if (sessionGrowth > 10 && conversionGrowth > 10) {
      insights.push({
        type: 'success',
        title: '前期比で大幅成長',
        description: `セッション+${sessionGrowth.toFixed(1)}%、コンバージョン+${conversionGrowth.toFixed(1)}%の成長を達成しています。`,
        icon: 'TrendingUp',
        priority: 3,
      });
    } else if (sessionGrowth < -10 || conversionGrowth < -10) {
      insights.push({
        type: 'warning',
        title: '前期比で減少傾向',
        description: `前期と比較してパフォーマンスが低下しています。原因分析が必要です。`,
        icon: 'TrendingDown',
        priority: 1,
        actionable: '季節要因、競合動向、マーケティング施策を見直してください。',
      });
    }
  }

  return insights.sort((a, b) => a.priority - b.priority).slice(0, 5);
}
