import { ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import { hasAdministratorPermission } from '../../utils/checkPermissions.js';
import {
  createErrorEmbed,
  createWarningEmbed,
} from '../../utils/createEmbed.js';
import { Confession } from '../../database/models/Confession.js';
import { createConfessionEmbed } from './utils/createConfessionEmbed.js';

export default {
  name: 'cfsinfo',
  aliases: ['cfs'],
  description: 'Xem chi tiết confession và quản lý',

  async execute(message, args) {
    try {
      // Kiểm tra quyền Admin
      if (!hasAdministratorPermission(message.member)) {
        const embed = createErrorEmbed({
          title: 'Không đủ quyền!',
          description: 'Chỉ Admin mới có thể xem chi tiết confession.',
        });
        return message.reply({ embeds: [embed] });
      }

      // Validation: Kiểm tra arguments
      if (args.length < 1) {
        const embed = createWarningEmbed({
          title: 'Thiếu thông tin!',
          description: 'Cách dùng: `.cfsinfo <confession_id>`',
          fields: [
            {
              name: 'Ví dụ',
              value: '`.cfsinfo 1`',
              inline: true,
            },
          ],
        });
        return message.reply({ embeds: [embed] });
      }

      const confessionId = parseInt(args[0], 10);
      if (isNaN(confessionId) || confessionId < 1) {
        const embed = createWarningEmbed({
          title: 'ID không hợp lệ!',
          description: 'Confession ID phải là số nguyên dương.',
          fields: [
            {
              name: 'Ví dụ',
              value: '`.cfsinfo 1`',
              inline: true,
            },
          ],
        });
        return message.reply({ embeds: [embed] });
      }

      // Query confession từ DB
      const confession = await Confession.findOne({
        guildId: message.guild.id,
        confessionId,
      });

      if (!confession) {
        const embed = createErrorEmbed({
          title: 'Confession không tồn tại!',
          description: `Không tìm thấy Confession #${confessionId} trong server này.`,
        });
        return message.reply({ embeds: [embed] });
      }

      // Tạo embed với thông tin confession
      const embed = createConfessionEmbed(confession, true);

      // Tạo buttons động theo status
      const buttonsRow = new ActionRowBuilder();

      if (confession.status === 'pending') {
        // Pending: [Duyệt, Không duyệt, Sửa tiêu đề, Sửa nội dung, Xóa]
        buttonsRow.addComponents(
          new ButtonBuilder({
            customId: `cfs_info_approve_${confessionId}`,
            label: '✅ Duyệt',
            style: ButtonStyle.Success,
          }),
          new ButtonBuilder({
            customId: `cfs_info_reject_${confessionId}`,
            label: '❌ Không duyệt',
            style: ButtonStyle.Danger,
          }),
          new ButtonBuilder({
            customId: `cfs_info_edit_title_${confessionId}`,
            label: '✏️ Sửa tiêu đề',
            style: ButtonStyle.Secondary,
          }),
          new ButtonBuilder({
            customId: `cfs_info_edit_content_${confessionId}`,
            label: '📝 Sửa nội dung',
            style: ButtonStyle.Secondary,
          }),
          new ButtonBuilder({
            customId: `cfs_info_delete_${confessionId}`,
            label: '🗑️ Xóa',
            style: ButtonStyle.Danger,
          })
        );
      } else if (confession.status === 'approved') {
        // Approved: [Sửa tiêu đề, Sửa nội dung, Xóa]
        buttonsRow.addComponents(
          new ButtonBuilder({
            customId: `cfs_info_edit_title_${confessionId}`,
            label: '✏️ Sửa tiêu đề',
            style: ButtonStyle.Secondary,
          }),
          new ButtonBuilder({
            customId: `cfs_info_edit_content_${confessionId}`,
            label: '📝 Sửa nội dung',
            style: ButtonStyle.Secondary,
          }),
          new ButtonBuilder({
            customId: `cfs_info_delete_${confessionId}`,
            label: '🗑️ Xóa',
            style: ButtonStyle.Danger,
          })
        );
      }
      // Nếu status là 'rejected' hoặc 'deleted', không hiển thị buttons

      // Gửi reply với embed và buttons
      await message.reply({
        embeds: [embed],
        components: buttonsRow.components.length > 0 ? [buttonsRow] : [],
      });
    } catch (error) {
      console.error('❌ Lỗi lệnh cfsinfo:', error);
      const embed = createErrorEmbed({
        title: 'Có lỗi xảy ra!',
        description: 'Không thể xem thông tin confession. Vui lòng thử lại.',
      });
      await message.reply({ embeds: [embed] });
    }
  },
};
