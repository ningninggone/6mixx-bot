import { hasAdministratorPermission } from '../../utils/checkPermissions.js';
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
      if (!hasAdministratorPermission(message.member)) {
        return message.reply({
          embeds: [
            createErrorEmbed(
              'THIẾU QUYỀN',
              'Bạn cần có quyền **Quản trị viên** để thực hiện lệnh này.'
            ),
          ],
        });
      }

      // Lấy config game từ cache
      const config = await getCachedGuildConfig(message.guild.id);
      const { playChannelId } = config || {};
      const currentChannelId = message.channel.id;

      // Kiểm tra: Phải là kênh game
      if (!playChannelId || playChannelId !== currentChannelId) {
        const embed = createErrorEmbed(
          'KHÔNG THỂ RESET',
          'Trò chơi nối từ không được thiết lập ở kênh này.'
        );
        return message.reply({ embeds: [embed] });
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
        message.reply({
          embeds: [
            createSuccessEmbed(
              'TRÒ CHƠI ĐÃ ĐƯỢC LÀM MỚI',
              'Trò chơi nối từ đã được làm mới ở kênh này.',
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
      console.error('[WCRESET] Command error:', error);
      await message.reply({
        embeds: [
          createErrorEmbed(
            'LỖI HỆ THỐNG',
            'Đã xảy ra lỗi không mong muốn khi xử lý lệnh.\n\nVui lòng thử lại hoặc liên hệ **Quản trị viên** để được hỗ trợ.'
          ),
        ],
      });
    }
  },
};
