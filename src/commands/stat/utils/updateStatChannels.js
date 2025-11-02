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
export function updateNumberInChannelName(currentName, newCount) {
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
 * Cập nhật role stat channel cho một role cụ thể
 * @param {string} guildId - Discord guild ID
 * @param {string} roleId - Role ID cần update
 * @param {string} channelId - Channel ID cần update
 * @param {Object} client - Discord client
 * @returns {Promise<boolean>} True nếu update thành công
 */
async function updateSingleRoleStatChannel(
  guildId,
  roleId,
  channelId,
  client
) {
  try {
    const guild = client.guilds.cache.get(guildId);
    if (!guild) return false;

    // Fetch channel
    const channel = await client.channels.fetch(channelId).catch(() => null);
    if (!channel) {
      // Channel đã bị xóa, remove khỏi config
      await removeRoleStatFromConfig(guildId, roleId);
      return false;
    }

    // Validate channel is voice channel
    if (channel.type !== ChannelType.GuildVoice) {
      await removeRoleStatFromConfig(guildId, roleId);
      return false;
    }

    // Validate role vẫn tồn tại
    const role = guild.roles.cache.get(roleId);
    if (!role) {
      // Role đã bị xóa, remove khỏi config
      await removeRoleStatFromConfig(guildId, roleId);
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
    console.error(`❌ Lỗi khi cập nhật role stat channel ${roleId}:`, error);
    return false;
  }
}

/**
 * Cập nhật tất cả role stat channels
 * @param {string} guildId - Discord guild ID
 * @param {Object} client - Discord client
 * @returns {Promise<number>} Số lượng channels đã update thành công
 */
export async function updateAllRoleStatChannels(guildId, client) {
  try {
    const config = await getStatConfig(guildId);
    if (!config?.roleStats || config.roleStats.length === 0) {
      return 0;
    }

    // Update tất cả role stats song song
    const updatePromises = config.roleStats.map((roleStat) =>
      updateSingleRoleStatChannel(
        guildId,
        roleStat.roleId,
        roleStat.channelId,
        client
      ).catch((error) => {
        console.error(
          `❌ Lỗi update role stat ${roleStat.roleId}:`,
          error
        );
        return false;
      })
    );

    const results = await Promise.all(updatePromises);
    return results.filter((r) => r === true).length;
  } catch (error) {
    console.error('❌ Lỗi khi cập nhật role stat channels:', error);
    return 0;
  }
}

/**
 * Cập nhật role stat channel cho một role cụ thể (wrapper)
 * @param {string} guildId - Discord guild ID
 * @param {string} roleId - Role ID cần update
 * @param {Object} client - Discord client
 * @returns {Promise<boolean>} True nếu update thành công
 */
export async function updateRoleStatChannel(guildId, roleId, client) {
  const config = await getStatConfig(guildId);
  if (!config?.roleStats) {
    return false;
  }

  const roleStat = config.roleStats.find((rs) => rs.roleId === roleId);
  if (!roleStat) {
    return false;
  }

  return await updateSingleRoleStatChannel(
    guildId,
    roleId,
    roleStat.channelId,
    client
  );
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
 * Remove role stat khỏi config
 * @param {string} guildId - Discord guild ID
 * @param {string} roleId - Role ID cần remove
 */
async function removeRoleStatFromConfig(guildId, roleId) {
  try {
    await Guild.updateOne(
      { guildId },
      {
        $pull: {
          'statConfig.roleStats': { roleId },
        },
      }
    );
    invalidateStatCache(guildId);
  } catch (error) {
    console.error('❌ Lỗi khi remove role stat config:', error);
  }
}
