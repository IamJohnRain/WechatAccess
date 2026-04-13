import type { MessageItem, ImageItem } from '../api/types.js';
import { logger } from '../util/logger.js';

export function extractText(item: MessageItem): string {
  if (item.type === 1 && item.text_item?.text) {
    return item.text_item.text;
  }
  return '';
}

export function extractFirstImageUrl(items: MessageItem[]): ImageItem | undefined {
  for (const item of items) {
    if (item.type === 2 && item.image_item) {
      return item.image_item;
    }
  }
  return undefined;
}

export async function downloadImage(imageItem: ImageItem): Promise<string | undefined> {
  // Try direct URL first if available
  if (imageItem.url) {
    try {
      const res = await fetch(imageItem.url);
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const buffer = await res.arrayBuffer();
      const base64 = Buffer.from(buffer).toString('base64');
      return `data:image/jpeg;base64,${base64}`;
    } catch (err) {
      logger.warn('Failed to download image from URL', { error: String(err) });
    }
  }

  logger.warn('Image download not fully implemented (needs CDN decryption)');
  return undefined;
}
