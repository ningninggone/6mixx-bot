import { MessageFlags } from 'discord.js';
import { WerewolfGame } from '../../../database/models/WerewolfGame.js';
import {
  createErrorEmbed,
  createWarningEmbed,
  createSuccessEmbed,
  createInfoEmbed,
} from '../../../utils/createEmbed.js';
import { WEREWOLF_CONFIG } from '../../../config/werewolf.js';
import { WEREWOLF_MESSAGES } from '../../../messages/werewolf.js';

/**
 * Xử lý Guard action
 * @param {ButtonInteraction} interaction
 */
export async function handleGuardAction(interaction) {
  try {
    const [, , target, gameId] = interaction.customId.split('_');

    const game = await WerewolfGame.findById(gameId);
    if (!game || game.status !== 'night') {
      await interaction.reply({
        embeds: [
          createErrorEmbed({
            title: WEREWOLF_MESSAGES.NIGHT_ACTION_HANDLERS.INVALID_PHASE.TITLE,
            description:
              WEREWOLF_MESSAGES.NIGHT_ACTION_HANDLERS.INVALID_PHASE.DESCRIPTION,
          }),
        ],
        flags: [MessageFlags.Ephemeral],
      });
      return;
    }

    // Kiểm tra người dùng có phải Bảo Vệ không
    const player = game.players.find(
      (p) =>
        p.userId === interaction.user.id &&
        p.role === WEREWOLF_CONFIG.ROLES.GUARD &&
        p.isAlive
    );

    if (!player) {
      await interaction.reply({
        embeds: [
          createErrorEmbed({
            title: WEREWOLF_MESSAGES.NIGHT_ACTION_HANDLERS.NO_PERMISSION.TITLE,
            description:
              WEREWOLF_MESSAGES.NIGHT_ACTION_HANDLERS.NO_PERMISSION.DESCRIPTION,
          }),
        ],
        flags: [MessageFlags.Ephemeral],
      });
      return;
    }

    // Lưu action
    const targetUserId = target === 'none' ? null : target;
    game.currentNightActions.guardProtected = targetUserId;
    game.currentNightActions.guardLastProtected = targetUserId; // Lưu để không bảo vệ lại đêm sau
    game.currentNightActions.guardVoted = true; // Đánh dấu đã bỏ phiếu

    await game.save();

    const targetName = target === 'none' ? 'không ai' : `<@${target}>`;

    await interaction.reply({
      embeds: [
        createSuccessEmbed({
          title: WEREWOLF_MESSAGES.NIGHT_ACTION_HANDLERS.GUARD.SUCCESS.TITLE,
          description: WEREWOLF_MESSAGES.NIGHT_ACTION_HANDLERS.GUARD.SUCCESS.DESCRIPTION(
            targetName
          ),
        }),
      ],
      flags: [MessageFlags.Ephemeral],
    });

    // Disable buttons
    await interaction.message.edit({ components: [] });
  } catch (error) {
    console.error('❌ Lỗi handleGuardAction:', error);
    await interaction
      .reply({
        embeds: [
          createErrorEmbed({
            title: WEREWOLF_MESSAGES.SYSTEM.ERROR.TITLE,
            description: WEREWOLF_MESSAGES.SYSTEM.ERROR.DESCRIPTION,
          }),
        ],
        flags: [MessageFlags.Ephemeral],
      })
      .catch(() => {});
  }
}

/**
 * Xử lý Seer action
 * @param {ButtonInteraction} interaction
 */
