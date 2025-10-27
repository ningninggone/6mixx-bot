import { EmbedBuilder } from 'discord.js';
import { isAdministrator } from '../../utils/checkPermissions.js';
import { Guild } from '../../database/models/Guild.js';
import { WordChainGame } from '../../database/models/WordChainGame.js';

export default {
  name: 'wcstop',
  description: 'Tạm dừng trò chơi nối từ',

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

      const { playChannelId, isPlaying } = guild?.wordChainConfig || {};

      // Trường hợp 1: Kênh này không phải kênh game
      if (!playChannelId || playChannelId !== currentChannelId) {
        return message.channel.send({
          embeds: [
            new EmbedBuilder()
              .setColor('#FF0000')
              .setTitle('Không thể dừng!')
              .setDescription('Trò chơi nối từ không diễn ra ở kênh này.')
              .setFooter({
                text: `Yêu cầu bởi ${message.author.tag}`,
                iconURL: message.author.displayAvatarURL(),
              })
              .setTimestamp(),
          ],
        });
      }

      // Trường hợp 2: Game đang dừng rồi
      if (!isPlaying) {
        return message.channel.send({
          embeds: [
            new EmbedBuilder()
              .setColor('#FFA500')
              .setTitle('Game đang dừng')
              .setDescription('Trò chơi nối từ đã được tạm dừng trước đó.')
              .setFooter({
                text: `Yêu cầu bởi ${message.author.tag}`,
                iconURL: message.author.displayAvatarURL(),
              })
              .setTimestamp(),
          ],
        });
      }

      // Trường hợp 3: Game đang chơi → Tạm dừng
      // Lấy game hiện tại để lấy từ cuối
      const currentGame = await WordChainGame.findOne({
        channelId: currentChannelId,
        endedAt: null,
      }).lean();

      const currentWord = currentGame?.currentWord || 'không có';

      // Update trạng thái
      await Guild.updateOne(
        { guildId: message.guild.id },
        {
          $set: {
            'wordChainConfig.isPlaying': false,
          },
        }
      );

      // Gửi thông báo
      await message.channel.send({
        embeds: [
          new EmbedBuilder()
            .setColor('#FFA500')
            .setTitle('Game đã tạm dừng')
            .setDescription('Trò chơi nối từ đã được tạm dừng.')
            .addFields({
              name: 'Từ cuối',
              value: `\`\`\`fix\n${currentWord}\n\`\`\``,
            })
            .setFooter({
              text: `Yêu cầu bởi ${message.author.tag}`,
              iconURL: message.author.displayAvatarURL(),
            })
            .setTimestamp(),
        ],
      });

      // Xóa tin nhắn lệnh
      await message.delete().catch(() => {});
    } catch (error) {
      console.error('Lỗi lệnh wcstop:', error);
      await message.reply('❌ Có lỗi xảy ra khi dừng trò chơi!');
    }
  },
};
