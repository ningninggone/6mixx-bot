import { ChannelType, PermissionFlagsBits, MessageFlags } from 'discord.js';
import { Ticket } from '../../../database/models/Ticket.js';
import { getTicketConfig } from './getTicketConfig.js';
import { getNextTicketId } from './getNextTicketId.js';
import {
  createErrorEmbed,
  createSuccessEmbed,
  createInfoEmbed,
} from '../../../utils/createEmbed.js';
import { TICKET_STATUS, TICKET_TYPE } from '../../../config/ticket.js';
import { MESSAGES } from '../../../messages/ticket.js';

/**
 * Handle report button click - tạo ticket báo cáo
 * @param {Object} interaction - Discord button interaction
 */
export async function handleReportButton(interaction) {
  try {
    const { user, guild } = interaction;

    // Defer reply ngay để tránh interaction expire
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    // Lấy ticket config
    const config = await getTicketConfig(guild.id);
    if (!config || !config.reportChannelId || !config.reportCategoryId) {
      const errorEmbed = createErrorEmbed(MESSAGES.ERRORS.NOT_SETUP_REPORT);
      await interaction.editReply({ embeds: [errorEmbed] });
      return;
    }

    // Lấy category
    const category = await guild.channels
      .fetch(config.reportCategoryId)
      .catch(() => null);
    if (!category || category.type !== ChannelType.GuildCategory) {
      const errorEmbed = createErrorEmbed({
        title: MESSAGES.ERRORS.NOT_FOUND_CATEGORY.title,
        description: MESSAGES.ERRORS.NOT_FOUND_CATEGORY.description(
          config.reportCategoryId
        ),
      });
      await interaction.editReply({ embeds: [errorEmbed] });
      return;
    }

    // Kiểm tra bot có quyền tạo kênh trong category
    const botMember = await guild.members.fetch(guild.client.user.id);
    if (
      !category.permissionsFor(botMember).has(PermissionFlagsBits.ManageChannels)
    ) {
      const errorEmbed = createErrorEmbed(
        MESSAGES.ERRORS.MISSING_PERMISSIONS_CATEGORY
      );
      await interaction.editReply({ embeds: [errorEmbed] });
      return;
    }

    // Lấy ticketId tiếp theo
    const ticketId = await getNextTicketId(guild.id);

    // Lấy author name
    const authorName = user.displayName || user.username;

    // Tạo kênh ticket
    const ticketChannel = await guild.channels.create({
      name: `ticket-${ticketId}`,
      type: ChannelType.GuildText,
      parent: category.id,
      permissionOverwrites: [
        {
          id: guild.id, // @everyone - deny view
          deny: [PermissionFlagsBits.ViewChannel],
        },
        {
          id: user.id, // Ticket author - allow view
          allow: [
            PermissionFlagsBits.ViewChannel,
            PermissionFlagsBits.SendMessages,
            PermissionFlagsBits.ReadMessageHistory,
          ],
        },
      ],
    });

    // Tạo welcome embed
    const welcomeEmbed = createInfoEmbed(MESSAGES.EMBEDS.REPORT_WELCOME);

    // Gửi welcome embed vào channel mới
    await ticketChannel.send({ embeds: [welcomeEmbed] });

    // Tạo ticket trong DB
    const ticket = new Ticket({
      ticketId,
      guildId: guild.id,
      authorId: user.id,
      authorName,
      type: TICKET_TYPE.REPORT,
      channelId: ticketChannel.id,
      status: TICKET_STATUS.OPEN,
    });
    await ticket.save();

    // Reply success cho user
    const successEmbed = createSuccessEmbed({
      ...MESSAGES.SUCCESS.TICKET_CREATED,
      description: MESSAGES.SUCCESS.TICKET_CREATED.description(ticketId),
    });
    await interaction.editReply({ embeds: [successEmbed] });
  } catch (error) {
    console.error('❌ Lỗi handleReportButton:', error);
    if (interaction.deferred) {
      const errorEmbed = createErrorEmbed(
        MESSAGES.ERRORS.CANNOT_CREATE_CHANNEL
      );
      await interaction.editReply({ embeds: [errorEmbed] }).catch(() => {});
    } else if (!interaction.replied) {
      const errorEmbed = createErrorEmbed(
        MESSAGES.ERRORS.CANNOT_CREATE_CHANNEL
      );
      await interaction
        .reply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral })
        .catch(() => {});
    }
  }
}

