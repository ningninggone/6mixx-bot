/**
 * Log Utility Helpers
 * All pure functions, formatting, and utility logic
 */

/**
 * Parse channel IDs from arguments
 * Supports mentions and raw IDs, splits by commas
 * @param {Array} mentionedChannels - Discord mentioned channels collection
 * @param {string[]} sourceArgs - Source arguments
 * @returns {Set<string>} Set of channel IDs
 */
export function parseSourceChannelIds(mentionedChannels, sourceArgs) {
  const mentionedIds = new Set(mentionedChannels.map(c => c.id));

  // Collect from sourceArgs (supports "123,456" or "123" "456")
  const flatTokens = sourceArgs
    .flatMap(token => token.split(',').map(t => t.trim()))
    .filter(t => t.length > 0);

  const resolvedSourceIds = new Set();

  for (const token of flatTokens) {
    if (mentionedIds.has(token)) {
      resolvedSourceIds.add(token);
    }
  }

  return resolvedSourceIds;
}

/**
 * Format channel list for display
 * @param {string[]} channelIds - Array of channel IDs
 * @returns {string} Formatted channel list
 */
export function formatChannelList(channelIds) {
  if (!channelIds || channelIds.length === 0) {
    return 'Tất cả các kênh';
  }

  return channelIds.map(id => `<#${id}>`).join(', ');
}

/**
 * Format log configuration for display
 * @param {Object} config - Log configuration
 * @returns {Object} Formatted fields for embed
 */
export function formatLogConfig(config) {
  const fields = [];

  if (config.message) {
    const sourceText = formatChannelList(config.message.sourceChannelIds);
    fields.push({
      name: '📝 Log Tin Nhắn',
      value:
        `**Kênh Log:** <#${config.message.channelId}>\n` + `**Kênh nguồn:** ${sourceText}`,
      inline: false
    });
  }

  if (config.moderation) {
    fields.push({
      name: '🛡️ Log Moderation',
      value: `**Kênh Log:** <#${config.moderation.channelId}>\n**Phạm vi:** Toàn hệ thống`,
      inline: false
    });
  }

  return fields;
}

