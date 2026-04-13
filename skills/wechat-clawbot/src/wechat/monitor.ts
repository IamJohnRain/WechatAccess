import { monitorWeixin } from '../monitor/poll.js';
import type { WeixinMessage } from '../api/types.js';
import { loadGetUpdatesBuf, saveGetUpdatesBuf } from '../storage/state.js';
import { logger } from '../util/logger.js';

export interface MonitorCallbacks {
  onMessage: (msg: WeixinMessage) => Promise<void>;
  onSessionExpired: () => void;
}

export function createMonitor(api: any, callbacks: MonitorCallbacks) {
  let abortController: AbortController | null = null;

  return {
    async run() {
      abortController = new AbortController();
      await monitorWeixin({
        baseUrl: api.baseUrl,
        token: api.token,
        accountId: 'default',
        onMessage: callbacks.onMessage,
        abortSignal: abortController.signal,
        setStatus: (status) => {
          logger.debug(`Monitor status: ${JSON.stringify(status)}`);
        },
      });
    },
    stop() {
      abortController?.abort();
    },
  };
}
