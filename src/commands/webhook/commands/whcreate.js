/**
 * whcreate - Create New Webhook Command
 * Creates a new webhook with custom name and avatar
 */

import {
  createErrorEmbed,
  createSuccessEmbed,
  createWarningEmbed
} from '../../../utils/createEmbed.js';
import { hasManageWebhooksPermission } from '../../../utils/checkPermissions.js';
import { logger } from '../../../utils/logger.js';
import { parseName } from '../utils/helpers.js';
import { MESSAGES as MESSAGES } from '../utils/messages.js';
import { webhookRepository, cacheRepository } from '../repositories/index.js';
import { validationService, webhookService } from '../services/index.js';

export default {
  name: 'whcreate',
  aliases: [],
  description: 'Tạo webhook mới cho server',

  async execute(message, args, client) {
    try {
      // Validation: Check Manage Webhooks permission
      if (!hasManageWebhooksPermission(message.member)) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: MESSAGES.PERMISSIONS.NO_PERMISSION.title,
              description: MESSAGES.PERMISSIONS.NO_PERMISSION.description('Quản Lý Webhook')
            })
          ]
        });
      }

      // Validation 2: Check arguments
      if (args.length < 3) {
        const embed = createWarningEmbed({
          ...MESSAGES.WARNINGS.MISSING_ARGS_CREATE,
          fields: [MESSAGES.FIELDS.USAGE_CREATE, MESSAGES.FIELDS.EXAMPLE_CREATE]
        });
        return message.reply({ embeds: [embed] });
      }

      const [webhookId, rawName, avatarUrl] = args;

      // Validation 3: Validate webhook ID
      const idValidation = validationService.validateWebhookId(webhookId);
      if (!idValidation.success) {
        const embed = createErrorEmbed({
          title: MESSAGES.ERRORS.INVALID_WEBHOOK_ID.title,
          description: MESSAGES.ERRORS.INVALID_WEBHOOK_ID.description
        });
        return message.reply({ embeds: [embed] });
      }

      // Validation 4: Validate avatar URL
      const urlValidation = validationService.validateAvatarUrl(avatarUrl);
      if (!urlValidation.success) {
        const embed = createErrorEmbed({
          title: MESSAGES.ERRORS.INVALID_AVATAR_URL.title,
          description: MESSAGES.ERRORS.INVALID_AVATAR_URL.description
        });
        return message.reply({ embeds: [embed] });
      }

      // Validation 5: Check duplicate webhook ID in guild
      const existsCheck = await validationService.checkWebhookExists(
        webhookId.trim(),
        message.guild.id
      );
      if (!existsCheck.success) {
        const embed = createErrorEmbed({
          title: MESSAGES.ERRORS.CANNOT_CREATE_WEBHOOK.title,
          description: MESSAGES.ERRORS.CANNOT_CREATE_WEBHOOK.description
        });
        return message.reply({ embeds: [embed] });
      }

      if (existsCheck.exists) {
        const embed = createErrorEmbed({
          title: MESSAGES.ERRORS.WEBHOOK_ID_EXISTS.title,
          description: MESSAGES.ERRORS.WEBHOOK_ID_EXISTS.description(webhookId)
        });
        return message.reply({ embeds: [embed] });
      }

      // Validation 6: Check bot permissions in channel
      const channel = message.channel;
      const botMember = await message.guild.members.fetch(client.user.id);

      const permValidation = validationService.validateBotChannelPermissions(channel, botMember);
      if (!permValidation.success) {
        const embed = createErrorEmbed({
          title: MESSAGES.ERRORS.MISSING_PERMISSIONS_CHANNEL.title,
          description: MESSAGES.ERRORS.MISSING_PERMISSIONS_CHANNEL.description
        });
        return message.reply({ embeds: [embed] });
      }

      // Parse name from camelCase
      const parsedName = parseName(rawName);

      // Create webhook in Discord
      const createResult = await webhookService.createDiscordWebhook(
        channel,
        parsedName,
        avatarUrl,
        `Webhook created by ${message.author.tag} via whcreate command`
      );

      if (!createResult.success) {
        const errorCode = validationService.parseDiscordError({ code: createResult.errorCode });
        const errorMessage = MESSAGES.ERRORS[errorCode] || MESSAGES.ERRORS.CANNOT_CREATE_WEBHOOK;
        const embed = createErrorEmbed({
          title: errorMessage.title,
          description: errorMessage.description
        });
        return message.reply({ embeds: [embed] });
      }

      const webhook = createResult.data;

      // Save webhook to database
      const saveResult = await webhookRepository.create({
        webhookId: webhookId.trim(),
        webhookUrl: webhook.url,
        name: parsedName,
        avatarUrl,
        guildId: message.guild.id,
        createdBy: message.author.id
      });

      if (!saveResult.success) {
        logger.error('❌ [whcreate] Failed to save webhook to DB', null, {
          module: 'WhCreateCommand',
          function: 'execute',
          user: message.author?.id,
          error: saveResult.error
        });

        // Try to delete the Discord webhook we just created
        await webhookService.deleteDiscordWebhook(webhook.url);

        const embed = createErrorEmbed({
          title: MESSAGES.ERRORS.CANNOT_CREATE_WEBHOOK.title,
          description: MESSAGES.ERRORS.CANNOT_CREATE_WEBHOOK.description
        });
        return message.reply({ embeds: [embed] });
      }

      // Invalidate autocomplete cache for this guild
      cacheRepository.invalidateCache(message.guild.id);

      // Success response
      const successEmbed = createSuccessEmbed({
        ...MESSAGES.SUCCESS.WEBHOOK_CREATED,
        fields: [
          {
            name: 'ID Webhook',
            value: `\`${webhookId}\``,
            inline: true
          },
          {
            name: 'Tên hiển thị',
            value: parsedName,
            inline: true
          },
          {
            name: 'Kênh',
            value: `<#${channel.id}>`,
            inline: true
          },
          {
            name: 'Người tạo',
            value: message.author.tag,
            inline: true
          }
        ],
        thumbnail: avatarUrl
      });

      await message.reply({ embeds: [successEmbed] });

      // Log
      logger.info(`✅ [whcreate] Webhook created: ${webhookId} (${parsedName})`, {
        module: 'WhCreateCommand',
        function: 'execute',
        user: message.author?.id,
        webhookId
      });
    } catch (error) {
      logger.error('❌ [whcreate] Unexpected error', error, {
        module: 'WhCreateCommand',
        function: 'execute',
        user: message.author?.id
      });
      const errorEmbed = createErrorEmbed({
        title: MESSAGES.ERRORS.CANNOT_CREATE_WEBHOOK.title,
        description: MESSAGES.ERRORS.CANNOT_CREATE_WEBHOOK.description
      });
      await message.reply({ embeds: [errorEmbed] }).catch(() => {});
    }
  }
};
