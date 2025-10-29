import { EmbedBuilder } from 'discord.js';
import { isModerationManager } from '../../utils/checkPermissions.js';
import { parseDuration, formatDuration } from '../../utils/parseDuration.js';

export default {
  name: 'mute',
  description: 'Mute một thành viên trong server với thời gian xác định',

  async execute(message, args) {
    try {
      // Kiểm tra quyền Moderate Members
      if (!isModerationManager(message)) {
        return message.reply('❌ Bạn không có quyền sử dụng lệnh này!');
      }

      // Kiểm tra syntax
      if (args.length < 2) {
        return message.reply(
          '❌ Cách dùng: `m.mute @user <thời_gian> [lý_do]`\n' +
            'Ví dụ:\n' +
            '• `m.mute @user 12h12p2s` - 12 giờ 12 phút 2 giây\n' +
            '• `m.mute @user 30p` - 30 phút\n' +
            '• `m.mute @user 1h` - 1 giờ'
        );
      }

      // Parse user mention
      const targetUser = message.mentions.users.first();
      if (!targetUser) {
        return message.reply('❌ Bạn cần tag người muốn mute!');
      }

      const targetMember = message.guild.members.cache.get(targetUser.id);
      if (!targetMember) {
        return message.reply('❌ Không tìm thấy thành viên này trong server!');
      }

      // Không cho phép mute bot
      if (targetUser.bot) {
        return message.reply('❌ Không thể mute bot!');
      }

      // Không cho phép mute chính mình
      if (targetUser.id === message.author.id) {
        return message.reply('❌ Bạn không thể mute chính mình!');
      }

      // Check role hierarchy
      if (
        targetMember.roles.highest.position >=
        message.member.roles.highest.position
      ) {
        return message.reply(
          '❌ Bạn không thể mute người có vai trò cao hơn hoặc bằng bạn!'
        );
      }

      // Parse thời gian
      const durationStr = args[1];
      const duration = parseDuration(durationStr);

      if (!duration) {
        return message.reply(
          '❌ Thời gian không hợp lệ!\n' +
            'Format: `12h12p2s` (12giờ 12phút 2giây), `30p` (30phút), `1h` (1giờ)'
        );
      }

      // Thời gian tối đa 28 ngày (Discord limit)
      const maxDuration = 28 * 24 * 60 * 60 * 1000; // 28 days
      if (duration > maxDuration) {
        return message.reply('❌ Thời gian mute không được vượt quá 28 ngày!');
      }

      // Parse lý do (nếu có)
      const reason = args.slice(2).join(' ') || 'Không có lý do';

      // Mute user
      await targetMember.timeout(duration, reason);

      // Tạo embed thông báo
      const embed = new EmbedBuilder()
        .setColor('#FFA500')
        .setTitle('🔇 Thành viên đã bị mute')
        .setThumbnail(targetUser.displayAvatarURL({ dynamic: true }))
        .addFields(
          {
            name: '👤 Thành viên',
            value: `${targetUser.tag} (${targetUser.id})`,
            inline: true,
          },
          {
            name: '⏰ Thời gian',
            value: formatDuration(duration),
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
        `🔇 ${message.author.tag} đã mute ${
          targetUser.tag
        } trong ${formatDuration(duration)} vì: ${reason}`
      );
    } catch (error) {
      console.error('[MuteCommandError]:', error);

      // Handle specific errors
      if (error.code === 50013) {
        return message.reply('❌ Bot không có quyền mute thành viên này!');
      }

      if (error.code === 50035) {
        return message.reply('❌ Thời gian mute không hợp lệ!');
      }

      await message.reply('❌ Có lỗi xảy ra khi mute thành viên!');
    }
  },
};