export async function handleSeerAction(interaction) {
  try {
    const [, , target, gameId] = interaction.customId.split('_');

    const game = await WerewolfGame.findById(gameId);
    if (!game || game.status !== 'night') {
      await interaction.reply({
        embeds: [
          createErrorEmbed({
            title: WEREWOLF_MESSAGES.NIGHT_ACTION_HANDLERS.INVALID_PHASE.TITLE,
            description:
              WEREWOLF_MESSAGES.NIGHT_ACTION_HANDLERS.INVALID_PHASE.DESCRIPTION,
          }),
        ],
        flags: [MessageFlags.Ephemeral],
      });
      return;
    }

    const player = game.players.find(
      (p) =>
        p.userId === interaction.user.id &&
        p.role === WEREWOLF_CONFIG.ROLES.SEER &&
        p.isAlive
    );

    if (!player) {
      await interaction.reply({
        embeds: [
          createErrorEmbed({
            title: WEREWOLF_MESSAGES.NIGHT_ACTION_HANDLERS.NO_PERMISSION.TITLE,
            description:
              WEREWOLF_MESSAGES.NIGHT_ACTION_HANDLERS.NO_PERMISSION.DESCRIPTION,
          }),
        ],
        flags: [MessageFlags.Ephemeral],
      });
      return;
    }

    if (target === 'none') {
      await interaction.reply({
        embeds: [
          createSuccessEmbed({
            title: WEREWOLF_MESSAGES.NIGHT_ACTION_HANDLERS.SEER.SKIP.TITLE,
            description: WEREWOLF_MESSAGES.NIGHT_ACTION_HANDLERS.SEER.SKIP.DESCRIPTION,
          }),
        ],
        flags: [MessageFlags.Ephemeral],
      });

      await interaction.message.edit({ components: [] });
      return;
    }

    // Kiểm tra target có phải sói không
    const targetPlayer = game.players.find((p) => p.userId === target);
    const isWolf = [
      WEREWOLF_CONFIG.ROLES.WEREWOLF,
      WEREWOLF_CONFIG.ROLES.SLEEP_WOLF,
      WEREWOLF_CONFIG.ROLES.CURSE_WOLF,
    ].includes(targetPlayer.role);

    game.currentNightActions.seerChecked = target;
    game.currentNightActions.seerVoted = true; // Đánh dấu đã bỏ phiếu
    await game.save();

    const result = isWolf
      ? `_"Bạn nhìn thấy nanh vuốt sắc bén ẩn sau nụ cười..."_\n\n` +
        `**<@${target}> LÀ SÓI!**\n\n` +
        `_Tội ác đã được phát hiện..._`
      : `_"Đôi mắt trong sáng không che giấu điều gì..."_\n\n` +
        `**<@${target}> KHÔNG PHẢI SÓI**\n\n` +
        `_Người này là dân làng trong sạch._`;

    const targetPlayerName = game.players.find((p) => p.userId === target)
      ?.displayName || target;

    await interaction.reply({
      embeds: [
        createInfoEmbed({
          title: WEREWOLF_MESSAGES.NIGHT_ACTION_HANDLERS.SEER.RESULT.TITLE,
          description: WEREWOLF_MESSAGES.NIGHT_ACTION_HANDLERS.SEER.RESULT.DESCRIPTION(
            `<@${target}>`,
            isWolf,
            targetPlayerName
          ),
        }),
      ],
      flags: [MessageFlags.Ephemeral],
    });

    await interaction.message.edit({ components: [] });
  } catch (error) {
    console.error('❌ Lỗi handleSeerAction:', error);
    await interaction
      .reply({
        embeds: [
          createErrorEmbed({
            title: WEREWOLF_MESSAGES.SYSTEM.ERROR.TITLE,
            description: WEREWOLF_MESSAGES.SYSTEM.ERROR.DESCRIPTION,
          }),
        ],
        flags: [MessageFlags.Ephemeral],
      })
      .catch(() => {});
  }
}

/**
 * Xử lý Sleep Wolf action
 * @param {ButtonInteraction} interaction
 */
