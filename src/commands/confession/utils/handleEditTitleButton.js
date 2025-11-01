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
      const errorEmbed = createErrorEmbed(MESSAGES.ERRORS.INVALID_ID);
      await interaction.reply({
        embeds: [errorEmbed],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    // Kiểm tra quyền Admin
    if (!hasAdministratorPermission(interaction.member)) {
      const errorEmbed = createErrorEmbed(
        MESSAGES.ERRORS.INSUFFICIENT_PERMISSION_EDIT_TITLE
      );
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
      const errorEmbed = createErrorEmbed(MESSAGES.ERRORS.NOT_FOUND);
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
      title: MESSAGES.MODAL_TITLES.EDIT_TITLE,
      components: [new ActionRowBuilder().addComponents(titleInput)],
    });

    // Show modal
    await interaction.showModal(modal);
  } catch (error) {
    console.error('❌ Lỗi handleEditTitleButton:', error);
    if (!interaction.replied && !interaction.deferred) {
      const errorEmbed = createErrorEmbed(
        MESSAGES.ERRORS.CANNOT_OPEN_EDIT_TITLE_FORM
      );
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
      const errorEmbed = createErrorEmbed(MESSAGES.ERRORS.INVALID_ID);
      await interaction.reply({
        embeds: [errorEmbed],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    // Kiểm tra quyền Admin
    if (!hasAdministratorPermission(interaction.member)) {
      const errorEmbed = createErrorEmbed(
        MESSAGES.ERRORS.INSUFFICIENT_PERMISSION_EDIT_TITLE
      );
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
      const errorEmbed = createErrorEmbed(MESSAGES.ERRORS.INVALID_TITLE);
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
      const errorEmbed = createErrorEmbed(MESSAGES.ERRORS.NOT_FOUND);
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
      title: MESSAGES.SUCCESS.TITLE_UPDATED.title,
      description: MESSAGES.SUCCESS.TITLE_UPDATED.description(confessionId),
    });

    await interaction.reply({
      embeds: [successEmbed],
      flags: MessageFlags.Ephemeral,
    });
  } catch (error) {
    console.error('❌ Lỗi handleEditTitleModal:', error);
    if (!interaction.replied && !interaction.deferred) {
      const errorEmbed = createErrorEmbed(MESSAGES.ERRORS.CANNOT_UPDATE_TITLE);
      await interaction
        .reply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral })
        .catch(() => {});
    }
  }
}
