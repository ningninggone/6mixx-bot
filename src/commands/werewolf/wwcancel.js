import { WerewolfGame } from '../../database/models/WerewolfGame.js';
import { hasAdministratorPermission } from '../../utils/checkPermissions.js';
import {
  createErrorEmbed,
  createSuccessEmbed,
  createWarningEmbed,
} from '../../utils/createEmbed.js';
import { WEREWOLF_MESSAGES } from '../../messages/werewolf.js';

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
        const errorEmbed = createErrorEmbed({
          title: WEREWOLF_MESSAGES.PERMISSIONS.ADMINISTRATOR.TITLE,
          description: WEREWOLF_MESSAGES.PERMISSIONS.ADMINISTRATOR.DESCRIPTION
        });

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
        const embed = createWarningEmbed({
          title: WEREWOLF_MESSAGES.WWCANCEL.NO_ACTIVE_GAME.TITLE,
          description: WEREWOLF_MESSAGES.WWCANCEL.NO_ACTIVE_GAME.DESCRIPTION
        });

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
      const successEmbed = createSuccessEmbed({
        title: WEREWOLF_MESSAGES.WWCANCEL.SUCCESS.TITLE,
        description: WEREWOLF_MESSAGES.WWCANCEL.SUCCESS.DESCRIPTION(
          deletedChannelsCount,
          activeGame.hostId
        ),
        fields: [
          {
            name: WEREWOLF_MESSAGES.WWCANCEL.SUCCESS.NEXT_STEP_FIELD.NAME,
            value: WEREWOLF_MESSAGES.WWCANCEL.SUCCESS.NEXT_STEP_FIELD.VALUE,
            inline: false,
          },
        ]
      });

      await message.reply({ embeds: [successEmbed] });

      // Xóa lệnh của user
      await message.delete().catch(() => {});
    } catch (error) {
      console.error('❌ Lỗi lệnh wwcancel:', error);

      const errorEmbed = createErrorEmbed({
        title: WEREWOLF_MESSAGES.SYSTEM.ERROR.TITLE,
        description: WEREWOLF_MESSAGES.SYSTEM.ERROR.DESCRIPTION
      });

      const errorMsg = await message.reply({ embeds: [errorEmbed] });
      setTimeout(() => errorMsg.delete().catch(() => {}), 5000);
    }
  },
};
