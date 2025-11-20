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
import { logger } from '../../../utils/logger.js';

// Feature imports
import { ticketService, validationService } from '../services/index.js';
import { MESSAGES } from '../utils/messages.js';
import { BUTTON_PREFIXES } from '../utils/constants.js';

export default {
  name: 'feedbacksetup',
  aliases: [],
  description: 'Setup kênh góp ý và tạo embed hướng dẫn',

  async execute(message, args, client) {
    try {
      if (!hasAdministratorPermission(message.member)) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: MESSAGES.PERMISSIONS.NO_PERMISSION.TITLE,
              description: MESSAGES.PERMISSIONS.NO_PERMISSION.DESCRIPTION('Quản Trị')
            })
          ]
        });
      }

      // Validation: Check arguments
      const argsValidation = validationService.validateSetupArgs(args);
      if (!argsValidation.success) {
        const embed = createWarningEmbed({
          ...MESSAGES.WARNINGS.MISSING_ARGS_SETUP,
          fields: [MESSAGES.FIELDS.USAGE_FEEDBACK_SETUP, MESSAGES.FIELDS.EXAMPLE_FEEDBACK_SETUP]
        });
        return message.reply({ embeds: [embed] });
      }

      const { channelId, categoryId } = argsValidation.data;

      // Validation: Validate channel exists and type
      const channel = await client.channels.fetch(channelId).catch(() => null);
      const channelValidation = validationService.validateChannel(channel);
      if (!channelValidation.success) {
        const embed = createErrorEmbed({
          title: MESSAGES.ERRORS.NOT_FOUND_CHANNEL.title,
          description: MESSAGES.ERRORS.NOT_FOUND_CHANNEL.description(channelId)
        });
        return message.reply({ embeds: [embed] });
      }

      // Validation: Validate category exists and type
      const category = await client.channels.fetch(categoryId).catch(() => null);
      const categoryValidation = validationService.validateCategory(category);
      if (!categoryValidation.success) {
        const embed = createErrorEmbed({
          title: MESSAGES.ERRORS.NOT_FOUND_CATEGORY.title,
          description: MESSAGES.ERRORS.NOT_FOUND_CATEGORY.description(categoryId)
        });
        return message.reply({ embeds: [embed] });
      }

      // Validation: Check bot permissions in channel
      const channelPermValidation = validationService.validateChannelPermissions(
        channel,
        client.user
      );
      if (!channelPermValidation.success) {
        const embed = createErrorEmbed({
          title: MESSAGES.ERRORS.MISSING_PERMISSIONS_CHANNEL.TITLE,
          description: MESSAGES.ERRORS.MISSING_PERMISSIONS_CHANNEL.DESCRIPTION
        });
        return message.reply({ embeds: [embed] });
      }

      // Validation: Check bot permissions in category
      const botMember = await message.guild.members.fetch(client.user.id);
      const categoryPermValidation = validationService.validateCategoryPermissions(
        category,
        botMember
      );
      if (!categoryPermValidation.success) {
        const embed = createErrorEmbed({
          title: MESSAGES.ERRORS.MISSING_PERMISSIONS_CATEGORY.TITLE,
          description: MESSAGES.ERRORS.MISSING_PERMISSIONS_CATEGORY.DESCRIPTION
        });
        return message.reply({ embeds: [embed] });
      }

      // Create guide embed
      const guideEmbed = createInfoEmbed({
        title: MESSAGES.EMBEDS.FEEDBACK_SETUP.TITLE,
        description: MESSAGES.EMBEDS.FEEDBACK_SETUP.DESCRIPTION,
        fields: MESSAGES.EMBEDS.FEEDBACK_SETUP.FIELDS,
        footer: MESSAGES.EMBEDS.FEEDBACK_SETUP.FOOTER
      });

      // Create button
      const buttonsRow = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId(BUTTON_PREFIXES.FEEDBACK_SUBMIT)
          .setLabel(MESSAGES.BUTTON_LABELS.FEEDBACK_SUBMIT)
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
        const embed = createErrorEmbed({
          title: MESSAGES.ERRORS.CANNOT_SETUP.TITLE,
          description: MESSAGES.ERRORS.CANNOT_SETUP.DESCRIPTION
        });
        return message.reply({ embeds: [embed] });
      }

      // Success message
      const successEmbed = createSuccessEmbed({
        ...MESSAGES.SUCCESS.SETUP_COMPLETE,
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
      logger.error('[FEEDBACKSETUP] Command error', error, {
        module: 'FeedbackSetupCommand',
        function: 'execute',
        user: message.author?.id
      });
      const errorEmbed = createErrorEmbed({
        title: MESSAGES.ERRORS.CANNOT_SETUP.TITLE,
        description: MESSAGES.ERRORS.CANNOT_SETUP.DESCRIPTION
      });
      await message.reply({ embeds: [errorEmbed] });
    }
  }
};
