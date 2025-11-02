import { ChannelType } from 'discord.js';
import { hasAdministratorPermission } from '../../../utils/checkPermissions.js';

/**
 * Parse channel IDs từ command arguments
 * Hỗ trợ cả mention và channel ID raw
 * @param {string[]} args - Command arguments
 * @returns {string[]} Array channel IDs
 */
export function parseChannelIds(args) {
  const channelIds = [];

  for (const arg of args) {
    // Nếu là mention: <#1234567890>
    const mentionMatch = arg.match(/^<#(\d+)>$/);
    if (mentionMatch) {
      channelIds.push(mentionMatch[1]);
      continue;
    }

    // Nếu là raw ID (chỉ số)
    if (/^\d+$/.test(arg)) {
      channelIds.push(arg);
      continue;
    }
  }

  return channelIds;
}

/**
 * Validate channels tồn tại và đúng type
 * @param {Object} client - Discord client
 * @param {string[]} channelIds - Array channel IDs
 * @param {string} guildId - Guild ID
 * @returns {Promise<Object>} { valid: boolean, channels: Array, invalidIds: Array }
 */
export async function validateChannels(client, channelIds, guildId) {
  const channels = [];
  const invalidIds = [];

  for (const channelId of channelIds) {
    try {
      const channel = await client.channels.fetch(channelId);

      // Kiểm tra channel thuộc guild
      if (!channel.guild || channel.guild.id !== guildId) {
        invalidIds.push(channelId);
        continue;
      }

      // Kiểm tra loại channel (Text hoặc Announcement)
      if (
        channel.type !== ChannelType.GuildText &&
        channel.type !== ChannelType.GuildAnnouncement
      ) {
        invalidIds.push(channelId);
        continue;
      }

      channels.push(channel);
    } catch {
      invalidIds.push(channelId);
    }
  }

  return {
    valid: invalidIds.length === 0,
    channels,
    invalidIds,
  };
}

/**
 * Kiểm tra message có media attachments (ảnh hoặc video) không
 * Chỉ kiểm tra attachments, KHÔNG tính embeds (link previews)
 * @param {Object} message - Discord message
 * @returns {boolean} True nếu có ảnh/video
 */
export function hasMediaAttachments(message) {
  if (hasAdministratorPermission(message.member)) return true;
  // Kiểm tra attachments
  if (message.attachments.size > 0) {
    for (const attachment of message.attachments.values()) {
      const contentType = attachment.contentType || '';

      // Kiểm tra ảnh hoặc video
      if (
        contentType.startsWith('image/') ||
        contentType.startsWith('video/')
      ) {
        return true;
      }
    }
  }

  return false;
}

/**
 * Format channel list thành string để hiển thị
 * @param {string[]} channelIds - Array channel IDs
 * @returns {string} Formatted string
 */
export function formatChannelList(channelIds) {
  if (!channelIds || channelIds.length === 0) {
    return 'Chưa có kênh nào';
  }

  return channelIds.map((id) => `<#${id}>`).join('\n');
}
