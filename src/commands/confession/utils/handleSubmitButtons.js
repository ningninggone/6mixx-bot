import {
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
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

/**
 * Handle submit confession buttons (named/anonymous)
 * @param {Object} interaction - Discord button interaction
 */
export async function handleSubmitButtons(interaction) {
  try {
    const { customId, user } = interaction;

    // Kiểm tra customId
    if (!customId.startsWith('cfs_submit_')) {
      return;
    }

    // Xác định có phải anonymous không
    const isAnonymous = customId === 'cfs_submit_anonymous';

    // Tạo modal form
    const modal = new ModalBuilder()
      .setCustomId(
        `cfs_modal_${isAnonymous ? 'anonymous' : 'named'}_${user.id}`
      )
      .setTitle('Gửi Confession');

    // Text input cho nội dung confession
    const contentInput = new TextInputBuilder()
      .setCustomId('cfs_content')
      .setLabel('Nội dung confession')
      .setStyle(TextInputStyle.Paragraph)
      .setPlaceholder('Nhập nội dung confession của bạn (tối đa 4000 ký tự)...')
      .setMaxLength(4000)
      .setRequired(true);

    const contentRow = new ActionRowBuilder().addComponents(contentInput);
    modal.addComponents(contentRow);

    // Show modal
    await interaction.showModal(modal);
  } catch (error) {
    console.error('❌ Lỗi handleSubmitButtons:', error);
    if (!interaction.replied && !interaction.deferred) {
      const errorEmbed = createErrorEmbed({
        title: 'Có lỗi xảy ra!',
        description: 'Không thể mở form gửi confession. Vui lòng thử lại.',
      });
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
    const parts = customId.split('_');
    if (parts.length < 4) return;

    const isAnonymous = parts[2] === 'anonymous';
    const userId = parts[3];

    // Kiểm tra user ID khớp
    if (user.id !== userId) {
      await interaction.reply({
        content: '❌ Bạn không phải người gửi form này!',
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    // Lấy nội dung từ form
    const content = fields.getTextInputValue('cfs_content').trim();

    // Validation: Kiểm tra content không rỗng
    if (!content || content.length === 0) {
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

    // Defer reply ngay để tránh interaction expire (vì generate summary có thể mất thời gian)
    await interaction.deferReply({ ephemeral: true });

    // Lấy confession config
    const config = await getConfessionConfig(guild.id);
    if (!config || !config.approvalChannelId) {
      const errorEmbed = createErrorEmbed({
        title: 'Confession chưa được setup!',
        description: 'Admin cần setup confession system trước khi sử dụng.',
      });
      await interaction.editReply({ embeds: [errorEmbed] });
      return;
    }

    // Lấy approval channel
    const approvalChannel = await guild.channels
      .fetch(config.approvalChannelId)
      .catch(() => null);
    if (!approvalChannel) {
      const errorEmbed = createErrorEmbed({
        title: 'Kênh duyệt không tồn tại!',
        description: 'Vui lòng liên hệ Admin để kiểm tra cấu hình.',
      });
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
      status: 'pending',
      approvalChannelId: config.approvalChannelId,
    });
    await confession.save();

    // Tạo embed cho approval channel
    const approvalEmbed = createConfessionEmbed(confession);

    // Tạo buttons duyệt/từ chối/sửa tiêu đề/sửa nội dung
    const buttonsRow = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId(`cfs_approve_${confessionId}`)
        .setLabel('✅ Duyệt')
        .setStyle(ButtonStyle.Success),
      new ButtonBuilder()
        .setCustomId(`cfs_reject_${confessionId}`)
        .setLabel('❌ Không duyệt')
        .setStyle(ButtonStyle.Danger),
      new ButtonBuilder()
        .setCustomId(`cfs_edit_title_${confessionId}`)
        .setLabel('✏️ Sửa tiêu đề')
        .setStyle(ButtonStyle.Secondary),
      new ButtonBuilder()
        .setCustomId(`cfs_edit_content_${confessionId}`)
        .setLabel('📝 Sửa nội dung')
        .setStyle(ButtonStyle.Secondary)
    );

    // Gửi vào approval channel
    const approvalMessage = await approvalChannel.send({
      embeds: [approvalEmbed],
      components: [buttonsRow],
    });

    // Update confession với approvalMessageId
    confession.approvalMessageId = approvalMessage.id;
    await confession.save();

    // Reply success cho user (update deferred reply)
    const successEmbed = createSuccessEmbed({
      title: 'Gửi confession thành công!',
      description:
        'Confession của bạn đã được gửi và đang chờ duyệt.\nBot sẽ gửi tin nhắn riêng khi confession được duyệt.',
    });

    await interaction.editReply({ embeds: [successEmbed] });
  } catch (error) {
    console.error('❌ Lỗi handleConfessionModal:', error);
    if (interaction.deferred) {
      // Nếu đã deferred, dùng editReply
      const errorEmbed = createErrorEmbed({
        title: 'Có lỗi xảy ra!',
        description: 'Không thể gửi confession. Vui lòng thử lại.',
      });
      await interaction.editReply({ embeds: [errorEmbed] }).catch(() => {});
    } else if (!interaction.replied) {
      // Nếu chưa reply và chưa deferred, dùng reply
      const errorEmbed = createErrorEmbed({
        title: 'Có lỗi xảy ra!',
        description: 'Không thể gửi confession. Vui lòng thử lại.',
      });
      await interaction
        .reply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral })
        .catch(() => {});
    }
  }
}
