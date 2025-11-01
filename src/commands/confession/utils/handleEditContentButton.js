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
 * Handle button "Sửa nội dung" trong cfsinfo
 * @param {Object} interaction - Discord button interaction
 */
export async function handleEditContentButton(interaction) {
  try {
    const { customId, guild } = interaction;

    // Parse confessionId từ customId
    const confessionId = parseConfessionIdMultiple(customId, [
      BUTTON_PREFIXES.INFO_EDIT_CONTENT,
      BUTTON_PREFIXES.EDIT_CONTENT,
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
        description: 'Chỉ Admin mới có thể sửa nội dung confession.',
      });
      await interaction.reply({
        embeds: [errorEmbed],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    // Tìm confession trong DB
    const confession = await getConfessionById(
      guild.id,
      confessionId,
      [CONFESSION_STATUS.PENDING, CONFESSION_STATUS.APPROVED],
      false
    );

    if (!confession) {
      const errorEmbed = createErrorEmbed({
        title: 'Confession không tồn tại!',
        description: 'Confession này không tồn tại hoặc đã bị xóa.',
      });
      await interaction.reply({
        embeds: [errorEmbed],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    // === Modal theo cú pháp mới (không deprecated) ===
    const contentInput = new TextInputBuilder({
      customId: 'cfs_content',
      label: 'Nội dung confession',
      style: TextInputStyle.Paragraph,
      placeholder: `Nhập nội dung confession (tối đa ${VALIDATION.CONTENT_MAX_LENGTH} ký tự)...`,
      maxLength: VALIDATION.CONTENT_MAX_LENGTH,
      required: true,
      value: confession.content || '',
    });

    // Dùng modal customId chung cho cả 2 nguồn (approval channel và cfsinfo)
    const modal = new ModalBuilder({
      customId: `${MODAL_PREFIXES.EDIT_CONTENT}${confessionId}`,
      title: 'Sửa nội dung confession',
      components: [new ActionRowBuilder().addComponents(contentInput)],
    });

    // Show modal
    await interaction.showModal(modal);
  } catch (error) {
    console.error('❌ Lỗi handleEditContentButton:', error);
    if (!interaction.replied && !interaction.deferred) {
      const errorEmbed = createErrorEmbed({
        title: 'Có lỗi xảy ra!',
        description: 'Không thể mở form sửa nội dung. Vui lòng thử lại.',
      });
      await interaction
        .reply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral })
        .catch(() => {});
    }
  }
}

/**
 * Handle modal submission khi admin submit form sửa content
 * @param {Object} interaction - Discord modal submit interaction
 */
export async function handleEditContentModal(interaction) {
  try {
    const { customId, guild, fields, message } = interaction;

    // Parse confessionId từ customId: cfs_info_edit_content_modal_{confessionId}
    const confessionId = parseConfessionId(
      customId,
      MODAL_PREFIXES.EDIT_CONTENT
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
        description: 'Chỉ Admin mới có thể sửa nội dung confession.',
      });
      await interaction.reply({
        embeds: [errorEmbed],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    // Lấy content mới từ form
    const newContent = fields.getTextInputValue('cfs_content').trim();

    // Validation
    if (!newContent || newContent.length === 0) {
      const errorEmbed = createErrorEmbed({
        title: 'Nội dung không hợp lệ!',
        description: 'Vui lòng nhập nội dung confession.',
      });
      await interaction.reply({
        embeds: [errorEmbed],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    // Tìm confession trong DB
    const confession = await getConfessionById(
      guild.id,
      confessionId,
      [CONFESSION_STATUS.PENDING, CONFESSION_STATUS.APPROVED],
      false
    );

    if (!confession) {
      const errorEmbed = createErrorEmbed({
        title: 'Confession không tồn tại!',
        description: 'Confession này không tồn tại hoặc đã bị xóa.',
      });
      await interaction.reply({
        embeds: [errorEmbed],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    // Update content trong DB
    confession.content = newContent;
    await confession.save();

    // Update tất cả messages liên quan
    await updateApprovalChannelMessage(guild, confession);
    await updateCfsInfoMessage(message, confession);
    await updateThreadMessage(guild, confession);

    // Reply success
    const successEmbed = createSuccessEmbed({
      title: 'Đã cập nhật nội dung!',
      description: `Nội dung của Confession #${confessionId} đã được cập nhật thành công.`,
    });

    await interaction.reply({
      embeds: [successEmbed],
      flags: MessageFlags.Ephemeral,
    });
  } catch (error) {
    console.error('❌ Lỗi handleEditContentModal:', error);
    if (!interaction.replied && !interaction.deferred) {
      const errorEmbed = createErrorEmbed({
        title: 'Có lỗi xảy ra!',
        description: 'Không thể cập nhật nội dung. Vui lòng thử lại.',
      });
      await interaction
        .reply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral })
        .catch(() => {});
    }
  }
}
