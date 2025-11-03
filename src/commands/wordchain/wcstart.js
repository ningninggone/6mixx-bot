import { hasAdministratorPermission } from '../../utils/checkPermissions.js';
import { getCachedGuild, invalidateGuildCache } from '../../utils/cacheManager.js';
import {
  createErrorEmbed,
  createSuccessEmbed,
  createWarningEmbed,
} from '../../utils/createEmbed.js';
import { deleteOldGames } from './utils/deleteOldGames.js';
import { createAutoGame } from './utils/createNewGame.js';
import { updateGameStatus } from './utils/updateGameStatus.js';
import { getRandomWord } from './utils/getRandomWord.js';
import { setGameCache, removeGameCache } from './utils/gameStateManager.js';
import { WORDCHAIN_MESSAGES } from '../../messages/wordchain.js';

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
            createErrorEmbed({
              title: WORDCHAIN_MESSAGES.ERRORS.PERMISSION_DENIED.TITLE,
              description: WORDCHAIN_MESSAGES.ERRORS.PERMISSION_DENIED.DESCRIPTION
            }),
          ],
        });
      }

      // Lấy config game từ cache hợp nhất
      const guild = await getCachedGuild(message.guild.id);
      const config = guild?.wordChainConfig || null;
      const { playChannelId } = config || {};
      const currentChannelId = message.channel.id;

      // Kiểm tra: Game đã tồn tại ở kênh hiện tại
      if (playChannelId === currentChannelId) {
        const embed = createErrorEmbed({
          title: WORDCHAIN_MESSAGES.ERRORS.GAME_ALREADY_RUNNING.TITLE,
          description: WORDCHAIN_MESSAGES.ERRORS.GAME_ALREADY_RUNNING.DESCRIPTION
        });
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
            createSuccessEmbed({
              title: WORDCHAIN_MESSAGES.SUCCESS.GAME_STARTED.TITLE,
              description: WORDCHAIN_MESSAGES.SUCCESS.GAME_STARTED.DESCRIPTION,
              fields: [{
                name: WORDCHAIN_MESSAGES.SUCCESS.GAME_STARTED.START_WORD_FIELD,
                value: `\`\`\`fix\n${startWord}\n\`\`\``,
              }]
            }),
          ],
        }),
        updateGameStatus(message.guild.id, currentChannelId),
      ];

      // Thông báo hủy game cũ (nếu có)
      if (playChannelId && playChannelId !== currentChannelId) {
        const oldChannel = message.guild.channels.cache.get(playChannelId);
        if (oldChannel) {
          const cancelEmbed = createWarningEmbed({
            title: WORDCHAIN_MESSAGES.GAME_TRANSFER.CANCELLED.TITLE,
            description: WORDCHAIN_MESSAGES.GAME_TRANSFER.CANCELLED.DESCRIPTION(
              currentChannelId
            ),
          });

          tasks.push(oldChannel.send({ embeds: [cancelEmbed] }));
        }
      }

      await Promise.all(tasks);
      await message.delete().catch(() => {});
    } catch (error) {
      console.error('[WCSTART] Command error:', error);
      await message.reply({
        embeds: [
          createErrorEmbed({
            title: WORDCHAIN_MESSAGES.ERRORS.SYSTEM_ERROR.TITLE,
            description: WORDCHAIN_MESSAGES.ERRORS.SYSTEM_ERROR.DESCRIPTION
          }),
        ],
      });
    }
  },
};
