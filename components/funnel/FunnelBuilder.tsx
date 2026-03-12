'use client';

import { useState } from 'react';
import { Plus, Edit2, Trash2, GripVertical, Save } from 'lucide-react';
import { FunnelStep, FunnelPreset } from '@/lib/types';

interface FunnelBuilderProps {
  steps: FunnelStep[];
  onStepsChange: (steps: FunnelStep[]) => void;
  onLoadPreset?: (preset: FunnelPreset) => void;
  presets?: FunnelPreset[];
}

export default function FunnelBuilder({
  steps,
  onStepsChange,
  onLoadPreset,
  presets = [],
}: FunnelBuilderProps) {
  const [editingStep, setEditingStep] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newStep, setNewStep] = useState<Partial<FunnelStep>>({
    name: '',
    type: 'pageview',
    condition: { type: 'contains', value: '' },
  });

  const handleAddStep = () => {
    if (!newStep.name || !newStep.condition?.value) {
      alert('ステップ名と条件を入力してください');
      return;
    }

    const step: FunnelStep = {
      id: `step_${Date.now()}`,
      name: newStep.name,
      type: newStep.type as 'pageview' | 'event',
      condition: newStep.condition as FunnelStep['condition'],
      order: steps.length + 1,
    };

    onStepsChange([...steps, step]);
    setNewStep({
      name: '',
      type: 'pageview',
      condition: { type: 'contains', value: '' },
    });
    setShowAddForm(false);
  };

  const handleDeleteStep = (stepId: string) => {
    if (confirm('このステップを削除しますか？')) {
      const filtered = steps.filter(s => s.id !== stepId);
      // 順序を振り直し
      const reordered = filtered.map((s, i) => ({ ...s, order: i + 1 }));
      onStepsChange(reordered);
    }
  };

  const handleMoveUp = (index: number) => {
    if (index === 0) return;
    const newSteps = [...steps];
    [newSteps[index - 1], newSteps[index]] = [newSteps[index], newSteps[index - 1]];
    const reordered = newSteps.map((s, i) => ({ ...s, order: i + 1 }));
    onStepsChange(reordered);
  };

  const handleMoveDown = (index: number) => {
    if (index === steps.length - 1) return;
    const newSteps = [...steps];
    [newSteps[index], newSteps[index + 1]] = [newSteps[index + 1], newSteps[index]];
    const reordered = newSteps.map((s, i) => ({ ...s, order: i + 1 }));
    onStepsChange(reordered);
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-gray-900">ファネルステップ設定</h3>
        <button
          onClick={() => setShowAddForm(true)}
          className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>ステップ追加</span>
        </button>
      </div>

      {/* プリセット選択 */}
      {presets.length > 0 && (
        <div className="mb-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            プリセットから読み込み:
          </label>
          <select
            onChange={(e) => {
              const preset = presets.find(p => p.id === e.target.value);
              if (preset && onLoadPreset) {
                onLoadPreset(preset);
              }
            }}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="">プリセットを選択...</option>
            {presets.map(preset => (
              <option key={preset.id} value={preset.id}>
                {preset.name} - {preset.description}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* ステップ一覧 */}
      <div className="space-y-3">
        {steps.map((step, index) => (
          <div
            key={step.id}
            className="flex items-center space-x-3 p-4 bg-gray-50 rounded-lg border border-gray-200 hover:border-blue-300 transition-colors"
          >
            <div className="flex flex-col space-y-1">
              <button
                onClick={() => handleMoveUp(index)}
                disabled={index === 0}
                className="p-1 hover:bg-gray-200 rounded disabled:opacity-30 disabled:cursor-not-allowed"
              >
                ▲
              </button>
              <GripVertical className="w-5 h-5 text-gray-400" />
              <button
                onClick={() => handleMoveDown(index)}
                disabled={index === steps.length - 1}
                className="p-1 hover:bg-gray-200 rounded disabled:opacity-30 disabled:cursor-not-allowed"
              >
                ▼
              </button>
            </div>

            <div className="flex-1">
              <div className="flex items-center space-x-2 mb-1">
                <span className="bg-blue-600 text-white text-xs font-bold px-2 py-1 rounded">
                  {index + 1}
                </span>
                <span className="font-semibold text-gray-900">{step.name}</span>
              </div>
              <div className="text-sm text-gray-600">
                {step.type === 'pageview' ? 'ページビュー' : 'イベント'} - {' '}
                {step.condition.type === 'exact' && '完全一致'}
                {step.condition.type === 'contains' && '部分一致'}
                {step.condition.type === 'regex' && '正規表現'}
                {step.condition.type === 'startsWith' && '前方一致'}
                : <code className="bg-gray-200 px-2 py-0.5 rounded">{step.condition.value}</code>
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <button
                onClick={() => handleDeleteStep(step.id)}
                className="p-2 hover:bg-red-100 rounded-lg transition-colors"
              >
                <Trash2 className="w-4 h-4 text-red-600" />
              </button>
            </div>
          </div>
        ))}

        {steps.length === 0 && (
          <div className="text-center py-8 text-gray-500">
            ステップが設定されていません
          </div>
        )}
      </div>

      {/* ステップ追加フォーム */}
      {showAddForm && (
        <div className="mt-4 p-4 bg-blue-50 rounded-lg border border-blue-200">
          <h4 className="font-semibold text-gray-900 mb-3">新しいステップを追加</h4>
          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                ステップ名
              </label>
              <input
                type="text"
                value={newStep.name || ''}
                onChange={(e) => setNewStep({ ...newStep, name: e.target.value })}
                placeholder="例: 商品ページ閲覧"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  タイプ
                </label>
                <select
                  value={newStep.type || 'pageview'}
                  onChange={(e) => setNewStep({ ...newStep, type: e.target.value as any })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="pageview">ページビュー</option>
                  <option value="event">イベント</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  条件タイプ
                </label>
                <select
                  value={newStep.condition?.type || 'contains'}
                  onChange={(e) =>
                    setNewStep({
                      ...newStep,
                      condition: { ...newStep.condition!, type: e.target.value as any },
                    })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="exact">完全一致</option>
                  <option value="contains">部分一致</option>
                  <option value="startsWith">前方一致</option>
                  <option value="regex">正規表現</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                条件値
              </label>
              <input
                type="text"
                value={newStep.condition?.value || ''}
                onChange={(e) =>
                  setNewStep({
                    ...newStep,
                    condition: { ...newStep.condition!, value: e.target.value },
                  })
                }
                placeholder="例: /product/"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            <div className="flex space-x-2">
              <button
                onClick={handleAddStep}
                className="flex-1 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
              >
                追加
              </button>
              <button
                onClick={() => setShowAddForm(false)}
                className="flex-1 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors font-medium"
              >
                キャンセル
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
