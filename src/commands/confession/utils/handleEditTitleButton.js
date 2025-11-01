import {
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  ActionRowBuilder,
  MessageFlags,
} from 'discord.js';
import {
  createErrorEmbed,
  createSuccessEmbed,
} from '../../../utils/createEmbed.js';
import { hasAdministratorPermission } from '../../../utils/checkPermissions.js';
import {
  BUTTON_PREFIXES,
  MODAL_PREFIXES,
  VALIDATION,
  CONFESSION_STATUS,
} from '../constants.js';
import {
  parseConfessionIdMultiple,
  parseConfessionId,
  getConfessionById,
} from './confessionHelpers.js';
import {
  updateApprovalChannelMessage,
  updateCfsInfoMessage,
  updateThreadMessage,
} from './messageUpdaters.js';

/**
 * Handle button "Sửa tiêu đề" trong approval channel
 * @param {Object} interaction - Discord button interaction
 */
export async function handleEditTitleButton(interaction) {
  try {
    const { customId, guild } = interaction;

    // Parse confessionId từ customId
    const confessionId = parseConfessionIdMultiple(customId, [
      BUTTON_PREFIXES.INFO_EDIT_TITLE,
      BUTTON_PREFIXES.EDIT_TITLE,
    ]);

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
        description: 'Chỉ Admin mới có thể sửa tiêu đề confession.',
      });
      await interaction.reply({
        embeds: [errorEmbed],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    // Tìm confession trong DB (cho phép edit cả pending và approved)
    const confession = await getConfessionById(
      guild.id,
      confessionId,
      [CONFESSION_STATUS.PENDING, CONFESSION_STATUS.APPROVED],
      false
    );

    if (!confession) {
      const errorEmbed = createErrorEmbed({
        title: 'Confession không tồn tại!',
        description: 'Confession này không tồn tại hoặc đã được xử lý.',
      });
      await interaction.reply({
        embeds: [errorEmbed],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    // === Modal theo cú pháp mới (không deprecated) ===
    const titleInput = new TextInputBuilder({
      customId: 'cfs_title',
      label: 'Tiêu đề confession',
      style: TextInputStyle.Short,
      placeholder: 'Nhập tiêu đề (khoảng 15 từ)...',
      maxLength: VALIDATION.TITLE_MAX_LENGTH,
      required: true,
      value: confession.title || '',
    });

    const modal = new ModalBuilder({
      customId: `${MODAL_PREFIXES.EDIT_TITLE}${confessionId}`,
      title: 'Sửa tiêu đề confession',
      components: [new ActionRowBuilder().addComponents(titleInput)],
    });

    // Show modal
    await interaction.showModal(modal);
  } catch (error) {
    console.error('❌ Lỗi handleEditTitleButton:', error);
    if (!interaction.replied && !interaction.deferred) {
      const errorEmbed = createErrorEmbed({
        title: 'Có lỗi xảy ra!',
        description: 'Không thể mở form sửa tiêu đề. Vui lòng thử lại.',
      });
      await interaction
        .reply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral })
        .catch(() => {});
    }
  }
}

/**
 * Handle modal submission khi admin submit form sửa title
 * @param {Object} interaction - Discord modal submit interaction
 */
export async function handleEditTitleModal(interaction) {
  try {
    const { customId, guild, fields, message } = interaction;

    // Parse confessionId từ customId: cfs_edit_title_modal_{confessionId}
    const confessionId = parseConfessionId(customId, MODAL_PREFIXES.EDIT_TITLE);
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
        description: 'Chỉ Admin mới có thể sửa tiêu đề confession.',
      });
      await interaction.reply({
        embeds: [errorEmbed],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    // Lấy title mới từ form
    const newTitle = fields.getTextInputValue('cfs_title').trim();

    // Validation
    if (!newTitle || newTitle.length === 0) {
      const errorEmbed = createErrorEmbed({
        title: 'Tiêu đề không hợp lệ!',
        description: 'Vui lòng nhập tiêu đề confession.',
      });
      await interaction.reply({
        embeds: [errorEmbed],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    // Tìm confession trong DB (cho phép edit cả pending và approved)
    const confession = await getConfessionById(
      guild.id,
      confessionId,
      [CONFESSION_STATUS.PENDING, CONFESSION_STATUS.APPROVED],
      false
    );

    if (!confession) {
      const errorEmbed = createErrorEmbed({
        title: 'Confession không tồn tại!',
        description: 'Confession này không tồn tại hoặc đã được xử lý.',
      });
      await interaction.reply({
        embeds: [errorEmbed],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    // Update title trong DB
    confession.title = newTitle;
    await confession.save();

    // Update tất cả messages liên quan
    await updateApprovalChannelMessage(guild, confession);
    await updateCfsInfoMessage(message, confession);
    await updateThreadMessage(guild, confession);

    // Reply success
    const successEmbed = createSuccessEmbed({
      title: 'Đã cập nhật tiêu đề!',
      description: `Tiêu đề của Confession #${confessionId} đã được cập nhật thành công.`,
    });

    await interaction.reply({
      embeds: [successEmbed],
      flags: MessageFlags.Ephemeral,
    });
  } catch (error) {
    console.error('❌ Lỗi handleEditTitleModal:', error);
    if (!interaction.replied && !interaction.deferred) {
      const errorEmbed = createErrorEmbed({
        title: 'Có lỗi xảy ra!',
        description: 'Không thể cập nhật tiêu đề. Vui lòng thử lại.',
      });
      await interaction
        .reply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral })
        .catch(() => {});
    }
  }
}
