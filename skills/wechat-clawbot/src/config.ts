import fs from 'node:fs';
import path from 'node:path';
import { DATA_DIR } from './constants.js';
import { logger } from './util/logger.js';

const CONFIG_PATH = path.join(DATA_DIR, 'config.json');

export interface Config {
  workingDirectory: string;
  model?: string;
  permissionMode: 'default' | 'acceptEdits' | 'plan' | 'auto';
  systemPrompt?: string;
}

const DEFAULT_CONFIG: Config = {
  workingDirectory: process.cwd(),
  permissionMode: 'default',
};

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function loadConfig(): Config {
  ensureDataDir();
  if (!fs.existsSync(CONFIG_PATH)) {
    return { ...DEFAULT_CONFIG };
  }
  try {
    const content = fs.readFileSync(CONFIG_PATH, 'utf-8');
    const loaded = JSON.parse(content);
    return { ...DEFAULT_CONFIG, ...loaded };
  } catch {
    return { ...DEFAULT_CONFIG };
  }
}

export function saveConfig(config: Config): void {
  ensureDataDir();
  fs.writeFileSync(CONFIG_PATH, JSON.stringify(config, null, 2));
  logger.debug('Config saved');
}
