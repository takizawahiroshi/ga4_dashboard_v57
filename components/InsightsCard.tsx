'use client';

import { AlertTriangle, CheckCircle, Info, AlertCircle, TrendingUp, TrendingDown, Award, XCircle } from 'lucide-react';
import { Insight } from '@/lib/types';

interface InsightsCardProps {
  insights: Insight[];
  title?: string;
}

export default function InsightsCard({ insights, title = 'データから読み取れる示唆' }: InsightsCardProps) {
  const getIconComponent = (iconName: string) => {
    const icons: { [key: string]: React.ReactNode } = {
      AlertTriangle: <AlertTriangle className="w-5 h-5" />,
      CheckCircle: <CheckCircle className="w-5 h-5" />,
      Info: <Info className="w-5 h-5" />,
      AlertCircle: <AlertCircle className="w-5 h-5" />,
      TrendingUp: <TrendingUp className="w-5 h-5" />,
      TrendingDown: <TrendingDown className="w-5 h-5" />,
      Award: <Award className="w-5 h-5" />,
      XCircle: <XCircle className="w-5 h-5" />,
    };
    return icons[iconName] || <Info className="w-5 h-5" />;
  };

  const getInsightStyle = (type: string) => {
    const styles = {
      success: {
        bg: 'bg-green-50',
        border: 'border-green-200',
        text: 'text-green-800',
        icon: 'text-green-600',
      },
      warning: {
        bg: 'bg-yellow-50',
        border: 'border-yellow-200',
        text: 'text-yellow-800',
        icon: 'text-yellow-600',
      },
      danger: {
        bg: 'bg-red-50',
        border: 'border-red-200',
        text: 'text-red-800',
        icon: 'text-red-600',
      },
      info: {
        bg: 'bg-blue-50',
        border: 'border-blue-200',
        text: 'text-blue-800',
        icon: 'text-blue-600',
      },
    };
    return styles[type as keyof typeof styles] || styles.info;
  };

  if (!insights || insights.length === 0) {
    return (
      <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">{title}</h3>
        <div className="text-center py-8 text-gray-500">
          表示する示唆がありません
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">{title}</h3>
      
      <div className="space-y-4">
        {insights.slice(0, 5).map((insight, index) => {
          const style = getInsightStyle(insight.type);
          return (
            <div
              key={index}
              className={`p-4 rounded-lg border-2 ${style.bg} ${style.border}`}
            >
              <div className="flex items-start space-x-3">
                <div className={style.icon}>
                  {getIconComponent(insight.icon)}
                </div>
                <div className="flex-1">
                  <h4 className={`font-semibold ${style.text} mb-1`}>
                    {insight.title}
                  </h4>
                  <p className={`text-sm ${style.text}`}>
                    {insight.description}
                  </p>
                  {insight.actionable && (
                    <div className={`mt-2 text-sm font-medium ${style.text} bg-white bg-opacity-50 p-2 rounded border ${style.border}`}>
                      <span className="font-semibold">💡 アクション: </span>
                      {insight.actionable}
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-4 pt-4 border-t border-gray-200">
        <p className="text-xs text-gray-500">
          ※ この示唆は選択された期間のデータを基に自動生成されています。
        </p>
      </div>
    </div>
  );
}
