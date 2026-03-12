// lib/env-updater.ts - .env ファイル更新ユーティリティ

import fs from 'fs';
import path from 'path';

const ENV_FILE = path.join(process.cwd(), '.env');

// .envファイルを読み込む
export function readEnvFile(): string {
  try {
    if (fs.existsSync(ENV_FILE)) {
      return fs.readFileSync(ENV_FILE, 'utf-8');
    }
  } catch (error) {
    console.error('[EnvUpdater] Error reading .env file:', error);
  }
  return '';
}

// .envファイルに書き込む
export function writeEnvFile(content: string): void {
  try {
    fs.writeFileSync(ENV_FILE, content, 'utf-8');
    console.log('[EnvUpdater] .env file updated successfully');
  } catch (error) {
    console.error('[EnvUpdater] Error writing .env file:', error);
    throw error;
  }
}

// 特定のキーの値を更新する
export function updateEnvValue(key: string, value: string): void {
  let content = readEnvFile();
  const regex = new RegExp(`^${key}=.*$`, 'm');

  if (regex.test(content)) {
    // 既存のキーを更新
    content = content.replace(regex, `${key}=${value}`);
  } else {
    // 新しいキーを追加
    content = content.trim() + `\n${key}=${value}\n`;
  }

  writeEnvFile(content);
}

// GA4プロパティIDを更新
export function updateGA4PropertyId(propertyId: string): void {
  console.log(`[EnvUpdater] Updating GA4_PROPERTY_ID to: ${propertyId}`);
  updateEnvValue('GA4_PROPERTY_ID', propertyId);

  // 環境変数も更新（現在のプロセス内で）
  process.env.GA4_PROPERTY_ID = propertyId;
}

// 現在のGA4プロパティIDを取得
export function getCurrentGA4PropertyId(): string {
  // まず環境変数をチェック
  if (process.env.GA4_PROPERTY_ID) {
    return process.env.GA4_PROPERTY_ID;
  }

  // 次に.envファイルをチェック
  const content = readEnvFile();
  const match = content.match(/^GA4_PROPERTY_ID=(.*)$/m);
  if (match) {
    return match[1].trim();
  }

  // デフォルト値を返す
  return '485645016';
}

// 環境変数を取得（.envファイルから）
export function getEnvValue(key: string): string | undefined {
  // まず環境変数をチェック
  if (process.env[key]) {
    return process.env[key];
  }

  // 次に.envファイルをチェック
  const content = readEnvFile();
  const regex = new RegExp(`^${key}=(.*)$`, 'm');
  const match = content.match(regex);

  return match ? match[1].trim() : undefined;
}
