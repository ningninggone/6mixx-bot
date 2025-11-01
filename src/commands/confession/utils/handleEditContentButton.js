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
import {
  createConfessionEmbed,
  createPublishedConfessionEmbed,
} from './createConfessionEmbed.js';
import {
  createErrorEmbed,
  createSuccessEmbed,
} from '../../../utils/createEmbed.js';
import { hasAdministratorPermission } from '../../../utils/checkPermissions.js';

/**
 * Handle button "Sửa nội dung" trong cfsinfo
 * @param {Object} interaction - Discord button interaction
 */
export async function handleEditContentButton(interaction) {
  try {
    const { customId, guild } = interaction;

    // Parse confessionId từ customId
    // Có 2 format: cfs_edit_content_{id} (approval channel) hoặc cfs_info_edit_content_{id} (cfsinfo)
    let confessionId;

    if (customId.startsWith('cfs_edit_content_')) {
      // Format: cfs_edit_content_{confessionId}
      confessionId = parseInt(customId.split('_')[3], 10);
    } else if (customId.startsWith('cfs_info_edit_content_')) {
      // Format: cfs_info_edit_content_{confessionId}
      confessionId = parseInt(customId.split('_')[4], 10);
    } else {
      return;
    }

    if (isNaN(confessionId)) {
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
    const confession = await Confession.findOne({
      confessionId,
      guildId: guild.id,
      status: { $in: ['pending', 'approved'] }, // Chỉ cho phép sửa nếu chưa bị xóa/rejected
    });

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
      placeholder: 'Nhập nội dung confession (tối đa 4000 ký tự)...',
      maxLength: 4000,
      required: true,
      value: confession.content || '',
    });

    // Dùng modal customId chung cho cả 2 nguồn (approval channel và cfsinfo)
    const modal = new ModalBuilder({
      customId: `cfs_info_edit_content_modal_${confessionId}`,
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
    const parts = customId.split('_');
    if (parts.length < 6) return;

    const confessionId = parseInt(parts[5], 10);
    if (isNaN(confessionId)) {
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
    const confession = await Confession.findOne({
      confessionId,
      guildId: guild.id,
      status: { $in: ['pending', 'approved'] },
    });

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

    // Tạo embed mới với content đã update
    const updatedEmbed = createConfessionEmbed(confession, true);

    // Tạo lại buttons theo status
    let buttonsRow = new ActionRowBuilder();

    if (confession.status === 'pending') {
      buttonsRow.addComponents(
        new ButtonBuilder({
          customId: `cfs_info_approve_${confessionId}`,
          label: '✅ Duyệt',
          style: ButtonStyle.Success,
        }),
        new ButtonBuilder({
          customId: `cfs_info_reject_${confessionId}`,
          label: '❌ Không duyệt',
          style: ButtonStyle.Danger,
        }),
        new ButtonBuilder({
          customId: `cfs_info_edit_title_${confessionId}`,
          label: '✏️ Sửa tiêu đề',
          style: ButtonStyle.Secondary,
        }),
        new ButtonBuilder({
          customId: `cfs_info_edit_content_${confessionId}`,
          label: '📝 Sửa nội dung',
          style: ButtonStyle.Secondary,
        }),
        new ButtonBuilder({
          customId: `cfs_info_delete_${confessionId}`,
          label: '🗑️ Xóa',
          style: ButtonStyle.Danger,
        })
      );
    } else if (confession.status === 'approved') {
      buttonsRow.addComponents(
        new ButtonBuilder({
          customId: `cfs_info_edit_title_${confessionId}`,
          label: '✏️ Sửa tiêu đề',
          style: ButtonStyle.Secondary,
        }),
        new ButtonBuilder({
          customId: `cfs_info_edit_content_${confessionId}`,
          label: '📝 Sửa nội dung',
          style: ButtonStyle.Secondary,
        }),
        new ButtonBuilder({
          customId: `cfs_info_delete_${confessionId}`,
          label: '🗑️ Xóa',
          style: ButtonStyle.Danger,
        })
      );
    }

    // Update message trong channel hiện tại (có thể là cfsinfo hoặc approval channel)
    await message
      .edit({
        embeds: [updatedEmbed],
        components: buttonsRow.components.length > 0 ? [buttonsRow] : [],
      })
      .catch(() => {
        // Nếu không update được (có thể là từ approval channel, cần update riêng)
        console.log('Không thể update message trong channel hiện tại');
      });

    // Update approval channel message nếu confession đang pending và có approvalMessageId
    if (
      confession.status === 'pending' &&
      confession.approvalChannelId &&
      confession.approvalMessageId
    ) {
      try {
        const approvalChannel = await guild.channels
          .fetch(confession.approvalChannelId)
          .catch(() => null);
        if (approvalChannel) {
          const approvalMessage = await approvalChannel.messages
            .fetch(confession.approvalMessageId)
            .catch(() => null);
          if (approvalMessage) {
            // Tạo buttons cho approval channel (không có delete button)
            const approvalButtonsRow = new ActionRowBuilder().addComponents(
              new ButtonBuilder({
                customId: `cfs_approve_${confessionId}`,
                label: '✅ Duyệt',
                style: ButtonStyle.Success,
              }),
              new ButtonBuilder({
                customId: `cfs_reject_${confessionId}`,
                label: '❌ Không duyệt',
                style: ButtonStyle.Danger,
              }),
              new ButtonBuilder({
                customId: `cfs_edit_title_${confessionId}`,
                label: '✏️ Sửa tiêu đề',
                style: ButtonStyle.Secondary,
              }),
              new ButtonBuilder({
                customId: `cfs_edit_content_${confessionId}`,
                label: '📝 Sửa nội dung',
                style: ButtonStyle.Secondary,
              })
            );

            // Update message trong approval channel
            await approvalMessage.edit({
              embeds: [updatedEmbed],
              components: [approvalButtonsRow],
            });
          }
        }
      } catch (error) {
        console.error('❌ Lỗi update approval channel message:', error);
      }
    }

    // Update thread message nếu confession đã được approved và có thread
    if (
      confession.status === 'approved' &&
      confession.threadId &&
      confession.threadMessageId
    ) {
      try {
        const thread = await guild.channels
          .fetch(confession.threadId)
          .catch(() => null);
        if (thread) {
          const threadMessage = await thread.messages
            .fetch(confession.threadMessageId)
            .catch(() => null);
          if (threadMessage) {
            // Tạo published embed (không có status field)
            const publishedEmbed = createPublishedConfessionEmbed(confession);

            // Update content của thread (dùng title làm tiêu đề bài đăng)
            // Nếu không có title, dùng preview của content
            const { getContentPreview } = await import(
              './getContentPreview.js'
            );
            const threadContent =
              confession.title || getContentPreview(confession.content, 15);

            await threadMessage.edit({
              content: threadContent,
              embeds: [publishedEmbed],
            });
          }
        }
      } catch (error) {
        console.error('❌ Lỗi update thread message:', error);
      }
    }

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
