import { EmbedBuilder, MessageFlags } from 'discord.js';
import { WerewolfGame } from '../../../database/models/WerewolfGame.js';
import { deleteGameChannels } from './channelManager.js';
import { WEREWOLF_CONFIG } from '../config.js';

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
          new EmbedBuilder()
            .setColor(WEREWOLF_CONFIG.COLORS.ERROR)
            .setTitle('TRÒ CHƠI KHÔNG HỢP LỆ')
            .setDescription('Trò chơi không hợp lệ!'),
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
          new EmbedBuilder()
            .setColor(WEREWOLF_CONFIG.COLORS.ERROR)
            .setTitle('KHÔNG ĐỦ QUYỀN')
            .setDescription(
              'Chỉ chủ phòng hoặc admin mới có thể bắt đầu lại game!'
            ),
        ],
        flags: [MessageFlags.Ephemeral],
      });
      return;
    }

    await interaction.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(WEREWOLF_CONFIG.COLORS.WARNING)
          .setTitle('ĐANG KHỞI ĐỘNG LẠI')
          .setDescription(
            '**Đang xóa channels và chuẩn bị game mới...**\n\n_Vui lòng đợi..._'
          ),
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
        new EmbedBuilder()
          .setColor(WEREWOLF_CONFIG.COLORS.SUCCESS)
          .setTitle('Đã Dọn Dẹp Xong!')
          .setDescription(
            `Tất cả kênh đã được xóa.\n\n` +
              `**Sẵn sàng cho game mới!**\n\n` +
              `Dùng lệnh \`.wwstart\` để tạo phòng chơi mới.`
          )
          .setFooter({ text: 'Hẹn gặp lại trong trò chơi tiếp theo!' }),
      ],
    });
  } catch (error) {
    console.error('❌ Lỗi handleRestartButton:', error);

    if (!interaction.replied) {
      await interaction
        .reply({
          embeds: [
            new EmbedBuilder()
              .setColor(WEREWOLF_CONFIG.COLORS.ERROR)
              .setTitle('LỖI')
              .setDescription('Có lỗi xảy ra khi xóa kênh!'),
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
          new EmbedBuilder()
            .setColor(WEREWOLF_CONFIG.COLORS.ERROR)
            .setTitle('TRÒ CHƠI KHÔNG HỢP LỆ')
            .setDescription('Trò chơi không hợp lệ!'),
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
          new EmbedBuilder()
            .setColor(WEREWOLF_CONFIG.COLORS.ERROR)
            .setTitle('KHÔNG ĐỦ QUYỀN')
            .setDescription(
              'Chỉ chủ phòng hoặc admin mới có thể xóa channels!'
            ),
        ],
        flags: [MessageFlags.Ephemeral],
      });
      return;
    }

    await interaction.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(WEREWOLF_CONFIG.COLORS.WARNING)
          .setTitle('ĐANG DỌN DẸP')
          .setDescription('**Đang xóa channels...**\n\n_Vui lòng đợi..._'),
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
        new EmbedBuilder()
          .setColor(WEREWOLF_CONFIG.COLORS.SUCCESS)
          .setTitle('Đã Dọn Dẹp Xong!')
          .setDescription(
            `Tất cả kênh đã được xóa.\n\n` +
              `Cảm ơn các bạn đã chơi!\n\n` +
              `_Cho đến khi đêm lại buông..._`
          )
          .setFooter({ text: 'Hẹn gặp lại!' }),
      ],
    });
  } catch (error) {
    console.error('❌ Lỗi handleCleanupButton:', error);

    if (!interaction.replied) {
      await interaction
        .reply({
          embeds: [
            new EmbedBuilder()
              .setColor(WEREWOLF_CONFIG.COLORS.ERROR)
              .setTitle('LỖI')
              .setDescription('Có lỗi xảy ra khi xóa kênh!'),
          ],
          flags: [MessageFlags.Ephemeral],
        })
        .catch(() => {});
    }
  }
}
