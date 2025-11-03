import { PIN_CONFIG } from '../../../config/pin.js';
import { getPinEntry } from './getPinConfig.js';
import { setLastMessageId } from './getPinConfig.js';

// Debounce timers per channel
const channelTimers = new Map(); // channelId -> timeoutId

/**
 * Lên lịch refresh ghim cho kênh (debounce ~5s)
 * - Xóa tin nhắn ghim cũ nếu có
 * - Gửi tin nhắn mới với content đã cấu hình
 */
export function scheduleRefresh(channel) {
  try {
    if (!channel?.id || !channel?.guild) return;
    const channelId = channel.id;

    if (channelTimers.has(channelId)) {
      clearTimeout(channelTimers.get(channelId));
    }

    const timeoutId = setTimeout(async () => {
      channelTimers.delete(channelId);
      try {
        const entry = await getPinEntry(channel.guild.id, channelId);
        if (!entry || entry.isActive === false) return;

        // Xóa tin nhắn ghim trước đó (nếu còn)
        if (entry.lastMessageId) {
          await channel.messages.delete(entry.lastMessageId).catch(() => {});
        }

        // Gửi tin nhắn ghim mới
        const sent = await channel
          .send(`Tin nhắn được ghim:\n${entry.content}`)
          .catch(() => null);
        if (sent?.id) {
          await setLastMessageId(channel.guild.id, channelId, sent.id);
        }
      } catch (error) {
        console.error('❌ Lỗi scheduleRefresh pin:', error);
      }
    }, PIN_CONFIG.REFRESH_DELAY_MS);

    channelTimers.set(channelId, timeoutId);
  } catch (err) {
    console.error('❌ Lỗi thiết lập debounce pin:', err);
  }
}
