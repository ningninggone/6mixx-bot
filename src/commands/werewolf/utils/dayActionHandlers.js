import { MessageFlags } from 'discord.js';
import { WerewolfGame } from '../../../database/models/WerewolfGame.js';
import { startNightPhase } from './gameLoop.js';
import { checkWinCondition } from './winConditionChecker.js';
import {
  createErrorEmbed,
  createWarningEmbed,
  createSuccessEmbed,
  createInfoEmbed,
} from '../../../utils/createEmbed.js';
import { WEREWOLF_CONFIG } from '../../../config/werewolf.js';
import { WEREWOLF_MESSAGES } from '../../../messages/werewolf.js';

/**
 * Xử lý day vote (treo cổ)
 * @param {ButtonInteraction} interaction
 */
export async function handleDayVote(interaction) {
  try {
    const [, , target, gameId] = interaction.customId.split('_');

    const game = await WerewolfGame.findById(gameId);
    if (!game || game.status !== 'day') {
      await interaction.reply({
        embeds: [
          createErrorEmbed({
            title:
              WEREWOLF_MESSAGES.DAY_ACTION_HANDLERS.VOTE.INVALID_PHASE.TITLE,
            description:
              WEREWOLF_MESSAGES.DAY_ACTION_HANDLERS.VOTE.INVALID_PHASE
                .DESCRIPTION,
          }),
        ],
        flags: [MessageFlags.Ephemeral],
      });
      return;
    }

    const player = game.players.find(
      (p) => p.userId === interaction.user.id && p.isAlive
    );

    if (!player) {
      await interaction.reply({
        embeds: [
          createErrorEmbed({
            title:
              WEREWOLF_MESSAGES.DAY_ACTION_HANDLERS.VOTE.NO_PERMISSION.TITLE,
            description:
              WEREWOLF_MESSAGES.DAY_ACTION_HANDLERS.VOTE.NO_PERMISSION
                .DESCRIPTION,
          }),
        ],
        flags: [MessageFlags.Ephemeral],
      });
      return;
    }

    // Lưu vote
    game.currentDayVotes.set(interaction.user.id, target);

    // Kiểm tra tất cả người còn sống đã bỏ phiếu chưa
    const alivePlayers = game.players.filter((p) => p.isAlive);
    const voteCount = game.currentDayVotes.size;
    if (voteCount >= alivePlayers.length) {
      game.dayAllVoted = true; // Tất cả đã bỏ phiếu
    }

    await game.save();

    const messageText =
      target === 'skip'
        ? `Bạn đã **bỏ phiếu trắng**.\n\n_Không muốn treo cổ ai..._`
        : `Bạn đã bỏ phiếu **<@${target}>**.\n\n_Liệu đây có phải quyết định đúng đắn?_`;

    // Reply riêng tư
    await interaction.reply({
      embeds: [
        createSuccessEmbed({
          title: WEREWOLF_MESSAGES.DAY_ACTION_HANDLERS.VOTE.SUCCESS.TITLE,
          description:
            target === 'skip'
              ? WEREWOLF_MESSAGES.DAY_ACTION_HANDLERS.VOTE.SUCCESS.DESCRIPTION_SKIP(
                  messageText
                )
              : WEREWOLF_MESSAGES.DAY_ACTION_HANDLERS.VOTE.SUCCESS.DESCRIPTION_TARGET(
                  messageText
                ),
        }),
      ],
      flags: [MessageFlags.Ephemeral],
    });

    // Cập nhật hiển thị số phiếu hiện tại
    const voteCounts = {};
    for (const [voter, candidate] of game.currentDayVotes.entries()) {
      if (candidate === 'skip') continue;

      const voterPlayer = game.players.find((p) => p.userId === voter);
      const voteWeight = voterPlayer?.voteCount || 1;

      voteCounts[candidate] = (voteCounts[candidate] || 0) + voteWeight;
    }

    let voteDisplay = 'Chưa có ai bị bỏ phiếu.';
    if (Object.keys(voteCounts).length > 0) {
      voteDisplay = Object.entries(voteCounts)
        .sort((a, b) => b[1] - a[1])
        .map(([userId, count]) => `<@${userId}> - ${count} phiếu`)
        .join('\n');
    }

    await interaction.message.edit({
      embeds: [
        createWarningEmbed({
          title: 'BỎ PHIẾU TREO CỔ',
          description:
            `Mọi người muốn treo cổ ai? Bạn có **${game.settings.votingTime} giây** để quyết định.\n\n` +
            `**Kết quả hiện tại:**\n${voteDisplay}`,
        }),
      ],
    });
  } catch (error) {
    console.error('❌ Lỗi handleDayVote:', error);
    await interaction
      .reply({
        embeds: [
          createErrorEmbed({
            title: WEREWOLF_MESSAGES.DAY_ACTION_HANDLERS.VOTE.ERROR.TITLE,
            description:
              WEREWOLF_MESSAGES.DAY_ACTION_HANDLERS.VOTE.ERROR.DESCRIPTION,
          }),
        ],
        flags: [MessageFlags.Ephemeral],
      })
      .catch(() => {});
  }
}

