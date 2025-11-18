import { ActionRowBuilder, ButtonBuilder, ButtonStyle, ChannelType } from 'discord.js';
import { getRoleInfo } from '../../../database/data/werewolf.js';
import { createInfoEmbed, createWarningEmbed } from '../../../utils/createEmbed.js';
import { WEREWOLF_CONFIG } from './config.js';
import { MESSAGES } from './messages.js';
import { logger } from '../../../utils/logger.js';

// Import config values for use in helper functions
const { TIMING } = WEREWOLF_CONFIG;

/**
 * Werewolf Utility Helpers
 * All pure functions, formatting, and utility logic
 * Consolidated from channelManager.js, winConditionChecker.js, gameLoop.js
 */

/**
 * ============================================
 * CHANNEL MANAGEMENT HELPERS
 * ============================================
 */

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
    const wolves = game.players.filter(p =>
      [
        WEREWOLF_CONFIG.ROLES.WEREWOLF,
        WEREWOLF_CONFIG.ROLES.SLEEP_WOLF,
        WEREWOLF_CONFIG.ROLES.CURSE_WOLF
      ].includes(p.role)
    );

    // ============================================
    // TẠO THREAD NGHĨA ĐỊA (Private Thread)
    // ============================================
    const graveyardThread = await discussionChannel.threads.create({
      name: WEREWOLF_CONFIG.CHANNEL_NAMES.GRAVEYARD,
      type: ChannelType.PrivateThread,
      invitable: false
    });

    threads.graveyardThread = graveyardThread.id;

    // Gửi thông báo vào nghĩa địa
    await graveyardThread.send({
      embeds: [
        createInfoEmbed({
          title: '⚰️ NGHĨA ĐỊA',
          description: `_"Nơi an nghỉ cuối cùng của những linh hồn đã khuất..."_\n\nĐây là nơi dành cho những người chơi đã chết. Bạn có thể theo dõi diễn biến game từ đây.\n\n**Lưu ý:** Người chết không thể nói chuyện hay vote.`,
          footer: { text: 'Hãy nghỉ ngơi bình yên!' }
        })
      ]
    });

    // ============================================
    // TẠO THREAD HANG SÓI (Private Thread)
    // ============================================
    const wolvesThread = await discussionChannel.threads.create({
      name: WEREWOLF_CONFIG.CHANNEL_NAMES.WOLF_DEN,
      type: ChannelType.PrivateThread,
      invitable: false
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
          title: MESSAGES.ROLE_INFO.WOLF_DEN.TITLE,
          description: MESSAGES.ROLE_INFO.WOLF_DEN.DESCRIPTION(wolves, getRoleInfo),
          footer: { text: MESSAGES.ROLE_INFO.WOLF_DEN.FOOTER }
        })
      ]
    });

    return threads;
  } catch (error) {
    logger.error('Lỗi khi tạo threads', error, {
      module: 'WerewolfHelpers',
      function: 'createGameChannels',
      discussionChannelId
    });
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
    logger.error(`Lỗi khi ${action} member vào thread`, error, {
      module: 'WerewolfHelpers',
      function: 'manageThreadMember',
      userId,
      threadType,
      action
    });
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
    const ids = Object.values(threadIds).filter(id => id);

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
    logger.error('Lỗi khi cleanup threads', error, {
      module: 'WerewolfHelpers',
      function: 'cleanupGameThreads',
      archiveOnly
    });
  }
}

/**
 * ============================================
 * WIN CONDITION HELPERS
 * ============================================
 */

/**
 * Kiểm tra điều kiện thắng của game Ma Sói
 * @param {WerewolfGame} game - Game object
 * @returns {string|null} 'villagers', 'werewolves', hoặc null nếu chưa có ai thắng
 */
export function checkWinCondition(game) {
  const alivePlayers = game.players.filter(p => p.isAlive);

  // Đếm số sói và dân làng còn sống
  const aliveWolves = alivePlayers.filter(p =>
    [
      WEREWOLF_CONFIG.ROLES.WEREWOLF,
      WEREWOLF_CONFIG.ROLES.SLEEP_WOLF,
      WEREWOLF_CONFIG.ROLES.CURSE_WOLF
    ].includes(p.role)
  );

  const aliveVillagers = alivePlayers.filter(
    p =>
      ![
        WEREWOLF_CONFIG.ROLES.WEREWOLF,
        WEREWOLF_CONFIG.ROLES.SLEEP_WOLF,
        WEREWOLF_CONFIG.ROLES.CURSE_WOLF
      ].includes(p.role)
  );

  const wolfCount = aliveWolves.length;
  const villagerCount = aliveVillagers.length;

  // Điều kiện thắng của Sói: Số sói >= số dân làng
  if (wolfCount >= villagerCount && wolfCount > 0) {
    return WEREWOLF_CONFIG.WIN_CONDITIONS.WOLVES;
  }

  // Điều kiện thắng của Dân làng: Tất cả sói chết
  if (wolfCount === 0) {
    return WEREWOLF_CONFIG.WIN_CONDITIONS.VILLAGERS;
  }

  // Chưa có ai thắng
  return null;
}

