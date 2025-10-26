import { EmbedBuilder } from 'discord.js';
import { isChannelsManager } from '../../utils/checkPermissions.js';

export default {
  name: 'unlock',
  description: 'Mở khóa kênh để @everyone có thể gửi tin nhắn',

  async execute(message, args) {
    try {
      if (!isChannelsManager(message)) {
        return message.reply('Bạn không có quyền sử dụng lệnh này!');
      }

      let targetChannel = message.channel;
      let reason = '';

      if (message.mentions.channels.size > 0) {
        targetChannel = message.mentions.channels.first();

        reason = args.slice(1).join(' ');
      } else {
        reason = args.join(' ');
      }

      await targetChannel.permissionOverwrites.edit(
        message.guild.roles.everyone,
        {
          SendMessages: true,
        }
      );

      const embed = new EmbedBuilder()
        .setColor('#00FF00')
        .setTitle('Kênh đã được mở khóa')
        .setDescription(
          `Kênh ${targetChannel} đã được mở khóa bởi ${message.author}`
        )
        .addFields({
          name: 'Lý do',
          value: reason || 'Không có lý do',
        })
        .setFooter({
          text: `Yêu cầu bởi ${message.author.tag}`,
          iconURL: message.author.displayAvatarURL(),
        })
        .setTimestamp();

      await targetChannel.send({ embeds: [embed] });

      if (message.channel.id !== targetChannel.id) {
        await message.channel.send({ embeds: [embed] });
      }

      await message.delete().catch(() => {});
    } catch (error) {
      console.error('Lỗi lệnh lock:', error);
      await message.reply('❌ Có lỗi xảy ra khi khóa kênh!');
    }
  },
};
