import { EmbedBuilder, MessageFlags } from 'discord.js';
import { WerewolfGame } from '../../../database/models/WerewolfGame.js';
import { deleteGameChannels } from './channelManager.js';

/**
 * Xử lý nút "Bắt đầu lại" - Xóa channels và reset game
 * @param {ButtonInteraction} interaction
 * @param {Client} client
 */
export async function handleRestartButton(interaction, client) {
  try {
    const gameId = interaction.customId.split('_')[2];
    const game = await WerewolfGame.findById(gameId);

    if (!game || game.status !== 'ended') {
      await interaction.reply({
        content: '❌ Game không hợp lệ!',
        flags: [MessageFlags.Ephemeral],
      });
      return;
    }

    // Validation: Chỉ host hoặc admin mới có quyền restart
    const isHost = game.hostId === interaction.user.id;
    const isAdmin = interaction.member.permissions.has('Administrator');

    if (!isHost && !isAdmin) {
      await interaction.reply({
        content: '❌ Chỉ chủ phòng hoặc admin mới có thể bắt đầu lại game!',
        flags: [MessageFlags.Ephemeral],
      });
      return;
    }

    await interaction.reply({
      content: '⏳ Đang xóa channels và chuẩn bị game mới...',
    });

    // Xóa tất cả channels
    await deleteGameChannels(interaction.guild, game.createdChannels);

    // Xóa game khỏi database
    await WerewolfGame.deleteOne({ _id: gameId });

    // Disable buttons
    await interaction.message.edit({ components: [] });

    // Thông báo hoàn tất
    const channel = await client.channels.fetch(game.channelId);
    await channel.send({
      embeds: [
        new EmbedBuilder()
          .setColor('#00FF99')
          .setDescription(
            '✅ **Đã xóa tất cả channels!**\n\n' +
              'Dùng lệnh `m.wwstart` để tạo game mới.'
          ),
      ],
    });
  } catch (error) {
    console.error('❌ Lỗi handleRestartButton:', error);

    if (!interaction.replied) {
      await interaction
        .reply({
          content: '❌ Có lỗi xảy ra khi xóa channels!',
          flags: [MessageFlags.Ephemeral],
        })
        .catch(() => {});
    }
  }
}

/**
 * Xử lý nút "Hủy" - Xóa channels
 * @param {ButtonInteraction} interaction
 * @param {Client} client
 */
export async function handleCleanupButton(interaction, client) {
  try {
    const gameId = interaction.customId.split('_')[2];
    const game = await WerewolfGame.findById(gameId);

    if (!game || game.status !== 'ended') {
      await interaction.reply({
        content: '❌ Game không hợp lệ!',
        flags: [MessageFlags.Ephemeral],
      });
      return;
    }

    // Validation: Chỉ host hoặc admin mới có quyền cleanup
    const isHost = game.hostId === interaction.user.id;
    const isAdmin = interaction.member.permissions.has('Administrator');

    if (!isHost && !isAdmin) {
      await interaction.reply({
        content: '❌ Chỉ chủ phòng hoặc admin mới có thể xóa channels!',
        flags: [MessageFlags.Ephemeral],
      });
      return;
    }

    await interaction.reply({
      content: '⏳ Đang xóa channels...',
    });

    // Xóa tất cả channels
    await deleteGameChannels(interaction.guild, game.createdChannels);

    // Xóa game khỏi database
    await WerewolfGame.deleteOne({ _id: gameId });

    // Disable buttons
    await interaction.message.edit({ components: [] });

    // Thông báo hoàn tất
    const channel = await client.channels.fetch(game.channelId);
    await channel.send({
      embeds: [
        new EmbedBuilder()
          .setColor('#00FF99')
          .setDescription('✅ **Đã xóa tất cả channels!**'),
      ],
    });
  } catch (error) {
    console.error('❌ Lỗi handleCleanupButton:', error);

    if (!interaction.replied) {
      await interaction
        .reply({
          content: '❌ Có lỗi xảy ra khi xóa channels!',
          flags: [MessageFlags.Ephemeral],
        })
        .catch(() => {});
    }
  }
}
