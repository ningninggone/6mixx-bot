import { EmbedBuilder } from 'discord.js';
import { isAdministrator } from '../../utils/checkPermissions.js';
import { Guild } from '../../database/models/Guild.js';
import { WordChainGame } from '../../database/models/WordChainGame.js';
import { getRandomWord } from './utils/getRandomWord.js';

export default {
  name: 'wcreset',
  description: 'Reset và tạo game nối từ mới',

  async execute(message) {
    try {
      if (!isAdministrator(message)) {
        return message.reply('Bạn không có quyền sử dụng lệnh này!');
      }

      const currentChannelId = message.channel.id;

      // Lấy config từ Guild
      const guild = await Guild.findOne(
        { guildId: message.guild.id },
        'wordChainConfig'
      ).lean();

      const { playChannelId } = guild?.wordChainConfig || {};

      // Kiểm tra: Phải là kênh game
      if (!playChannelId || playChannelId !== currentChannelId) {
        return message.channel.send({
          embeds: [
            new EmbedBuilder()
              .setColor('#FF0000')
              .setTitle('Không thể reset!')
              .setDescription(
                'Trò chơi nối từ không được thiết lập ở kênh này.'
              )
              .setFooter({
                text: `Yêu cầu bởi ${message.author.tag}`,
                iconURL: message.author.displayAvatarURL(),
              })
              .setTimestamp(),
          ],
        });
      }

      // Xóa game cũ
      await WordChainGame.deleteMany({
        channelId: currentChannelId,
        endedAt: null,
      });

      // Lấy từ random mới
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

      // Parallel execution
      const promises = [
        // Gửi message reset
        message.channel.send({
          embeds: [
            new EmbedBuilder()
              .setColor('#00FF99')
              .setTitle('Game đã được làm mới!')
              .setDescription('Trò chơi nối từ đã được làm mới.')
              .addFields({
                name: 'Từ bắt đầu mới',
                value: `\`\`\`fix\n${startWord}\n\`\`\``,
              })
              .setFooter({
                text: `Yêu cầu bởi ${message.author.tag}`,
                iconURL: message.author.displayAvatarURL(),
              })
              .setTimestamp(),
          ],
        }),

        // Update Guild config (set isPlaying = true)
        Guild.updateOne(
          { guildId: message.guild.id },
          {
            $set: {
              'wordChainConfig.isPlaying': true,
            },
          }
        ),

        // Lưu game mới
        newGame.save(),
      ];

      await Promise.all(promises);

      // Xóa tin nhắn lệnh
      await message.delete().catch(() => {});
    } catch (error) {
      console.error('Lỗi lệnh wcreset:', error);
      await message.reply('❌ Có lỗi xảy ra khi reset trò chơi!');
    }
  },
};
