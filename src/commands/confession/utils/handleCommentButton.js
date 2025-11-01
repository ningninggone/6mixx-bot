import {
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  ActionRowBuilder,
  EmbedBuilder,
  MessageFlags,
} from 'discord.js';
import {
  createErrorEmbed,
  createSuccessEmbed,
} from '../../../utils/createEmbed.js';
import { EMBED_COLORS } from '../../../config/embeds.js';
import {
  BUTTON_PREFIXES,
  MODAL_PREFIXES,
  VALIDATION,
  CONFESSION_STATUS,
} from '../../../config/confession.js';
import {
  parseConfessionId,
  getConfessionById,
} from './confessionHelpers.js';
import { MESSAGES } from '../../../messages/confession.js';

/**
 * Handle bình luận ẩn danh button
 * @param {Object} interaction - Discord button interaction
 */
export async function handleCommentButton(interaction) {
  try {
    const { customId, user, guild } = interaction;

    // Parse confessionId từ customId: cfs_comment_anonymous_{confessionId}
    const confessionId = parseConfessionId(
      customId,
      BUTTON_PREFIXES.COMMENT
    );
    if (!confessionId) {
      const errorEmbed = createErrorEmbed(MESSAGES.ERRORS.INVALID_ID);
      await interaction.reply({
        embeds: [errorEmbed],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    // Tìm confession để lấy threadId và authorId
    const confession = await getConfessionById(
      guild.id,
      confessionId,
      CONFESSION_STATUS.APPROVED,
      false
    );

    if (!confession || !confession.threadId) {
      const errorEmbed = createErrorEmbed(MESSAGES.ERRORS.NOT_FOUND_COMMENT);
      await interaction.reply({
        embeds: [errorEmbed],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    // Lấy thread
    const thread = await guild.channels
      .fetch(confession.threadId)
      .catch(() => null);
    if (!thread) {
      const errorEmbed = createErrorEmbed(MESSAGES.ERRORS.NOT_FOUND_THREAD);
      await interaction.reply({
        embeds: [errorEmbed],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    // Tạo modal form
    const commentInput = new TextInputBuilder({
      customId: 'cfs_comment_content',
      label: 'Nội dung bình luận',
      style: TextInputStyle.Paragraph,
      placeholder: `Nhập bình luận của bạn (tối đa ${VALIDATION.COMMENT_MAX_LENGTH} ký tự)...`,
      maxLength: VALIDATION.COMMENT_MAX_LENGTH,
      required: true,
    });

    const modal = new ModalBuilder({
      customId: `${MODAL_PREFIXES.COMMENT}${confessionId}_${user.id}`,
      title: MESSAGES.MODAL_TITLES.COMMENT,
      components: [new ActionRowBuilder().addComponents(commentInput)],
    });

    // Show modal
    await interaction.showModal(modal);
    } catch (error) {
      console.error('❌ Lỗi handleCommentButton:', error);
      if (!interaction.replied && !interaction.deferred) {
        const errorEmbed = createErrorEmbed(MESSAGES.ERRORS.CANNOT_OPEN_COMMENT_FORM);
      await interaction
        .reply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral })
        .catch(() => {});
    }
  }
}

/**
 * Handle modal submission khi user submit comment
 * @param {Object} interaction - Discord modal submit interaction
 */
export async function handleCommentModal(interaction) {
  try {
    const { customId, user, guild, fields } = interaction;

    // Parse customId: cfs_comment_modal_{confessionId}_{userId}
    const parts = customId.split('_');
    if (parts.length < 5) return;

    const confessionId = parseInt(parts[3], 10);
    const userId = parts[4];

    // Kiểm tra user ID khớp
    if (user.id !== userId) {
      const errorEmbed = createErrorEmbed(MESSAGES.ERRORS.NOT_AUTHORIZED_COMMENT);
      await interaction.reply({
        embeds: [errorEmbed],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    // Lấy nội dung comment
    const content = fields.getTextInputValue('cfs_comment_content').trim();

    // Validation
    if (!content || content.length === 0) {
      const errorEmbed = createErrorEmbed(MESSAGES.ERRORS.INVALID_COMMENT_CONTENT);
      await interaction.reply({
        embeds: [errorEmbed],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    // Tìm confession
    const confession = await getConfessionById(
      guild.id,
      confessionId,
      CONFESSION_STATUS.APPROVED,
      false
    );

    if (!confession || !confession.threadId) {
      const errorEmbed = createErrorEmbed(MESSAGES.ERRORS.NOT_FOUND_COMMENT);
      await interaction.reply({
        embeds: [errorEmbed],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    // Lấy thread
    const thread = await guild.channels
      .fetch(confession.threadId)
      .catch(() => null);
    if (!thread) {
      const errorEmbed = createErrorEmbed(MESSAGES.ERRORS.NOT_FOUND_THREAD);
      await interaction.reply({
        embeds: [errorEmbed],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    // Xác định có phải tác giả không
    const isAuthor = user.id === confession.authorId;

    // Tạo embed cho comment
    const commentEmbed = new EmbedBuilder()
      .setColor(EMBED_COLORS.INFO)
      .setDescription(content)
      .setFooter({
        text: isAuthor ? 'Bình luận bởi tác giả' : 'Bình luận ẩn danh',
      })
      .setTimestamp();

    // Gửi comment vào thread
    await thread.send({ embeds: [commentEmbed] });

    // Reply success
    const successEmbed = createSuccessEmbed(MESSAGES.SUCCESS.COMMENT_SENT);
    await interaction.reply({
      embeds: [successEmbed],
      flags: MessageFlags.Ephemeral,
    });
    } catch (error) {
      console.error('❌ Lỗi handleCommentModal:', error);
      if (!interaction.replied && !interaction.deferred) {
        const errorEmbed = createErrorEmbed(MESSAGES.ERRORS.CANNOT_COMMENT);
      await interaction
        .reply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral })
        .catch(() => {});
    }
  }
}
