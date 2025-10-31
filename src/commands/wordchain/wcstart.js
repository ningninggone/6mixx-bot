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
        return message.reply('Bạn không có quyền sử dụng lệnh này!');
      }

      // Lấy config game từ cache
      const config = await getCachedGuildConfig(message.guild.id);
      const { playChannelId, isPlaying } = config || {};
      const currentChannelId = message.channel.id;

      // Kiểm tra: Game đã tồn tại ở kênh hiện tại
      if (playChannelId === currentChannelId) {
        const embed = createErrorEmbed(
          'Không thể bắt đầu',
          'Trò chơi nối từ đang diễn ra ở kênh này.',
          { name: 'Trạng thái', value: isPlaying ? 'Đang chơi' : 'Đang dừng' }
        );
        return message.channel.send({ embeds: [embed] });
      }

      // Kiểm tra: Game đang chơi ở kênh khác
      if (isPlaying && playChannelId && playChannelId !== currentChannelId) {
        const embed = createErrorEmbed(
          'Không thể bắt đầu',
          `Trò chơi nối từ đang diễn ra ở kênh <#${playChannelId}>.\nDừng game ở đó trước khi bắt đầu ở đây.`
        );
        return message.channel.send({ embeds: [embed] });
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

      // Thực thi tất cả tác vụ song song
      await Promise.all(tasks);

      // Xóa tin nhắn lệnh
      await message.delete().catch(() => {});
    } catch (error) {
      console.error('❌ Lỗi lệnh wcstart:', error);
      const errorEmbed = createErrorEmbed(
        'Có lỗi xảy ra!',
        'Vui lòng thử lại hoặc liên hệ Quản Trị Viên nếu lỗi vẫn tiếp tục.'
      );
      await message.reply({ embeds: [errorEmbed] });
    }
  },
};
