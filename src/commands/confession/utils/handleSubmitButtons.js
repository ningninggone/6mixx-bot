import {
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  ActionRowBuilder,
  MessageFlags,
} from 'discord.js';
import { Confession } from '../../../database/models/Confession.js';
import { getConfessionConfig } from './getConfessionConfig.js';
import { getNextConfessionId } from './getNextConfessionId.js';
import { createConfessionEmbed } from './createConfessionEmbed.js';
import { getContentTitle } from './getContentSummary.js';
import {
  createErrorEmbed,
  createSuccessEmbed,
} from '../../../utils/createEmbed.js';
import {
  MODAL_PREFIXES,
  BUTTON_PREFIXES,
  VALIDATION,
  CONFESSION_STATUS,
} from '../../../config/confession.js';
import { createApprovalButtons } from './buttonFactories.js';
import { MESSAGES } from '../../../messages/confession.js';

/**
 * Handle submit confession buttons (named/anonymous)
 * @param {Object} interaction - Discord button interaction
 */
export async function handleSubmitButtons(interaction) {
  try {
    const { customId, user } = interaction;

    // Kiểm tra customId
    if (!customId.startsWith(BUTTON_PREFIXES.SUBMIT)) {
      return;
    }

    // Xác định có phải anonymous không
    const isAnonymous = customId === `${BUTTON_PREFIXES.SUBMIT}anonymous`;

    // Tạo modal form
    const contentInput = new TextInputBuilder({
      customId: 'cfs_content',
      label: 'Nội dung confession',
      style: TextInputStyle.Paragraph,
      placeholder: `Nhập nội dung confession của bạn (tối đa ${VALIDATION.CONTENT_MAX_LENGTH} ký tự)...`,
      maxLength: VALIDATION.CONTENT_MAX_LENGTH,
      required: true,
    });

    const modal = new ModalBuilder({
      customId: `${
        isAnonymous
          ? MODAL_PREFIXES.SUBMIT_ANONYMOUS
          : MODAL_PREFIXES.SUBMIT_NAMED
      }${user.id}`,
      title: MESSAGES.MODAL_TITLES.SUBMIT,
      components: [new ActionRowBuilder().addComponents(contentInput)],
    });

    // Show modal
    await interaction.showModal(modal);
  } catch (error) {
    console.error('❌ Lỗi handleSubmitButtons:', error);
    if (!interaction.replied && !interaction.deferred) {
      const errorEmbed = createErrorEmbed(
        MESSAGES.ERRORS.CANNOT_OPEN_SUBMIT_FORM
      );
      await interaction
        .reply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral })
        .catch(() => {});
    }
  }
}

/**
 * Handle modal submission khi user submit confession form
 * @param {Object} interaction - Discord modal submit interaction
 */
export async function handleConfessionModal(interaction) {
  try {
    const { customId, user, fields } = interaction;
    const guild = interaction.guild;

    // Parse customId: cfs_modal_{named|anonymous}_{userId}
    let isAnonymous = false;
    let userId = '';

    if (customId.startsWith(MODAL_PREFIXES.SUBMIT_ANONYMOUS)) {
      isAnonymous = true;
      userId = customId.slice(MODAL_PREFIXES.SUBMIT_ANONYMOUS.length);
    } else if (customId.startsWith(MODAL_PREFIXES.SUBMIT_NAMED)) {
      userId = customId.slice(MODAL_PREFIXES.SUBMIT_NAMED.length);
    } else {
      return;
    }

    // Kiểm tra user ID khớp
    if (user.id !== userId) {
      const errorEmbed = createErrorEmbed(MESSAGES.ERRORS.NOT_AUTHORIZED_USER);
      await interaction.reply({
        embeds: [errorEmbed],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    // Lấy nội dung từ form
    const content = fields.getTextInputValue('cfs_content').trim();

    // Validation: Kiểm tra content không rỗng
    if (!content || content.length === 0) {
      const errorEmbed = createErrorEmbed(MESSAGES.ERRORS.INVALID_CONTENT);
      await interaction.reply({
        embeds: [errorEmbed],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    // Defer reply ngay để tránh interaction expire (vì generate summary có thể mất thời gian)
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    // Lấy confession config
    const config = await getConfessionConfig(guild.id);
    if (!config || !config.approvalChannelId) {
      const errorEmbed = createErrorEmbed(MESSAGES.ERRORS.NOT_SETUP);
      await interaction.editReply({ embeds: [errorEmbed] });
      return;
    }

    // Lấy approval channel
    const approvalChannel = await guild.channels
      .fetch(config.approvalChannelId)
      .catch(() => null);
    if (!approvalChannel) {
      const errorEmbed = createErrorEmbed(
        MESSAGES.ERRORS.NOT_FOUND_APPROVAL_CHANNEL
      );
      await interaction.editReply({ embeds: [errorEmbed] });
      return;
    }

    // Lấy confessionId tiếp theo
    const confessionId = await getNextConfessionId(guild.id);

    // Lấy author name
    const authorName = user.displayName || user.username;

    // Generate title trước khi lưu (dùng Gemini AI hoặc fallback)
    const title = await getContentTitle(content);

    // Tạo confession trong DB
    const confession = new Confession({
      confessionId,
      guildId: guild.id,
      authorId: user.id,
      authorName,
      isAnonymous,
      content,
      title,
      status: CONFESSION_STATUS.PENDING,
      approvalChannelId: config.approvalChannelId,
    });
    await confession.save();

    // Tạo embed cho approval channel
    const approvalEmbed = createConfessionEmbed(confession);

    // Tạo buttons duyệt/từ chối/sửa tiêu đề/sửa nội dung
    const buttonsRow = createApprovalButtons(confessionId);

    // Gửi vào approval channel
    const approvalMessage = await approvalChannel.send({
      embeds: [approvalEmbed],
      components: [buttonsRow],
    });

    // Update confession với approvalMessageId
    confession.approvalMessageId = approvalMessage.id;
    await confession.save();

    // Reply success cho user (update deferred reply)
    const successEmbed = createSuccessEmbed(MESSAGES.SUCCESS.SUBMITTED);

    await interaction.editReply({ embeds: [successEmbed] });
  } catch (error) {
    console.error('❌ Lỗi handleConfessionModal:', error);
    if (interaction.deferred) {
      // Nếu đã deferred, dùng editReply
      const errorEmbed = createErrorEmbed(MESSAGES.ERRORS.CANNOT_SUBMIT);
      await interaction.editReply({ embeds: [errorEmbed] }).catch(() => {});
    } else if (!interaction.replied) {
      // Nếu chưa reply và chưa deferred, dùng reply
      const errorEmbed = createErrorEmbed(MESSAGES.ERRORS.CANNOT_SUBMIT);
      await interaction
        .reply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral })
        .catch(() => {});
    }
  }
}
