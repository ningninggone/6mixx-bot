import { hasAdministratorPermission } from '../../utils/checkPermissions.js';
import {
  getCachedGuildConfig,
  invalidateGuildCache,
} from '../../utils/cacheManager.js';
import { getOrLoadGame } from './utils/gameStateManager.js';
import { updateGameStatus } from './utils/updateGameStatus.js';
import {
  createErrorEmbed,
  createWarningEmbed,
} from '../../utils/createEmbed.js';

export default {
  name: 'wcstop',
  aliases: ['wcx', 'wcend'],
  description: 'Tạm dừng trò chơi nối từ',

  async execute(message) {
    try {
      // Kiểm tra quyền Administrator
      if (!hasAdministratorPermission(message.member)) {
        return message.reply('Bạn không có quyền sử dụng lệnh này!');
      }

      // Lấy config game từ cache
      const config = await getCachedGuildConfig(message.guild.id);
      const { playChannelId, isPlaying } = config || {};
      const currentChannelId = message.channel.id;

      // Kiểm tra: Kênh hiện tại không phải kênh game
      if (!playChannelId || playChannelId !== currentChannelId) {
        const embed = createErrorEmbed(
          'Không thể dừng',
          'Trò chơi nối từ không diễn ra ở kênh này.'
        );
        return message.channel.send({ embeds: [embed] });
      }

      // Kiểm tra: Game đã dừng rồi
      if (!isPlaying) {
        const embed = createWarningEmbed(
          'Game đang dừng',
          'Trò chơi nối từ đã được tạm dừng trước đó.'
        );
        return message.channel.send({ embeds: [embed] });
      }

      // Lấy từ hiện tại từ cache
      const currentGame = await getOrLoadGame(currentChannelId);
      const currentWord = currentGame?.currentWord || 'không có';

      // Invalidate cache vì config thay đổi
      invalidateGuildCache(message.guild.id);

      // Cập nhật trạng thái và gửi thông báo song song
      await Promise.all([
        updateGameStatus(message.guild.id, false),
        message.channel.send({
          embeds: [
            createWarningEmbed(
              'Game đã tạm dừng',
              'Trò chơi nối từ đã được tạm dừng.',
              { name: 'Từ cuối', value: `\`\`\`fix\n${currentWord}\n\`\`\`` }
            ),
          ],
        }),
      ]);

      // Xóa tin nhắn lệnh
      await message.delete().catch(() => {});
    } catch (error) {
      console.error('❌ Lỗi lệnh wcstop:', error);
      const errorEmbed = createErrorEmbed(
        'Có lỗi xảy ra!',
        'Vui lòng thử lại hoặc liên hệ Quản Trị Viên nếu lỗi vẫn tiếp tục.'
      );
      await message.reply({ embeds: [errorEmbed] });
    }
  },
};
