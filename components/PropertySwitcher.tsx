'use client';

import { useState, useEffect } from 'react';
import { Settings, X, Plus, Trash2, Edit2 } from 'lucide-react';
import { PropertyEntry } from '@/lib/types';

export default function PropertySwitcher() {
  const [isOpen, setIsOpen] = useState(false);
  const [currentProperty, setCurrentProperty] = useState<PropertyEntry | null>(null);
  const [history, setHistory] = useState<PropertyEntry[]>([]);
  const [newPropertyId, setNewPropertyId] = useState('');
  const [newPropertyName, setNewPropertyName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');

  useEffect(() => {
    loadProperties();
  }, []);

  const loadProperties = async () => {
    try {
      const response = await fetch('/api/property');
      const data = await response.json();
      if (data.success && data.data) {
        const historyData = Array.isArray(data.data.history) ? data.data.history : [];
        setHistory(historyData);
        const current = historyData.find((p: PropertyEntry) => p.id === data.data.currentId);
        setCurrentProperty(current || null);
      }
    } catch (error) {
      console.error('Failed to load properties:', error);
      setHistory([]);
      setCurrentProperty(null);
    }
  };

  const handleSwitch = async (propertyId: string, name: string) => {
    try {
      const response = await fetch('/api/property/switch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ propertyId, name }),
      });

      if (response.ok) {
        // ページをリロードして新しいプロパティIDを反映
        window.location.reload();
      }
    } catch (error) {
      console.error('Failed to switch property:', error);
      alert('プロパティの切り替えに失敗しました');
    }
  };

  const handleAdd = async () => {
    if (!newPropertyId || !newPropertyName) {
      alert('プロパティIDと名前を入力してください');
      return;
    }

    if (!/^\d+$/.test(newPropertyId)) {
      alert('プロパティIDは数字のみで入力してください');
      return;
    }

    if (newPropertyName.length > 30) {
      alert('プロパティ名は30文字以内で入力してください');
      return;
    }

    await handleSwitch(newPropertyId, newPropertyName);
  };

  const handleDelete = async (propertyId: string) => {
    if (!confirm('このプロパティを履歴から削除しますか？')) {
      return;
    }

    try {
      const response = await fetch(`/api/property/manage?propertyId=${propertyId}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        loadProperties();
      }
    } catch (error) {
      console.error('Failed to delete property:', error);
      alert('プロパティの削除に失敗しました');
    }
  };

  const handleUpdateName = async (propertyId: string, newName: string) => {
    if (!newName || newName.length > 30) {
      alert('プロパティ名は1〜30文字で入力してください');
      return;
    }

    try {
      const response = await fetch('/api/property/manage', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ propertyId, name: newName }),
      });

      if (response.ok) {
        setEditingId(null);
        setEditingName('');
        loadProperties();
      }
    } catch (error) {
      console.error('Failed to update property name:', error);
      alert('プロパティ名の更新に失敗しました');
    }
  };

  return (
    <>
      {/* トリガーボタン */}
      <button
        onClick={() => setIsOpen(true)}
        className="fixed top-4 right-4 z-40 flex items-center space-x-2 px-4 py-2 bg-white border-2 border-gray-300 rounded-lg shadow-lg hover:shadow-xl hover:border-blue-400 transition-all"
        style={{ marginLeft: '256px' }}
      >
        <Settings className="w-5 h-5 text-gray-600" />
        <div className="text-left">
          <div className="text-xs text-gray-500">プロパティ</div>
          <div className="text-sm font-medium text-gray-900">
            {currentProperty?.name || '未設定'}
          </div>
        </div>
      </button>

      {/* モーダル */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
          <div className="bg-white rounded-lg shadow-2xl w-full max-w-2xl max-h-[80vh] overflow-hidden">
            {/* ヘッダー */}
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <h2 className="text-2xl font-bold text-gray-900">GA4プロパティ管理</h2>
              <button
                onClick={() => setIsOpen(false)}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <X className="w-6 h-6 text-gray-500" />
              </button>
            </div>

            {/* コンテンツ */}
            <div className="p-6 overflow-y-auto max-h-[60vh]">
              {/* 新規追加フォーム */}
              <div className="mb-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                  <Plus className="w-5 h-5 mr-2 text-blue-600" />
                  新しいプロパティを追加
                </h3>
                <div className="space-y-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      プロパティID（数字のみ）
                    </label>
                    <input
                      type="text"
                      value={newPropertyId}
                      onChange={(e) => setNewPropertyId(e.target.value.replace(/\D/g, ''))}
                      placeholder="485645016"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      プロパティ名（最大30文字）
                    </label>
                    <input
                      type="text"
                      value={newPropertyName}
                      onChange={(e) => setNewPropertyName(e.target.value.slice(0, 30))}
                      placeholder="本番環境"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <button
                    onClick={handleAdd}
                    className="w-full py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
                  >
                    追加して切り替え
                  </button>
                </div>
              </div>

              {/* 履歴一覧 */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  プロパティ履歴（最大20件）
                </h3>
                {history.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    プロパティ履歴がありません
                  </div>
                ) : (
                  <div className="space-y-2">
                    {history.map((property) => (
                      <div
                        key={property.id}
                        className={`p-4 rounded-lg border-2 transition-all ${
                          property.id === currentProperty?.id
                            ? 'border-blue-600 bg-blue-50'
                            : 'border-gray-200 bg-white hover:border-blue-300'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            {editingId === property.id ? (
                              <input
                                type="text"
                                value={editingName}
                                onChange={(e) => setEditingName(e.target.value.slice(0, 30))}
                                className="w-full px-3 py-1 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                autoFocus
                              />
                            ) : (
                              <>
                                <div className="font-medium text-gray-900">{property.name}</div>
                                <div className="text-sm text-gray-500">ID: {property.id}</div>
                                <div className="text-xs text-gray-400 mt-1">
                                  最終使用: {new Date(property.lastUsed).toLocaleDateString('ja-JP')}
                                </div>
                              </>
                            )}
                          </div>
                          <div className="flex items-center space-x-2 ml-4">
                            {editingId === property.id ? (
                              <>
                                <button
                                  onClick={() => handleUpdateName(property.id, editingName)}
                                  className="px-3 py-1 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm"
                                >
                                  保存
                                </button>
                                <button
                                  onClick={() => {
                                    setEditingId(null);
                                    setEditingName('');
                                  }}
                                  className="px-3 py-1 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 text-sm"
                                >
                                  キャンセル
                                </button>
                              </>
                            ) : (
                              <>
                                {property.id !== currentProperty?.id && (
                                  <button
                                    onClick={() => handleSwitch(property.id, property.name)}
                                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium"
                                  >
                                    切り替え
                                  </button>
                                )}
                                <button
                                  onClick={() => {
                                    setEditingId(property.id);
                                    setEditingName(property.name);
                                  }}
                                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                                >
                                  <Edit2 className="w-4 h-4 text-gray-600" />
                                </button>
                                <button
                                  onClick={() => handleDelete(property.id)}
                                  className="p-2 hover:bg-red-100 rounded-lg transition-colors"
                                >
                                  <Trash2 className="w-4 h-4 text-red-600" />
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
