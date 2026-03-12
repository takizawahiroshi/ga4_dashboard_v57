import { Download } from "lucide-react";
import { CATEGORIES } from "../constants/categories";

export default function DownloadButton({ rankData, lastUpdated }) {
  const handleDownload = () => {
    if (!rankData) return;

    const rows = [["カテゴリ", "キーワード", "記事数", "順位"]];
    Object.entries(rankData).forEach(([catKey, items]) => {
      const label = CATEGORIES[catKey]?.label ?? catKey;
      items.forEach((item) => rows.push([label, item.name, item.count, item.rank]));
    });

    const bom  = "\uFEFF";
    const csv  = bom + rows.map((r) => r.join(",")).join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url  = URL.createObjectURL(blob);
    const dateStr = lastUpdated ? new Date(lastUpdated).toISOString().slice(0, 10) : "unknown";

    const a  = document.createElement("a");
    a.href   = url;
    a.download = `qiita_ai_trend_${dateStr}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <button
      onClick={handleDownload}
      disabled={!rankData}
      className="flex items-center gap-2 px-4 py-2 text-gray-600 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed rounded-lg transition-colors text-sm"
    >
      <Download size={16} />
      CSV ダウンロード
    </button>
  );
}
