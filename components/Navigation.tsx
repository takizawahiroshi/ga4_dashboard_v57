'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BarChart3, FileText, TrendingUp, Radio, Monitor, FileStack } from 'lucide-react';

const navItems = [
  {
    name: 'ファイル探索',
    href: '/funnel',
    icon: BarChart3,
    description: 'ユーザーゴール達成までの行動追跡',
  },
  {
    name: 'ページビュー',
    href: '/pageview',
    icon: FileText,
    description: '特定URLのパフォーマンス分析',
  },
  {
    name: 'ピボット',
    href: '/pivot',
    icon: FileStack,
    description: '多次元クロス集計分析',
  },
  {
    name: 'チャネル',
    href: '/channel',
    icon: Radio,
    description: 'トラフィックソース別分析',
  },
  {
    name: 'デバイス環境',
    href: '/environment',
    icon: Monitor,
    description: 'デバイス/ブラウザ/OS別分析',
  },
  {
    name: '統合レポート',
    href: '/report',
    icon: TrendingUp,
    description: '全分析結果の統合表示',
  },
];

export default function Navigation() {
  const pathname = usePathname();

  return (
    <nav className="py-4">
      <div className="space-y-1 px-3">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href || (pathname === '/' && item.href === '/funnel');
          
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`
                group flex items-center px-3 py-3 rounded-lg transition-all
                ${isActive
                  ? 'bg-blue-50 text-blue-600 border-l-4 border-blue-600'
                  : 'text-gray-700 hover:bg-gray-50 hover:text-blue-600 border-l-4 border-transparent'
                }
              `}
              title={item.description}
            >
              <Icon className={`w-5 h-5 mr-3 flex-shrink-0 ${isActive ? 'text-blue-600' : 'text-gray-400 group-hover:text-blue-500'}`} />
              <div className="flex-1 min-w-0">
                <div className={`text-sm font-medium truncate ${isActive ? 'text-blue-600' : 'text-gray-900'}`}>
                  {item.name}
                </div>
                <div className="text-xs text-gray-500 truncate mt-0.5">
                  {item.description.split('の')[0]}
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