export async function handleSleepWolfAction(interaction) {
  try {
    const [, , target, gameId] = interaction.customId.split('_');

    const game = await WerewolfGame.findById(gameId);
    if (!game || game.status !== 'night') {
      await interaction.reply({
        embeds: [
          createErrorEmbed({
            title: WEREWOLF_MESSAGES.NIGHT_ACTION_HANDLERS.INVALID_PHASE.TITLE,
            description:
              WEREWOLF_MESSAGES.NIGHT_ACTION_HANDLERS.INVALID_PHASE.DESCRIPTION,
          }),
        ],
        flags: [MessageFlags.Ephemeral],
      });
      return;
    }

    const player = game.players.find(
      (p) =>
        p.userId === interaction.user.id &&
        p.role === WEREWOLF_CONFIG.ROLES.SLEEP_WOLF &&
        p.isAlive
    );

    if (!player) {
      await interaction.reply({
        embeds: [
          createErrorEmbed({
            title: WEREWOLF_MESSAGES.NIGHT_ACTION_HANDLERS.NO_PERMISSION.TITLE,
            description:
              WEREWOLF_MESSAGES.NIGHT_ACTION_HANDLERS.NO_PERMISSION.DESCRIPTION,
          }),
        ],
        flags: [MessageFlags.Ephemeral],
      });
      return;
    }

    const targetUserId = target === 'none' ? null : target;
    game.currentNightActions.sleepWolfMuted = targetUserId;
    game.currentNightActions.sleepWolfLastMuted = targetUserId;
    game.currentNightActions.sleepWolfVoted = true; // Đánh dấu đã bỏ phiếu

    await game.save();

    const targetName = target === 'none' ? 'không ai' : `<@${target}>`;

    await interaction.reply({
      embeds: [
        createSuccessEmbed({
          title: WEREWOLF_MESSAGES.NIGHT_ACTION_HANDLERS.SLEEP_WOLF.SUCCESS.TITLE,
          description: WEREWOLF_MESSAGES.NIGHT_ACTION_HANDLERS.SLEEP_WOLF.SUCCESS.DESCRIPTION(
            targetName
          ),
        }),
      ],
      flags: [MessageFlags.Ephemeral],
    });

    await interaction.message.edit({ components: [] });
  } catch (error) {
    console.error('❌ Lỗi handleSleepWolfAction:', error);
    await interaction
      .reply({
        embeds: [
          createErrorEmbed({
            title: WEREWOLF_MESSAGES.SYSTEM.ERROR.TITLE,
            description: WEREWOLF_MESSAGES.SYSTEM.ERROR.DESCRIPTION,
          }),
        ],
        flags: [MessageFlags.Ephemeral],
      })
      .catch(() => {});
  }
}

/**
 * Xử lý Wolves action (voting)
 * @param {ButtonInteraction} interaction
 */
