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
import { getConfessionConfig } from './getConfessionConfig.js';

/**
 * Handle button "Sửa tiêu đề" trong approval channel
 * @param {Object} interaction - Discord button interaction
 */
export async function handleEditTitleButton(interaction) {
  try {
    const { customId, guild } = interaction;

    // Parse confessionId từ customId
    // Format có thể là: cfs_edit_title_{confessionId} hoặc cfs_info_edit_title_{confessionId}
    const parts = customId.split('_');
    let confessionId;

    if (customId.startsWith('cfs_info_edit_title_')) {
      // Format: cfs_info_edit_title_{confessionId}
      confessionId = parseInt(parts[4], 10);
    } else if (customId.startsWith('cfs_edit_title_')) {
      // Format: cfs_edit_title_{confessionId}
      confessionId = parseInt(parts[3], 10);
    } else {
      await interaction.reply({
        content: '❌ ID confession không hợp lệ!',
        flags: MessageFlags.Ephemeral,
      });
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
        description: 'Chỉ Admin mới có thể sửa tiêu đề confession.',
      });
      await interaction.reply({
        embeds: [errorEmbed],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    // Tìm confession trong DB (cho phép edit cả pending và approved)
    const confession = await Confession.findOne({
      confessionId,
      guildId: guild.id,
      status: { $in: ['pending', 'approved'] }, // Chỉ cho phép sửa nếu chưa bị xóa/rejected
    });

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
      maxLength: 200,
      required: true,
      value: confession.title || '',
    });

    const modal = new ModalBuilder({
      customId: `cfs_edit_title_modal_${confessionId}`,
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
    const parts = customId.split('_');
    if (parts.length < 5) return;

    const confessionId = parseInt(parts[4], 10);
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
    const confession = await Confession.findOne({
      confessionId,
      guildId: guild.id,
      status: { $in: ['pending', 'approved'] }, // Chỉ cho phép sửa nếu chưa bị xóa/rejected
    });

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

    // Lấy approval channel để update message (nếu có)
    const config = await getConfessionConfig(guild.id);
    let updatedApprovalMessage = false;

    if (config && config.approvalChannelId && confession.approvalMessageId) {
      const approvalChannel = await guild.channels
        .fetch(config.approvalChannelId)
        .catch(() => null);
      if (approvalChannel) {
        const approvalMessage = await approvalChannel.messages
          .fetch(confession.approvalMessageId)
          .catch(() => null);
        if (approvalMessage) {
          // Tạo embed mới với title đã update
          const updatedEmbed = createConfessionEmbed(confession, true);

          // === Buttons dùng cú pháp object-based ===
          const buttonsRow = new ActionRowBuilder().addComponents(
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
            })
          );

          // Update message trong approval channel
          await approvalMessage.edit({
            embeds: [updatedEmbed],
            components: [buttonsRow],
          });
          updatedApprovalMessage = true;
        }
      }
    }

    // Nếu không update được approval message, có thể là edit từ cfsinfo
    // Thử update message trong channel hiện tại (nếu là cfsinfo message)
    if (!updatedApprovalMessage && message) {
      try {
        // Check xem message có phải từ cfsinfo không (có buttons với cfs_info_ prefix)
        const messageComponents = message.components;
        const isInfoMessage = messageComponents.some((row) =>
          row.components.some((btn) => btn.customId?.startsWith('cfs_info_'))
        );

        if (isInfoMessage) {
          // Tạo embed mới với title đã update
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

          // Update message trong channel hiện tại
          await message.edit({
            embeds: [updatedEmbed],
            components: buttonsRow.components.length > 0 ? [buttonsRow] : [],
          });
        }
      } catch (error) {
        // Ignore errors nếu không update được message
        console.error('❌ Lỗi update cfsinfo message:', error);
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

            // Update content của thread (summary nếu có, không thì content)
            const threadContent = confession.summary || confession.content;

            await threadMessage.edit({
              content: threadContent,
              embeds: [publishedEmbed],
            });

            // Update thread name nếu có title
            if (confession.title) {
              const threadName = `Confession #${confessionId} - ${confession.title}`;
              await thread.setName(threadName).catch(() => {});
            }
          }
        }
      } catch (error) {
        console.error('❌ Lỗi update thread message:', error);
      }
    }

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
