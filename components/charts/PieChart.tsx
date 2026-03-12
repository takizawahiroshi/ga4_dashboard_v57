'use client';

import { PieChart as RechartsPieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts';

interface PieChartProps {
  data: any[];
  dataKey: string;
  nameKey: string;
  title?: string;
  colors?: string[];
  height?: number;
  className?: string;
}

const DEFAULT_COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#14B8A6', '#F97316'];

export default function PieChart({
  data,
  dataKey,
  nameKey,
  title,
  colors = DEFAULT_COLORS,
  height = 400,
  className = '',
}: PieChartProps) {
  if (!data || data.length === 0) {
    return (
      <div className={`bg-white p-6 rounded-lg shadow-md border border-gray-200 ${className}`}>
        {title && <h3 className="text-lg font-semibold text-gray-900 mb-4">{title}</h3>}
        <div className="bg-gray-50 rounded-lg p-8 text-center" style={{ height }}>
          <p className="text-gray-500">データがありません</p>
        </div>
      </div>
    );
  }

  // パーセンテージを計算
  const total = data.reduce((sum, item) => sum + (item[dataKey] || 0), 0);
  const dataWithPercentage = data.map(item => ({
    ...item,
    percentage: total > 0 ? ((item[dataKey] / total) * 100).toFixed(1) : '0.0',
    value: item[dataKey] || 0,
  }));

  // カスタムラベル - パーセンテージが5%以上の場合のみ表示
  const renderCustomLabel = (entry: any) => {
    const percent = parseFloat(entry.percentage);
    if (percent >= 5) {
      return `${percent}%`;
    }
    return '';
  };

  return (
    <div className={`bg-white p-6 rounded-lg shadow-md border border-gray-200 ${className}`}>
      {title && <h3 className="text-lg font-semibold text-gray-900 mb-4">{title}</h3>}
      <ResponsiveContainer width="100%" height={height}>
        <RechartsPieChart>
          <Pie
            data={dataWithPercentage}
            cx="50%"
            cy="45%"
            labelLine={false}
            label={renderCustomLabel}
            outerRadius={100}
            fill="#8884d8"
            dataKey="value"
          >
            {dataWithPercentage.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{
              backgroundColor: '#ffffff',
              border: '1px solid #e5e7eb',
              borderRadius: '8px',
              padding: '12px',
            }}
            formatter={(value: any, name: any, props: any) => [
              `${(value || 0).toLocaleString()} (${props.payload.percentage}%)`,
              props.payload[nameKey],
            ]}
          />
          <Legend
            verticalAlign="bottom"
            height={60}
            wrapperStyle={{ paddingTop: '20px' }}
            formatter={(value, entry: any) => {
              const payload = entry.payload;
              return (
                <span className="text-sm text-gray-700">
                  {payload[nameKey]}: {payload.percentage}%
                </span>
              );
            }}
          />
        </RechartsPieChart>
      </ResponsiveContainer>
    </div>
  );
}
