import { getUpdates } from "../api/api.js";
import type { WeixinMessage } from "../api/types.js";
import { loadGetUpdatesBuf, saveGetUpdatesBuf } from "../storage/state.js";
import { logger } from "../util/logger.js";

const DEFAULT_LONG_POLL_TIMEOUT_MS = 35_000;
const MAX_CONSECUTIVE_FAILURES = 3;
const BACKOFF_DELAY_MS = 30_000;
const RETRY_DELAY_MS = 2_000;

export type MonitorOptions = {
  baseUrl: string;
  token?: string;
  accountId: string;
  onMessage: (msg: WeixinMessage) => Promise<void>;
  abortSignal?: AbortSignal;
  setStatus?: (status: { running: boolean; lastEventAt?: number }) => void;
};

export async function monitorWeixin(opts: MonitorOptions): Promise<void> {
  logger.info(`Monitor started for account=${opts.accountId}`);

  let getUpdatesBuf = loadGetUpdatesBuf();
  let nextTimeoutMs = DEFAULT_LONG_POLL_TIMEOUT_MS;
  let consecutiveFailures = 0;

  opts.setStatus?.({ running: true });

  while (!opts.abortSignal?.aborted) {
    try {
      logger.debug(`getUpdates: buf=${getUpdatesBuf.substring(0, 50)}...`);

      const resp = await getUpdates({
        baseUrl: opts.baseUrl,
        token: opts.token,
        get_updates_buf: getUpdatesBuf,
        timeoutMs: nextTimeoutMs,
      });

      logger.debug(`getUpdates response: ret=${resp.ret}, msgs=${resp.msgs?.length ?? 0}`);

      if (resp.longpolling_timeout_ms != null && resp.longpolling_timeout_ms > 0) {
        nextTimeoutMs = resp.longpolling_timeout_ms;
      }

      const isApiError =
        (resp.ret !== undefined && resp.ret !== 0) ||
        (resp.errcode !== undefined && resp.errcode !== 0);

      if (isApiError) {
        consecutiveFailures += 1;
        logger.error(`getUpdates failed: ret=${resp.ret} errcode=${resp.errcode} (${consecutiveFailures}/${MAX_CONSECUTIVE_FAILURES})`);

        if (consecutiveFailures >= MAX_CONSECUTIVE_FAILURES) {
          logger.error(`Backing off for ${BACKOFF_DELAY_MS}ms`);
          consecutiveFailures = 0;
          await sleep(BACKOFF_DELAY_MS, opts.abortSignal);
        } else {
          await sleep(RETRY_DELAY_MS, opts.abortSignal);
        }
        continue;
      }

      consecutiveFailures = 0;
      opts.setStatus?.({ running: true, lastEventAt: Date.now() });

      if (resp.get_updates_buf != null && resp.get_updates_buf !== "") {
        saveGetUpdatesBuf(resp.get_updates_buf);
        getUpdatesBuf = resp.get_updates_buf;
      }

      const list = resp.msgs ?? [];
      for (const msg of list) {
        logger.info(`Inbound message: from=${msg.from_user_id}`);
        opts.setStatus?.({ running: true, lastEventAt: Date.now() });
        await opts.onMessage(msg);
      }

    } catch (err) {
      if (opts.abortSignal?.aborted) {
        logger.info("Monitor stopped (aborted)");
        return;
      }
      consecutiveFailures += 1;
      logger.error(`Monitor error (${consecutiveFailures}/${MAX_CONSECUTIVE_FAILURES}): ${String(err)}`);

      if (consecutiveFailures >= MAX_CONSECUTIVE_FAILURES) {
        logger.error(`Backing off for ${BACKOFF_DELAY_MS}ms`);
        consecutiveFailures = 0;
        await sleep(BACKOFF_DELAY_MS, opts.abortSignal);
      } else {
        await sleep(RETRY_DELAY_MS, opts.abortSignal);
      }
    }
  }

  logger.info("Monitor ended");
}

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const t = setTimeout(resolve, ms);
    signal?.addEventListener(
      "abort",
      () => {
        clearTimeout(t);
        reject(new Error("aborted"));
      },
      { once: true },
    );
  });
}
