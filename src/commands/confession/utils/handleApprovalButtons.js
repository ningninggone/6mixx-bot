import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelType,
  MessageFlags
} from 'discord.js';
import { Confession } from '../../../database/models/Confession.js';
import { getConfessionConfig } from './getConfessionConfig.js';
import { createCreditEmbed } from './createConfessionEmbed.js';
import { sendDMNotification } from './sendDMNotification.js';
import { splitForPosting } from './confessionHelpers.js';
import {
  createErrorEmbed,
  createSuccessEmbed,
  createWarningEmbed
} from '../../../utils/createEmbed.js';
import { hasAdministratorPermission } from '../../../utils/checkPermissions.js';
import { MESSAGES } from '../../../messages/confession.js';
import { User } from '../../../database/models/User.js';
import { logTransaction } from '../../../commands/coin/utils/coinService.js';
import { COIN_CONFIG } from '../../../config/coin.js';

/**
 * Handle approve button trong approval channel
 * @param {Object} interaction - Discord button interaction
 * @param {Object} client - Discord client
 */
export async function handleApproveButton(interaction, client) {
  // Defer reply để tránh timeout
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });

  try {
    const { customId, user, guild, message } = interaction;

    // Parse confessionId từ customId: cfs_approve_{confessionId}
    const confessionId = parseInt(customId.split('_')[2], 10);
    if (isNaN(confessionId)) {
      const errorEmbed = createErrorEmbed(MESSAGES.ERRORS.INVALID_ID);
      await interaction.editReply({ embeds: [errorEmbed] });
      return;
    }

    // Kiểm tra quyền Admin
    if (!hasAdministratorPermission(interaction.member)) {
      const errorEmbed = createErrorEmbed(MESSAGES.ERRORS.INSUFFICIENT_PERMISSION_APPROVE);
      await interaction.editReply({ embeds: [errorEmbed] });
      return;
    }

    // Tìm confession trong DB
    const confession = await Confession.findOne({
      confessionId,
      guildId: guild.id,
      status: 'pending'
    });

    if (!confession) {
      const errorEmbed = createErrorEmbed(MESSAGES.ERRORS.NOT_FOUND);
      await interaction.editReply({ embeds: [errorEmbed] });
      return;
    }

    // Lấy config
    const config = await getConfessionConfig(guild.id);
    if (!config || !config.postThreadChannelId) {
      const errorEmbed = createErrorEmbed(MESSAGES.ERRORS.INVALID_CONFIG);
      await interaction.editReply({ embeds: [errorEmbed] });
      return;
    }

    // Lấy post channel
    const postChannel = await guild.channels.fetch(config.postThreadChannelId).catch(() => null);
    if (!postChannel) {
      const errorEmbed = createErrorEmbed(MESSAGES.ERRORS.NOT_FOUND_POST_CHANNEL);
      await interaction.editReply({ embeds: [errorEmbed] });
      return;
    }

    // Kiểm tra postChannel phải là Forum Channel
    if (postChannel.type !== ChannelType.GuildForum) {
      const errorEmbed = createErrorEmbed(MESSAGES.ERRORS.INVALID_CHANNEL_TYPE_POST);
      await interaction.editReply({ embeds: [errorEmbed] });
      return;
    }

    // Chia confession thành posting và remaining
    const { posting, remaining } = splitForPosting(confession.content, 1800);

    // Tạo embed credit
    const creditEmbed = createCreditEmbed(confession);

    // Tạo button bình luận ẩn danh
    const commentButtonRow = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId(`cfs_comment_anonymous_${confessionId}`)
        .setLabel(MESSAGES.BUTTON_LABELS.COMMENT_ANONYMOUS)
        .setStyle(ButtonStyle.Secondary)
    );

    // Tạo thread với phần nội dung đăng
    const thread = await postChannel.threads.create({
      name: `Confession #${confessionId}`,
      message: remaining ? { content: posting } : { content: posting, embeds: [creditEmbed] },
      autoArchiveDuration: 4320 // 7 days
    });

    // Gửi phần bình luận (luôn có button)
    if (remaining) {
      // Confession dài: split remaining thành chunks nếu quá dài
      const remainingChunks = [];
      let tempContent = remaining;

      // Split remaining thành chunks max 1800 ký tự mỗi chunk
      while (tempContent.length > 0) {
        const chunk = tempContent.slice(0, 1800);
        remainingChunks.push(chunk);
        tempContent = tempContent.slice(1800);
      }

      // Gửi từng chunk
      for (let i = 0; i < remainingChunks.length; i++) {
        const isLastChunk = i === remainingChunks.length - 1;

        if (isLastChunk) {
          // Chunk cuối: content + embed credit + button
          await thread.send({
            content: remainingChunks[i],
            embeds: [creditEmbed],
            components: [commentButtonRow]
          });
        } else {
          // Chunk giữa: chỉ content
          await thread.send({
            content: remainingChunks[i]
          });
        }
      }
    } else {
      // Confession ngắn: chỉ button bình luận
      await thread.send({
        components: [commentButtonRow]
      });
    }

    // Update confession trong DB
    confession.status = 'approved';
    confession.threadId = thread.id;
    confession.threadMessageId = thread.lastMessageId || thread.lastMessage?.id;
    confession.approvedBy = user.id;
    confession.approvedAt = new Date();
    await confession.save();

    // 🆕 AWARD COIN CHO AUTHOR KHI CFS ĐƯỢC DUYỆT và log transaction
    try {
      const coinReward = COIN_CONFIG.CONFESSION_APPROVE_REWARD;

      // Update coin balance
      await User.findOneAndUpdate(
        { userId: confession.authorId },
        { $inc: { coins: coinReward } },
        { upsert: true }
      );

      // Log transaction
      await logTransaction({
        guildId: guild.id,
        toUserId: confession.authorId,
        amount: coinReward,
        type: 'confession_approve',
        description: `Confession #${confessionId} được duyệt`,
        channelId: thread.id,
        messageId: thread.id
      });

      console.log(
        `🎉 Confession #${confessionId} approved: +${coinReward} ${COIN_CONFIG.EMOJI_VNMIXX_COIN} for user ${confession.authorId}`
      );
    } catch (error) {
      console.error('❌ Lỗi award coin cho confession author:', error);
    }

    // Gửi DM cho author
    const author = await client.users.fetch(confession.authorId).catch(() => null);
    if (author) {
      const dmEmbed = createSuccessEmbed({
        title: MESSAGES.SUCCESS.APPROVED_DM.title,
        description: MESSAGES.SUCCESS.APPROVED_DM.description(confessionId)
      });
      await sendDMNotification(author, dmEmbed);
    }

    // Reply success cho interaction
    const successEmbed = createSuccessEmbed({
      title: MESSAGES.SUCCESS.APPROVED.title,
      description: MESSAGES.SUCCESS.APPROVED.description(confessionId, thread.id)
    });

    await interaction.editReply({ embeds: [successEmbed] });

    // Edit message trong approval channel để hiển thị thông tin thành công
    await message
      .edit({
        embeds: [successEmbed],
        components: [] // Xóa buttons
      })
      .catch(() => {});
  } catch (error) {
    console.error('❌ Lỗi handleApproveButton:', error);
    if (!interaction.replied && !interaction.deferred) {
      const errorEmbed = createErrorEmbed(MESSAGES.ERRORS.CANNOT_APPROVE);
      await interaction
        .reply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral })
        .catch(() => {});
    } else if (interaction.deferred) {
      const errorEmbed = createErrorEmbed(MESSAGES.ERRORS.CANNOT_APPROVE);
      await interaction.editReply({ embeds: [errorEmbed] }).catch(() => {});
    }
  }
}

