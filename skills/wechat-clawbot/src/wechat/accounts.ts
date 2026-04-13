import { saveAccount, loadAccount } from '../storage/state.js';
import type { WeixinAccount } from '../api/types.js';
import { logger } from '../util/logger.js';
import { DATA_DIR, DEFAULT_BASE_URL } from '../constants.js';
import fs from 'node:fs';
import path from 'node:path';

const ACCOUNTS_DIR = path.join(DATA_DIR, 'accounts');

export interface AccountData {
  accountId: string;
  botToken: string;
  baseUrl: string;
  userId?: string;
}

function ensureAccountsDir() {
  if (!fs.existsSync(ACCOUNTS_DIR)) {
    fs.mkdirSync(ACCOUNTS_DIR, { recursive: true });
  }
}

export function saveAccountData(account: AccountData) {
  ensureAccountsDir();
  const filePath = path.join(ACCOUNTS_DIR, `${account.accountId}.json`);
  fs.writeFileSync(filePath, JSON.stringify(account, null, 2));
  logger.debug('Account saved', { accountId: account.accountId });
}

export function loadLatestAccount(): AccountData | null {
  const legacy = loadAccount();
  if (legacy) {
    return {
      accountId: 'default',
      botToken: legacy.token,
      baseUrl: legacy.baseUrl,
      userId: legacy.userId,
    };
  }
  if (!fs.existsSync(ACCOUNTS_DIR)) return null;
  const files = fs.readdirSync(ACCOUNTS_DIR).filter(f => f.endsWith('.json'));
  if (files.length === 0) return null;
  const latest = files.sort((a, b) => {
    const aStat = fs.statSync(path.join(ACCOUNTS_DIR, a));
    const bStat = fs.statSync(path.join(ACCOUNTS_DIR, b));
    return bStat.mtimeMs - aStat.mtimeMs;
  })[0];
  try {
    const content = fs.readFileSync(path.join(ACCOUNTS_DIR, latest), 'utf-8');
    return JSON.parse(content);
  } catch {
    return null;
  }
}

export { saveAccount };
