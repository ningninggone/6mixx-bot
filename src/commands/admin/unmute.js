import { EmbedBuilder } from 'discord.js';
import { isModerationManager } from '../../utils/checkPermissions.js';

export default {
  name: 'unmute',
  description: 'Gỡ mute (timeout) của một thành viên',

  async execute(message, args) {
    try {
      // Kiểm tra quyền Moderate Members
      if (!isModerationManager(message)) {
        return message.reply('❌ Bạn không có quyền sử dụng lệnh này!');
      }

      // Kiểm tra syntax
      if (args.length < 1) {
        return message.reply('❌ Cách dùng: `m.unmute @user [lý_do]`');
      }

      // Parse user mention
      const targetUser = message.mentions.users.first();
      if (!targetUser) {
        return message.reply('❌ Bạn cần tag người muốn gỡ mute!');
      }

      const targetMember = message.guild.members.cache.get(targetUser.id);
      if (!targetMember) {
        return message.reply('❌ Không tìm thấy thành viên này trong server!');
      }

      // Không cho phép unmute bot
      if (targetUser.bot) {
        return message.reply('❌ Không thể unmute bot!');
      }

      // Check role hierarchy
      if (
        targetMember.roles.highest.position >=
        message.member.roles.highest.position
      ) {
        return message.reply(
          '❌ Bạn không thể unmute người có vai trò cao hơn hoặc bằng bạn!'
        );
      }

      // Kiểm tra xem user có đang bị mute không
      if (!targetMember.isCommunicationDisabled()) {
        return message.reply('❌ Thành viên này không đang bị mute!');
      }

      // Parse lý do (nếu có)
      const reason = args.slice(1).join(' ') || 'Không có lý do';

      // Unmute user bằng cách set timeout về null
      await targetMember.timeout(null, reason);

      // Tạo embed thông báo
      const embed = new EmbedBuilder()
        .setColor('#00FF00')
        .setTitle('🔊 Thành viên đã được gỡ mute')
        .setThumbnail(targetUser.displayAvatarURL({ dynamic: true }))
        .addFields(
          {
            name: '👤 Thành viên',
            value: `${targetUser.tag} (${targetUser.id})`,
            inline: true,
          },
          {
            name: '👮 Moderator',
            value: `${message.author.tag}`,
            inline: true,
          },
          {
            name: '📝 Lý do',
            value: reason,
            inline: false,
          }
        )
        .setFooter({
          text: `ID: ${targetUser.id}`,
          iconURL: message.author.displayAvatarURL({ dynamic: true }),
        })
        .setTimestamp();

      await message.reply({ embeds: [embed] });

      // Log thông tin
      console.log(
        `🔊 ${message.author.tag} đã unmute ${targetUser.tag} vì: ${reason}`
      );
    } catch (error) {
      console.error('[UnmuteCommandError]:', error);

      // Handle specific errors
      if (error.code === 50013) {
        return message.reply('❌ Bot không có quyền unmute thành viên này!');
      }

      await message.reply('❌ Có lỗi xảy ra khi gỡ mute thành viên!');
    }
  },
};
