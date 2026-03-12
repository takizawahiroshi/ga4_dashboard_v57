import { saveAs } from 'file-saver';
import PptxGenJS from 'pptxgenjs';
import {
  FunnelData,
  PageViewData,
  ChannelData,
  DeviceData,
  ExecutiveSummary,
  Insight,
} from './types';

// ===========================
// CSV エクスポート
// ===========================
export function downloadCSV(
  data: any[],
  filename: string,
  insights?: Insight[]
): void {
  try {
    // データをCSV形式に変換
    const headers = Object.keys(data[0] || {});
    const csvRows = [
      headers.join(','),
      ...data.map(row =>
        headers.map(header => {
          const value = row[header];
          // 値に カンマや改行が含まれる場合はクォートで囲む
          if (typeof value === 'string' && (value.includes(',') || value.includes('\n'))) {
            return `"${value.replace(/"/g, '""')}"`;
          }
          return value;
        }).join(',')
      ),
    ];

    // インサイトを追加
    if (insights && insights.length > 0) {
      csvRows.push('');
      csvRows.push('データから読み取れる示唆');
      csvRows.push('タイプ,タイトル,説明');
      insights.forEach(insight => {
        csvRows.push(`${insight.type},"${insight.title}","${insight.description}"`);
      });
    }

    // BOM付きUTF-8で保存
    const csvContent = '\uFEFF' + csvRows.join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    saveAs(blob, `${filename}_${new Date().toISOString().split('T')[0]}.csv`);
  } catch (error) {
    console.error('CSV export error:', error);
    throw error;
  }
}

// ===========================
// Excel エクスポート（CSV形式で代用）
// ===========================
export function downloadExcel(
  sheets: { name: string; data: any[] }[],
  filename: string
): void {
  // 簡易版: 複数シートをCSVで連結
  const allRows: string[] = [];

  sheets.forEach(sheet => {
    allRows.push(`=== ${sheet.name} ===`);
    if (sheet.data.length > 0) {
      const headers = Object.keys(sheet.data[0]);
      allRows.push(headers.join(','));
      sheet.data.forEach(row => {
        allRows.push(headers.map(h => row[h]).join(','));
      });
    }
    allRows.push('');
  });

  const csvContent = '\uFEFF' + allRows.join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  saveAs(blob, `${filename}_${new Date().toISOString().split('T')[0]}.csv`);
}

