import {
  MessageFlags,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
} from 'discord.js';
import { Confession } from '../../../database/models/Confession.js';
import {
  createErrorEmbed,
  createSuccessEmbed,
} from '../../../utils/createEmbed.js';
import { hasAdministratorPermission } from '../../../utils/checkPermissions.js';
import { getConfessionConfig } from './getConfessionConfig.js';

/**
 * Handle button "Xóa" confession trong cfsinfo (hiện dialog xác nhận)
 * @param {Object} interaction - Discord button interaction
 */
export async function handleDeleteConfessionButton(interaction) {
  try {
    const { customId, guild } = interaction;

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

    // Hiện dialog xác nhận
    const confirmEmbed = new EmbedBuilder()
      .setColor('#FFD700') // Warning color
      .setTitle('⚠️ Xác nhận xóa confession')
      .setDescription(
        `Bạn có chắc chắn muốn xóa **Confession #${confessionId}**?\n\n` +
          `**Tiêu đề:** ${confession.title || 'Không có'}\n` +
          `**Trạng thái:** ${
            confession.status === 'approved' ? 'Đã duyệt' : 'Đang chờ duyệt'
          }\n\n` +
          `⚠️ Hành động này sẽ:\n` +
          `• Xóa confession khỏi database\n` +
          `• Xóa thread (bài đăng) trong Forum Channel (nếu đã được đăng)\n` +
          `• Xóa message trong approval channel\n` +
          `• Không thể hoàn tác!`
      );

    const confirmButtons = new ActionRowBuilder().addComponents(
      new ButtonBuilder({
        customId: `cfs_info_delete_confirm_${confessionId}`,
        label: '✅ Đồng ý',
        style: ButtonStyle.Success,
      }),
      new ButtonBuilder({
        customId: `cfs_info_delete_cancel_${confessionId}`,
        label: '❌ Hủy',
        style: ButtonStyle.Danger,
      })
    );

    await interaction.reply({
      embeds: [confirmEmbed],
      components: [confirmButtons],
      flags: MessageFlags.Ephemeral,
    });
  } catch (error) {
    console.error('❌ Lỗi handleDeleteConfessionButton:', error);
    if (!interaction.replied && !interaction.deferred) {
      const errorEmbed = createErrorEmbed({
        title: 'Có lỗi xảy ra!',
        description: 'Không thể hiển thị dialog xác nhận. Vui lòng thử lại.',
      });
      await interaction
        .reply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral })
        .catch(() => {});
    }
  }
}

/**
 * Handle button "Đồng ý" xóa confession (thực hiện xóa)
 * @param {Object} interaction - Discord button interaction
 */
export async function handleDeleteConfirmButton(interaction) {
  try {
    const { customId, guild } = interaction;

    // Parse confessionId từ customId: cfs_info_delete_confirm_{confessionId}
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

    // Update dialog xác nhận thành thông báo thành công
    const successEmbed = createSuccessEmbed({
      title: '✅ Đã xóa confession!',
      description: `Confession #${confessionId} đã được xóa thành công.\n\nĐã xóa thread (bài đăng) và approval message (nếu có).`,
    });

    await interaction.update({
      embeds: [successEmbed],
      components: [],
    });

    // Xóa message gốc trong cfsinfo sau 2 giây
    try {
      // Tìm message gốc từ channel (cfsinfo message)
      const channel = interaction.channel;
      if (channel) {
        setTimeout(async () => {
          try {
            // Tìm message gần nhất có chứa confession embed với confessionId này
            const messages = await channel.messages
              .fetch({ limit: 50 })
              .catch(() => null);
            if (messages) {
              const infoMessage = messages.find((msg) => {
                if (!msg.embeds || msg.embeds.length === 0) return false;
                const embed = msg.embeds[0];
                return (
                  embed.title &&
                  embed.title.includes(`Confession #${confessionId}`) &&
                  msg.components &&
                  msg.components.some((row) =>
                    row.components.some((btn) =>
                      btn.customId?.startsWith('cfs_info_')
                    )
                  )
                );
              });
              if (infoMessage) {
                await infoMessage.delete().catch(() => {});
              }
            }
          } catch {
            // Ignore errors
          }
        }, 2000);
      }
    } catch {
      // Ignore errors
    }
  } catch (error) {
    console.error('❌ Lỗi handleDeleteConfirmButton:', error);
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

/**
 * Handle button "Hủy" xóa confession
 * @param {Object} interaction - Discord button interaction
 */
export async function handleDeleteCancelButton(interaction) {
  try {
    const { customId } = interaction;

    // Parse confessionId từ customId: cfs_info_delete_cancel_{confessionId}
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

    // Update dialog để hiện thông báo đã hủy
    const cancelEmbed = new EmbedBuilder()
      .setColor('#00D9FF') // Info color
      .setTitle('❌ Đã hủy')
      .setDescription(`Đã hủy yêu cầu xóa Confession #${confessionId}.`);

    await interaction.update({
      embeds: [cancelEmbed],
      components: [],
    });
  } catch (error) {
    console.error('❌ Lỗi handleDeleteCancelButton:', error);
    if (!interaction.replied && !interaction.deferred) {
      const errorEmbed = createErrorEmbed({
        title: 'Có lỗi xảy ra!',
        description: 'Không thể hủy yêu cầu. Vui lòng thử lại.',
      });
      await interaction
        .reply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral })
        .catch(() => {});
    }
  }
}
