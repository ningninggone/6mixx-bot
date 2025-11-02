import { ChannelType } from 'discord.js';
import { Guild } from '../../../database/models/Guild.js';
import { invalidateStatCache } from './getStatConfig.js';

/**
 * Lấy category từ config
 * @param {Object} guild - Discord guild
 * @param {Object} config - Stat config từ database
 * @param {Object} client - Discord client
 * @returns {Promise<Object|null>} Category object hoặc null
 */
export async function getCategoryFromConfig(guild, config, client) {
  if (!config?.categoryId) {
    return null;
  }

  const category = await client.channels
    .fetch(config.categoryId)
    .catch(() => null);

  if (!category || category.type !== ChannelType.GuildCategory) {
    return null;
  }

  return category;
}

/**
 * Tính tổng số members (không tính bots)
 * @param {Object} guild - Discord guild
 * @returns {Promise<number>} Số lượng members
 */
export async function getTotalMembersCount(guild) {
  await guild.members.fetch().catch(() => {});
  return guild.members.cache.filter((m) => !m.user.bot).size;
}

/**
 * Lưu hoặc cập nhật stat config vào database
 * @param {string} guildId - Discord guild ID
 * @param {Object} updates - Config updates
 * @returns {Promise<void>}
 */
export async function saveStatConfig(guildId, updates) {
  let guildDoc = await Guild.findOne({ guildId });

  if (!guildDoc) {
    guildDoc = new Guild({
      guildId,
      statConfig: updates,
    });
  } else {
    if (!guildDoc.statConfig) {
      guildDoc.statConfig = {};
    }
    Object.assign(guildDoc.statConfig, updates);
  }

  await guildDoc.save();
  invalidateStatCache(guildId);
}

