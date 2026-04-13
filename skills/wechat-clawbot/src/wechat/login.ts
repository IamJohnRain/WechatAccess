import {
  startWeixinLoginWithQr,
  waitForWeixinLogin,
  displayQrCode,
} from '../auth/login.js';
import { logger } from '../util/logger.js';

const DEFAULT_BASE_URL = 'https://openclaw.weixin.qq.com';

export async function startQrLogin() {
  const result = await startWeixinLoginWithQr({ verbose: true });
  if (!result.qrcodeUrl) {
    throw new Error(result.message);
  }
  return { qrcodeUrl: result.qrcodeUrl, qrcodeId: result.sessionKey };
}

export async function waitForQrScan(qrcodeId: string) {
  const result = await waitForWeixinLogin({
    sessionKey: qrcodeId,
    verbose: true,
  });
  if (!result.connected || !result.botToken) {
    throw new Error(result.message);
  }
  return result;
}

export { displayQrCode };
