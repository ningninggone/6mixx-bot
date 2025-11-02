import { ChannelType } from 'discord.js';
import { getStatConfig, invalidateStatCache } from './getStatConfig.js';
import { Guild } from '../../../database/models/Guild.js';
import { getTotalMembersCount } from './statHelpers.js';

/**
 * Tìm và cập nhật số cuối cùng trong tên channel
 * @param {string} currentName - Tên hiện tại của channel
 * @param {number} newCount - Số mới để cập nhật
 * @returns {string} Tên mới với số đã được cập nhật
 */
function updateNumberInChannelName(currentName, newCount) {
  // Tìm số cuối cùng trong tên (có thể là số đơn hoặc số có dấu phân cách)
  // Pattern: tìm số ở cuối, có thể có dấu cách, dấu hai chấm trước đó
  const match = currentName.match(/(\d+)\s*$/);

  if (match) {
    // Thay số cuối cùng bằng số mới
    return currentName.replace(/(\d+)\s*$/, String(newCount));
  }

  // Nếu không tìm thấy số, thêm số vào cuối
  return `${currentName} ${newCount}`;
}

/**
 * Cập nhật member stat channel (voice channel name)
 * @param {string} guildId - Discord guild ID
 * @param {Object} client - Discord client
 * @returns {Promise<boolean>} True nếu update thành công
 */
export async function updateMemberStatChannel(guildId, client) {
  try {
    const config = await getStatConfig(guildId);
    if (!config?.memberStatChannelId) {
      return false;
    }

    const guild = client.guilds.cache.get(guildId);
    if (!guild) return false;

    // Fetch channel
    const channel = await client.channels
      .fetch(config.memberStatChannelId)
      .catch(() => null);
    if (!channel) {
      await clearMemberStatConfig(guildId);
      return false;
    }

    // Validate channel is voice channel
    if (channel.type !== ChannelType.GuildVoice) {
      await clearMemberStatConfig(guildId);
      return false;
    }

    // Calculate total server members (excluding bots)
    const totalServerMembers = await getTotalMembersCount(guild);

    // Update channel name - giữ format hiện tại, chỉ cập nhật số
    const newName = updateNumberInChannelName(channel.name, totalServerMembers);
    if (channel.name !== newName) {
      await channel.setName(newName);
    }

    return true;
  } catch (error) {
    console.error('❌ Lỗi khi cập nhật member stat channel:', error);
    return false;
  }
}

/**
 * Cập nhật role stat channel (voice channel name)
 * @param {string} guildId - Discord guild ID
 * @param {Object} client - Discord client
 * @returns {Promise<boolean>} True nếu update thành công
 */
export async function updateRoleStatChannel(guildId, client) {
  try {
    const config = await getStatConfig(guildId);
    if (!config?.roleStatChannelId || !config?.roleStatRoleId) {
      return false;
    }

    const guild = client.guilds.cache.get(guildId);
    if (!guild) return false;

    // Fetch channel
    const channel = await client.channels
      .fetch(config.roleStatChannelId)
      .catch(() => null);
    if (!channel) {
      await clearRoleStatConfig(guildId);
      return false;
    }

    // Validate channel is voice channel
    if (channel.type !== ChannelType.GuildVoice) {
      await clearRoleStatConfig(guildId);
      return false;
    }

    // Validate role vẫn tồn tại
    const role = guild.roles.cache.get(config.roleStatRoleId);
    if (!role) {
      await clearRoleStatConfig(guildId);
      return false;
    }

    // Fetch members và tính số lượng trong role
    await guild.members.fetch().catch(() => {});
    const membersInRole = role.members.filter((m) => !m.user.bot);
    const memberCount = membersInRole.size;

    // Update channel name - giữ format hiện tại, chỉ cập nhật số
    const newName = updateNumberInChannelName(channel.name, memberCount);
    if (channel.name !== newName) {
      await channel.setName(newName);
    }

    return true;
  } catch (error) {
    console.error('❌ Lỗi khi cập nhật role stat channel:', error);
    return false;
  }
}

/**
 * Clear member stat config từ database
 * @param {string} guildId - Discord guild ID
 */
async function clearMemberStatConfig(guildId) {
  try {
    await Guild.updateOne(
      { guildId },
      {
        $set: {
          'statConfig.memberStatChannelId': null,
        },
      }
    );
    invalidateStatCache(guildId);
  } catch (error) {
    console.error('❌ Lỗi khi clear member stat config:', error);
  }
}

/**
 * Clear role stat config từ database
 * @param {string} guildId - Discord guild ID
 */
async function clearRoleStatConfig(guildId) {
  try {
    await Guild.updateOne(
      { guildId },
      {
        $set: {
          'statConfig.roleStatChannelId': null,
          'statConfig.roleStatRoleId': null,
        },
      }
    );
    invalidateStatCache(guildId);
  } catch (error) {
    console.error('❌ Lỗi khi clear role stat config:', error);
  }
}
