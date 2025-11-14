import { hasAdministratorPermission } from '../../../utils/checkPermissions.js';

/**
 * OnlyMedia Utility Helpers
 * All pure functions, formatting, and utility logic
 */

/**
 * Parse channel IDs from command arguments
 * Supports both mentions and raw IDs
 * @param {string[]} args - Command arguments
 * @returns {string[]} Array of channel IDs
 */
export function parseChannelIds(args) {
  const channelIds = [];

  for (const arg of args) {
    // If it's a mention: <#1234567890>
    const mentionMatch = arg.match(/^<#(\d+)>$/);
    if (mentionMatch) {
      channelIds.push(mentionMatch[1]);
      continue;
    }

    // If it's a raw ID (digits only)
    if (/^\d+$/.test(arg)) {
      channelIds.push(arg);
      continue;
    }
  }

  return channelIds;
}

/**
 * Check if message has media attachments (image or video)
 * Only checks attachments, NOT embeds (link previews)
 * Admins bypass this check
 * @param {Object} message - Discord message
 * @returns {boolean} True if has image/video or is admin
 */
export function hasMediaAttachments(message) {
  // Admins can send text-only messages
  if (hasAdministratorPermission(message.member)) return true;

  // Check attachments
  if (message.attachments.size > 0) {
    for (const attachment of message.attachments.values()) {
      const contentType = attachment.contentType || '';

      // Check for image or video
      if (contentType.startsWith('image/') || contentType.startsWith('video/')) {
        return true;
      }
    }
  }

  return false;
}

/**
 * Format channel list as string for display
 * @param {string[]} channelIds - Array of channel IDs
 * @returns {string} Formatted string
 */
export function formatChannelList(channelIds) {
  if (!channelIds || channelIds.length === 0) {
    return 'Chưa có kênh nào';
  }

  return channelIds.map(id => `<#${id}>`).join('\n');
}

