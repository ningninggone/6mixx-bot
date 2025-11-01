import {
  MessageFlags,
} from 'discord.js';
import {
  createErrorEmbed,
  createSuccessEmbed,
  createWarningEmbed,
  createInfoEmbed,
} from '../../../utils/createEmbed.js';
import { hasAdministratorPermission } from '../../../utils/checkPermissions.js';
import {
  BUTTON_PREFIXES,
  CONFESSION_STATUS,
} from '../../../config/confession.js';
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
import { MESSAGES } from '../../../messages/confession.js';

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
      const errorEmbed = createErrorEmbed(MESSAGES.ERRORS.INVALID_ID);
      await interaction.reply({
        embeds: [errorEmbed],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    // Kiểm tra quyền Admin
    if (!hasAdministratorPermission(interaction.member)) {
      const errorEmbed = createErrorEmbed(MESSAGES.ERRORS.INSUFFICIENT_PERMISSION_DELETE);
      await interaction.reply({
        embeds: [errorEmbed],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    // Tìm confession trong DB
    const confession = await getConfessionById(guild.id, confessionId, null, false);

    if (!confession) {
      const errorEmbed = createErrorEmbed(MESSAGES.ERRORS.NOT_FOUND);
      await interaction.reply({
        embeds: [errorEmbed],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    // Hiện dialog xác nhận
    const statusText = confession.status === CONFESSION_STATUS.APPROVED ? 'Đã duyệt' : 'Đang chờ duyệt';
    const confirmEmbed = createWarningEmbed({
      title: MESSAGES.WARNINGS.DELETE_CONFIRM.title,
      description: MESSAGES.WARNINGS.DELETE_CONFIRM.description(
        confessionId,
        confession.title || 'Không có',
        statusText
      ),
    });

    const confirmButtons = createDeleteConfirmButtons(confessionId);

    await interaction.reply({
      embeds: [confirmEmbed],
      components: [confirmButtons],
      flags: MessageFlags.Ephemeral,
    });
    } catch (error) {
      console.error('❌ Lỗi handleDeleteConfessionButton:', error);
      if (!interaction.replied && !interaction.deferred) {
        const errorEmbed = createErrorEmbed(MESSAGES.ERRORS.CANNOT_SHOW_DELETE_DIALOG);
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
      const errorEmbed = createErrorEmbed(MESSAGES.ERRORS.INVALID_ID);
      await interaction.reply({
        embeds: [errorEmbed],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    // Kiểm tra quyền Admin
    if (!hasAdministratorPermission(interaction.member)) {
      const errorEmbed = createErrorEmbed(MESSAGES.ERRORS.INSUFFICIENT_PERMISSION_DELETE);
      await interaction.reply({
        embeds: [errorEmbed],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    // Tìm confession trong DB
    const confession = await getConfessionById(guild.id, confessionId, null, false);

    if (!confession) {
      const errorEmbed = createErrorEmbed(MESSAGES.ERRORS.NOT_FOUND);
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
      title: MESSAGES.SUCCESS.DELETED.title,
      description: MESSAGES.SUCCESS.DELETED.description(confessionId),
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
        const errorEmbed = createErrorEmbed(MESSAGES.ERRORS.CANNOT_DELETE);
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
      const errorEmbed = createErrorEmbed(MESSAGES.ERRORS.INVALID_ID);
      await interaction.reply({
        embeds: [errorEmbed],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    // Update dialog để hiện thông báo đã hủy
    const cancelEmbed = createInfoEmbed({
      title: MESSAGES.INFO.DELETE_CANCELED.title,
      description: MESSAGES.INFO.DELETE_CANCELED.description(confessionId),
    });

    await interaction.update({
      embeds: [cancelEmbed],
      components: [],
    });
    } catch (error) {
      console.error('❌ Lỗi handleDeleteCancelButton:', error);
      if (!interaction.replied && !interaction.deferred) {
        const errorEmbed = createErrorEmbed(MESSAGES.ERRORS.CANNOT_CANCEL_DELETE);
      await interaction
        .reply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral })
        .catch(() => {});
    }
  }
}
