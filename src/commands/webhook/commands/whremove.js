/**
 * whremove - Remove Webhook Command
 * Deletes a webhook from both Discord and database
 */

import {
  createErrorEmbed,
  createSuccessEmbed,
  createWarningEmbed
} from '../../../utils/createEmbed.js';
import { hasManageWebhooksPermission } from '../../../utils/checkPermissions.js';
import { logger } from '../../../utils/logger.js';
import { MESSAGES as MESSAGES } from '../utils/messages.js';
import { webhookRepository, cacheRepository } from '../repositories/index.js';
import { validationService, webhookService } from '../services/index.js';

export default {
  name: 'whremove',
  aliases: [],
  description: 'Xóa webhook theo ID',

  async execute(message, args) {
    try {
      // Validation 1: Check Manage Webhooks permission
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
      if (args.length < 1) {
        const embed = createWarningEmbed({
          ...MESSAGES.WARNINGS.MISSING_ARGS_REMOVE,
          fields: [MESSAGES.FIELDS.USAGE_REMOVE, MESSAGES.FIELDS.EXAMPLE_REMOVE]
        });
        return message.reply({ embeds: [embed] });
      }

      const webhookId = args[0];

      // Validation 3: Query webhook from DB
      const findResult = await webhookRepository.findByIdAndGuild(webhookId, message.guild.id);
      if (!findResult.success) {
        const embed = createErrorEmbed({
          title: MESSAGES.ERRORS.CANNOT_DELETE_WEBHOOK.title,
          description: MESSAGES.ERRORS.CANNOT_DELETE_WEBHOOK.description
        });
        return message.reply({ embeds: [embed] });
      }

      if (!findResult.data) {
        const embed = createErrorEmbed({
          title: MESSAGES.ERRORS.NOT_FOUND_WEBHOOK.title,
          description: MESSAGES.ERRORS.NOT_FOUND_WEBHOOK.description(webhookId)
        });
        return message.reply({ embeds: [embed] });
      }

      const webhookData = findResult.data;

      // Validation 4: Check permission to remove (creator or admin)
      const permValidation = validationService.validateCanRemoveWebhook(
        webhookData,
        message.member
      );
      if (!permValidation.success) {
        const embed = createErrorEmbed({
          title: MESSAGES.ERRORS.INSUFFICIENT_PERMISSION_REMOVE.title,
          description: MESSAGES.ERRORS.INSUFFICIENT_PERMISSION_REMOVE.description
        });
        return message.reply({ embeds: [embed] });
      }

      // Delete webhook from Discord API
      const discordDeleteResult = await webhookService.deleteDiscordWebhook(webhookData.webhookUrl);

      // Delete from database (always do this to maintain sync)
      const dbDeleteResult = await webhookRepository.deleteById(webhookData._id);

      if (!dbDeleteResult.success) {
        logger.error('❌ [whremove] Failed to delete webhook from DB', null, {
          module: 'WhRemoveCommand',
          function: 'execute',
          user: message.author?.id,
          error: dbDeleteResult.error
        });

        // If Discord deletion succeeded but DB failed
        if (discordDeleteResult.success) {
          const embed = createErrorEmbed({
            title: MESSAGES.ERRORS.INCOMPLETE_DELETE.title,
            description: MESSAGES.ERRORS.INCOMPLETE_DELETE.description
          });
          return message.reply({ embeds: [embed] });
        }

        const embed = createErrorEmbed({
          title: MESSAGES.ERRORS.CANNOT_DELETE_WEBHOOK.title,
          description: MESSAGES.ERRORS.CANNOT_DELETE_WEBHOOK.description
        });
        return message.reply({ embeds: [embed] });
      }

      // Invalidate autocomplete cache for this guild
      cacheRepository.invalidateCache(message.guild.id);

      // Success response
      const successEmbed = createSuccessEmbed({
        ...MESSAGES.SUCCESS.WEBHOOK_REMOVED,
        fields: [
          {
            name: 'ID webhook',
            value: `\`${webhookId}\``,
            inline: true
          },
          {
            name: 'Tên webhook',
            value: webhookData.name,
            inline: true
          },
          {
            name: 'Người xóa',
            value: message.author.tag,
            inline: true
          }
        ],
        thumbnail: webhookData.avatarUrl
      });

      await message.reply({ embeds: [successEmbed] });

      // Log
      logger.info(`🗑️ [whremove] Webhook removed: ${webhookId} (${webhookData.name})`, {
        module: 'WhRemoveCommand',
        function: 'execute',
        user: message.author?.id,
        webhookId
      });

      // Warning if Discord deletion failed
      if (!discordDeleteResult.success) {
        logger.warn(
          '⚠️ [whremove] Webhook was removed from DB but may still exist in Discord',
          null,
          {
            module: 'WhRemoveCommand',
            function: 'execute',
            webhookId
          }
        );
      }
    } catch (error) {
      logger.error('❌ [whremove] Unexpected error', error, {
        module: 'WhRemoveCommand',
        function: 'execute',
        user: message.author?.id
      });
      const errorEmbed = createErrorEmbed({
        title: MESSAGES.ERRORS.CANNOT_DELETE_WEBHOOK.title,
        description: MESSAGES.ERRORS.CANNOT_DELETE_WEBHOOK.description
      });
      await message.reply({ embeds: [errorEmbed] }).catch(() => {});
    }
  }
};
