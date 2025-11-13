/**
 * Feedback Setup Command
 * Setup feedback channel and category
 */

// External dependencies
import { ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import { hasAdministratorPermission } from '../../../utils/checkPermissions.js';
import {
  createErrorEmbed,
  createSuccessEmbed,
  createWarningEmbed,
  createInfoEmbed
} from '../../../utils/createEmbed.js';

// Feature imports
import { ticketService, validationService } from '../services/index.js';
import { TICKET_MESSAGES } from '../utils/messages.js';
import { BUTTON_PREFIXES } from '../utils/constants.js';

export default {
  name: 'feedbacksetup',
  aliases: ['fbs'],
  description: 'Setup kênh góp ý và tạo embed hướng dẫn',

  async execute(message, args, client) {
    try {
      // Validation: Check Administrator permission
      if (!hasAdministratorPermission(message.member)) {
        return;
      }

      // Validation: Check arguments
      const argsValidation = validationService.validateSetupArgs(args);
      if (!argsValidation.success) {
        const embed = createWarningEmbed({
          ...TICKET_MESSAGES.WARNINGS.MISSING_ARGS_SETUP,
          fields: [
            TICKET_MESSAGES.FIELDS.USAGE_FEEDBACK_SETUP,
            TICKET_MESSAGES.FIELDS.EXAMPLE_FEEDBACK_SETUP
          ]
        });
        return message.reply({ embeds: [embed] });
      }

      const { channelId, categoryId } = argsValidation.data;

      // Validation: Validate channel exists and type
      const channel = await client.channels.fetch(channelId).catch(() => null);
      const channelValidation = validationService.validateChannel(channel);
      if (!channelValidation.success) {
        const embed = createErrorEmbed({
          title: TICKET_MESSAGES.ERRORS.NOT_FOUND_CHANNEL.title,
          description: TICKET_MESSAGES.ERRORS.NOT_FOUND_CHANNEL.description(channelId)
        });
        return message.reply({ embeds: [embed] });
      }

      // Validation: Validate category exists and type
      const category = await client.channels.fetch(categoryId).catch(() => null);
      const categoryValidation = validationService.validateCategory(category);
      if (!categoryValidation.success) {
        const embed = createErrorEmbed({
          title: TICKET_MESSAGES.ERRORS.NOT_FOUND_CATEGORY.title,
          description: TICKET_MESSAGES.ERRORS.NOT_FOUND_CATEGORY.description(categoryId)
        });
        return message.reply({ embeds: [embed] });
      }

      // Validation: Check bot permissions in channel
      const channelPermValidation = validationService.validateChannelPermissions(
        channel,
        client.user
      );
      if (!channelPermValidation.success) {
        const embed = createErrorEmbed(TICKET_MESSAGES.ERRORS.MISSING_PERMISSIONS_CHANNEL);
        return message.reply({ embeds: [embed] });
      }

      // Validation: Check bot permissions in category
      const botMember = await message.guild.members.fetch(client.user.id);
      const categoryPermValidation = validationService.validateCategoryPermissions(
        category,
        botMember
      );
      if (!categoryPermValidation.success) {
        const embed = createErrorEmbed(TICKET_MESSAGES.ERRORS.MISSING_PERMISSIONS_CATEGORY);
        return message.reply({ embeds: [embed] });
      }

      // Create guide embed
      const guideEmbed = createInfoEmbed(TICKET_MESSAGES.EMBEDS.FEEDBACK_SETUP);

      // Create button
      const buttonsRow = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId(BUTTON_PREFIXES.FEEDBACK_SUBMIT)
          .setLabel(TICKET_MESSAGES.BUTTON_LABELS.FEEDBACK_SUBMIT)
          .setStyle(ButtonStyle.Primary)
      );

      // Send embed to channel
      await channel.send({
        embeds: [guideEmbed],
        components: [buttonsRow]
      });

      // Save config
      const result = await ticketService.setupConfig(
        message.guild.id,
        channelId,
        categoryId,
        'feedback'
      );

      if (!result.success) {
        const embed = createErrorEmbed(TICKET_MESSAGES.ERRORS.CANNOT_SETUP);
        return message.reply({ embeds: [embed] });
      }

      // Success message
      const successEmbed = createSuccessEmbed({
        ...TICKET_MESSAGES.SUCCESS.SETUP_COMPLETE,
        fields: [
          {
            name: 'Kênh góp ý',
            value: `<#${channelId}>`,
            inline: true
          },
          {
            name: 'Danh mục ticket',
            value: `<#${categoryId}>`,
            inline: true
          }
        ]
      });

      await message.reply({ embeds: [successEmbed] });
    } catch (error) {
      console.error('[FEEDBACKSETUP] Command error:', error);
      const errorEmbed = createErrorEmbed(TICKET_MESSAGES.ERRORS.CANNOT_SETUP);
      await message.reply({ embeds: [errorEmbed] });
    }
  }
};
