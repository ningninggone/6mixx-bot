import { MessageFlags } from 'discord.js';
import { Confession } from '../../../database/models/Confession.js';
import { createConfessionEmbed } from './createConfessionEmbed.js';
import {
  createErrorEmbed,
  createSuccessEmbed,
} from '../../../utils/createEmbed.js';
import { hasAdministratorPermission } from '../../../utils/checkPermissions.js';

/**
 * Handle button "Xóa" confession trong cfsinfo
 * @param {Object} interaction - Discord button interaction
 */
export async function handleDeleteConfessionButton(interaction) {
  try {
    const { customId, guild, message } = interaction;

    // Parse confessionId từ customId: cfs_info_delete_{confessionId}
    const parts = customId.split('_');
    if (parts.length < 4) return;

    const confessionId = parseInt(parts[3], 10);
    if (isNaN(confessionId)) {
      await interaction.reply({
        content: '❌ ID confession không hợp lệ!',
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    // Kiểm tra quyền Admin
    if (!hasAdministratorPermission(interaction.member)) {
      const errorEmbed = createErrorEmbed({
        title: 'Không đủ quyền!',
        description: 'Chỉ Admin mới có thể xóa confession.',
      });
      await interaction.reply({
        embeds: [errorEmbed],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    // Tìm confession trong DB
    const confession = await Confession.findOne({
      confessionId,
      guildId: guild.id,
    });

    if (!confession) {
      const errorEmbed = createErrorEmbed({
        title: 'Confession không tồn tại!',
        description: 'Confession này không tồn tại.',
      });
      await interaction.reply({
        embeds: [errorEmbed],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    // Update status thành 'deleted'
    confession.status = 'deleted';
    await confession.save();

    // Tạo embed mới với status đã update
    const updatedEmbed = createConfessionEmbed(confession, true);

    // Xóa tất cả buttons (set components = [])
    await message.edit({
      embeds: [updatedEmbed],
      components: [],
    });

    // Reply success
    const successEmbed = createSuccessEmbed({
      title: 'Đã xóa confession!',
      description: `Confession #${confessionId} đã được xóa thành công.`,
    });

    await interaction.reply({
      embeds: [successEmbed],
      flags: MessageFlags.Ephemeral,
    });
  } catch (error) {
    console.error('❌ Lỗi handleDeleteConfessionButton:', error);
    if (!interaction.replied && !interaction.deferred) {
      const errorEmbed = createErrorEmbed({
        title: 'Có lỗi xảy ra!',
        description: 'Không thể xóa confession. Vui lòng thử lại.',
      });
      await interaction
        .reply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral })
        .catch(() => {});
    }
  }
}

