// app/global-error.tsx - ルートレイアウト用グローバルエラーページ

'use client';

import { AlertTriangle, RefreshCw } from 'lucide-react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="ja">
      <body className="bg-gray-50">
        <div className="min-h-screen flex items-center justify-center p-6">
          <div className="max-w-lg w-full text-center">
            {/* アイコン */}
            <div className="inline-flex items-center justify-center w-20 h-20 bg-red-100 rounded-full mb-8">
              <AlertTriangle className="w-10 h-10 text-red-600" />
            </div>

            {/* タイトル */}
            <h1 className="text-3xl font-bold text-gray-900 mb-4">
              システムエラー
            </h1>
            <p className="text-gray-600 mb-8 text-lg">
              申し訳ございません。アプリケーションで重大なエラーが発生しました。
            </p>

            {/* エラー詳細 */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-8 text-left">
              <h3 className="font-semibold text-gray-900 mb-2">エラー詳細</h3>
              <p className="text-sm text-gray-700 font-mono break-all">
                {error.message || 'Unknown system error'}
              </p>
              {error.digest && (
                <p className="text-xs text-gray-500 mt-3">
                  Error ID: {error.digest}
                </p>
              )}
            </div>

            {/* アクションボタン */}
            <button
              onClick={reset}
              className="inline-flex items-center justify-center gap-2 px-8 py-4 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors font-semibold text-lg"
            >
              <RefreshCw className="w-5 h-5" />
              アプリケーションを再起動
            </button>

            {/* ヘルプテキスト */}
            <p className="mt-10 text-sm text-gray-500">
              このエラーが繰り返し発生する場合は、<br />
              ブラウザのキャッシュをクリアしてください。
            </p>
          </div>
        </div>
      </body>
    </html>
  );
}
