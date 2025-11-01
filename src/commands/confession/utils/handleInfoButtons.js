import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  MessageFlags,
} from 'discord.js';
import { Confession } from '../../../database/models/Confession.js';
import { handleApproveButton, handleRejectButton } from './handleApprovalButtons.js';
import { handleEditTitleButton } from './handleEditTitleButton.js';
import { handleEditContentButton } from './handleEditContentButton.js';
import { handleDeleteConfessionButton } from './handleDeleteConfessionButton.js';
import { createConfessionEmbed } from './createConfessionEmbed.js';
import {
  createErrorEmbed,
} from '../../../utils/createEmbed.js';
import { MESSAGES } from '../../../messages/confession.js';

/**
 * Route buttons từ cfsinfo command
 * @param {Object} interaction - Discord button interaction
 * @param {Object} client - Discord client
 */
export async function handleInfoButtons(interaction, client) {
  try {
    const { customId } = interaction;

    // Parse action và confessionId từ customId
    // Format: cfs_info_{action}_{confessionId}
    // Hoặc: cfs_info_edit_{type}_{confessionId}
    const parts = customId.split('_');
    if (parts.length < 4) return;

    // Kiểm tra action type
    const action = parts[2]; // approve, reject, edit, delete

    if (action === 'approve') {
      // Format: cfs_info_approve_{confessionId}
      const confessionId = parseInt(parts[3], 10);
      if (isNaN(confessionId)) return;

      // Tạo customId giống như approval channel: cfs_approve_{confessionId}
      const approvalCustomId = `cfs_approve_${confessionId}`;
      // Tạm thời đổi customId để reuse handler
      interaction.customId = approvalCustomId;
      await handleApproveButton(interaction, client);
      // Update message trong channel hiện tại sau khi approve
      await updateInfoMessage(interaction, confessionId);
    } else if (action === 'reject') {
      // Format: cfs_info_reject_{confessionId}
      const confessionId = parseInt(parts[3], 10);
      if (isNaN(confessionId)) return;

      // Tạo customId giống như approval channel: cfs_reject_{confessionId}
      const rejectionCustomId = `cfs_reject_${confessionId}`;
      interaction.customId = rejectionCustomId;
      await handleRejectButton(interaction);
      // Update message trong channel hiện tại sau khi reject
      await updateInfoMessage(interaction, confessionId);
    } else if (action === 'edit') {
      // Format: cfs_info_edit_{type}_{confessionId}
      if (parts.length >= 5) {
        const editType = parts[3]; // 'title' hoặc 'content'
        const editConfessionId = parseInt(parts[4], 10);

        if (!isNaN(editConfessionId)) {
          if (editType === 'title') {
            // Tạo customId: cfs_edit_title_{confessionId} để reuse handler
            const editTitleCustomId = `cfs_edit_title_${editConfessionId}`;
            interaction.customId = editTitleCustomId;
            await handleEditTitleButton(interaction);
            // Update message sẽ được xử lý trong handleEditTitleModal
            return;
          } else if (editType === 'content') {
            await handleEditContentButton(interaction);
            return;
          }
        }
      }
    } else if (action === 'delete') {
      // Format: cfs_info_delete_{confessionId}
      const confessionId = parseInt(parts[3], 10);
      if (isNaN(confessionId)) return;

      await handleDeleteConfessionButton(interaction);
      return;
    }
    } catch (error) {
      console.error('❌ Lỗi handleInfoButtons:', error);
      if (!interaction.replied && !interaction.deferred) {
        const errorEmbed = createErrorEmbed(MESSAGES.ERRORS.CANNOT_HANDLE_ACTION);
      await interaction
        .reply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral })
        .catch(() => {});
    }
  }
}

/**
 * Update message trong channel hiện tại sau khi action được thực hiện
 * @param {Object} interaction - Discord interaction
 * @param {number} confessionId - Confession ID
 */
async function updateInfoMessage(interaction, confessionId) {
  try {
    const { guild, message } = interaction;

    // Lấy confession mới nhất từ DB
    const confession = await Confession.findOne({
      guildId: guild.id,
      confessionId,
    });

    if (!confession) return;

    // Tạo embed mới
    const updatedEmbed = createConfessionEmbed(confession, true);

    // Tạo lại buttons theo status
    let buttonsRow = new ActionRowBuilder();

    if (confession.status === 'pending') {
      buttonsRow.addComponents(
        new ButtonBuilder({
          customId: `cfs_info_approve_${confessionId}`,
          label: MESSAGES.BUTTON_LABELS.APPROVE,
          style: ButtonStyle.Success,
        }),
        new ButtonBuilder({
          customId: `cfs_info_reject_${confessionId}`,
          label: MESSAGES.BUTTON_LABELS.REJECT,
          style: ButtonStyle.Danger,
        }),
        new ButtonBuilder({
          customId: `cfs_info_edit_title_${confessionId}`,
          label: MESSAGES.BUTTON_LABELS.EDIT_TITLE,
          style: ButtonStyle.Secondary,
        }),
        new ButtonBuilder({
          customId: `cfs_info_delete_${confessionId}`,
          label: MESSAGES.BUTTON_LABELS.DELETE,
          style: ButtonStyle.Danger,
        })
      );
    } else if (confession.status === 'approved') {
      buttonsRow.addComponents(
        new ButtonBuilder({
          customId: `cfs_info_edit_title_${confessionId}`,
          label: MESSAGES.BUTTON_LABELS.EDIT_TITLE,
          style: ButtonStyle.Secondary,
        }),
        new ButtonBuilder({
          customId: `cfs_info_edit_content_${confessionId}`,
          label: MESSAGES.BUTTON_LABELS.EDIT_CONTENT,
          style: ButtonStyle.Secondary,
        }),
        new ButtonBuilder({
          customId: `cfs_info_delete_${confessionId}`,
          label: MESSAGES.BUTTON_LABELS.DELETE,
          style: ButtonStyle.Danger,
        })
      );
    }

    // Update message trong channel hiện tại
    await message.edit({
      embeds: [updatedEmbed],
      components: buttonsRow.components.length > 0 ? [buttonsRow] : [],
    });
  } catch (error) {
    console.error('❌ Lỗi updateInfoMessage:', error);
  }
}

