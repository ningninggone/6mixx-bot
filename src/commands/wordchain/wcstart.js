import { isAdministrator } from '../../utils/checkPermissions.js';
import { getGuildConfig } from './utils/getGuildConfig.js';
import {
  createErrorEmbed,
  createSuccessEmbed,
} from './utils/createGameEmbed.js';
import { deleteOldGames } from './utils/deleteOldGames.js';
import { createNewGame } from './utils/createNewGame.js';
import { updateGameStatus } from './utils/updateGameStatus.js';
import { getRandomWord } from './utils/getRandomWord.js';

export default {
  name: 'wcstart',
  description: 'Bắt đầu trò chơi nối từ',

  async execute(message) {
    try {
      if (!isAdministrator(message)) {
        return message.reply('Bạn không có quyền sử dụng lệnh này!');
      }

      const config = await getGuildConfig(message.guild.id);
      const { playChannelId, isPlaying } = config || {};
      const currentChannelId = message.channel.id;

      // Kiểm tra: Game đang chơi ở kênh này
      if (playChannelId === currentChannelId) {
        const embed = createErrorEmbed(
          'Không thể bắt đầu!',
          'Trò chơi nối từ đang diễn ra ở kênh này.',
          message.author,
          { name: 'Trạng thái', value: isPlaying ? 'Đang chơi' : 'Đang dừng' }
        );
        return message.channel.send({ embeds: [embed] });
      }

      // Kiểm tra: Game đang chơi ở kênh khác
      if (isPlaying && playChannelId && playChannelId !== currentChannelId) {
        const embed = createErrorEmbed(
          'Không thể bắt đầu!',
          `Trò chơi nối từ đang diễn ra ở kênh <#${playChannelId}>.\nDừng game ở đó trước khi bắt đầu ở đây.`,
          message.author
        );
        return message.channel.send({ embeds: [embed] });
      }

      // Xóa game cũ nếu có
      const channelsToClean = playChannelId
        ? [currentChannelId, playChannelId]
        : [currentChannelId];
      await deleteOldGames(channelsToClean);

      // Tạo game mới
      const startWord = getRandomWord();
      const newGame = createNewGame(
        currentChannelId,
        startWord,
        message.author
      );

      // Chuẩn bị các tác vụ song song
      const tasks = [
        message.channel.send({
          embeds: [
            createSuccessEmbed(
              'Bắt đầu trò chơi!',
              'Trò chơi nối từ đã bắt đầu ở kênh này.',
              message.author,
              { name: 'Từ bắt đầu', value: `\`\`\`fix\n${startWord}\n\`\`\`` }
            ),
          ],
        }),
        updateGameStatus(message.guild.id, true, currentChannelId),
        newGame.save(),
      ];

      // Thông báo hủy game cũ nếu có
      if (playChannelId && playChannelId !== currentChannelId) {
        const oldChannel = message.guild.channels.cache.get(playChannelId);
        if (oldChannel) {
          const cancelEmbed = createErrorEmbed(
            'Trò chơi đã bị hủy!',
            `Game nối từ đã chuyển sang kênh <#${currentChannelId}>.`,
            message.author
          ).setColor('#FF6B6B');

          tasks.push(oldChannel.send({ embeds: [cancelEmbed] }));
        }
      }

      // Thực thi tất cả tác vụ
      await Promise.all(tasks);
      await message.delete().catch(() => {});
    } catch (error) {
      console.error('Lỗi lệnh wcstart:', error);
      await message.reply('❌ Có lỗi xảy ra khi bắt đầu trò chơi!');
    }
  },
};
