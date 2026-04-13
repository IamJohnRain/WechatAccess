import fs from 'node:fs';
import path from 'node:path';
import { DATA_DIR } from '../constants.js';
import { logger } from '../util/logger.js';
import { loadConfig } from '../config.js';

const SESSIONS_DIR = path.join(DATA_DIR, 'sessions');

export type SessionState = 'idle' | 'processing' | 'waiting_permission';

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
}

export interface Session {
  sdkSessionId?: string;
  chatHistory: ChatMessage[];
  state: SessionState;
  workingDirectory: string;
  model?: string;
  permissionMode?: 'default' | 'acceptEdits' | 'plan' | 'auto';
  systemPrompt?: string;
}

const DEFAULT_SESSION: Session = {
  chatHistory: [],
  state: 'idle',
  workingDirectory: process.cwd(),
};

function ensureSessionsDir() {
  if (!fs.existsSync(SESSIONS_DIR)) {
    fs.mkdirSync(SESSIONS_DIR, { recursive: true });
  }
}

export function createSessionStore() {
  function load(accountId: string): Session {
    ensureSessionsDir();
    const filePath = path.join(SESSIONS_DIR, `${accountId}.json`);
    if (!fs.existsSync(filePath)) {
      const config = loadConfig();
      return { ...DEFAULT_SESSION, workingDirectory: config.workingDirectory };
    }
    try {
      const content = fs.readFileSync(filePath, 'utf-8');
      const loaded = JSON.parse(content);
      return { ...DEFAULT_SESSION, ...loaded };
    } catch {
      return { ...DEFAULT_SESSION };
    }
  }

  function save(accountId: string, session: Session): void {
    ensureSessionsDir();
    const filePath = path.join(SESSIONS_DIR, `${accountId}.json`);
    fs.writeFileSync(filePath, JSON.stringify(session, null, 2));
    logger.debug('Session saved', { accountId });
  }

  function clear(accountId: string): void {
    const filePath = path.join(SESSIONS_DIR, `${accountId}.json`);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  }

  function addChatMessage(session: Session, role: 'user' | 'assistant', content: string): void {
    session.chatHistory.push({ role, content, timestamp: Date.now() });
    if (session.chatHistory.length > 100) {
      session.chatHistory = session.chatHistory.slice(-100);
    }
  }

  function getChatHistoryText(session: Session, limit?: number): string {
    const history = limit ? session.chatHistory.slice(-limit) : session.chatHistory;
    return history.map(m => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content}`).join('\n\n');
  }

  return { load, save, clear, addChatMessage, getChatHistoryText };
}
