import { ChannelType } from 'discord.js';
import { getRoleInfo } from '../../../database/data/werewolf.js';
import { createInfoEmbed } from '../../../utils/createEmbed.js';
import { WEREWOLF_CONFIG } from '../../../config/werewolf.js';
import { WEREWOLF_MESSAGES } from '../../../messages/werewolf.js';

/**
 * Tạo private threads cho game Ma Sói dưới kênh discussion
 * @param {Guild} guild - Discord guild
 * @param {WerewolfGame} game - Game object
 * @param {string} discussionChannelId - ID của kênh thảo luận (kênh bắt đầu game)
 * @returns {Object} Object chứa thread IDs
 */
export async function createGameChannels(guild, game, discussionChannelId) {
  const threads = {};

  try {
    const discussionChannel = await guild.channels.fetch(discussionChannelId);
    const wolves = game.players.filter((p) =>
      [
        WEREWOLF_CONFIG.ROLES.WEREWOLF,
        WEREWOLF_CONFIG.ROLES.SLEEP_WOLF,
        WEREWOLF_CONFIG.ROLES.CURSE_WOLF,
      ].includes(p.role)
    );

    // ============================================
    // TẠO THREAD NGHĨA ĐỊA (Private Thread)
    // ============================================
    const graveyardThread = await discussionChannel.threads.create({
      name: WEREWOLF_CONFIG.CHANNEL_NAMES.GRAVEYARD,
      type: ChannelType.PrivateThread,
      invitable: false,
    });

    threads.graveyardThread = graveyardThread.id;

    // ============================================
    // TẠO THREAD HANG SÓI (Private Thread)
    // ============================================
    const wolvesThread = await discussionChannel.threads.create({
      name: WEREWOLF_CONFIG.CHANNEL_NAMES.WOLF_DEN,
      type: ChannelType.PrivateThread,
      invitable: false,
    });

    threads.wolvesThread = wolvesThread.id;

    // Thêm tất cả sói vào thread
    for (const wolf of wolves) {
      await wolvesThread.members.add(wolf.userId).catch(() => {});
    }

    // Gửi thông báo vào hang sói
    await wolvesThread.send({
      embeds: [
        createInfoEmbed({
          title: WEREWOLF_MESSAGES.CHANNEL_MANAGER.WOLF_DEN.TITLE,
          description: WEREWOLF_MESSAGES.CHANNEL_MANAGER.WOLF_DEN.DESCRIPTION(
            wolves,
            getRoleInfo
          ),
          footer: { text: WEREWOLF_MESSAGES.CHANNEL_MANAGER.WOLF_DEN.FOOTER },
        }),
      ],
    });

    return threads;
  } catch (error) {
    console.error('❌ Lỗi khi tạo threads:', error);
    throw error;
  }
}

/**
 * Quản lý members của threads
 * @param {Guild} guild - Discord guild
 * @param {Object} threadIds - Object chứa thread IDs
 * @param {string} userId - User ID cần thêm/xóa
 * @param {string} action - 'add' hoặc 'remove'
 * @param {string} threadType - 'graveyardThread' hoặc 'wolvesThread'
 */
export async function manageThreadMember(guild, threadIds, userId, action, threadType) {
  try {
    const threadId = threadIds[threadType];
    if (!threadId) return;

    const thread = await guild.channels.fetch(threadId).catch(() => null);
    if (!thread) return;

    if (action === 'add') {
      await thread.members.add(userId).catch(() => {});
    } else if (action === 'remove') {
      await thread.members.remove(userId).catch(() => {});
    }
  } catch (error) {
    console.error(`❌ Lỗi khi ${action} member ${userId} vào thread ${threadType}:`, error);
  }
}

/**
 * Cleanup threads của game
 * @param {Guild} guild - Discord guild
 * @param {Object} threadIds - Object chứa thread IDs
 * @param {boolean} archiveOnly - Chỉ archive (true) hoặc xóa hẳn (false)
 */
export async function cleanupGameThreads(guild, threadIds, archiveOnly = true) {
  try {
    const ids = Object.values(threadIds).filter((id) => id);

    for (const threadId of ids) {
      const thread = await guild.channels.fetch(threadId).catch(() => null);
      if (thread) {
        if (archiveOnly) {
          await thread.setArchived(true).catch(() => {});
        } else {
          await thread.delete().catch(() => {});
        }
      }
    }
  } catch (error) {
    console.error('❌ Lỗi khi cleanup threads:', error);
  }
}
