'use client';

import { Download, FileText, Image } from 'lucide-react';
import { useState } from 'react';

interface ExportButtonsProps {
  onExportCSV?: () => void;
  onExportPPT?: () => void;
  onExportPNG?: () => void;
  disabled?: boolean;
}

export default function ExportButtons({
  onExportCSV,
  onExportPPT,
  onExportPNG,
  disabled = false,
}: ExportButtonsProps) {
  const [exporting, setExporting] = useState<string | null>(null);

  const handleExport = async (type: 'csv' | 'ppt' | 'png', handler?: () => void) => {
    if (!handler || disabled) return;

    setExporting(type);
    try {
      await handler();
    } catch (error) {
      console.error(`Export ${type} error:`, error);
      alert(`${type.toUpperCase()}のエクスポートに失敗しました`);
    } finally {
      setExporting(null);
    }
  };

  return (
    <div className="flex items-center space-x-2 flex-wrap">
      {onExportCSV && (
        <button
          onClick={() => handleExport('csv', onExportCSV)}
          disabled={disabled || exporting !== null}
          className="flex items-center space-x-2 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Download className="w-4 h-4" />
          <span className="font-medium">
            {exporting === 'csv' ? 'エクスポート中...' : 'CSV'}
          </span>
        </button>
      )}

      {onExportPPT && (
        <button
          onClick={() => handleExport('ppt', onExportPPT)}
          disabled={disabled || exporting !== null}
          className="flex items-center space-x-2 px-4 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700 hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <FileText className="w-4 h-4" />
          <span className="font-medium">
            {exporting === 'ppt' ? 'エクスポート中...' : 'PPT'}
          </span>
        </button>
      )}

      {onExportPNG && (
        <button
          onClick={() => handleExport('png', onExportPNG)}
          disabled={disabled || exporting !== null}
          className="flex items-center space-x-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Image className="w-4 h-4" />
          <span className="font-medium">
            {exporting === 'png' ? 'エクスポート中...' : 'PNG'}
          </span>
        </button>
      )}
    </div>
  );
}
