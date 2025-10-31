import { EmbedBuilder, MessageFlags } from 'discord.js';
import { WerewolfGame } from '../../../database/models/WerewolfGame.js';
import { startNightPhase } from './gameLoop.js';
import { checkWinCondition } from './winConditionChecker.js';
import { WEREWOLF_CONFIG } from '../config.js';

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
          new EmbedBuilder()
            .setColor(WEREWOLF_CONFIG.COLORS.ERROR)
            .setTitle('THỜI ĐIỂM KHÔNG PHÙ HỢP')
            .setDescription(
              'Trò chơi không hợp lệ hoặc không phải thời điểm bỏ phiếu!'
            ),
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
          new EmbedBuilder()
            .setColor(WEREWOLF_CONFIG.COLORS.ERROR)
            .setTitle('KHÔNG ĐỦ QUYỀN')
            .setDescription('Bạn không có quyền bỏ phiếu!'),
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

    const message =
      target === 'skip'
        ? `Bạn đã **bỏ phiếu trắng**.\n\n_Không muốn treo cổ ai..._`
        : `Bạn đã bỏ phiếu **<@${target}>**.\n\n_Liệu đây có phải quyết định đúng đắn?_`;

    // Reply riêng tư
    await interaction.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(WEREWOLF_CONFIG.COLORS.ORANGE)
          .setTitle('Bỏ phiếu thành công')
          .setDescription(message),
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
        new EmbedBuilder()
          .setColor(WEREWOLF_CONFIG.COLORS.ORANGE)
          .setTitle('Bỏ phiếu treo cổ')
          .setDescription(
            `Mọi người muốn treo cổ ai? Bạn có **${game.settings.votingTime} giây** để quyết định.\n\n` +
              `**Kết quả hiện tại:**\n${voteDisplay}`
          ),
      ],
    });
  } catch (error) {
    console.error('❌ Lỗi handleDayVote:', error);
    await interaction
      .reply({
        embeds: [
          new EmbedBuilder()
            .setColor(WEREWOLF_CONFIG.COLORS.ERROR)
            .setTitle('LỖI')
            .setDescription('Có lỗi xảy ra!'),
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
          new EmbedBuilder()
            .setColor(WEREWOLF_CONFIG.COLORS.ERROR)
            .setTitle('TRÒ CHƠI KHÔNG HỢP LỆ')
            .setDescription('Trò chơi không hợp lệ!'),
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
          new EmbedBuilder()
            .setColor(WEREWOLF_CONFIG.COLORS.ERROR)
            .setTitle('KHÔNG ĐỦ QUYỀN')
            .setDescription('Bạn không có quyền bỏ phiếu!'),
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
        new EmbedBuilder()
          .setColor(WEREWOLF_CONFIG.COLORS.WARNING)
          .setTitle('Bỏ phiếu thành công')
          .setDescription(
            `Bạn đã bỏ phiếu **<@${target}>** làm Thị Trưởng.\n\n` +
              `_Hãy hy vọng quyền lực rơi vào tay người xứng đáng..._`
          ),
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
        new EmbedBuilder()
          .setColor(WEREWOLF_CONFIG.COLORS.WARNING)
          .setTitle('Bầu Thị Trưởng')
          .setDescription(
            `Sáng nay, dân làng sẽ bầu ra Thị Trưởng – người có 2 phiếu biểu quyết.\n\nMọi người có 30 giây để bỏ phiếu.\n\n` +
              `**Kết quả hiện tại:**\n${voteDisplay}`
          ),
      ],
    });
  } catch (error) {
    console.error('❌ Lỗi handleMayorVote:', error);
    await interaction
      .reply({
        embeds: [
          new EmbedBuilder()
            .setColor(WEREWOLF_CONFIG.COLORS.ERROR)
            .setTitle('LỖI')
            .setDescription('Có lỗi xảy ra!'),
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
          new EmbedBuilder()
            .setColor(WEREWOLF_CONFIG.COLORS.ERROR)
            .setTitle('TRÒ CHƠI KHÔNG HỢP LỆ')
            .setDescription('Trò chơi không hợp lệ!'),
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
          new EmbedBuilder()
            .setColor(WEREWOLF_CONFIG.COLORS.ERROR)
            .setTitle('KHÔNG ĐỦ QUYỀN')
            .setDescription('Chỉ Thị Trưởng mới có quyền quyết định!'),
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
          new EmbedBuilder()
            .setColor(WEREWOLF_CONFIG.COLORS.NEUTRAL)
            .setTitle('Thị Trưởng Quyết Định')
            .setDescription(
              `_"Thị Trưởng đưa tay ra..."_\n\n` +
                `**Tất cả được tha!**\n\n` +
                `Không ai bị treo cổ hôm nay.\n\n` +
                `_Đêm sẽ lại đến..._`
            ),
        ],
      });

      await interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(WEREWOLF_CONFIG.COLORS.SUCCESS)
            .setDescription('Bạn đã quyết định tha tất cả.'),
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
          new EmbedBuilder()
            .setColor(WEREWOLF_CONFIG.COLORS.ERROR)
            .setTitle('KHÔNG TÌM THẤY')
            .setDescription('Không tìm thấy người chơi!'),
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
        new EmbedBuilder()
          .setColor(WEREWOLF_CONFIG.COLORS.ERROR)
          .setTitle('Thị Trưởng Ra Lệnh')
          .setDescription(
            `_"Thị Trưởng chỉ tay..."_\n\n` +
              `**<@${target}> sẽ bị treo cổ!**\n\n` +
              `Quyết định đã được đưa ra.\n\n` +
              `_Dây thòng lọng đang chờ..._`
          ),
      ],
    });

    await interaction.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(WEREWOLF_CONFIG.COLORS.ERROR)
          .setDescription(`Bạn đã quyết định treo cổ **<@${target}>**.`),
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
          new EmbedBuilder()
            .setColor(WEREWOLF_CONFIG.COLORS.ERROR)
            .setTitle('LỖI')
            .setDescription('Có lỗi xảy ra!'),
        ],
        flags: [MessageFlags.Ephemeral],
      })
      .catch(() => {});
  }
}
