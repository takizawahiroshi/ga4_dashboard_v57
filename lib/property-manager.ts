import fs from 'fs';
import path from 'path';
import { PropertyEntry } from './types';

const PROPERTY_HISTORY_FILE = path.join(process.cwd(), 'property-history.json');
const ENV_FILE = path.join(process.cwd(), '.env');
const MAX_HISTORY_SIZE = 20;

// ===========================
// プロパティ履歴の読み込み
// ===========================
export function loadPropertyHistory(): PropertyEntry[] {
  try {
    if (fs.existsSync(PROPERTY_HISTORY_FILE)) {
      const data = fs.readFileSync(PROPERTY_HISTORY_FILE, 'utf-8');
      return JSON.parse(data);
    }
    return [];
  } catch (error) {
    console.error('Error loading property history:', error);
    return [];
  }
}

// ===========================
// プロパティ履歴の保存
// ===========================
export function savePropertyHistory(entries: PropertyEntry[]): void {
  try {
    // LRU方式: 最大20件に制限
    const limitedEntries = entries
      .sort((a, b) => new Date(b.lastUsed).getTime() - new Date(a.lastUsed).getTime())
      .slice(0, MAX_HISTORY_SIZE);
    
    fs.writeFileSync(PROPERTY_HISTORY_FILE, JSON.stringify(limitedEntries, null, 2));
  } catch (error) {
    console.error('Error saving property history:', error);
  }
}

// ===========================
// プロパティの追加または更新
// ===========================
export function addOrUpdateProperty(propertyId: string, name: string): PropertyEntry {
  const history = loadPropertyHistory();
  const now = new Date().toISOString();
  
  // 既存のエントリを検索
  const existingIndex = history.findIndex(entry => entry.id === propertyId);
  
  if (existingIndex !== -1) {
    // 既存エントリを更新
    history[existingIndex] = {
      ...history[existingIndex],
      name,
      lastUsed: now,
    };
  } else {
    // 新規エントリを追加
    history.push({
      id: propertyId,
      name,
      lastUsed: now,
      addedAt: now,
    });
  }
  
  savePropertyHistory(history);
  return history[existingIndex] || history[history.length - 1];
}

// ===========================
// プロパティ名の更新
// ===========================
export function updatePropertyName(propertyId: string, newName: string): void {
  const history = loadPropertyHistory();
  const index = history.findIndex(entry => entry.id === propertyId);
  
  if (index !== -1) {
    history[index].name = newName;
    history[index].lastUsed = new Date().toISOString();
    savePropertyHistory(history);
  }
}

// ===========================
// プロパティの削除
// ===========================
export function deleteProperty(propertyId: string): void {
  const history = loadPropertyHistory();
  const filtered = history.filter(entry => entry.id !== propertyId);
  savePropertyHistory(filtered);
}

// ===========================
// 現在のプロパティIDを取得
// ===========================
export function getCurrentPropertyId(): string | null {
  try {
    if (fs.existsSync(ENV_FILE)) {
      const envContent = fs.readFileSync(ENV_FILE, 'utf-8');
      const match = envContent.match(/GA4_PROPERTY_ID=(\d+)/);
      return match ? match[1] : null;
    }
    return null;
  } catch (error) {
    console.error('Error reading current property ID:', error);
    return null;
  }
}

// ===========================
// .envファイルのプロパティIDを更新
// ===========================
export function updateEnvPropertyId(propertyId: string): void {
  try {
    if (!fs.existsSync(ENV_FILE)) {
      throw new Error('.env file not found');
    }
    
    let envContent = fs.readFileSync(ENV_FILE, 'utf-8');
    
    // GA4_PROPERTY_IDの行を更新
    if (envContent.includes('GA4_PROPERTY_ID=')) {
      envContent = envContent.replace(
        /GA4_PROPERTY_ID=\d+/,
        `GA4_PROPERTY_ID=${propertyId}`
      );
    } else {
      // 存在しない場合は追加
      envContent += `\nGA4_PROPERTY_ID=${propertyId}\n`;
    }
    
    fs.writeFileSync(ENV_FILE, envContent);
  } catch (error) {
    console.error('Error updating .env file:', error);
    throw error;
  }
}

// ===========================
// プロパティ切り替え（履歴に追加 + .env更新）
// ===========================
export function switchProperty(propertyId: string, name: string): PropertyEntry {
  // 履歴に追加または更新
  const entry = addOrUpdateProperty(propertyId, name);
  
  // .envファイルを更新
  updateEnvPropertyId(propertyId);
  
  return entry;
}
