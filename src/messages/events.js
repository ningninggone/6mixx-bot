/**
 * Event Messages
 * Messages for Discord.js events (messageCreate, ready, interactionCreate, etc.)
 */

export const EVENT_MESSAGES = {
  // messageCreate event
  MESSAGE_CREATE: {
    COMMAND_EXECUTION_ERROR: 'Có lỗi xảy ra khi thực thi lệnh này!',
  },

  // interactionCreate event
  INTERACTION_CREATE: {
    ERROR: '❌ Có lỗi xảy ra khi xử lý hành động này!',
  },

  // guildCreate event (console logs - optional)
  GUILD_CREATE: {
    ALREADY_EXISTS: (guildName, guildId) =>
      `[guildCreate] Đã có bản ghi cho máy chủ ${guildName} (${guildId})`,
    CREATED: (guildName, guildId) =>
      `[guildCreate] Đã tạo bản ghi mới cho máy chủ ${guildName} (${guildId})`,
    ERROR: (guildId, error) =>
      `[guildCreate] Lỗi khi tạo bản ghi cho máy chủ ${guildId}: ${error}`,
  },
};

