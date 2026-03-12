import { useState } from "react";
import { Plus, X, ChevronDown, ChevronUp } from "lucide-react";
import { CATEGORIES, PALETTE } from "../constants/categories";

export default function KeywordManager({ customKeywords, onChange }) {
  const [inputs, setInputs] = useState(
    () => Object.fromEntries(Object.keys(CATEGORIES).map((k) => [k, ""]))
  );
  const [open, setOpen] = useState(false);

  const handleAdd = (catKey) => {
    const raw  = inputs[catKey].trim();
    if (!raw) return;
    const newKws  = raw.split(/[\s,、]+/).filter(Boolean);
    const existing = [
      ...(CATEGORIES[catKey]?.keywords || []),
      ...(customKeywords[catKey] || []),
    ];
    const toAdd = newKws.filter((kw) => !existing.includes(kw));
    if (!toAdd.length) return;
    onChange({ ...customKeywords, [catKey]: [...(customKeywords[catKey] || []), ...toAdd] });
    setInputs((prev) => ({ ...prev, [catKey]: "" }));
  };

  const handleRemove = (catKey, kw) => {
    onChange({ ...customKeywords, [catKey]: (customKeywords[catKey] || []).filter((x) => x !== kw) });
  };

  const totalCustom = Object.values(customKeywords).flat().length;

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200">
      {/* トグルヘッダー */}
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between px-6 py-4 text-left hover:bg-gray-50 rounded-xl transition-colors"
      >
        <div className="flex items-center gap-2">
          <Plus size={16} className="text-emerald-600" />
          <span className="text-sm font-medium text-gray-700">カスタムキーワード追加</span>
          {totalCustom > 0 && (
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium text-emerald-600 bg-emerald-50">
              {totalCustom}件追加中
            </span>
          )}
        </div>
        {open
          ? <ChevronUp size={16} className="text-gray-400" />
          : <ChevronDown size={16} className="text-gray-400" />
        }
      </button>

      {open && (
        <div className="px-6 pb-6 border-t border-gray-100">
          <p className="text-xs text-gray-400 mt-4 mb-5">
            カテゴリごとに任意のQiitaタグを追加できます。スペース区切りで複数入力も可能です。
          </p>
          <div className="space-y-5">
            {Object.entries(CATEGORIES).map(([catKey, { label, icon }], i) => {
              const added = customKeywords[catKey] || [];
              return (
                <div key={catKey}>
                  <p className="text-xs font-semibold mb-2" style={{ color: PALETTE[i] }}>
                    {icon} {label}
                  </p>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="例: TypeScript Next.js"
                      value={inputs[catKey]}
                      onChange={(e) => setInputs((prev) => ({ ...prev, [catKey]: e.target.value }))}
                      onKeyDown={(e) => e.key === "Enter" && handleAdd(catKey)}
                      className="flex-1 px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent text-sm"
                    />
                    <button
                      onClick={() => handleAdd(catKey)}
                      className="px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors text-sm font-medium"
                    >
                      追加
                    </button>
                  </div>
                  {added.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-2">
                      {added.map((kw) => (
                        <span
                          key={kw}
                          className="inline-flex items-center gap-1.5 px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-xs font-medium"
                        >
                          {kw}
                          <button
                            onClick={() => handleRemove(catKey, kw)}
                            className="text-gray-400 hover:text-red-500 transition-colors"
                          >
                            <X size={12} />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
