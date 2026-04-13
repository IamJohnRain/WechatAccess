const LOG_PREFIX = "[wechat-clawbot]";

export const logger = {
  debug: (message: string, ...args: any[]) => {
    console.debug(`[DEBUG]${LOG_PREFIX} ${message}`, ...args);
  },
  info: (message: string, ...args: any[]) => {
    console.info(`[INFO]${LOG_PREFIX} ${message}`, ...args);
  },
  warn: (message: string, ...args: any[]) => {
    console.warn(`[WARN]${LOG_PREFIX} ${message}`, ...args);
  },
  error: (message: string, ...args: any[]) => {
    console.error(`[ERROR]${LOG_PREFIX} ${message}`, ...args);
  },
};
