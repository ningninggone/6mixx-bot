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
import { createConfessionEmbed } from './createConfessionEmbed.js';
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

    // Parse confessionId từ customId: cfs_edit_title_{confessionId}
    const confessionId = parseInt(customId.split('_')[3], 10);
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

    // Tìm confession trong DB
    const confession = await Confession.findOne({
      confessionId,
      guildId: guild.id,
      status: 'pending',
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
    const { customId, guild, fields } = interaction;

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

    // Tìm confession trong DB
    const confession = await Confession.findOne({
      confessionId,
      guildId: guild.id,
      status: 'pending',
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

    // Lấy approval channel để update message
    const config = await getConfessionConfig(guild.id);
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
          const updatedEmbed = createConfessionEmbed(confession);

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
        }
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
