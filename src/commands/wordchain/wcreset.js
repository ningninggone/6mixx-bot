import { isAdministrator } from '../../utils/checkPermissions.js';
import { getCachedGuildConfig } from '../../utils/cacheManager.js';
import { deleteOldGames } from './utils/deleteOldGames.js';
import { createAutoGame } from './utils/createNewGame.js';
import { updateGameStatus } from './utils/updateGameStatus.js';
import { getRandomWord } from './utils/getRandomWord.js';
import { setGameCache, removeGameCache } from './utils/gameStateManager.js';
import {
  createErrorEmbed,
  createSuccessEmbed,
} from './utils/createGameEmbed.js';

export default {
  name: 'wcreset',
  aliases: ['wcr', 'resetwc'],
  description: 'Reset và tạo game nối từ mới',

  async execute(message) {
    try {
      // Kiểm tra quyền Administrator
      if (!isAdministrator(message)) {
        return message.reply('Bạn không có quyền sử dụng lệnh này!');
      }

      // Lấy config game từ cache
      const config = await getCachedGuildConfig(message.guild.id);
      const { playChannelId } = config || {};
      const currentChannelId = message.channel.id;

      // Kiểm tra: Phải là kênh game
      if (!playChannelId || playChannelId !== currentChannelId) {
        const embed = createErrorEmbed(
          'Không thể reset',
          'Trò chơi nối từ không được thiết lập ở kênh này.',
          message.author
        );
        return message.channel.send({ embeds: [embed] });
      }

      // Xóa cache và game cũ
      removeGameCache(currentChannelId);
      await deleteOldGames([currentChannelId]);

      // Tạo game mới với từ random
      const startWord = getRandomWord();
      const newGame = createAutoGame(currentChannelId, startWord);

      // Save và cache game mới
      const savedGame = await newGame.save();
      setGameCache(currentChannelId, savedGame.toObject());

      // Thực thi song song: gửi message, update status
      await Promise.all([
        message.channel.send({
          embeds: [
            createSuccessEmbed(
              'Game đã được làm mới',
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
      ]);

      // Xóa tin nhắn lệnh
      await message.delete().catch(() => {});
    } catch (error) {
      console.error('Lỗi lệnh wcreset:', error);
      await message.reply('Có lỗi xảy ra khi reset trò chơi!');
    }
  },
};
