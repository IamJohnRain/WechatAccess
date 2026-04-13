import {
  getUpdates as apiGetUpdates,
  sendMessage as apiSendMessage,
  getConfig,
  sendTyping,
} from '../api/api.js';
import type {
  GetUpdatesReq,
  GetUpdatesResp,
  SendMessageReq,
  SendTypingReq,
  GetConfigResp,
} from '../api/types.js';
import { logger } from '../util/logger.js';

export class WeChatApi {
  constructor(
    private token: string,
    private baseUrl: string,
  ) {}

  async getUpdates(params: GetUpdatesReq): Promise<GetUpdatesResp> {
    return apiGetUpdates({
      ...params,
      baseUrl: this.baseUrl,
      token: this.token,
    });
  }

  async sendMessage(body: SendMessageReq): Promise<void> {
    return apiSendMessage({
      baseUrl: this.baseUrl,
      token: this.token,
      body,
    });
  }

  async getConfig(ilinkUserId: string, contextToken?: string): Promise<GetConfigResp> {
    return getConfig({
      baseUrl: this.baseUrl,
      token: this.token,
      ilinkUserId,
      contextToken,
    });
  }

  async sendTyping(body: SendTypingReq): Promise<void> {
    return sendTyping({
      baseUrl: this.baseUrl,
      token: this.token,
      body,
    });
  }
}
