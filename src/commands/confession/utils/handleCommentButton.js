import {
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  ActionRowBuilder,
  EmbedBuilder,
  MessageFlags,
} from 'discord.js';
import { createErrorEmbed } from '../../../utils/createEmbed.js';
import { EMBED_COLORS } from '../../constants/config.js';
import {
  BUTTON_PREFIXES,
  MODAL_PREFIXES,
  VALIDATION,
  CONFESSION_STATUS,
} from '../constants.js';
import {
  parseConfessionId,
  getConfessionById,
} from './confessionHelpers.js';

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
      await interaction.reply({
        content: '❌ ID confession không hợp lệ!',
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
      const errorEmbed = createErrorEmbed({
        title: 'Confession không tồn tại!',
        description: 'Confession này không tồn tại hoặc chưa được duyệt.',
      });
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
      const errorEmbed = createErrorEmbed({
        title: 'Thread không tồn tại!',
        description: 'Không tìm thấy thread của confession này.',
      });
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
      title: 'Bình luận ẩn danh',
      components: [new ActionRowBuilder().addComponents(commentInput)],
    });

    // Show modal
    await interaction.showModal(modal);
  } catch (error) {
    console.error('❌ Lỗi handleCommentButton:', error);
    if (!interaction.replied && !interaction.deferred) {
      const errorEmbed = createErrorEmbed({
        title: 'Có lỗi xảy ra!',
        description: 'Không thể mở form bình luận. Vui lòng thử lại.',
      });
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
      await interaction.reply({
        content: '❌ Bạn không phải người gửi form này!',
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    // Lấy nội dung comment
    const content = fields.getTextInputValue('cfs_comment_content').trim();

    // Validation
    if (!content || content.length === 0) {
      const errorEmbed = createErrorEmbed({
        title: 'Nội dung không hợp lệ!',
        description: 'Vui lòng nhập nội dung bình luận.',
      });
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
      const errorEmbed = createErrorEmbed({
        title: 'Confession không tồn tại!',
        description: 'Confession này không tồn tại hoặc chưa được duyệt.',
      });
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
      const errorEmbed = createErrorEmbed({
        title: 'Thread không tồn tại!',
        description: 'Không tìm thấy thread của confession này.',
      });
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
    await interaction.reply({
      content: '✅ Đã gửi bình luận ẩn danh!',
      flags: MessageFlags.Ephemeral,
    });
  } catch (error) {
    console.error('❌ Lỗi handleCommentModal:', error);
    if (!interaction.replied && !interaction.deferred) {
      const errorEmbed = createErrorEmbed({
        title: 'Có lỗi xảy ra!',
        description: 'Không thể gửi bình luận. Vui lòng thử lại.',
      });
      await interaction
        .reply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral })
        .catch(() => {});
    }
  }
}
