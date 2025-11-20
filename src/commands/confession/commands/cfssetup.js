/**
 * cfssetup - Setup confession system
 */

// External dependencies
import { ActionRowBuilder, ButtonBuilder, ButtonStyle, PermissionFlagsBits } from 'discord.js';
import { hasAdministratorPermission } from '../../../utils/checkPermissions.js';
import {
  createErrorEmbed,
  createSuccessEmbed,
  createWarningEmbed,
  createInfoEmbed
} from '../../../utils/createEmbed.js';

// Feature imports
import { confessionService, validationService } from '../services/index.js';
import { MESSAGES } from '../utils/messages.js';
import { BUTTON_PREFIXES } from '../utils/config.js';
import { logger } from '../../../utils/logger.js';

export default {
  name: 'cfssetup',
  aliases: [],
  description: 'Setup kênh confession và tạo thread hướng dẫn',

  async execute(message, args, client) {
    try {
      // Validation: Check Manage Channels permission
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
      if (args.length < 2) {
        const embed = createWarningEmbed({
          ...MESSAGES.ERRORS.MISSING_ARGS_SETUP,
          fields: [MESSAGES.FIELDS.USAGE_SETUP, MESSAGES.FIELDS.EXAMPLE_SETUP]
        });
        return message.reply({ embeds: [embed] });
      }

      const [threadChannelId, approvalChannelId] = args;

      // Validate thread channel
      const threadChannel = await client.channels.fetch(threadChannelId).catch(() => null);
      const threadValidation = validationService.validateForumChannel(threadChannel);
      if (!threadValidation.success) {
        let errorMsg;
        if (!threadChannel) {
          errorMsg = {
            title: MESSAGES.ERRORS.NOT_FOUND_CHANNEL.TITLE,
            description: MESSAGES.ERRORS.NOT_FOUND_CHANNEL.DESCRIPTION(threadChannelId)
          };
        } else {
          errorMsg = MESSAGES.ERRORS.INVALID_CHANNEL_TYPE_THREAD;
        }
        const embed = createErrorEmbed(errorMsg);
        return message.reply({ embeds: [embed] });
      }

      // Validate approval channel
      const approvalChannel = await client.channels.fetch(approvalChannelId).catch(() => null);
      const approvalValidation = validationService.validateTextChannel(approvalChannel);
      if (!approvalValidation.success) {
        let errorMsg;
        if (!approvalChannel) {
          errorMsg = {
            title: MESSAGES.ERRORS.NOT_FOUND_CHANNEL.TITLE,
            description: MESSAGES.ERRORS.NOT_FOUND_CHANNEL.DESCRIPTION(approvalChannelId)
          };
        } else {
          errorMsg = MESSAGES.ERRORS.INVALID_CHANNEL_TYPE_APPROVAL;
        }
        const embed = createErrorEmbed(errorMsg);
        return message.reply({ embeds: [embed] });
      }

      // Validate bot permissions in thread channel
      const threadPermValidation = validationService.validateBotPermissions(
        threadChannel,
        client.user,
        [
          PermissionFlagsBits.CreatePublicThreads,
          PermissionFlagsBits.SendMessagesInThreads,
          PermissionFlagsBits.ViewChannel
        ]
      );
      if (!threadPermValidation.success) {
        const embed = createErrorEmbed({
          title: MESSAGES.ERRORS.MISSING_PERMISSIONS_THREAD.TITLE,
          description: MESSAGES.ERRORS.MISSING_PERMISSIONS_THREAD.DESCRIPTION
        });
        return message.reply({ embeds: [embed] });
      }

      // Validate bot permissions in approval channel
      const approvalPermValidation = validationService.validateBotPermissions(
        approvalChannel,
        client.user,
        [PermissionFlagsBits.SendMessages, PermissionFlagsBits.ViewChannel]
      );
      if (!approvalPermValidation.success) {
        const embed = createErrorEmbed({
          title: MESSAGES.ERRORS.MISSING_PERMISSIONS_APPROVAL.TITLE,
          description: MESSAGES.ERRORS.MISSING_PERMISSIONS_APPROVAL.DESCRIPTION
        });
        return message.reply({ embeds: [embed] });
      }

      // Create guide embed
      const guideEmbed = createInfoEmbed({
        title: MESSAGES.EMBEDS.GUIDE.TITLE,
        description: MESSAGES.EMBEDS.GUIDE.DESCRIPTION,
        fields: MESSAGES.EMBEDS.GUIDE.FIELDS,
        footer: MESSAGES.EMBEDS.GUIDE.FOOTER
      });

      // Create submit buttons
      const buttonsRow = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId(`${BUTTON_PREFIXES.SUBMIT}named`)
          .setLabel(MESSAGES.BUTTON_LABELS.SUBMIT_NAMED)
          .setStyle(ButtonStyle.Primary),
        new ButtonBuilder()
          .setCustomId(`${BUTTON_PREFIXES.SUBMIT}anonymous`)
          .setLabel(MESSAGES.BUTTON_LABELS.SUBMIT_ANONYMOUS)
          .setStyle(ButtonStyle.Secondary)
      );

      // Create thread in forum channel
      const thread = await threadChannel.threads.create({
        name: '💌 HƯỚNG DẪN CHI TIẾT CÁCH GỬI CONFESSION 💌',
        message: {
          embeds: [guideEmbed],
          components: [buttonsRow]
        },
        autoArchiveDuration: 1440 // 24 hours
      });

      // Save config using service
      const config = {
        guideThreadId: thread.id,
        approvalChannelId,
        postThreadChannelId: threadChannelId
      };

      const saveResult = await confessionService.saveConfessionConfig(message.guild.id, config);

      if (!saveResult.success) {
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
            name: 'Thread hướng dẫn',
            value: `<#${thread.id}>`,
            inline: true
          },
          {
            name: 'Kênh duyệt',
            value: `<#${approvalChannelId}>`,
            inline: true
          }
        ]
      });

      await message.reply({ embeds: [successEmbed] });
    } catch (error) {
      logger.error('[CFSSETUP] Command error', error, {
        module: 'CfsSetupCommand',
        function: 'execute',
        user: message.author?.id
      });
      const errorEmbed = createErrorEmbed({
        title: MESSAGES.ERRORS.CANNOT_SETUP.TITLE,
        description: MESSAGES.ERRORS.CANNOT_SETUP.DESCRIPTION
      });
      await message.reply({ embeds: [errorEmbed] }).catch(() => {});
    }
  }
};