// ===========================
// PPT エクスポート
// ===========================
export function downloadPPT(
  title: string,
  summary: ExecutiveSummary,
  funnelData?: FunnelData,
  channelData?: ChannelData[],
  deviceData?: DeviceData[],
  insights?: Insight[]
): void {
  try {
    const pptx = new PptxGenJS();

    // タイトルスライド
    const titleSlide = pptx.addSlide();
    titleSlide.addText(title, {
      x: 0.5,
      y: 2.0,
      w: 9.0,
      h: 1.5,
      fontSize: 44,
      bold: true,
      color: '363636',
      align: 'center',
    });
    titleSlide.addText(`生成日: ${new Date().toLocaleDateString('ja-JP')}`, {
      x: 0.5,
      y: 3.5,
      w: 9.0,
      h: 0.5,
      fontSize: 18,
      color: '666666',
      align: 'center',
    });

    // サマリースライド
    const summarySlide = pptx.addSlide();
    summarySlide.addText('エグゼクティブサマリー', {
      x: 0.5,
      y: 0.5,
      w: 9.0,
      h: 0.6,
      fontSize: 32,
      bold: true,
      color: '3B82F6',
    });

    const kpiData: any[][] = [
      ['指標', '値'],
      ['総セッション数', summary.totalSessions.toLocaleString()],
      ['総ユーザー数', summary.totalUsers.toLocaleString()],
      ['総コンバージョン数', summary.totalConversions.toLocaleString()],
      ['コンバージョン率', `${summary.overallConversionRate.toFixed(2)}%`],
      ['平均直帰率', `${summary.avgBounceRate.toFixed(1)}%`],
      ['平均セッション時間', `${summary.avgSessionDuration.toFixed(1)}秒`],
    ];

    summarySlide.addTable(kpiData as any, {
      x: 1.0,
      y: 1.5,
      w: 8.0,
      fontSize: 16,
      border: { pt: 1, color: 'CCCCCC' },
      fill: { color: 'F9FAFB' },
      color: '363636',
    });

    // ファネルスライド
    if (funnelData) {
      const funnelSlide = pptx.addSlide();
      funnelSlide.addText('ファネル分析', {
        x: 0.5,
        y: 0.5,
        w: 9.0,
        h: 0.6,
        fontSize: 32,
        bold: true,
        color: '3B82F6',
      });

      const funnelTableData: any[][] = [
        ['ステップ', '流入数', '完了数', '離脱率', 'CV率'],
        ...funnelData.steps.map(step => [
          step.step.name,
          step.entries.toLocaleString(),
          step.completions.toLocaleString(),
          `${step.dropoffRate.toFixed(1)}%`,
          `${step.conversionRate.toFixed(1)}%`,
        ]),
      ];

      funnelSlide.addTable(funnelTableData as any, {
        x: 0.5,
        y: 1.5,
        w: 9.0,
        fontSize: 14,
        border: { pt: 1, color: 'CCCCCC' },
        fill: { color: 'F9FAFB' },
        color: '363636',
      });
    }

    // チャネルスライド
    if (channelData) {
      const channelSlide = pptx.addSlide();
      channelSlide.addText('チャネル別分析', {
        x: 0.5,
        y: 0.5,
        w: 9.0,
        h: 0.6,
        fontSize: 32,
        bold: true,
        color: '3B82F6',
      });

      const channelTableData: any[][] = [
        ['チャネル', 'セッション', 'ユーザー', 'CV数', 'CV率'],
        ...channelData.map(ch => [
          ch.channelGroup,
          ch.sessions.toLocaleString(),
          ch.users.toLocaleString(),
          ch.conversions.toLocaleString(),
          `${ch.conversionRate.toFixed(2)}%`,
        ]),
      ];

      channelSlide.addTable(channelTableData as any, {
        x: 0.5,
        y: 1.5,
        w: 9.0,
        fontSize: 14,
        border: { pt: 1, color: 'CCCCCC' },
        fill: { color: 'F9FAFB' },
        color: '363636',
      });
    }

    // インサイトスライド
    if (insights && insights.length > 0) {
      const insightSlide = pptx.addSlide();
      insightSlide.addText('主要な示唆', {
        x: 0.5,
        y: 0.5,
        w: 9.0,
        h: 0.6,
        fontSize: 32,
        bold: true,
        color: '3B82F6',
      });

      let yPos = 1.5;
      insights.slice(0, 5).forEach((insight, index) => {
        const color = {
          success: '10B981',
          warning: 'F59E0B',
          danger: 'EF4444',
          info: '3B82F6',
        }[insight.type];

        insightSlide.addText(`${index + 1}. ${insight.title}`, {
          x: 0.7,
          y: yPos,
          w: 8.6,
          h: 0.4,
          fontSize: 18,
          bold: true,
          color: color,
        });

        insightSlide.addText(insight.description, {
          x: 0.7,
          y: yPos + 0.5,
          w: 8.6,
          h: 0.6,
          fontSize: 14,
          color: '666666',
        });

        yPos += 1.3;
      });
    }

    // ダウンロード
    pptx.writeFile({ fileName: `${title}_${new Date().toISOString().split('T')[0]}.pptx` });
  } catch (error) {
    console.error('PPT export error:', error);
    throw error;
  }
}

// ===========================
// PNG エクスポート（チャート画像化）
// ===========================
export function downloadChartAsPNG(chartId: string, filename: string): void {
  try {
    const chartElement = document.getElementById(chartId);
    if (!chartElement) {
      throw new Error(`Chart element with ID "${chartId}" not found`);
    }

    // SVG要素を取得
    const svgElement = chartElement.querySelector('svg');
    if (!svgElement) {
      throw new Error('SVG element not found in chart');
    }

    // SVGをシリアライズ
    const serializer = new XMLSerializer();
    const svgString = serializer.serializeToString(svgElement);
    const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);

    // 画像に変換
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = svgElement.clientWidth * 2; // 高解像度
      canvas.height = svgElement.clientHeight * 2;
      const ctx = canvas.getContext('2d');
      
      if (ctx) {
        ctx.scale(2, 2);
        ctx.drawImage(img, 0, 0);
        
        canvas.toBlob(blob => {
          if (blob) {
            saveAs(blob, `${filename}_${new Date().toISOString().split('T')[0]}.png`);
          }
        });
      }
      
      URL.revokeObjectURL(url);
    };
    img.src = url;
  } catch (error) {
    console.error('PNG export error:', error);
    throw error;
  }
}

// ===========================
// 複数チャートを一括PNG エクスポート
// ===========================
export function downloadMultipleChartsAsPNG(chartIds: string[], filename: string): void {
  chartIds.forEach((chartId, index) => {
    setTimeout(() => {
      downloadChartAsPNG(chartId, `${filename}_chart_${index + 1}`);
    }, index * 500); // 500ms間隔で実行
  });
}
