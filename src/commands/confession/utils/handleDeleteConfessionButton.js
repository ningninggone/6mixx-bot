import { MessageFlags } from 'discord.js';
import { Confession } from '../../../database/models/Confession.js';
import { createConfessionEmbed } from './createConfessionEmbed.js';
import {
  createErrorEmbed,
  createSuccessEmbed,
} from '../../../utils/createEmbed.js';
import { hasAdministratorPermission } from '../../../utils/checkPermissions.js';
import { getConfessionConfig } from './getConfessionConfig.js';

/**
 * Handle button "Xóa" confession trong cfsinfo
 * @param {Object} interaction - Discord button interaction
 */
export async function handleDeleteConfessionButton(interaction) {
  try {
    const { customId, guild, message } = interaction;

    // Parse confessionId từ customId: cfs_info_delete_{confessionId}
    const parts = customId.split('_');
    if (parts.length < 4) return;

    const confessionId = parseInt(parts[3], 10);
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
        description: 'Chỉ Admin mới có thể xóa confession.',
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
    });

    if (!confession) {
      const errorEmbed = createErrorEmbed({
        title: 'Confession không tồn tại!',
        description: 'Confession này không tồn tại.',
      });
      await interaction.reply({
        embeds: [errorEmbed],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    // Update status thành 'deleted' trong DB
    confession.status = 'deleted';
    await confession.save();

    // Xóa cả thread (bài đăng) nếu confession đã được approved và có thread
    if (confession.threadId) {
      try {
        const thread = await guild.channels
          .fetch(confession.threadId)
          .catch(() => null);
        if (thread) {
          // Xóa cả thread (bài đăng)
          await thread.delete('Confession đã bị xóa bởi admin').catch(() => {});
        }
      } catch (error) {
        console.error('❌ Lỗi xóa thread:', error);
      }
    }

    // Xóa message trong approval channel nếu có
    const config = await getConfessionConfig(guild.id);
    if (config && config.approvalChannelId && confession.approvalMessageId) {
      try {
        const approvalChannel = await guild.channels
          .fetch(config.approvalChannelId)
          .catch(() => null);
        if (approvalChannel) {
          const approvalMessage = await approvalChannel.messages
            .fetch(confession.approvalMessageId)
            .catch(() => null);
          if (approvalMessage) {
            // Xóa message trong approval channel
            await approvalMessage.delete().catch(() => {});
          }
        }
      } catch (error) {
        console.error('❌ Lỗi xóa approval message:', error);
      }
    }

    // Xóa hoặc update message trong cfsinfo (xóa luôn để tránh confusion)
    try {
      await message.delete().catch(async () => {
        // Nếu không xóa được (có thể message đã bị xóa hoặc không có quyền), thì update embed
        const updatedEmbed = createConfessionEmbed(confession, true);
        await message
          .edit({
            embeds: [updatedEmbed],
            components: [],
          })
          .catch(() => {});
      });
    } catch (error) {
      console.error('❌ Lỗi xóa cfsinfo message:', error);
    }

    // Reply success
    const successEmbed = createSuccessEmbed({
      title: 'Đã xóa confession!',
      description: `Confession #${confessionId} đã được xóa thành công.\n\nĐã xóa message trong thread và approval channel (nếu có).`,
    });

    await interaction.reply({
      embeds: [successEmbed],
      flags: MessageFlags.Ephemeral,
    });
  } catch (error) {
    console.error('❌ Lỗi handleDeleteConfessionButton:', error);
    if (!interaction.replied && !interaction.deferred) {
      const errorEmbed = createErrorEmbed({
        title: 'Có lỗi xảy ra!',
        description: 'Không thể xóa confession. Vui lòng thử lại.',
      });
      await interaction
        .reply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral })
        .catch(() => {});
    }
  }
}
