import { MessageFlags } from 'discord.js';
import { WerewolfGame } from '../../../database/models/WerewolfGame.js';
import { deleteGameChannels } from './channelManager.js';
import {
  createErrorEmbed,
  createWarningEmbed,
  createSuccessEmbed,
} from '../../../utils/createEmbed.js';
import { WEREWOLF_CONFIG } from '../../../config/werewolf.js';
import { WEREWOLF_MESSAGES } from '../../../messages/werewolf.js';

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
            title: WEREWOLF_MESSAGES.END_GAME_HANDLERS.RESTART.INVALID_GAME.TITLE,
            description:
              WEREWOLF_MESSAGES.END_GAME_HANDLERS.RESTART.INVALID_GAME.DESCRIPTION,
          }),
        ],
        flags: [MessageFlags.Ephemeral],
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
            title: WEREWOLF_MESSAGES.END_GAME_HANDLERS.RESTART.NO_PERMISSION.TITLE,
            description:
              WEREWOLF_MESSAGES.END_GAME_HANDLERS.RESTART.NO_PERMISSION.DESCRIPTION,
          }),
        ],
        flags: [MessageFlags.Ephemeral],
      });
      return;
    }

    await interaction.reply({
      embeds: [
        createWarningEmbed({
          title: WEREWOLF_MESSAGES.END_GAME_HANDLERS.RESTART.PREPARING.TITLE,
          description:
            WEREWOLF_MESSAGES.END_GAME_HANDLERS.RESTART.PREPARING.DESCRIPTION,
        }),
      ],
    });

    // Xóa tất cả kênh
    await deleteGameChannels(interaction.guild, game.createdChannels);

    // Xóa game khỏi database
    await WerewolfGame.deleteOne({ _id: gameId });

    // Disable buttons
    await interaction.message.edit({ components: [] });

    // Thông báo hoàn tất
    const channel = await client.channels.fetch(game.channelId);
    await channel.send({
      embeds: [
        createSuccessEmbed({
          title: WEREWOLF_MESSAGES.END_GAME_HANDLERS.RESTART.SUCCESS.TITLE,
          description:
            WEREWOLF_MESSAGES.END_GAME_HANDLERS.RESTART.SUCCESS.DESCRIPTION,
          footer: { text: WEREWOLF_MESSAGES.END_GAME_HANDLERS.RESTART.SUCCESS.FOOTER },
        }),
      ],
    });
  } catch (error) {
    console.error('❌ Lỗi handleRestartButton:', error);

    if (!interaction.replied) {
      await interaction
        .reply({
          embeds: [
            createErrorEmbed({
              title: WEREWOLF_MESSAGES.END_GAME_HANDLERS.RESTART.ERROR.TITLE,
              description:
                WEREWOLF_MESSAGES.END_GAME_HANDLERS.RESTART.ERROR.DESCRIPTION,
            }),
          ],
          flags: [MessageFlags.Ephemeral],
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
            title: WEREWOLF_MESSAGES.END_GAME_HANDLERS.CLEANUP.INVALID_GAME.TITLE,
            description:
              WEREWOLF_MESSAGES.END_GAME_HANDLERS.CLEANUP.INVALID_GAME.DESCRIPTION,
          }),
        ],
        flags: [MessageFlags.Ephemeral],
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
            title: WEREWOLF_MESSAGES.END_GAME_HANDLERS.CLEANUP.NO_PERMISSION.TITLE,
            description:
              WEREWOLF_MESSAGES.END_GAME_HANDLERS.CLEANUP.NO_PERMISSION.DESCRIPTION,
          }),
        ],
        flags: [MessageFlags.Ephemeral],
      });
      return;
    }

    await interaction.reply({
      embeds: [
        createWarningEmbed({
          title: WEREWOLF_MESSAGES.END_GAME_HANDLERS.CLEANUP.PREPARING.TITLE,
          description:
            WEREWOLF_MESSAGES.END_GAME_HANDLERS.CLEANUP.PREPARING.DESCRIPTION,
        }),
      ],
    });

    // Xóa tất cả kênh
    await deleteGameChannels(interaction.guild, game.createdChannels);

    // Xóa game khỏi database
    await WerewolfGame.deleteOne({ _id: gameId });

    // Disable buttons
    await interaction.message.edit({ components: [] });

    // Thông báo hoàn tất
    const channel = await client.channels.fetch(game.channelId);
    await channel.send({
      embeds: [
        createSuccessEmbed({
          title: WEREWOLF_MESSAGES.END_GAME_HANDLERS.CLEANUP.SUCCESS.TITLE,
          description:
            WEREWOLF_MESSAGES.END_GAME_HANDLERS.CLEANUP.SUCCESS.DESCRIPTION,
          footer: { text: WEREWOLF_MESSAGES.END_GAME_HANDLERS.CLEANUP.SUCCESS.FOOTER },
        }),
      ],
    });
  } catch (error) {
    console.error('❌ Lỗi handleCleanupButton:', error);

    if (!interaction.replied) {
      await interaction
        .reply({
          embeds: [
            createErrorEmbed({
              title: WEREWOLF_MESSAGES.END_GAME_HANDLERS.CLEANUP.ERROR.TITLE,
              description:
                WEREWOLF_MESSAGES.END_GAME_HANDLERS.CLEANUP.ERROR.DESCRIPTION,
            }),
          ],
          flags: [MessageFlags.Ephemeral],
        })
        .catch(() => {});
    }
  }
}
