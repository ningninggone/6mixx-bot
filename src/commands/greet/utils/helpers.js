/**
 * Greet Utility Helpers
 * All pure functions, formatting, and utility logic
 */

/**
 * Format greeting message by replacing <tag> placeholder
 * @param {string|null} template - Message template
 * @param {Object} member - Discord guild member
 * @returns {string} Formatted message
 */
export function formatGreetingMessage(template, member) {
  // If no template, use default
  if (!template || template.trim().length === 0) {
    return `<@${member.user.id}> vừa ${template === null ? 'tham gia' : 'rời khỏi'} máy chủ.`;
  }

  // Replace <tag> placeholder with user mention
  return template.replace(/<tag>/g, `<@${member.user.id}>`);
}

/**
 * Format greet configuration for display
 * @param {Object} config - Greet configuration
 * @returns {Object} Formatted fields for embed
 */
export function formatGreetConfig(config) {
  const fields = [];

  if (config.hello && config.hello.channelId) {
    const messageText = config.hello.message || 'Thông điệp mặc định';
    fields.push({
      name: '👋 Chào Mừng (Hello)',
      value: `**Kênh:** <#${config.hello.channelId}>\n**Thông điệp:** ${messageText}`,
      inline: false
    });
  }

  if (config.goodbye && config.goodbye.channelId) {
    const messageText = config.goodbye.message || 'Thông điệp mặc định';
    fields.push({
      name: '👋 Tạm Biệt (Goodbye)',
      value: `**Kênh:** <#${config.goodbye.channelId}>\n**Thông điệp:** ${messageText}`,
      inline: false
    });
  }

  return fields;
}

