import { isAdministrator } from '../../utils/checkPermissions.js';
import { getGuildConfig } from './utils/getGuildConfig.js';
import { deleteOldGames } from './utils/deleteOldGames.js';
import { createNewGame } from './utils/createNewGame.js';
import { updateGameStatus } from './utils/updateGameStatus.js';
import { getRandomWord } from './utils/getRandomWord.js';
import {
  createErrorEmbed,
  createSuccessEmbed,
} from './utils/createGameEmbed.js';

export default {
  name: 'wcreset',
  description: 'Reset và tạo game nối từ mới',

  async execute(message) {
    try {
      if (!isAdministrator(message)) {
        return message.reply('Bạn không có quyền sử dụng lệnh này!');
      }

      const config = await getGuildConfig(message.guild.id);
      const { playChannelId } = config || {};
      const currentChannelId = message.channel.id;

      // Kiểm tra: Phải là kênh game
      if (!playChannelId || playChannelId !== currentChannelId) {
        const embed = createErrorEmbed(
          'Không thể reset!',
          'Trò chơi nối từ không được thiết lập ở kênh này.',
          message.author
        );
        return message.channel.send({ embeds: [embed] });
      }

      // Xóa game cũ
      await deleteOldGames([currentChannelId]);

      // Tạo game mới
      const startWord = getRandomWord();
      const newGame = createNewGame(
        currentChannelId,
        startWord,
        message.author
      );

      // Thực thi song song
      await Promise.all([
        message.channel.send({
          embeds: [
            createSuccessEmbed(
              'Game đã được làm mới!',
              'Trò chơi nối từ đã được làm mới.',
              message.author,
              {
                name: 'Từ bắt đầu mới',
                value: `\`\`\`fix\n${startWord}\n\`\`\``,
              }
            ),
          ],
        }),
        updateGameStatus(message.guild.id, true),
        newGame.save(),
      ]);

      await message.delete().catch(() => {});
    } catch (error) {
      console.error('Lỗi lệnh wcreset:', error);
      await message.reply('❌ Có lỗi xảy ra khi reset trò chơi!');
    }
  },
};
