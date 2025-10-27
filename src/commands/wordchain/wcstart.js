import { EmbedBuilder } from 'discord.js';
import { isAdministrator } from '../../utils/checkPermissions.js';
import { Guild } from '../../database/models/Guild.js';
import { WordChainGame } from '../../database/models/WordChainGame.js';
import { getRandomWord } from './utils/getRandomWord.js';

export default {
  name: 'wcstart',
  description: 'Bắt đầu trò chơi nối từ',

  async execute(message) {
    try {
      if (!isAdministrator(message)) {
        return message.reply('Bạn không có quyền sử dụng lệnh này!');
      }

      const guild = await Guild.findOne(
        { guildId: message.guild.id },
        'wordChainConfig'
      ).lean();

      const { playChannelId, isPlaying } = guild.wordChainConfig || {};
      const currentChannelId = message.channel.id;

      // Check: Game đang chơi ở kênh này
      if (playChannelId === currentChannelId) {
        return message.channel.send({
          embeds: [
            new EmbedBuilder()
              .setColor('#FF0000')
              .setTitle('Không thể bắt đầu!')
              .setDescription('Trò chơi nối từ đang diễn ra ở kênh này.')
              .setFields([
                {
                  name: 'Trạng thái',
                  value: isPlaying ? 'Đang chơi' : 'Đang dừng',
                },
              ])
              .setFooter({
                text: `Yêu cầu bởi ${message.author.tag}`,
                iconURL: message.author.displayAvatarURL(),
              })
              .setTimestamp(),
          ],
        });
      }

      // Check: Game đang chơi ở kênh khác
      if (isPlaying && playChannelId && playChannelId !== currentChannelId) {
        return message.channel.send({
          embeds: [
            new EmbedBuilder()
              .setColor('#FF0000')
              .setTitle('Không thể bắt đầu!')
              .setDescription(
                `Trò chơi nối từ đang diễn ra ở kênh <#${playChannelId}>.\nDừng game ở đó trước khi bắt đầu ở đây.`
              )
              .setFooter({
                text: `Yêu cầu bởi ${message.author.tag}`,
                iconURL: message.author.displayAvatarURL(),
              })
              .setTimestamp(),
          ],
        });
      }

      // Xóa game cũ nếu có (trong channel hiện tại hoặc channel cũ)
      if (playChannelId) {
        await WordChainGame.deleteMany({
          channelId: { $in: [currentChannelId, playChannelId] },
          endedAt: null,
        });
      }

      // Lấy từ random trước để tránh await trong embed
      const startWord = getRandomWord();

      // Tạo game record mới
      const newGame = new WordChainGame({
        channelId: currentChannelId,
        startWord: startWord,
        currentWord: startWord,
        lastPlayer: {
          userId: message.author.id,
          username: message.author.username,
        },
        usedWords: [startWord],
        players: [
          {
            userId: message.author.id,
            username: message.author.username,
            wordsCount: 1,
          },
        ],
        startedAt: Date.now(),
        endedAt: null,
      });

      const promises = [
        // Gửi message start game
        message.channel.send({
          embeds: [
            new EmbedBuilder()
              .setColor('#00FF99')
              .setTitle('Bắt đầu trò chơi!')
              .setDescription('Trò chơi nối từ đã bắt đầu ở kênh này.')
              .addFields({
                name: 'Từ bắt đầu',
                value: `\`\`\`fix\n${startWord}\n\`\`\``,
              })
              .setTimestamp(),
          ],
        }),

        // Update Guild config
        Guild.updateOne(
          { guildId: message.guild.id },
          {
            $set: {
              'wordChainConfig.playChannelId': currentChannelId,
              'wordChainConfig.isPlaying': true,
            },
          },
          { upsert: true }
        ),

        // Lưu game vào WordChainGame collection
        newGame.save(),
      ];

      // Nếu có kênh cũ, gửi thông báo hủy
      if (playChannelId && playChannelId !== currentChannelId) {
        const oldChannel = message.guild.channels.cache.get(playChannelId);
        if (oldChannel) {
          promises.push(
            oldChannel.send({
              embeds: [
                new EmbedBuilder()
                  .setColor('#FF6B6B')
                  .setTitle('Trò chơi đã bị hủy!')
                  .setDescription(
                    `Game nối từ đã chuyển sang kênh <#${currentChannelId}>.`
                  )
                  .setTimestamp(),
              ],
            })
          );
        }
      }

      // Execute tất cả promises cùng lúc
      await Promise.all(promises);

      // Xóa tin nhắn lệnh
      await message.delete().catch(() => {});
    } catch (error) {
      console.error('Lỗi lệnh wcstart:', error);
      await message.reply('❌ Có lỗi xảy ra khi bắt đầu trò chơi!');
    }
  },
};