/**
 * ============================================
 * TIMING HELPERS
 * ============================================
 */

/**
 * Delay helper
 * @param {number} ms - Milliseconds to delay
 * @returns {Promise}
 */
export function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Delay với khả năng skip khi đã vote xong
 * @param {Number} ms - Thời gian tối đa (milliseconds)
 * @param {Function} checkFunction - Function trả về true nếu đã vote xong
 * @param {Channel} channel - Channel để gửi countdown (optional)
 * @returns {Promise<boolean>} True nếu skip, false nếu timeout
 */
export async function delayWithSkip(ms, checkFunction, channel = null) {
  const checkInterval = TIMING.STATUS_CHECK_INTERVAL; // Check interval from config
  const maxIterations = Math.ceil(ms / checkInterval);
  const totalSeconds = Math.floor(ms / 1000);

  for (let i = 0; i < maxIterations; i++) {
    // Check xem đã vote xong chưa
    const isDone = await checkFunction();
    if (isDone) {
      return true; // Skip ngay lập tức - đã vote xong
    }

    const remainingSeconds = totalSeconds - i;

    // Thông báo countdown tại 10s và 5s
    if (channel && (remainingSeconds === 10 || remainingSeconds === 5)) {
      await channel
        .send({
          embeds: [
            createWarningEmbed({
              description: `⏱️ **Còn ${remainingSeconds} giây!**`
            })
          ]
        })
        .catch(() => {});
    }

    // Delay 1 giây (hoặc thời gian còn lại nếu < 1s)
    const remainingTime = ms - i * checkInterval;
    await delay(Math.min(checkInterval, remainingTime));
  }

  // Hết giờ - thông báo nếu có channel
  if (channel) {
    await channel
      .send({
        embeds: [
          createInfoEmbed({
            description: '⏰ **Hết giờ bỏ phiếu!**'
          })
        ]
      })
      .catch(() => {});
  }

  return false; // Timeout - hết giờ
}

/**
 * ============================================
 * GAME STATE HELPERS
 * ============================================
 */

/**
 * Kiểm tra xem game có role này không
 * @param {WerewolfGame} game - Game object
 * @param {string} roleId - Role ID to check
 * @returns {boolean}
 */
export function hasRole(game, roleId) {
  return game.players.some(p => p.role === roleId && p.isAlive);
}

/**
 * Check if role is a wolf role
 * @param {string} roleId - Role ID to check
 * @returns {boolean}
 */
export function isWolfRole(roleId) {
  return ['werewolf', 'sleep_wolf', 'curse_wolf'].includes(roleId);
}

/**
 * Tính toán ai chết trong đêm
 * @param {WerewolfGame} game - Game object
 * @returns {Array<string>} Array of user IDs who die
 */
export function calculateDeaths(game) {
  const deaths = new Set();

  // Người bị sói cắn
  const wolvesTarget = game.currentNightActions.wolvesTarget;
  const guardProtected = game.currentNightActions.guardProtected;
  const witchSaved = game.currentNightActions.witchSaveTarget;
  const cursed = game.currentNightActions.curseWolfTarget;

  if (wolvesTarget) {
    // Nếu bị nguyền thì không chết
    if (wolvesTarget === cursed) {
      // Biến thành sói, cập nhật role
      const player = game.players.find(p => p.userId === wolvesTarget);
      if (player) {
        player.role = WEREWOLF_CONFIG.ROLES.WEREWOLF; // Mất chức năng, thành sói thường
      }
    } else if (wolvesTarget !== guardProtected && wolvesTarget !== witchSaved) {
      deaths.add(wolvesTarget);
    }
  }

  // Người bị phù thủy độc
  const witchPoisoned = game.currentNightActions.witchPoisonTarget;
  if (witchPoisoned) {
    deaths.add(witchPoisoned);
  }

  return Array.from(deaths);
}

/**
 * ============================================
 * BUTTON HELPERS
 * ============================================
 */

/**
 * Tạo player buttons
 * @param {Array} players - Array of player objects
 * @param {string} prefix - Button prefix
 * @param {string} gameId - Game ID
 * @returns {Array<ButtonBuilder>}
 */
export function createPlayerButtons(players, prefix, gameId) {
  return players.map(p =>
    new ButtonBuilder()
      .setCustomId(`${prefix}_${p.userId}_${gameId}`)
      .setLabel(p.displayName || p.username) // Dùng displayName, fallback về username
      .setStyle(ButtonStyle.Primary)
  );
}

/**
 * Tạo button rows (max 5 buttons per row)
 * @param {Array<ButtonBuilder>} buttons - Array of buttons
 * @returns {Array<ActionRowBuilder>}
 */
export function createButtonRows(buttons) {
  const rows = [];
  for (let i = 0; i < buttons.length; i += 5) {
    rows.push(new ActionRowBuilder().addComponents(buttons.slice(i, i + 5)));
  }
  return rows;
}