/**
 * Xử lý mayor vote
 * @param {ButtonInteraction} interaction
 */
export async function handleMayorVote(interaction) {
  try {
    const [, , target, gameId] = interaction.customId.split('_');

    const game = await WerewolfGame.findById(gameId);
    if (!game) {
      await interaction.reply({
        embeds: [
          createErrorEmbed({
            title:
              WEREWOLF_MESSAGES.DAY_ACTION_HANDLERS.MAYOR_VOTE.INVALID_PHASE
                .TITLE,
            description:
              WEREWOLF_MESSAGES.DAY_ACTION_HANDLERS.MAYOR_VOTE.INVALID_PHASE
                .DESCRIPTION,
          }),
        ],
        flags: [MessageFlags.Ephemeral],
      });
      return;
    }

    const player = game.players.find(
      (p) => p.userId === interaction.user.id && p.isAlive
    );

    if (!player) {
      await interaction.reply({
        embeds: [
          createErrorEmbed({
            title:
              WEREWOLF_MESSAGES.DAY_ACTION_HANDLERS.VOTE.NO_PERMISSION.TITLE,
            description:
              WEREWOLF_MESSAGES.DAY_ACTION_HANDLERS.VOTE.NO_PERMISSION
                .DESCRIPTION,
          }),
        ],
        flags: [MessageFlags.Ephemeral],
      });
      return;
    }

    // Lưu vote
    game.mayorVotes.set(interaction.user.id, target);

    // Kiểm tra tất cả người còn sống đã bỏ phiếu chưa
    const alivePlayers = game.players.filter((p) => p.isAlive);
    const voteCount = game.mayorVotes.size;
    if (voteCount >= alivePlayers.length) {
      game.mayorAllVoted = true; // Tất cả đã bỏ phiếu
    }

    await game.save();

    // Reply riêng tư
    await interaction.reply({
      embeds: [
        createSuccessEmbed({
          title: WEREWOLF_MESSAGES.DAY_ACTION_HANDLERS.MAYOR_VOTE.SUCCESS.TITLE,
          description:
            WEREWOLF_MESSAGES.DAY_ACTION_HANDLERS.MAYOR_VOTE.SUCCESS.DESCRIPTION(
              target
            ),
        }),
      ],
      flags: [MessageFlags.Ephemeral],
    });

    // Update embed
    const voteCounts = {};
    for (const [, candidate] of game.mayorVotes.entries()) {
      voteCounts[candidate] = (voteCounts[candidate] || 0) + 1;
    }

    let voteDisplay = 'Chưa có ai bị bỏ phiếu.';
    if (Object.keys(voteCounts).length > 0) {
      voteDisplay = Object.entries(voteCounts)
        .sort((a, b) => b[1] - a[1])
        .map(([userId, count]) => `<@${userId}> - ${count} phiếu`)
        .join('\n');
    }

    await interaction.message.edit({
      embeds: [
        createWarningEmbed({
          title: 'BẦU THỊ TRƯỞNG',
          description:
            `Sáng nay, dân làng sẽ bầu ra Thị Trưởng – người có 2 phiếu biểu quyết.\n\nMọi người có 30 giây để bỏ phiếu.\n\n` +
            `**Kết quả hiện tại:**\n${voteDisplay}`,
        }),
      ],
    });
  } catch (error) {
    console.error('❌ Lỗi handleMayorVote:', error);
    await interaction
      .reply({
        embeds: [
          createErrorEmbed({
            title: WEREWOLF_MESSAGES.DAY_ACTION_HANDLERS.MAYOR_VOTE.ERROR.TITLE,
            description:
              WEREWOLF_MESSAGES.DAY_ACTION_HANDLERS.MAYOR_VOTE.ERROR
                .DESCRIPTION,
          }),
        ],
        flags: [MessageFlags.Ephemeral],
      })
      .catch(() => {});
  }
}

/**
 * Xử lý mayor decision (khi hòa phiếu)
 * @param {ButtonInteraction} interaction
 * @param {Client} client
 */
