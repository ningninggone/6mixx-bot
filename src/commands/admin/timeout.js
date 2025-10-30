import { EmbedBuilder } from 'discord.js';
import { isModerationManager } from '../../utils/checkPermissions.js';
import { parseDuration, formatDuration } from '../../utils/parseDuration.js';
import {
  createErrorEmbed,
  createWarningEmbed,
} from '../../utils/createEmbed.js';

export default {
  name: 'timeout',
  aliases: ['to', 'tout'],
  description: 'Timeout một thành viên trong server với thời gian xác định',

  async execute(message, args) {
    try {
      // Kiểm tra quyền Moderate Members
      if (!isModerationManager(message)) {
        const embed = createErrorEmbed(
          'Không đủ quyền!',
          'Bạn cần quyền **Quản lý thành viên** để sử dụng lệnh này.'
        );
        return message.reply({ embeds: [embed] });
      }

      // Kiểm tra syntax
      if (args.length < 2) {
        const embed = createWarningEmbed(
          'Thiếu thông tin!',
          'Cách dùng: `m.timeout @user <thời_gian> [lý_do]`',
          [
            {
              name: 'Ví dụ:',
              value:
                '`m.timeout @user 12h12p2s` - 12 giờ 12 phút 2 giây\n`m.timeout @user 30p` - 30 phút\n`m.timeout @user 1h` - 1 giờ',
              inline: false,
            },
          ]
        );
        return message.reply({ embeds: [embed] });
      }

      // Parse user mention
      const targetUser = message.mentions.users.first();
      if (!targetUser) {
        const embed = createWarningEmbed(
          'Thiếu thông tin!',
          'Bạn cần tag người muốn timeout!'
        );
        return message.reply({ embeds: [embed] });
      }

      const targetMember = message.guild.members.cache.get(targetUser.id);
      if (!targetMember) {
        const embed = createWarningEmbed(
          'Không tìm thấy thành viên!',
          'Không tìm thấy thành viên này trong server!'
        );
        return message.reply({ embeds: [embed] });
      }

      // Không cho phép timeout bot
      if (targetUser.bot) {
        const embed = createWarningEmbed(
          'Không thể timeout bot!',
          'Không thể timeout bot!'
        );
        return message.reply({ embeds: [embed] });
      }

      // Không cho phép mute chính mình
      if (targetUser.id === message.author.id) {
        const embed = createWarningEmbed(
          'Không thể timeout chính mình!',
          'Bạn không thể timeout chính mình!'
        );
        return message.reply({ embeds: [embed] });
      }

      // Check role hierarchy
      if (
        targetMember.roles.highest.position >=
        message.member.roles.highest.position
      ) {
        const embed = createWarningEmbed(
          'Không đủ quyền!',
          'Bạn không thể timeout người có vai trò cao hơn hoặc bằng bạn!'
        );
        return message.reply({ embeds: [embed] });
      }

      // Parse thời gian
      const durationStr = args[1];
      const duration = parseDuration(durationStr);

      if (!duration) {
        const embed = createWarningEmbed(
          'Thời gian không hợp lệ!',
          'Format: `12h12p2s` (12giờ 12phút 2giây), `30p` (30phút), `1h` (1giờ)',
          [
            {
              name: 'Ví dụ:',
              value:
                '`m.timeout @user 12h12p2s` - 12 giờ 12 phút 2 giây\n`m.timeout @user 30p` - 30 phút\n`m.timeout @user 1h` - 1 giờ',
              inline: false,
            },
          ]
        );
        return message.reply({ embeds: [embed] });
      }

      // Thời gian tối đa 28 ngày (Discord limit)
      const maxDuration = 28 * 24 * 60 * 60 * 1000; // 28 days
      if (duration > maxDuration) {
        const embed = createWarningEmbed(
          'Thời gian quá dài!',
          'Thời gian timeout không được vượt quá 28 ngày!'
        );
        return message.reply({ embeds: [embed] });
      }

      // Parse lý do (nếu có)
      const reason = args.slice(2).join(' ') || 'Không có lý do';

      // Timeout user
      await targetMember.timeout(duration, reason);

      // Tạo embed thông báo
      const embed = new EmbedBuilder()
        .setColor('#FFA500')
        .setTitle('THÀNH VIÊN BỊ TIMEOUT')
        .setThumbnail(targetUser.displayAvatarURL({ dynamic: true }))
        .addFields(
          {
            name: 'Thành viên',
            value: `<@${targetUser.id}>`,
            inline: true,
          },
          {
            name: 'Thời gian',
            value: formatDuration(duration),
            inline: true,
          },
          {
            name: 'Lý do',
            value: reason,
            inline: false,
          }
        )
        .setFooter({
          text: `Yêu cầu bởi ${message.author.username}`,
          iconURL: message.author.displayAvatarURL({ dynamic: true }),
        })
        .setTimestamp();

      await message.channel.send({ embeds: [embed] });

      await message.delete().catch(() => {});
    } catch (error) {
      // Handle specific errors
      if (error.code === 50013) {
        const permissionEmbed = createErrorEmbed(
          'Không đủ quyền!',
          'Bot không có quyền mute thành viên này.'
        );
        return message.reply({ embeds: [permissionEmbed] });
      }

      if (error.code === 50035) {
        const validationEmbed = createErrorEmbed(
          'Thời gian không hợp lệ!',
          'Vui lòng nhập thời gian hợp lệ (ví dụ: 1h, 30m, 2d).'
        );
        return message.reply({ embeds: [validationEmbed] });
      }

      console.error('❌ Lỗi lệnh timeout:', error);
      const errorEmbed = createErrorEmbed(
        'Có lỗi xảy ra!',
        'Vui lòng thử lại hoặc liên hệ Admin nếu lỗi vẫn tiếp tục.'
      );
      await message.reply({ embeds: [errorEmbed] });
    }
  },
};
