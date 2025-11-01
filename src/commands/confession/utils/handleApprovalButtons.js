import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelType,
  MessageFlags,
} from 'discord.js';
import { Confession } from '../../../database/models/Confession.js';
import { getConfessionConfig } from './getConfessionConfig.js';
import { createPublishedConfessionEmbed } from './createConfessionEmbed.js';
import { sendDMNotification } from './sendDMNotification.js';
import { getContentPreview } from './getContentPreview.js';
import {
  createErrorEmbed,
  createSuccessEmbed,
} from '../../../utils/createEmbed.js';
import { hasAdministratorPermission } from '../../../utils/checkPermissions.js';

/**
 * Handle approve button trong approval channel
 * @param {Object} interaction - Discord button interaction
 * @param {Object} client - Discord client
 */
export async function handleApproveButton(interaction, client) {
  try {
    const { customId, user, guild, message } = interaction;

    // Parse confessionId từ customId: cfs_approve_{confessionId}
    const confessionId = parseInt(customId.split('_')[2], 10);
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
        description: 'Chỉ Admin mới có thể duyệt confession.',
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

    // Lấy config
    const config = await getConfessionConfig(guild.id);
    if (!config || !config.postThreadChannelId) {
      const errorEmbed = createErrorEmbed({
        title: 'Cấu hình không hợp lệ!',
        description: 'Không tìm thấy cấu hình channel đăng confession.',
      });
      await interaction.reply({
        embeds: [errorEmbed],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    // Lấy post channel
    const postChannel = await guild.channels
      .fetch(config.postThreadChannelId)
      .catch(() => null);
    if (!postChannel) {
      const errorEmbed = createErrorEmbed({
        title: 'Kênh đăng không tồn tại!',
        description: 'Không tìm thấy kênh để đăng confession.',
      });
      await interaction.reply({
        embeds: [errorEmbed],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    // Kiểm tra postChannel phải là Forum Channel
    if (postChannel.type !== ChannelType.GuildForum) {
      const errorEmbed = createErrorEmbed({
        title: 'Loại kênh không hợp lệ!',
        description:
          'Kênh đăng confession phải là Forum Channel (kênh diễn đàn).',
      });
      await interaction.reply({
        embeds: [errorEmbed],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    // Tạo embed cho confession được đăng
    const publishedEmbed = createPublishedConfessionEmbed(confession);

    // Tạo button bình luận ẩn danh
    const commentButtonRow = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId(`cfs_comment_anonymous_${confessionId}`)
        .setLabel('💬 Bình luận ẩn danh')
        .setStyle(ButtonStyle.Secondary)
    );

    // Lấy title đã có sẵn từ DB (đã được generate khi submit)
    const contentPreview =
      confession.title || getContentPreview(confession.content, 15);

    // Tạo thread trực tiếp trong Forum Channel
    const thread = await postChannel.threads.create({
      name: `Confession #${confessionId}`,
      message: {
        content: contentPreview,
        embeds: [publishedEmbed],
        components: [commentButtonRow],
      },
      autoArchiveDuration: 4320, // 7 days
    });

    // Update confession trong DB
    confession.status = 'approved';
    confession.threadId = thread.id;
    confession.threadMessageId = thread.lastMessageId || thread.lastMessage?.id;
    confession.approvedBy = user.id;
    confession.approvedAt = new Date();
    await confession.save();

    // Gửi DM cho author
    const author = await client.users
      .fetch(confession.authorId)
      .catch(() => null);
    if (author) {
      await sendDMNotification(
        author,
        '✅ Confession của bạn đã được duyệt và đăng!'
      );
    }

    // Xóa message trong approval channel
    await message.delete().catch(() => {});

    // Reply success
    const successEmbed = createSuccessEmbed({
      title: 'Đã duyệt confession!',
      description: `Confession #${confessionId} đã được đăng vào <#${thread.id}>`,
    });

    await interaction.reply({
      embeds: [successEmbed],
      flags: MessageFlags.Ephemeral,
    });
  } catch (error) {
    console.error('❌ Lỗi handleApproveButton:', error);
    if (!interaction.replied && !interaction.deferred) {
      const errorEmbed = createErrorEmbed({
        title: 'Có lỗi xảy ra!',
        description: 'Không thể duyệt confession. Vui lòng thử lại.',
      });
      await interaction
        .reply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral })
        .catch(() => {});
    }
  }
}

/**
 * Handle reject button trong approval channel
 * @param {Object} interaction - Discord button interaction
 * @param {Object} client - Discord client
 */
export async function handleRejectButton(interaction, client) {
  try {
    const { customId, guild, message } = interaction;

    // Parse confessionId từ customId: cfs_reject_{confessionId}
    const confessionId = parseInt(customId.split('_')[2], 10);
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
        description: 'Chỉ Admin mới có thể từ chối confession.',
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

    // Update status
    confession.status = 'rejected';
    await confession.save();

    // Gửi DM cho author
    const author = await client.users
      .fetch(confession.authorId)
      .catch(() => null);
    if (author) {
      await sendDMNotification(
        author,
        '❌ Confession của bạn không được duyệt.'
      );
    }

    // Xóa message trong approval channel
    await message.delete().catch(() => {});

    // Reply success
    const successEmbed = createSuccessEmbed({
      title: 'Đã từ chối confession!',
      description: `Confession #${confessionId} đã bị từ chối.`,
    });

    await interaction.reply({
      embeds: [successEmbed],
      flags: MessageFlags.Ephemeral,
    });
  } catch (error) {
    console.error('❌ Lỗi handleRejectButton:', error);
    if (!interaction.replied && !interaction.deferred) {
      const errorEmbed = createErrorEmbed({
        title: 'Có lỗi xảy ra!',
        description: 'Không thể từ chối confession. Vui lòng thử lại.',
      });
      await interaction
        .reply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral })
        .catch(() => {});
    }
  }
}
