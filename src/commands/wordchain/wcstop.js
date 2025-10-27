import { isAdministrator } from '../../utils/checkPermissions.js';
import { getGuildConfig } from './utils/getGuildConfig.js';
import { getCurrentGame } from './utils/getCurrentGame.js';
import { updateGameStatus } from './utils/updateGameStatus.js';
import {
  createErrorEmbed,
  createWarningEmbed,
} from './utils/createGameEmbed.js';

export default {
  name: 'wcstop',
  description: 'Tạm dừng trò chơi nối từ',

  async execute(message) {
    try {
      // Kiểm tra quyền Administrator
      if (!isAdministrator(message)) {
        return message.reply('Bạn không có quyền sử dụng lệnh này!');
      }

      // Lấy config game từ database
      const config = await getGuildConfig(message.guild.id);
      const { playChannelId, isPlaying } = config || {};
      const currentChannelId = message.channel.id;

      // Kiểm tra: Kênh hiện tại không phải kênh game
      if (!playChannelId || playChannelId !== currentChannelId) {
        const embed = createErrorEmbed(
          'Không thể dừng',
          'Trò chơi nối từ không diễn ra ở kênh này.',
          message.author
        );
        return message.channel.send({ embeds: [embed] });
      }

      // Kiểm tra: Game đã dừng rồi
      if (!isPlaying) {
        const embed = createWarningEmbed(
          'Game đang dừng',
          'Trò chơi nối từ đã được tạm dừng trước đó.',
          message.author
        );
        return message.channel.send({ embeds: [embed] });
      }

      // Lấy từ hiện tại từ game
      const currentGame = await getCurrentGame(currentChannelId);
      const currentWord = currentGame?.currentWord || 'không có';

      // Cập nhật trạng thái và gửi thông báo song song
      await Promise.all([
        updateGameStatus(message.guild.id, false),
        message.channel.send({
          embeds: [
            createWarningEmbed(
              'Game đã tạm dừng',
              'Trò chơi nối từ đã được tạm dừng.',
              message.author,
              { name: 'Từ cuối', value: `\`\`\`fix\n${currentWord}\n\`\`\`` }
            ),
          ],
        }),
      ]);

      // Xóa tin nhắn lệnh
      await message.delete().catch(() => {});
    } catch (error) {
      console.error('Lỗi lệnh wcstop:', error);
      await message.reply('Có lỗi xảy ra khi dừng trò chơi!');
    }
  },
};
