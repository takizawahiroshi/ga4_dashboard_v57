import type { Metadata } from 'next';
import './globals.css';
import Navigation from '@/components/Navigation';
import PropertySwitcher from '@/components/PropertySwitcher';

export const metadata: Metadata = {
  title: 'GA4 Analytics Dashboard - ファネル分析',
  description: 'GA4データを活用したファネル分析ダッシュボード',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ja">
      <body>
        <div className="min-h-screen bg-gray-50 flex">
          {/* 左サイドバー - ナビゲーション */}
          <aside className="w-64 bg-white border-r border-gray-200 fixed h-screen overflow-y-auto">
            {/* ヘッダー */}
            <div className="p-6 border-b border-gray-200">
              <h1 className="text-xl font-bold text-gray-900">
                GA4 Dashboard
              </h1>
              <p className="text-xs text-gray-600 mt-1">
                ファネル分析
              </p>
            </div>

            {/* ナビゲーション */}
            <Navigation />

            {/* フッター */}
            <div className="p-4 border-t border-gray-200 mt-auto">
              <p className="text-xs text-gray-500 text-center">
                © 2025 GA4 Dashboard
              </p>
            </div>
          </aside>

          {/* 右メインコンテンツエリア */}
          <div className="flex-1 ml-64">
            {/* プロパティ切り替えボタン */}
            <PropertySwitcher />

            {/* メインコンテンツ */}
            <main className="p-8">
              {children}
            </main>
          </div>
        </div>
      </body>
    </html>
  );
}