export async function handleWolvesAction(interaction) {
  try {
    const [, , target, gameId] = interaction.customId.split('_');

    const game = await WerewolfGame.findById(gameId);
    if (!game || game.status !== 'night') {
      await interaction.reply({
        embeds: [
          createErrorEmbed({
            title: WEREWOLF_MESSAGES.NIGHT_ACTION_HANDLERS.INVALID_PHASE.TITLE,
            description:
              WEREWOLF_MESSAGES.NIGHT_ACTION_HANDLERS.INVALID_PHASE.DESCRIPTION,
          }),
        ],
        flags: [MessageFlags.Ephemeral],
      });
      return;
    }

    const player = game.players.find(
      (p) =>
        p.userId === interaction.user.id &&
        [
          WEREWOLF_CONFIG.ROLES.WEREWOLF,
          WEREWOLF_CONFIG.ROLES.SLEEP_WOLF,
          WEREWOLF_CONFIG.ROLES.CURSE_WOLF,
        ].includes(p.role) &&
        p.isAlive
    );

    if (!player) {
      await interaction.reply({
        embeds: [
          createErrorEmbed({
            title: WEREWOLF_MESSAGES.NIGHT_ACTION_HANDLERS.NO_PERMISSION.TITLE,
            description:
              WEREWOLF_MESSAGES.NIGHT_ACTION_HANDLERS.NO_PERMISSION.DESCRIPTION,
          }),
        ],
        flags: [MessageFlags.Ephemeral],
      });
      return;
    }

    // Tạo voting map nếu chưa có
    if (!game.wolvesVotes) {
      game.wolvesVotes = new Map();
    }

    // Lưu phiếu
    game.wolvesVotes.set(interaction.user.id, target);

    // Đếm votes
    const voteCounts = {};
    for (const [, candidate] of game.wolvesVotes.entries()) {
      voteCounts[candidate] = (voteCounts[candidate] || 0) + 1;
    }

    // Tìm người có nhiều phiếu nhất
    let maxVotes = 0;
    let targetUserId = null;
    for (const [candidateId, count] of Object.entries(voteCounts)) {
      if (count > maxVotes) {
        maxVotes = count;
        targetUserId = candidateId;
      }
    }

    // Nếu hòa, random trong số những người có cùng max votes
    const topCandidates = Object.entries(voteCounts)
      .filter(([, count]) => count === maxVotes)
      .map(([id]) => id);

    if (topCandidates.length > 1) {
      // Nếu hòa, random 1 người trong số đó
      targetUserId =
        topCandidates[Math.floor(Math.random() * topCandidates.length)];
    }

    // Cập nhật mục tiêu = người có nhiều phiếu nhất (hoặc ngẫu nhiên nếu hòa)
    // Kể cả chỉ có 1 sói bỏ phiếu, người đó cũng sẽ bị cắn
    game.currentNightActions.wolvesTarget = targetUserId;

    // Kiểm tra xem tất cả sói đã bỏ phiếu chưa
    const totalWolves = game.players.filter(
      (p) =>
        [
          WEREWOLF_CONFIG.ROLES.WEREWOLF,
          WEREWOLF_CONFIG.ROLES.SLEEP_WOLF,
          WEREWOLF_CONFIG.ROLES.CURSE_WOLF,
        ].includes(p.role) && p.isAlive
    ).length;
    const voteCount =
      game.currentNightActions.wolvesVotes.size || game.wolvesVotes.size;
    if (voteCount >= totalWolves) {
      game.currentNightActions.wolvesAllVoted = true; // Tất cả đã bỏ phiếu
    }

    await game.save();

    // Reply riêng tư
    const targetName = target === 'skip' ? 'không ai' : `<@${target}>`;
    await interaction.reply({
      embeds: [
        createSuccessEmbed({
          title: WEREWOLF_MESSAGES.NIGHT_ACTION_HANDLERS.WOLVES.SUCCESS.TITLE,
          description: WEREWOLF_MESSAGES.NIGHT_ACTION_HANDLERS.WOLVES.SUCCESS.DESCRIPTION(
            targetName
          ),
        }),
      ],
      flags: [MessageFlags.Ephemeral],
    });

    // Tạo embed hiển thị tất cả phiếu (với số phiếu)
    const voteLines = [];
    Object.entries(voteCounts)
      .sort(([, a], [, b]) => b - a) // Sắp xếp theo số phiếu giảm dần
      .forEach(([userId, count]) => {
        const voteText = count === 1 ? '1 phiếu' : `${count} phiếu`;
        voteLines.push(`<@${userId}> - **${voteText}**`);
      });

    // Cập nhật embed để hiển thị người dẫn đầu với số phiếu
    await interaction.message.edit({
      embeds: [
        createWarningEmbed({
          title: 'ĐÀN SÓI ĐANG BỎ PHIẾU',
          description:
            `**Kết quả bỏ phiếu hiện tại:**\n\n` +
            (voteLines.length > 0
              ? voteLines.join('\n')
              : '_Chưa có vote nào_') +
            `\n\n` +
            `**Mục tiêu sẽ bị cắn:** <@${targetUserId}> (${maxVotes} ${
              maxVotes === 1 ? 'phiếu' : 'phiếu'
            })`,
          footer: {
            text: 'Người có nhiều phiếu nhất sẽ bị cắn (nếu hòa sẽ ngẫu nhiên)',
          },
        }),
      ],
    });
  } catch (error) {
    console.error('❌ Lỗi handleWolvesAction:', error);
    await interaction
      .reply({
        embeds: [
          createErrorEmbed({
            title: WEREWOLF_MESSAGES.SYSTEM.ERROR.TITLE,
            description: WEREWOLF_MESSAGES.SYSTEM.ERROR.DESCRIPTION,
          }),
        ],
        flags: [MessageFlags.Ephemeral],
      })
      .catch(() => {});
  }
}

