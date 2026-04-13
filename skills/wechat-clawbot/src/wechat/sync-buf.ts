import { saveGetUpdatesBuf, loadGetUpdatesBuf } from '../storage/state.js';

export function loadSyncBuf(): string {
  return loadGetUpdatesBuf();
}

export function saveSyncBuf(buf: string): void {
  saveGetUpdatesBuf(buf);
}
