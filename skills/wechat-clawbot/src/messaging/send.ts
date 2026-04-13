import { sendMessage as apiSendMessage, getConfig, sendTyping } from "../api/api.js";
import type { SendMessageReq, WeixinMessage, MessageItem } from "../api/types.js";
import { TypingStatus } from "../api/types.js";
import { logger } from "../util/logger.js";

export async function sendTextMessage(params: {
  to: string;
  text: string;
  opts: {
    baseUrl: string;
    token?: string;
    contextToken?: string;
  };
}): Promise<{ messageId: string }> {
  logger.debug(`Sending text message to=${params.to}`);

  const item: MessageItem = {
    type: 1, // TEXT
    text_item: { text: params.text },
  };

  const msg: WeixinMessage = {
    to_user_id: params.to,
    context_token: params.opts.contextToken,
    item_list: [item],
  };

  const req: SendMessageReq = { msg };

  await apiSendMessage({
    baseUrl: params.opts.baseUrl,
    token: params.opts.token,
    body: req,
  });

  logger.info(`Message sent to=${params.to}`);
  return { messageId: String(Date.now()) };
}

export async function sendTypingIndicator(params: {
  to: string;
  status: "typing" | "cancel";
  opts: {
    baseUrl: string;
    token?: string;
    typingTicket?: string;
  };
}) {
  if (!params.opts.typingTicket) {
    logger.debug("No typing ticket available, skipping typing indicator");
    return;
  }

  logger.debug(`Sending typing status=${params.status} to=${params.to}`);

  await sendTyping({
    baseUrl: params.opts.baseUrl,
    token: params.opts.token,
    body: {
      ilink_user_id: params.to,
      typing_ticket: params.opts.typingTicket,
      status: params.status === "typing" ? TypingStatus.TYPING : TypingStatus.CANCEL,
    },
  });
}

export async function getTypingTicket(params: {
  to: string;
  contextToken?: string;
  opts: {
    baseUrl: string;
    token?: string;
  };
}): Promise<string | undefined> {
  try {
    const resp = await getConfig({
      baseUrl: params.opts.baseUrl,
      token: params.opts.token,
      ilinkUserId: params.to,
      contextToken: params.contextToken,
    });
    return resp.typing_ticket;
  } catch (err) {
    logger.warn(`Failed to get typing ticket: ${String(err)}`);
    return undefined;
  }
}
