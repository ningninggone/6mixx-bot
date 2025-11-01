import {
  MessageFlags,
  EmbedBuilder,
} from 'discord.js';
import {
  createErrorEmbed,
  createSuccessEmbed,
} from '../../../utils/createEmbed.js';
import { hasAdministratorPermission } from '../../../utils/checkPermissions.js';
import {
  BUTTON_PREFIXES,
  CONFESSION_STATUS,
} from '../constants.js';
import {
  parseConfessionId,
  getConfessionById,
} from './confessionHelpers.js';
import {
  createDeleteConfirmButtons,
} from './buttonFactories.js';
import {
  deleteConfessionThread,
  deleteApprovalMessage,
  deleteCfsInfoMessage,
} from './messageUpdaters.js';

/**
 * Handle button "Xóa" confession trong cfsinfo (hiện dialog xác nhận)
 * @param {Object} interaction - Discord button interaction
 */
export async function handleDeleteConfessionButton(interaction) {
  try {
    const { customId, guild } = interaction;

    // Parse confessionId từ customId: cfs_info_delete_{confessionId}
    const confessionId = parseConfessionId(
      customId,
      BUTTON_PREFIXES.DELETE
    );
    if (!confessionId) {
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
    const confession = await getConfessionById(guild.id, confessionId, null, false);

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

    // Hiện dialog xác nhận
    const confirmEmbed = new EmbedBuilder()
      .setColor('#FFD700') // Warning color
      .setTitle('⚠️ Xác nhận xóa confession')
      .setDescription(
        `Bạn có chắc chắn muốn xóa **Confession #${confessionId}**?\n\n` +
          `**Tiêu đề:** ${confession.title || 'Không có'}\n` +
          `**Trạng thái:** ${
            confession.status === CONFESSION_STATUS.APPROVED
              ? 'Đã duyệt'
              : 'Đang chờ duyệt'
          }\n\n` +
          `⚠️ Hành động này sẽ:\n` +
          `• Xóa confession khỏi database\n` +
          `• Xóa thread (bài đăng) trong Forum Channel (nếu đã được đăng)\n` +
          `• Xóa message trong approval channel\n` +
          `• Không thể hoàn tác!`
      );

    const confirmButtons = createDeleteConfirmButtons(confessionId);

    await interaction.reply({
      embeds: [confirmEmbed],
      components: [confirmButtons],
      flags: MessageFlags.Ephemeral,
    });
  } catch (error) {
    console.error('❌ Lỗi handleDeleteConfessionButton:', error);
    if (!interaction.replied && !interaction.deferred) {
      const errorEmbed = createErrorEmbed({
        title: 'Có lỗi xảy ra!',
        description: 'Không thể hiển thị dialog xác nhận. Vui lòng thử lại.',
      });
      await interaction
        .reply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral })
        .catch(() => {});
    }
  }
}

/**
 * Handle button "Đồng ý" xóa confession (thực hiện xóa)
 * @param {Object} interaction - Discord button interaction
 */
export async function handleDeleteConfirmButton(interaction) {
  try {
    const { customId, guild } = interaction;

    // Parse confessionId từ customId: cfs_info_delete_confirm_{confessionId}
    const confessionId = parseConfessionId(
      customId,
      BUTTON_PREFIXES.DELETE_CONFIRM
    );
    if (!confessionId) {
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
    const confession = await getConfessionById(guild.id, confessionId, null, false);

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

    // Update status thành 'deleted' trong DB
    confession.status = CONFESSION_STATUS.DELETED;
    await confession.save();

    // Xóa thread, approval message, và cfsinfo message
    await deleteConfessionThread(guild, confession.threadId);
    await deleteApprovalMessage(
      guild,
      confession.approvalChannelId,
      confession.approvalMessageId
    );

    // Update dialog xác nhận thành thông báo thành công
    const successEmbed = createSuccessEmbed({
      title: '✅ Đã xóa confession!',
      description: `Confession #${confessionId} đã được xóa thành công.\n\nĐã xóa thread (bài đăng) và approval message (nếu có).`,
    });

    await interaction.update({
      embeds: [successEmbed],
      components: [],
    });

    // Xóa message gốc trong cfsinfo sau 2 giây
    const channel = interaction.channel;
    if (channel) {
      setTimeout(async () => {
        await deleteCfsInfoMessage(channel, confessionId).catch(() => {});
      }, 2000);
    }
  } catch (error) {
    console.error('❌ Lỗi handleDeleteConfirmButton:', error);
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

/**
 * Handle button "Hủy" xóa confession
 * @param {Object} interaction - Discord button interaction
 */
export async function handleDeleteCancelButton(interaction) {
  try {
    const { customId } = interaction;

    // Parse confessionId từ customId: cfs_info_delete_cancel_{confessionId}
    const confessionId = parseConfessionId(
      customId,
      BUTTON_PREFIXES.DELETE_CANCEL
    );
    if (!confessionId) {
      await interaction.reply({
        content: '❌ ID confession không hợp lệ!',
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    // Update dialog để hiện thông báo đã hủy
    const cancelEmbed = new EmbedBuilder()
      .setColor('#00D9FF') // Info color
      .setTitle('❌ Đã hủy')
      .setDescription(`Đã hủy yêu cầu xóa Confession #${confessionId}.`);

    await interaction.update({
      embeds: [cancelEmbed],
      components: [],
    });
  } catch (error) {
    console.error('❌ Lỗi handleDeleteCancelButton:', error);
    if (!interaction.replied && !interaction.deferred) {
      const errorEmbed = createErrorEmbed({
        title: 'Có lỗi xảy ra!',
        description: 'Không thể hủy yêu cầu. Vui lòng thử lại.',
      });
      await interaction
        .reply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral })
        .catch(() => {});
    }
  }
}
