// components/DirectoryTable.tsx - ディレクトリ別テーブルコンポーネント

'use client';

import { useState } from 'react';
import { ChevronUp, ChevronDown, ArrowUpDown } from 'lucide-react';
import { DirectoryData } from '@/lib/types';

interface DirectoryTableProps {
  data: DirectoryData[];
  title?: string;
  maxRows?: number;
}

type SortKey = 'path' | 'sessions' | 'conversions' | 'conversionRate' | 'pageviews';
type SortOrder = 'asc' | 'desc';

export default function DirectoryTable({
  data,
  title = 'ディレクトリ別パフォーマンス',
  maxRows,
}: DirectoryTableProps) {
  const [sortKey, setSortKey] = useState<SortKey>('sessions');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');

  // ソート処理
  const sortedData = [...data].sort((a, b) => {
    const aValue = a[sortKey];
    const bValue = b[sortKey];

    if (typeof aValue === 'string' && typeof bValue === 'string') {
      return sortOrder === 'asc' 
        ? aValue.localeCompare(bValue)
        : bValue.localeCompare(aValue);
    }

    return sortOrder === 'asc' 
      ? (aValue as number) - (bValue as number)
      : (bValue as number) - (aValue as number);
  });

  // 表示するデータ
  const displayData = maxRows ? sortedData.slice(0, maxRows) : sortedData;

  // ソート切り替え
  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortKey(key);
      setSortOrder('desc');
    }
  };

  // ソートアイコン
  const SortIcon = ({ columnKey }: { columnKey: SortKey }) => {
    if (sortKey !== columnKey) {
      return <ArrowUpDown className="w-4 h-4 text-gray-400" />;
    }
    return sortOrder === 'asc' 
      ? <ChevronUp className="w-4 h-4 text-blue-600" />
      : <ChevronDown className="w-4 h-4 text-blue-600" />;
  };

  // ヘッダーセルのスタイル
  const headerCellClass = (key: SortKey) => `
    px-4 py-3 text-left text-sm font-medium text-gray-600 
    cursor-pointer hover:bg-gray-100 select-none
    ${sortKey === key ? 'bg-gray-50' : ''}
  `;

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
      {title && (
        <div className="px-6 py-4 border-b border-gray-100">
          <h3 className="text-lg font-semibold text-gray-800">{title}</h3>
        </div>
      )}
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50 border-b border-gray-100">
            <tr>
              <th 
                className={headerCellClass('path')}
                onClick={() => handleSort('path')}
              >
                <div className="flex items-center gap-2">
                  ディレクトリ
                  <SortIcon columnKey="path" />
                </div>
              </th>
              <th 
                className={headerCellClass('sessions')}
                onClick={() => handleSort('sessions')}
              >
                <div className="flex items-center gap-2">
                  セッション
                  <SortIcon columnKey="sessions" />
                </div>
              </th>
              <th 
                className={headerCellClass('conversions')}
                onClick={() => handleSort('conversions')}
              >
                <div className="flex items-center gap-2">
                  CV数
                  <SortIcon columnKey="conversions" />
                </div>
              </th>
              <th 
                className={headerCellClass('conversionRate')}
                onClick={() => handleSort('conversionRate')}
              >
                <div className="flex items-center gap-2">
                  CV率
                  <SortIcon columnKey="conversionRate" />
                </div>
              </th>
              <th 
                className={headerCellClass('pageviews')}
                onClick={() => handleSort('pageviews')}
              >
                <div className="flex items-center gap-2">
                  PV数
                  <SortIcon columnKey="pageviews" />
                </div>
              </th>
            </tr>
          </thead>
          <tbody>
            {displayData.map((row, index) => (
              <tr 
                key={row.path}
                className={`
                  border-b border-gray-50 hover:bg-gray-50 transition-colors
                  ${index % 2 === 0 ? 'bg-white' : 'bg-gray-50/30'}
                `}
              >
                <td className="px-4 py-3 text-sm">
                  <code className="text-blue-600 bg-blue-50 px-2 py-1 rounded">
                    {row.path}
                  </code>
                </td>
                <td className="px-4 py-3 text-sm text-gray-800 font-medium">
                  {row.sessions.toLocaleString()}
                </td>
                <td className="px-4 py-3 text-sm text-gray-800 font-medium">
                  {row.conversions.toLocaleString()}
                </td>
                <td className="px-4 py-3 text-sm">
                  <span className={`
                    px-2 py-1 rounded-full text-xs font-medium
                    ${row.conversionRate >= 5 
                      ? 'bg-green-100 text-green-700' 
                      : row.conversionRate >= 2 
                        ? 'bg-yellow-100 text-yellow-700'
                        : 'bg-red-100 text-red-700'
                    }
                  `}>
                    {row.conversionRate.toFixed(2)}%
                  </span>
                </td>
                <td className="px-4 py-3 text-sm text-gray-600">
                  {row.pageviews.toLocaleString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {maxRows && data.length > maxRows && (
        <div className="px-6 py-3 bg-gray-50 text-sm text-gray-500 text-center">
          {data.length}件中{maxRows}件を表示
        </div>
      )}
    </div>
  );
}
