import { hasAdministratorPermission } from '../../utils/checkPermissions.js';
import {
  getCachedGuildConfig,
  invalidateGuildCache,
} from '../../utils/cacheManager.js';
import {
  createErrorEmbed,
  createSuccessEmbed,
} from '../../utils/createEmbed.js';
import { deleteOldGames } from './utils/deleteOldGames.js';
import { createAutoGame } from './utils/createNewGame.js';
import { updateGameStatus } from './utils/updateGameStatus.js';
import { getRandomWord } from './utils/getRandomWord.js';
import { setGameCache, removeGameCache } from './utils/gameStateManager.js';

export default {
  name: 'wcstart',
  aliases: ['wct', 'wcgo'],
  description: 'Bắt đầu trò chơi nối từ',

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

      // Kiểm tra: Game đã tồn tại ở kênh hiện tại
      if (playChannelId === currentChannelId) {
        const embed = createErrorEmbed(
          'KHÔNG THỂ BẮT ĐẦU',
          'Trò chơi nối từ đang diễn ra ở kênh này.'
        );
        return message.reply({ embeds: [embed] });
      }

      // Xóa cache của channels cũ
      if (playChannelId) {
        removeGameCache(playChannelId);
      }
      removeGameCache(currentChannelId);

      // Xóa các game cũ chưa kết thúc
      const channelsToClean = playChannelId
        ? [currentChannelId, playChannelId]
        : [currentChannelId];
      await deleteOldGames(channelsToClean);

      // Tạo game mới với từ random
      const startWord = getRandomWord();
      const newGame = createAutoGame(currentChannelId, startWord);

      // Save game và cache
      const savedGame = await newGame.save();
      setGameCache(currentChannelId, savedGame.toObject());

      // Invalidate guild cache vì config đã thay đổi
      invalidateGuildCache(message.guild.id);

      // Chuẩn bị các tác vụ song song
      const tasks = [
        message.channel.send({
          embeds: [
            createSuccessEmbed(
              'Bắt đầu trò chơi',
              'Trò chơi nối từ đã bắt đầu ở kênh này.',
              { name: 'Từ bắt đầu', value: `\`\`\`fix\n${startWord}\n\`\`\`` }
            ),
          ],
        }),
        updateGameStatus(message.guild.id, true, currentChannelId),
      ];

      // Thông báo hủy game cũ (nếu có)
      if (playChannelId && playChannelId !== currentChannelId) {
        const oldChannel = message.guild.channels.cache.get(playChannelId);
        if (oldChannel) {
          const cancelEmbed = createErrorEmbed(
            'Trò chơi đã bị hủy',
            `Game nối từ đã chuyển sang kênh <#${currentChannelId}>.`
          ).setColor('#FF6B6B');

          tasks.push(oldChannel.send({ embeds: [cancelEmbed] }));
        }
      }

      await Promise.all(tasks);
      await message.delete().catch(() => {});
    } catch (error) {
      console.error('[WCSTART] Command error:', error);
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
