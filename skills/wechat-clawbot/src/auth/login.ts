import qrcode from "qrcode-terminal";
import { logger } from "../util/logger.js";

const DEFAULT_BASE_URL = "https://openclaw.weixin.qq.com";
const DEFAULT_ILINK_BOT_TYPE = "weixin_clawbot";
const LOGIN_TIMEOUT_MS = 480_000;

export interface WeixinQrStartResult {
  qrcodeUrl?: string;
  sessionKey: string;
  message: string;
}

export interface WeixinQrWaitResult {
  connected: boolean;
  message: string;
  botToken?: string;
  accountId?: string;
  userId?: string;
  baseUrl?: string;
}

async function apiGetFetch(params: {
  baseUrl: string;
  endpoint: string;
  timeoutMs?: number;
  label: string;
}): Promise<string> {
  const url = new URL(params.endpoint, params.baseUrl);
  const timeoutMs = params.timeoutMs || 30000;
  const controller = new AbortController();
  const t = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url.toString(), {
      method: "GET",
      signal: controller.signal,
    });
    clearTimeout(t);
    const rawText = await res.text();
    if (!res.ok) {
      throw new Error(`${params.label} ${res.status}: ${rawText}`);
    }
    return rawText;
  } catch (err) {
    clearTimeout(t);
    throw err;
  }
}

function randomSessionKey(): string {
  return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
}

export async function startWeixinLoginWithQr(params: {
  accountId?: string;
  apiBaseUrl?: string;
  botType?: string;
  verbose?: boolean;
}): Promise<WeixinQrStartResult> {
  const baseUrl = params.apiBaseUrl || DEFAULT_BASE_URL;
  const sessionKey = params.accountId || randomSessionKey();

  logger.debug("Starting QR login");

  try {
    const qrUrl = `${baseUrl}/ilink/bot/qrlogin/start?session_key=${encodeURIComponent(sessionKey)}&bot_type=${params.botType || DEFAULT_ILINK_BOT_TYPE}`;
    return {
      qrcodeUrl: qrUrl,
      sessionKey,
      message: "QR code generated",
    };
  } catch (err) {
    logger.error(`Failed to start QR login: ${String(err)}`);
    return {
      sessionKey,
      message: `Failed to start: ${String(err)}`,
    };
  }
}

export async function waitForWeixinLogin(params: {
  sessionKey: string;
  apiBaseUrl?: string;
  timeoutMs?: number;
  verbose?: boolean;
  botType?: string;
}): Promise<WeixinQrWaitResult> {
  const baseUrl = params.apiBaseUrl || DEFAULT_BASE_URL;
  const timeoutMs = params.timeoutMs || LOGIN_TIMEOUT_MS;
  const startTime = Date.now();

  logger.debug("Waiting for login confirmation");

  while (Date.now() - startTime < timeoutMs) {
    try {
      const waitUrl = `${baseUrl}/ilink/bot/qrlogin/wait?session_key=${encodeURIComponent(params.sessionKey)}`;
      const rawText = await apiGetFetch({
        baseUrl,
        endpoint: waitUrl,
        timeoutMs: 10000,
        label: "waitForLogin",
      });
      const result = JSON.parse(rawText);

      if (result.connected && result.bot_token) {
        logger.info("Login successful");
        return {
          connected: true,
          message: "Login successful",
          botToken: result.bot_token,
          accountId: result.account_id,
          userId: result.user_id,
          baseUrl: result.base_url || baseUrl,
        };
      }

      if (result.expired) {
        return { connected: false, message: "QR code expired" };
      }

      if (result.scanned) {
        logger.debug("QR code scanned, waiting for confirmation");
      }

    } catch (err) {
      logger.debug(`Wait poll error: ${String(err)}`);
    }

    await new Promise(r => setTimeout(r, 2000));
  }

  return { connected: false, message: "Login timeout" };
}

export async function displayQrCode(qrcodeUrl: string) {
  return new Promise<void>((resolve) => {
    qrcode.generate(qrcodeUrl, { small: true }, (qr: string) => {
      console.log(qr);
      console.log(`\nIf QR code is not visible, open this URL in browser:\n${qrcodeUrl}\n`);
      resolve();
    });
  });
}