/**
 * Handle reject button trong approval channel
 * @param {Object} interaction - Discord button interaction
 * @param {Object} client - Discord client
 */
export async function handleRejectButton(interaction, client) {
  // Defer reply để tránh timeout
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });

  try {
    const { customId, guild, message } = interaction;

    // Parse confessionId từ customId: cfs_reject_{confessionId}
    const confessionId = parseInt(customId.split('_')[2], 10);
    if (isNaN(confessionId)) {
      const errorEmbed = createErrorEmbed(MESSAGES.ERRORS.INVALID_ID);
      await interaction.editReply({ embeds: [errorEmbed] });
      return;
    }

    // Kiểm tra quyền Admin
    if (!hasAdministratorPermission(interaction.member)) {
      const errorEmbed = createErrorEmbed(MESSAGES.ERRORS.INSUFFICIENT_PERMISSION_REJECT);
      await interaction.editReply({ embeds: [errorEmbed] });
      return;
    }

    // Tìm confession trong DB
    const confession = await Confession.findOne({
      confessionId,
      guildId: guild.id,
      status: 'pending'
    });

    if (!confession) {
      const errorEmbed = createErrorEmbed(MESSAGES.ERRORS.NOT_FOUND);
      await interaction.editReply({ embeds: [errorEmbed] });
      return;
    }

    // Update status
    confession.status = 'rejected';
    await confession.save();

    // Gửi DM cho author
    const author = await client.users.fetch(confession.authorId).catch(() => null);
    if (author) {
      const dmEmbed = createWarningEmbed({
        title: MESSAGES.WARNINGS.REJECTED_DM.title,
        description: MESSAGES.WARNINGS.REJECTED_DM.description(confessionId)
      });
      await sendDMNotification(author, dmEmbed);
    }

    // Reply success cho interaction
    const rejectedEmbed = createSuccessEmbed({
      title: MESSAGES.SUCCESS.REJECTED.title,
      description: MESSAGES.SUCCESS.REJECTED.description(confessionId)
    });

    await interaction.editReply({ embeds: [rejectedEmbed] });

    // Edit message trong approval channel để hiển thị thông tin từ chối
    await message
      .edit({
        embeds: [rejectedEmbed],
        components: [] // Xóa buttons
      })
      .catch(() => {});
  } catch (error) {
    console.error('❌ Lỗi handleRejectButton:', error);
    if (!interaction.replied && !interaction.deferred) {
      const errorEmbed = createErrorEmbed(MESSAGES.ERRORS.CANNOT_REJECT);
      await interaction
        .reply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral })
        .catch(() => {});
    } else if (interaction.deferred) {
      const errorEmbed = createErrorEmbed(MESSAGES.ERRORS.CANNOT_REJECT);
      await interaction.editReply({ embeds: [errorEmbed] }).catch(() => {});
    }
  }
}
