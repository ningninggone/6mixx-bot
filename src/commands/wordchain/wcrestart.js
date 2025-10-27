import { isAdministrator } from '../../utils/checkPermissions.js';
import { getGuildConfig } from './utils/getGuildConfig.js';
import { getCurrentGame } from './utils/getCurrentGame.js';
import { updateGameStatus } from './utils/updateGameStatus.js';
import {
  createErrorEmbed,
  createSuccessEmbed,
} from './utils/createGameEmbed.js';

export default {
  name: 'wcrestart',
  description: 'Tiếp tục trò chơi nối từ đã tạm dừng',

  async execute(message) {
    try {
      if (!isAdministrator(message)) {
        return message.reply('Bạn không có quyền sử dụng lệnh này!');
      }

      const config = await getGuildConfig(message.guild.id);
      const { playChannelId, isPlaying } = config || {};
      const currentChannelId = message.channel.id;

      // Kiểm tra: Kênh game
      if (!playChannelId || playChannelId !== currentChannelId) {
        const embed = createErrorEmbed(
          'Không thể tiếp tục!',
          'Trò chơi nối từ không diễn ra ở kênh này.',
          message.author
        );
        return message.channel.send({ embeds: [embed] });
      }

      // Kiểm tra: Game đang chơi rồi
      if (isPlaying) {
        const embed = createSuccessEmbed(
          'Game đang chơi',
          'Trò chơi nối từ đang diễn ra.',
          message.author
        );
        return message.channel.send({ embeds: [embed] });
      }

      // Lấy từ hiện tại
      const currentGame = await getCurrentGame(currentChannelId);
      const currentWord = currentGame?.currentWord || 'không có';

      // Cập nhật trạng thái và gửi thông báo song song
      await Promise.all([
        updateGameStatus(message.guild.id, true),
        message.channel.send({
          embeds: [
            createSuccessEmbed(
              'Game đã tiếp tục',
              'Trò chơi nối từ đã được tiếp tục.',
              message.author,
              {
                name: 'Từ hiện tại',
                value: `\`\`\`fix\n${currentWord}\n\`\`\``,
              }
            ),
          ],
        }),
      ]);

      await message.delete().catch(() => {});
    } catch (error) {
      console.error('Lỗi lệnh wcrestart:', error);
      await message.reply('❌ Có lỗi xảy ra khi tiếp tục trò chơi!');
    }
  },
};
