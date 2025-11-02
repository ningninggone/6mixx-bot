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

/**
 * Thêm role stat vào config
 * @param {string} guildId - Discord guild ID
 * @param {string} roleId - Role ID
 * @param {string} channelId - Channel ID
 * @returns {Promise<void>}
 */
export async function addRoleStatToConfig(guildId, roleId, channelId) {
  let guildDoc = await Guild.findOne({ guildId });

  if (!guildDoc) {
    guildDoc = new Guild({
      guildId,
      statConfig: {
        roleStats: [{ roleId, channelId }],
      },
    });
    await guildDoc.save();
  } else {
    if (!guildDoc.statConfig) {
      guildDoc.statConfig = {};
    }
    if (!guildDoc.statConfig.roleStats) {
      guildDoc.statConfig.roleStats = [];
    }

    // Kiểm tra role đã tồn tại chưa
    const existingIndex = guildDoc.statConfig.roleStats.findIndex(
      (rs) => rs.roleId === roleId
    );

    if (existingIndex !== -1) {
      // Update channel ID nếu role đã tồn tại
      guildDoc.statConfig.roleStats[existingIndex].channelId = channelId;
    } else {
      // Thêm role mới
      guildDoc.statConfig.roleStats.push({ roleId, channelId });
    }

    await guildDoc.save();
  }

  invalidateStatCache(guildId);
}

