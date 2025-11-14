/**
 * cfssetup - Setup confession system
 */

// External dependencies
import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  PermissionFlagsBits
} from 'discord.js';
import { hasAdministratorPermission } from '../../../utils/checkPermissions.js';
import {
  createErrorEmbed,
  createSuccessEmbed,
  createWarningEmbed,
  createInfoEmbed
} from '../../../utils/createEmbed.js';

// Feature imports
import { confessionService, validationService } from '../services/index.js';
import { CONFESSION_MESSAGES } from '../utils/messages.js';
import { BUTTON_PREFIXES } from '../utils/constants.js';

export default {
  name: 'cfssetup',
  aliases: ['cfscaidat'],
  description: 'Setup kênh confession và tạo thread hướng dẫn',

  async execute(message, args, client) {
    try {
      // Validation: Check Administrator permission (SILENT FAIL)
      if (!hasAdministratorPermission(message.member)) {
        return;
      }

      // Validation: Check arguments
      if (args.length < 2) {
        const embed = createWarningEmbed({
          ...CONFESSION_MESSAGES.ERRORS.MISSING_ARGS_SETUP,
          fields: [CONFESSION_MESSAGES.FIELDS.USAGE_SETUP, CONFESSION_MESSAGES.FIELDS.EXAMPLE_SETUP]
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
            title: CONFESSION_MESSAGES.ERRORS.NOT_FOUND_CHANNEL.TITLE,
            description: CONFESSION_MESSAGES.ERRORS.NOT_FOUND_CHANNEL.DESCRIPTION(threadChannelId)
          };
        } else {
          errorMsg = CONFESSION_MESSAGES.ERRORS.INVALID_CHANNEL_TYPE_THREAD;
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
            title: CONFESSION_MESSAGES.ERRORS.NOT_FOUND_CHANNEL.TITLE,
            description: CONFESSION_MESSAGES.ERRORS.NOT_FOUND_CHANNEL.DESCRIPTION(approvalChannelId)
          };
        } else {
          errorMsg = CONFESSION_MESSAGES.ERRORS.INVALID_CHANNEL_TYPE_APPROVAL;
        }
        const embed = createErrorEmbed(errorMsg);
        return message.reply({ embeds: [embed] });
      }

      // Validate bot permissions in thread channel
      const threadPermValidation = validationService.validateBotPermissions(threadChannel, client.user, [
        PermissionFlagsBits.CreatePublicThreads,
        PermissionFlagsBits.SendMessagesInThreads,
        PermissionFlagsBits.ViewChannel
      ]);
      if (!threadPermValidation.success) {
        const embed = createErrorEmbed(CONFESSION_MESSAGES.ERRORS.MISSING_PERMISSIONS_THREAD);
        return message.reply({ embeds: [embed] });
      }

      // Validate bot permissions in approval channel
      const approvalPermValidation = validationService.validateBotPermissions(
        approvalChannel,
        client.user,
        [PermissionFlagsBits.SendMessages, PermissionFlagsBits.ViewChannel]
      );
      if (!approvalPermValidation.success) {
        const embed = createErrorEmbed(CONFESSION_MESSAGES.ERRORS.MISSING_PERMISSIONS_APPROVAL);
        return message.reply({ embeds: [embed] });
      }

      // Create guide embed
      const guideEmbed = createInfoEmbed(CONFESSION_MESSAGES.EMBEDS.GUIDE);

      // Create submit buttons
      const buttonsRow = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId(`${BUTTON_PREFIXES.SUBMIT}named`)
          .setLabel(CONFESSION_MESSAGES.BUTTON_LABELS.SUBMIT_NAMED)
          .setStyle(ButtonStyle.Primary),
        new ButtonBuilder()
          .setCustomId(`${BUTTON_PREFIXES.SUBMIT}anonymous`)
          .setLabel(CONFESSION_MESSAGES.BUTTON_LABELS.SUBMIT_ANONYMOUS)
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
        const embed = createErrorEmbed(CONFESSION_MESSAGES.ERRORS.CANNOT_SETUP);
        return message.reply({ embeds: [embed] });
      }

      // Success message
      const successEmbed = createSuccessEmbed({
        ...CONFESSION_MESSAGES.SUCCESS.SETUP_COMPLETE,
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
      console.error('[CFSSETUP] Command error:', error);
      const errorEmbed = createErrorEmbed(CONFESSION_MESSAGES.ERRORS.CANNOT_SETUP);
      await message.reply({ embeds: [errorEmbed] }).catch(() => {});
    }
  }
};