/**
 * Xử lý Curse Wolf action
 * @param {ButtonInteraction} interaction
 */
export async function handleCurseWolfAction(interaction) {
  try {
    const [, , decision, gameId] = interaction.customId.split('_');

    const game = await WerewolfGame.findById(gameId);
    if (!game || game.status !== 'night') {
      await interaction.reply({
        embeds: [
          createErrorEmbed({
            title: WEREWOLF_MESSAGES.NIGHT_ACTION_HANDLERS.INVALID_PHASE.TITLE,
            description:
              WEREWOLF_MESSAGES.NIGHT_ACTION_HANDLERS.INVALID_PHASE.DESCRIPTION,
          }),
        ],
        flags: [MessageFlags.Ephemeral],
      });
      return;
    }

    const player = game.players.find(
      (p) =>
        p.userId === interaction.user.id &&
        p.role === WEREWOLF_CONFIG.ROLES.CURSE_WOLF &&
        p.isAlive
    );

    if (!player) {
      await interaction.reply({
        embeds: [
          createErrorEmbed({
            title: WEREWOLF_MESSAGES.NIGHT_ACTION_HANDLERS.NO_PERMISSION.TITLE,
            description:
              WEREWOLF_MESSAGES.NIGHT_ACTION_HANDLERS.NO_PERMISSION.DESCRIPTION,
          }),
        ],
        flags: [MessageFlags.Ephemeral],
      });
      return;
    }

    if (decision === 'yes') {
      game.currentNightActions.curseWolfTarget =
        game.currentNightActions.wolvesTarget;
      game.currentNightActions.curseWolfUsed = true;
      game.currentNightActions.curseWolfVoted = true; // Đánh dấu đã bỏ phiếu

      await game.save();

      const targetName = `<@${game.currentNightActions.wolvesTarget}>`;
      await interaction.reply({
        embeds: [
          createSuccessEmbed({
            title: WEREWOLF_MESSAGES.NIGHT_ACTION_HANDLERS.CURSE_WOLF.SUCCESS.TITLE,
            description: WEREWOLF_MESSAGES.NIGHT_ACTION_HANDLERS.CURSE_WOLF.SUCCESS.DESCRIPTION(
              targetName
            ),
          }),
        ],
        flags: [MessageFlags.Ephemeral],
      });
    } else {
      game.currentNightActions.curseWolfVoted = true; // Đánh dấu đã bỏ phiếu (chọn không dùng)
      await game.save();

      await interaction.reply({
        embeds: [
          createSuccessEmbed({
            title: WEREWOLF_MESSAGES.NIGHT_ACTION_HANDLERS.CURSE_WOLF.SKIP.TITLE,
            description: WEREWOLF_MESSAGES.NIGHT_ACTION_HANDLERS.CURSE_WOLF.SKIP.DESCRIPTION,
          }),
        ],
        flags: [MessageFlags.Ephemeral],
      });
    }

    await interaction.message.edit({ components: [] });
  } catch (error) {
    console.error('❌ Lỗi handleCurseWolfAction:', error);
    await interaction
      .reply({
        embeds: [
          createErrorEmbed({
            title: WEREWOLF_MESSAGES.SYSTEM.ERROR.TITLE,
            description: WEREWOLF_MESSAGES.SYSTEM.ERROR.DESCRIPTION,
          }),
        ],
        flags: [MessageFlags.Ephemeral],
      })
      .catch(() => {});
  }
}

/**
 * Xử lý Witch action
 * @param {ButtonInteraction} interaction
 */