export async function handleMayorDecision(interaction, client) {
  try {
    const parts = interaction.customId.split('_');
    const target = parts[2]; // userId hoặc 'skip'
    const gameId = parts[parts.length - 1];

    const game = await WerewolfGame.findById(gameId);
    if (!game) {
      await interaction.reply({
        embeds: [
          createErrorEmbed({
            title:
              WEREWOLF_MESSAGES.DAY_ACTION_HANDLERS.MAYOR_DECIDE.INVALID_PHASE
                .TITLE,
            description:
              WEREWOLF_MESSAGES.DAY_ACTION_HANDLERS.MAYOR_DECIDE.INVALID_PHASE
                .DESCRIPTION,
          }),
        ],
        flags: [MessageFlags.Ephemeral],
      });
      return;
    }

    const mayor = game.players.find(
      (p) => p.userId === interaction.user.id && p.isMayor && p.isAlive
    );

    if (!mayor) {
      await interaction.reply({
        embeds: [
          createErrorEmbed({
            title:
              WEREWOLF_MESSAGES.DAY_ACTION_HANDLERS.MAYOR_DECIDE.NO_PERMISSION
                .TITLE,
            description:
              WEREWOLF_MESSAGES.DAY_ACTION_HANDLERS.MAYOR_DECIDE.NO_PERMISSION
                .DESCRIPTION,
          }),
        ],
        flags: [MessageFlags.Ephemeral],
      });
      return;
    }

    await interaction.message.edit({ components: [] });

    if (target === 'skip') {
      const discussionChannel = await client.channels.fetch(
        game.createdChannels.discussionText
      );

      game.mayorDecisionMade = true; // Đánh dấu đã quyết định

      await discussionChannel.send({
        embeds: [
          createInfoEmbed({
            title:
              WEREWOLF_MESSAGES.DAY_ACTION_HANDLERS.MAYOR_DECIDE
                .DECISION_ANNOUNCEMENT.TITLE,
            description:
              WEREWOLF_MESSAGES.DAY_ACTION_HANDLERS.MAYOR_DECIDE.DECISION_ANNOUNCEMENT.DESCRIPTION(
                'Tất cả được tha!'
              ),
          }),
        ],
      });

      await interaction.reply({
        embeds: [
          createSuccessEmbed({
            title:
              WEREWOLF_MESSAGES.DAY_ACTION_HANDLERS.MAYOR_DECIDE.SKIP_DECISION
                .TITLE,
            description:
              WEREWOLF_MESSAGES.DAY_ACTION_HANDLERS.MAYOR_DECIDE.SKIP_DECISION
                .DESCRIPTION,
          }),
        ],
        flags: [MessageFlags.Ephemeral],
      });

      // Chuyển sang đêm tiếp theo
      game.dayNumber++;
      game.status = 'night';
      await game.save();

      setTimeout(() => {
        startNightPhase(client, game);
      }, 3000);
      return;
    }

    // Treo cổ người được chọn
    const targetPlayer = game.players.find((p) => p.userId === target);
    if (!targetPlayer) {
      await interaction.reply({
        embeds: [
          createErrorEmbed({
            title:
              WEREWOLF_MESSAGES.DAY_ACTION_HANDLERS.MAYOR_DECIDE
                .PLAYER_NOT_FOUND.TITLE,
            description:
              WEREWOLF_MESSAGES.DAY_ACTION_HANDLERS.MAYOR_DECIDE
                .PLAYER_NOT_FOUND.DESCRIPTION,
          }),
        ],
        flags: [MessageFlags.Ephemeral],
      });
      return;
    }

    targetPlayer.isAlive = false;

    const discussionChannel = await client.channels.fetch(
      game.createdChannels.discussionText
    );
    const graveyardChannel = await client.channels.fetch(
      game.createdChannels.graveyard
    );

    await discussionChannel.send({
      embeds: [
        createInfoEmbed({
          title:
            WEREWOLF_MESSAGES.DAY_ACTION_HANDLERS.MAYOR_DECIDE.ANNOUNCEMENT
              .TITLE,
          description:
            WEREWOLF_MESSAGES.DAY_ACTION_HANDLERS.MAYOR_DECIDE.ANNOUNCEMENT.DESCRIPTION(
              `<@${target}> sẽ bị treo cổ!`
            ),
        }),
      ],
    });

    await interaction.reply({
      embeds: [
        createSuccessEmbed({
          title:
            WEREWOLF_MESSAGES.DAY_ACTION_HANDLERS.MAYOR_DECIDE.TARGET_DECISION
              .TITLE,
          description:
            WEREWOLF_MESSAGES.DAY_ACTION_HANDLERS.MAYOR_DECIDE.TARGET_DECISION.DESCRIPTION(
              target
            ),
        }),
      ],
      flags: [MessageFlags.Ephemeral],
    });

    // Cấp quyền nghĩa địa
    await graveyardChannel.permissionOverwrites.create(target, {
      ViewChannel: true,
      SendMessages: true,
    });

    await game.save();

    // Nếu là thợ săn
    if (targetPlayer.role === WEREWOLF_CONFIG.ROLES.HUNTER) {
      // TODO: Handle hunter death
    }

    // Kiểm tra win condition
    const winner = checkWinCondition(game);
    if (winner) {
      // TODO: End game
      return;
    }

    // Chuyển sang đêm tiếp theo
    game.dayNumber++;
    game.status = 'night';
    await game.save();

    setTimeout(() => {
      startNightPhase(client, game);
    }, 3000);
  } catch (error) {
    console.error('❌ Lỗi handleMayorDecision:', error);
    await interaction
      .reply({
        embeds: [
          createErrorEmbed({
            title:
              WEREWOLF_MESSAGES.DAY_ACTION_HANDLERS.MAYOR_DECIDE.ERROR.TITLE,
            description:
              WEREWOLF_MESSAGES.DAY_ACTION_HANDLERS.MAYOR_DECIDE.ERROR
                .DESCRIPTION,
          }),
        ],
        flags: [MessageFlags.Ephemeral],
      })
      .catch(() => {});
  }
}
