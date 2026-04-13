import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { WeixinAccount } from "../api/types.js";
import { logger } from "../util/logger.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const STORAGE_DIR = path.resolve(__dirname, "../../../.wechat-storage");
const ACCOUNT_FILE = path.join(STORAGE_DIR, "account.json");
const SYNC_BUF_FILE = path.join(STORAGE_DIR, "sync_buf.txt");

function ensureStorageDir() {
  if (!fs.existsSync(STORAGE_DIR)) {
    fs.mkdirSync(STORAGE_DIR, { recursive: true });
    logger.debug("Storage directory created");
  }
}

export function saveAccount(account: WeixinAccount) {
  ensureStorageDir();
  fs.writeFileSync(ACCOUNT_FILE, JSON.stringify(account, null, 2));
  logger.debug("Account saved");
}

export function loadAccount(): WeixinAccount | null {
  if (!fs.existsSync(ACCOUNT_FILE)) {
    return null;
  }
  try {
    const content = fs.readFileSync(ACCOUNT_FILE, "utf-8");
    logger.debug("Account loaded");
    return JSON.parse(content) as WeixinAccount;
  } catch {
    return null;
  }
}

export function saveGetUpdatesBuf(buf: string) {
  ensureStorageDir();
  fs.writeFileSync(SYNC_BUF_FILE, buf);
  logger.debug(`Sync buf saved (${buf.length} bytes)`);
}

export function loadGetUpdatesBuf(): string {
  if (!fs.existsSync(SYNC_BUF_FILE)) {
    return "";
  }
  try {
    const buf = fs.readFileSync(SYNC_BUF_FILE, "utf-8");
    logger.debug(`Sync buf loaded (${buf.length} bytes)`);
    return buf;
  } catch {
    return "";
  }
}
