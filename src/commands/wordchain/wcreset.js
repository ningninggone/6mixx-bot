import { hasAdministratorPermission } from '../../utils/checkPermissions.js';
import { getCachedGuild } from '../../utils/cacheManager.js';
import {
  createErrorEmbed,
  createSuccessEmbed,
} from '../../utils/createEmbed.js';
import { deleteOldGames } from './utils/deleteOldGames.js';
import { createAutoGame } from './utils/createNewGame.js';
import { getRandomWord } from './utils/getRandomWord.js';
import { setGameCache, removeGameCache } from './utils/gameStateManager.js';
import { WORDCHAIN_MESSAGES } from '../../messages/wordchain.js';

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
            createErrorEmbed({
              title: WORDCHAIN_MESSAGES.ERRORS.PERMISSION_DENIED.TITLE,
              description:
                WORDCHAIN_MESSAGES.ERRORS.PERMISSION_DENIED.DESCRIPTION,
            }),
          ],
        });
      }

      // Lấy config game từ cache hợp nhất
      const guild = await getCachedGuild(message.guild.id);
      const config = guild?.wordChainConfig || null;
      const { playChannelId } = config || {};
      const currentChannelId = message.channel.id;

      // Kiểm tra: Phải là kênh game
      if (!playChannelId || playChannelId !== currentChannelId) {
        const embed = createErrorEmbed({
          title: WORDCHAIN_MESSAGES.ERRORS.CANNOT_RESET.TITLE,
          description: WORDCHAIN_MESSAGES.ERRORS.CANNOT_RESET.DESCRIPTION,
        });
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

      // Gửi message thành công
      await message.channel.send({
        embeds: [
          createSuccessEmbed({
            title: WORDCHAIN_MESSAGES.SUCCESS.GAME_RESET.TITLE,
            description: WORDCHAIN_MESSAGES.SUCCESS.GAME_RESET.DESCRIPTION,
            fields: [
              {
                name: WORDCHAIN_MESSAGES.SUCCESS.GAME_RESET.START_WORD_FIELD,
                value: `\`\`\`fix\n${startWord}\n\`\`\``,
              },
            ],
          }),
        ],
      });

      // Xóa tin nhắn lệnh
      await message.delete().catch(() => {});
    } catch (error) {
      console.error('[WCRESET] Command error:', error);
      await message.reply({
        embeds: [
          createErrorEmbed({
            title: WORDCHAIN_MESSAGES.ERRORS.SYSTEM_ERROR.TITLE,
            description: WORDCHAIN_MESSAGES.ERRORS.SYSTEM_ERROR.DESCRIPTION,
          }),
        ],
      });
    }
  },
};
