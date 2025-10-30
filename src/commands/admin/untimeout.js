import { EmbedBuilder } from 'discord.js';
import { isModerationManager } from '../../utils/checkPermissions.js';
import {
  createErrorEmbed,
  createWarningEmbed,
} from '../../utils/createEmbed.js';

export default {
  name: 'untimeout',
  aliases: ['uto, utout'],
  description: 'Gỡ mute (timeout) của một thành viên',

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
      if (args.length < 1) {
        const embed = createWarningEmbed(
          'Thiếu thông tin!',
          'Cách dùng: `m.untimeout @user [lý_do]`'
        );
        return message.reply({ embeds: [embed] });
      }

      // Parse user mention
      const targetUser = message.mentions.users.first();
      if (!targetUser) {
        const embed = createWarningEmbed(
          'Thiếu thông tin!',
          'Bạn cần tag người muốn gỡ timeout!'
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

      // Không cho phép untimeout bot
      if (targetUser.bot) {
        const embed = createWarningEmbed(
          'Không thể untimeout bot!',
          'Không thể untimeout bot!'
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
          'Bạn không thể untimeout người có vai trò cao hơn hoặc bằng bạn!'
        );
        return message.reply({ embeds: [embed] });
      }

      // Kiểm tra xem user có đang bị mute không
      if (!targetMember.isCommunicationDisabled()) {
        const embed = createWarningEmbed(
          'Thành viên không bị timeout!',
          'Thành viên này không đang bị timeout!'
        );
        return message.reply({ embeds: [embed] });
      }

      // Parse lý do (nếu có)
      const reason = args.slice(1).join(' ') || 'Không có lý do';

      // Untimeout user bằng cách set timeout về null
      await targetMember.timeout(null, reason);

      // Tạo embed thông báo
      const embed = new EmbedBuilder()
        .setColor('#00FF00')
        .setTitle('THÀNH VIÊN ĐÃ ĐƯỢC GỠ TIMEOUT')
        .setThumbnail(targetUser.displayAvatarURL({ dynamic: true }))
        .addFields(
          {
            name: 'Thành viên',
            value: `<@${targetUser.id}>`,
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
          'Bot không có quyền untimeout thành viên này.'
        );
        return message.reply({ embeds: [permissionEmbed] });
      }

      console.error('❌ Lỗi lệnh untimeout:', error);
      const errorEmbed = createErrorEmbed(
        'Có lỗi xảy ra!',
        'Vui lòng thử lại hoặc liên hệ Admin nếu lỗi vẫn tiếp tục.'
      );
      await message.reply({ embeds: [errorEmbed] });
    }
  },
};