export async function handleWitchAction(interaction) {
  try {
    const parts = interaction.customId.split('_');
    const action = parts[2]; // save hoặc poison
    const target = parts[3]; // yes/no/userId/none

    const gameId = parts[parts.length - 1];

    const game = await WerewolfGame.findById(gameId);
    if (!game || game.status !== 'night') {
      await interaction.reply({
        embeds: [
          createErrorEmbed({
            title: WEREWOLF_MESSAGES.NIGHT_ACTION_HANDLERS.INVALID_PHASE.TITLE,
            description:
              WEREWOLF_MESSAGES.NIGHT_ACTION_HANDLERS.INVALID_PHASE.DESCRIPTION,
          }),
        ],
        flags: [MessageFlags.Ephemeral],
      });
      return;
    }

    const player = game.players.find(
      (p) =>
        p.userId === interaction.user.id &&
        p.role === WEREWOLF_CONFIG.ROLES.WITCH &&
        p.isAlive
    );

    if (!player) {
      await interaction.reply({
        embeds: [
          createErrorEmbed({
            title: WEREWOLF_MESSAGES.NIGHT_ACTION_HANDLERS.NO_PERMISSION.TITLE,
            description:
              WEREWOLF_MESSAGES.NIGHT_ACTION_HANDLERS.NO_PERMISSION.DESCRIPTION,
          }),
        ],
        flags: [MessageFlags.Ephemeral],
      });
      return;
    }

    if (action === 'save') {
      if (target === 'yes') {
        // Lưu mục tiêu và đánh dấu đã dùng bình (cả trò chơi)
        game.currentNightActions.witchSaved = true;
        game.currentNightActions.witchSaveTarget =
          game.currentNightActions.wolvesTarget;
        game.currentNightActions.witchSaveVoted = true; // Đánh dấu đã bỏ phiếu
        game.witchSaveUsed = true; // Đánh dấu đã dùng bình cứu (cả game)

        await game.save();

        const saveTarget = `<@${game.currentNightActions.wolvesTarget}>`;
        await interaction.reply({
          embeds: [
            createSuccessEmbed({
              title: WEREWOLF_MESSAGES.NIGHT_ACTION_HANDLERS.WITCH.SAVE.TITLE,
              description: WEREWOLF_MESSAGES.NIGHT_ACTION_HANDLERS.WITCH.SAVE.DESCRIPTION(
                saveTarget
              ),
            }),
          ],
          flags: [MessageFlags.Ephemeral],
        });
      } else {
        // No save - không đánh dấu đã dùng bình
        game.currentNightActions.witchSaved = false;
        game.currentNightActions.witchSaveVoted = true; // Đánh dấu đã bỏ phiếu (chọn không cứu)
        await game.save();

        await interaction.reply({
          embeds: [
            createSuccessEmbed({
              title: WEREWOLF_MESSAGES.NIGHT_ACTION_HANDLERS.WITCH.SAVE_SKIP.TITLE,
              description: WEREWOLF_MESSAGES.NIGHT_ACTION_HANDLERS.WITCH.SAVE_SKIP.DESCRIPTION,
            }),
          ],
          flags: [MessageFlags.Ephemeral],
        });
      }

      await interaction.message.edit({ components: [] });
    } else if (action === 'poison') {
      if (target === 'none') {
        game.currentNightActions.witchPoisonVoted = true; // Đánh dấu đã bỏ phiếu (chọn không độc)
        await game.save();

        await interaction.reply({
          embeds: [
            createSuccessEmbed({
              title: WEREWOLF_MESSAGES.NIGHT_ACTION_HANDLERS.WITCH.POISON_SKIP.TITLE,
              description: WEREWOLF_MESSAGES.NIGHT_ACTION_HANDLERS.WITCH.POISON_SKIP.DESCRIPTION,
            }),
          ],
          flags: [MessageFlags.Ephemeral],
        });

        await interaction.message.edit({ components: [] });
        return;
      }

      // Độc mục tiêu và đánh dấu đã dùng bình (cả trò chơi)
      game.currentNightActions.witchPoisoned = target;
      game.currentNightActions.witchPoisonTarget = target;
      game.currentNightActions.witchPoisonVoted = true; // Đánh dấu đã bỏ phiếu
      game.witchPoisonUsed = true; // Đánh dấu đã dùng bình độc (cả game)

      await game.save();

      const poisonTarget = `<@${target}>`;
      await interaction.reply({
        embeds: [
          createSuccessEmbed({
            title: WEREWOLF_MESSAGES.NIGHT_ACTION_HANDLERS.WITCH.POISON.TITLE,
            description: WEREWOLF_MESSAGES.NIGHT_ACTION_HANDLERS.WITCH.POISON.DESCRIPTION(
              poisonTarget
            ),
          }),
        ],
        flags: [MessageFlags.Ephemeral],
      });

      await interaction.message.edit({ components: [] });
    }
  } catch (error) {
    console.error('❌ Lỗi handleWitchAction:', error);
    await interaction
      .reply({
        embeds: [
          createErrorEmbed({
            title: WEREWOLF_MESSAGES.SYSTEM.ERROR.TITLE,
            description: WEREWOLF_MESSAGES.SYSTEM.ERROR.DESCRIPTION,
          }),
        ],
        flags: [MessageFlags.Ephemeral],
      })
      .catch(() => {});
  }
}

