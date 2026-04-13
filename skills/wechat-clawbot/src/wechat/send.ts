import { sendTextMessage, getTypingTicket, sendTypingIndicator } from '../messaging/send.js';
import type { WeixinMessage } from '../api/types.js';
import { logger } from '../util/logger.js';
import { WeChatApi } from './api.js';

export function createSender(api: WeChatApi, accountId: string) {
  return {
    async sendText(to: string, contextToken: string, text: string) {
      await sendTextMessage({
        to,
        text,
        opts: {
          baseUrl: (api as any).baseUrl,
          token: (api as any).token,
          contextToken,
        },
      });
    },
  };
}
