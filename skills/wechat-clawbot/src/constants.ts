import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const DATA_DIR = path.resolve(__dirname, '../../../.wechat-storage');
export const DEFAULT_BASE_URL = 'https://ilinkai.weixin.qq.com';