/**
 * Xử lý Hunter action (khi bị chết)
 * @param {ButtonInteraction} interaction
 */
export async function handleHunterAction(interaction) {
  try {
    const [, , target, gameId] = interaction.customId.split('_');

    const game = await WerewolfGame.findById(gameId);
    if (!game) {
      await interaction.reply({
        embeds: [
          createErrorEmbed({
            title: WEREWOLF_MESSAGES.PERMISSIONS.INVALID_PHASE.TITLE,
            description: WEREWOLF_MESSAGES.PERMISSIONS.INVALID_PHASE.DESCRIPTION,
          }),
        ],
        flags: [MessageFlags.Ephemeral],
      });
      return;
    }

    const player = game.players.find(
      (p) =>
        p.userId === interaction.user.id &&
        p.role === WEREWOLF_CONFIG.ROLES.HUNTER
    );

    if (!player) {
      await interaction.reply({
        embeds: [
          createErrorEmbed({
            title: WEREWOLF_MESSAGES.NIGHT_ACTION_HANDLERS.NO_PERMISSION.TITLE,
            description:
              WEREWOLF_MESSAGES.NIGHT_ACTION_HANDLERS.NO_PERMISSION.DESCRIPTION,
          }),
        ],
        flags: [MessageFlags.Ephemeral],
      });
      return;
    }

    const targetUserId = target === 'none' ? null : target;
    game.currentNightActions.hunterShot = targetUserId;
    game.currentNightActions.hunterVoted = true; // Đánh dấu đã bỏ phiếu

    await game.save();

    const targetName = target === 'none' ? 'không ai' : `<@${target}>`;

    await interaction.reply({
      embeds: [
        createSuccessEmbed({
          title: WEREWOLF_MESSAGES.NIGHT_ACTION_HANDLERS.HUNTER.SUCCESS.TITLE,
          description: WEREWOLF_MESSAGES.NIGHT_ACTION_HANDLERS.HUNTER.SUCCESS.DESCRIPTION(
            targetName
          ),
        }),
      ],
      flags: [MessageFlags.Ephemeral],
    });

    await interaction.message.edit({ components: [] });
  } catch (error) {
    console.error('❌ Lỗi handleHunterAction:', error);
    await interaction
      .reply({
        embeds: [
          createErrorEmbed({
            title: WEREWOLF_MESSAGES.SYSTEM.ERROR.TITLE,
            description: WEREWOLF_MESSAGES.SYSTEM.ERROR.DESCRIPTION,
          }),
        ],
        flags: [MessageFlags.Ephemeral],
      })
      .catch(() => {});
  }
}