/**
 * Handle feedback button click - tạo ticket góp ý
 * @param {Object} interaction - Discord button interaction
 */
export async function handleFeedbackButton(interaction) {
  try {
    const { user, guild } = interaction;

    // Defer reply ngay để tránh interaction expire
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    // Lấy ticket config
    const config = await getTicketConfig(guild.id);
    if (!config || !config.feedbackChannelId || !config.feedbackCategoryId) {
      const errorEmbed = createErrorEmbed(MESSAGES.ERRORS.NOT_SETUP_FEEDBACK);
      await interaction.editReply({ embeds: [errorEmbed] });
      return;
    }

    // Lấy category
    const category = await guild.channels
      .fetch(config.feedbackCategoryId)
      .catch(() => null);
    if (!category || category.type !== ChannelType.GuildCategory) {
      const errorEmbed = createErrorEmbed({
        title: MESSAGES.ERRORS.NOT_FOUND_CATEGORY.title,
        description: MESSAGES.ERRORS.NOT_FOUND_CATEGORY.description(
          config.feedbackCategoryId
        ),
      });
      await interaction.editReply({ embeds: [errorEmbed] });
      return;
    }

    // Kiểm tra bot có quyền tạo kênh trong category
    const botMember = await guild.members.fetch(guild.client.user.id);
    if (
      !category.permissionsFor(botMember).has(PermissionFlagsBits.ManageChannels)
    ) {
      const errorEmbed = createErrorEmbed(
        MESSAGES.ERRORS.MISSING_PERMISSIONS_CATEGORY
      );
      await interaction.editReply({ embeds: [errorEmbed] });
      return;
    }

    // Lấy ticketId tiếp theo
    const ticketId = await getNextTicketId(guild.id);

    // Lấy author name
    const authorName = user.displayName || user.username;

    // Tạo kênh ticket
    const ticketChannel = await guild.channels.create({
      name: `ticket-${ticketId}`,
      type: ChannelType.GuildText,
      parent: category.id,
      permissionOverwrites: [
        {
          id: guild.id, // @everyone - deny view
          deny: [PermissionFlagsBits.ViewChannel],
        },
        {
          id: user.id, // Ticket author - allow view
          allow: [
            PermissionFlagsBits.ViewChannel,
            PermissionFlagsBits.SendMessages,
            PermissionFlagsBits.ReadMessageHistory,
          ],
        },
      ],
    });

    // Tạo welcome embed
    const welcomeEmbed = createInfoEmbed(MESSAGES.EMBEDS.FEEDBACK_WELCOME);

    // Gửi welcome embed vào channel mới
    await ticketChannel.send({ embeds: [welcomeEmbed] });

    // Tạo ticket trong DB
    const ticket = new Ticket({
      ticketId,
      guildId: guild.id,
      authorId: user.id,
      authorName,
      type: TICKET_TYPE.FEEDBACK,
      channelId: ticketChannel.id,
      status: TICKET_STATUS.OPEN,
    });
    await ticket.save();

    // Reply success cho user
    const successEmbed = createSuccessEmbed({
      ...MESSAGES.SUCCESS.TICKET_CREATED,
      description: MESSAGES.SUCCESS.TICKET_CREATED.description(ticketId),
    });
    await interaction.editReply({ embeds: [successEmbed] });
  } catch (error) {
    console.error('❌ Lỗi handleFeedbackButton:', error);
    if (interaction.deferred) {
      const errorEmbed = createErrorEmbed(
        MESSAGES.ERRORS.CANNOT_CREATE_CHANNEL
      );
      await interaction.editReply({ embeds: [errorEmbed] }).catch(() => {});
    } else if (!interaction.replied) {
      const errorEmbed = createErrorEmbed(
        MESSAGES.ERRORS.CANNOT_CREATE_CHANNEL
      );
      await interaction
        .reply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral })
        .catch(() => {});
    }
  }
}

