import { WerewolfGame } from '../../database/models/WerewolfGame.js';
import { hasAdministratorPermission } from '../../utils/checkPermissions.js';
import {
  createErrorEmbed,
  createSuccessEmbed,
  createWarningEmbed,
} from '../../utils/createEmbed.js';

/**
 * Command: wwcancel
 * Hủy toàn bộ game Ma Sói đang diễn ra và xóa hết kênh (chỉ admin)
 */
export default {
  name: 'wwcancel',
  description:
    'Hủy toàn bộ game Ma Sói đang diễn ra và xóa hết kênh (chỉ admin)',
  usage: 'wwcancel',

  async execute(message) {
    try {
      // Validation 1: Kiểm tra quyền admin
      if (!hasAdministratorPermission(message.member)) {
        const errorEmbed = createErrorEmbed(
          'Không đủ quyền!',
          'Bạn cần quyền **Quản trị viên** để sử dụng lệnh này.'
        );

        const errorMsg = await message.reply({ embeds: [errorEmbed] });
        setTimeout(() => errorMsg.delete().catch(() => {}), 5000);
        return;
      }

      const guildId = message.guild.id;

      // Validation 2: Kiểm tra có game nào đang diễn ra không
      const activeGame = await WerewolfGame.findOne({
        guildId,
        status: { $in: ['waiting', 'starting', 'night', 'day', 'voting'] },
      });

      if (!activeGame) {
        const embed = createWarningEmbed(
          'Không có game nào đang diễn ra!',
          'Hiện tại không có game Ma Sói nào đang hoạt động trong server này.'
        );

        const errorMsg = await message.reply({ embeds: [embed] });
        setTimeout(() => errorMsg.delete().catch(() => {}), 5000);
        return;
      }

      // Thu thập tất cả kênh cần xóa
      const channelsToDelete = [];
      const { createdChannels } = activeGame;

      // Thêm tất cả kênh đã tạo vào danh sách xóa
      Object.values(createdChannels).forEach((channelId) => {
        if (channelId) {
          channelsToDelete.push(channelId);
        }
      });

      // Xóa các kênh đã tạo
      let deletedChannelsCount = 0;
      for (const channelId of channelsToDelete) {
        try {
          const channel = await message.guild.channels.fetch(channelId);
          if (channel) {
            await channel.delete('Trò chơi bị hủy bởi quản trị viên');
            deletedChannelsCount++;
            console.log(`🗑️ Đã xóa kênh ${channel.name} (${channelId})`);
          }
        } catch (error) {
          console.error(`❌ Lỗi khi xóa kênh ${channelId}:`, error);
        }
      }

      // Xóa game khỏi database
      await WerewolfGame.deleteOne({ _id: activeGame._id });
      console.log(`🗑️ Đã xóa game Ma Sói khỏi database`);

      // Tạo embed thông báo thành công
      const successEmbed = createSuccessEmbed(
        'Trò chơi đã bị hủy!',
        `Trò chơi Ma Sói đã được hủy thành công.\n\n` +
          `**Thống kê:**\n` +
          `• Đã xóa **${deletedChannelsCount}** kênh\n` +
          `• Chủ phòng: <@${activeGame.hostId}>`,
        [
          {
            name: 'Để tạo game mới',
            value: 'Dùng lệnh `wwstart` để tạo phòng chờ mới.',
            inline: false,
          },
        ]
      );

      await message.reply({ embeds: [successEmbed] });

      // Xóa lệnh của user
      await message.delete().catch(() => {});
    } catch (error) {
      console.error('❌ Lỗi lệnh wwcancel:', error);

      const errorEmbed = createErrorEmbed(
        'Có lỗi xảy ra!',
        'Vui lòng thử lại hoặc liên hệ Quản Trị Viên nếu lỗi vẫn tiếp tục.'
      );

      const errorMsg = await message.reply({ embeds: [errorEmbed] });
      setTimeout(() => errorMsg.delete().catch(() => {}), 5000);
    }
  },
};
