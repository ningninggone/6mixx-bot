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
} from '../../../config/confession.js';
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
import { MESSAGES } from '../../../messages/confession.js';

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
      const errorEmbed = createErrorEmbed(MESSAGES.ERRORS.INVALID_ID);
      await interaction.reply({
        embeds: [errorEmbed],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    // Kiểm tra quyền Admin
    if (!hasAdministratorPermission(interaction.member)) {
      const errorEmbed = createErrorEmbed(MESSAGES.ERRORS.INSUFFICIENT_PERMISSION_EDIT_CONTENT);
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
      const errorEmbed = createErrorEmbed(MESSAGES.ERRORS.NOT_FOUND_DELETED);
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
      title: MESSAGES.MODAL_TITLES.EDIT_CONTENT,
      components: [new ActionRowBuilder().addComponents(contentInput)],
    });

    // Show modal
    await interaction.showModal(modal);
    } catch (error) {
      console.error('❌ Lỗi handleEditContentButton:', error);
      if (!interaction.replied && !interaction.deferred) {
        const errorEmbed = createErrorEmbed(MESSAGES.ERRORS.CANNOT_OPEN_EDIT_CONTENT_FORM);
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
      const errorEmbed = createErrorEmbed(MESSAGES.ERRORS.INVALID_ID);
      await interaction.reply({
        embeds: [errorEmbed],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    // Kiểm tra quyền Admin
    if (!hasAdministratorPermission(interaction.member)) {
      const errorEmbed = createErrorEmbed(MESSAGES.ERRORS.INSUFFICIENT_PERMISSION_EDIT_CONTENT);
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
      const errorEmbed = createErrorEmbed(MESSAGES.ERRORS.INVALID_CONTENT);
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
      const errorEmbed = createErrorEmbed(MESSAGES.ERRORS.NOT_FOUND_DELETED);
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
      title: MESSAGES.SUCCESS.CONTENT_UPDATED.title,
      description: MESSAGES.SUCCESS.CONTENT_UPDATED.description(confessionId),
    });

    await interaction.reply({
      embeds: [successEmbed],
      flags: MessageFlags.Ephemeral,
    });
    } catch (error) {
      console.error('❌ Lỗi handleEditContentModal:', error);
      if (!interaction.replied && !interaction.deferred) {
        const errorEmbed = createErrorEmbed(MESSAGES.ERRORS.CANNOT_UPDATE_CONTENT);
      await interaction
        .reply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral })
        .catch(() => {});
    }
  }
}
