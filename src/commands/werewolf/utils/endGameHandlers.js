import { MessageFlags } from 'discord.js';
import { WerewolfGame } from '../../../database/models/WerewolfGame.js';
import { cleanupGameThreads } from './channelManager.js';
import {
  createErrorEmbed,
  createWarningEmbed,
  createSuccessEmbed
} from '../../../utils/createEmbed.js';
import { MESSAGES } from './messages.js';

/**
 * Xử lý nút "Bắt đầu lại" - Xóa kênh và đặt lại trò chơi
 * @param {ButtonInteraction} interaction
 * @param {Client} client
 */
export async function handleRestartButton(interaction, client) {
  try {
    const gameId = interaction.customId.split('_')[2];
    const game = await WerewolfGame.findById(gameId);

    if (!game || game.status !== 'ended') {
      await interaction.reply({
        embeds: [
          createErrorEmbed({
            title: MESSAGES.END_GAME_HANDLERS.RESTART.INVALID_GAME.TITLE,
            description: MESSAGES.END_GAME_HANDLERS.RESTART.INVALID_GAME.DESCRIPTION
          })
        ],
        flags: [MessageFlags.Ephemeral]
      });
      return;
    }

    // Validation: Chỉ host hoặc admin mới có quyền restart
    const isHost = game.hostId === interaction.user.id;
    const isAdmin = interaction.member.permissions.has('Administrator'); // Quyền Quản trị viên

    if (!isHost && !isAdmin) {
      await interaction.reply({
        embeds: [
          createErrorEmbed({
            title: MESSAGES.END_GAME_HANDLERS.RESTART.NO_PERMISSION.TITLE,
            description: MESSAGES.END_GAME_HANDLERS.RESTART.NO_PERMISSION.DESCRIPTION
          })
        ],
        flags: [MessageFlags.Ephemeral]
      });
      return;
    }

    await interaction.reply({
      embeds: [
        createWarningEmbed({
          title: MESSAGES.END_GAME_HANDLERS.RESTART.PREPARING.TITLE,
          description: MESSAGES.END_GAME_HANDLERS.RESTART.PREPARING.DESCRIPTION
        })
      ]
    });

    // Cleanup threads (archive)
    await cleanupGameThreads(interaction.guild, game.createdThreads, true);

    // Xóa game khỏi database
    await WerewolfGame.deleteOne({ _id: gameId });

    // Disable buttons
    await interaction.message.edit({ components: [] });

    // Thông báo hoàn tất
    const channel = await client.channels.fetch(game.channelId);
    await channel.send({
      embeds: [
        createSuccessEmbed({
          title: MESSAGES.END_GAME_HANDLERS.RESTART.SUCCESS.TITLE,
          description: MESSAGES.END_GAME_HANDLERS.RESTART.SUCCESS.DESCRIPTION,
          footer: { text: MESSAGES.END_GAME_HANDLERS.RESTART.SUCCESS.FOOTER }
        })
      ]
    });
  } catch (error) {
    console.error('❌ Lỗi handleRestartButton:', error);

    if (!interaction.replied) {
      await interaction
        .reply({
          embeds: [
            createErrorEmbed({
              title: MESSAGES.END_GAME_HANDLERS.RESTART.ERROR.TITLE,
              description: MESSAGES.END_GAME_HANDLERS.RESTART.ERROR.DESCRIPTION
            })
          ],
          flags: [MessageFlags.Ephemeral]
        })
        .catch(() => {});
    }
  }
}

/**
 * Xử lý nút "Hủy" - Xóa kênh
 * @param {ButtonInteraction} interaction
 * @param {Client} client
 */
export async function handleCleanupButton(interaction, client) {
  try {
    const gameId = interaction.customId.split('_')[2];
    const game = await WerewolfGame.findById(gameId);

    if (!game || game.status !== 'ended') {
      await interaction.reply({
        embeds: [
          createErrorEmbed({
            title: MESSAGES.END_GAME_HANDLERS.CLEANUP.INVALID_GAME.TITLE,
            description: MESSAGES.END_GAME_HANDLERS.CLEANUP.INVALID_GAME.DESCRIPTION
          })
        ],
        flags: [MessageFlags.Ephemeral]
      });
      return;
    }

    // Validation: Chỉ host hoặc admin mới có quyền cleanup
    const isHost = game.hostId === interaction.user.id;
    const isAdmin = interaction.member.permissions.has('Administrator'); // Quyền Quản trị viên

    if (!isHost && !isAdmin) {
      await interaction.reply({
        embeds: [
          createErrorEmbed({
            title: MESSAGES.END_GAME_HANDLERS.CLEANUP.NO_PERMISSION.TITLE,
            description: MESSAGES.END_GAME_HANDLERS.CLEANUP.NO_PERMISSION.DESCRIPTION
          })
        ],
        flags: [MessageFlags.Ephemeral]
      });
      return;
    }

    await interaction.reply({
      embeds: [
        createWarningEmbed({
          title: MESSAGES.END_GAME_HANDLERS.CLEANUP.PREPARING.TITLE,
          description: MESSAGES.END_GAME_HANDLERS.CLEANUP.PREPARING.DESCRIPTION
        })
      ]
    });

    // Cleanup threads (archive)
    await cleanupGameThreads(interaction.guild, game.createdThreads, true);

    // Xóa game khỏi database
    await WerewolfGame.deleteOne({ _id: gameId });

    // Disable buttons
    await interaction.message.edit({ components: [] });

    // Thông báo hoàn tất
    const channel = await client.channels.fetch(game.channelId);
    await channel.send({
      embeds: [
        createSuccessEmbed({
          title: MESSAGES.END_GAME_HANDLERS.CLEANUP.SUCCESS.TITLE,
          description: MESSAGES.END_GAME_HANDLERS.CLEANUP.SUCCESS.DESCRIPTION,
          footer: { text: MESSAGES.END_GAME_HANDLERS.CLEANUP.SUCCESS.FOOTER }
        })
      ]
    });
  } catch (error) {
    console.error('❌ Lỗi handleCleanupButton:', error);

    if (!interaction.replied) {
      await interaction
        .reply({
          embeds: [
            createErrorEmbed({
              title: MESSAGES.END_GAME_HANDLERS.CLEANUP.ERROR.TITLE,
              description: MESSAGES.END_GAME_HANDLERS.CLEANUP.ERROR.DESCRIPTION
            })
          ],
          flags: [MessageFlags.Ephemeral]
        })
        .catch(() => {});
    }
  }
}
