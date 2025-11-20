/**
 * whlist - List All Webhooks Command
 * Displays all webhooks in the server
 */

import {
  createErrorEmbed,
  createInfoEmbed,
  createWarningEmbed
} from '../../../utils/createEmbed.js';
import { hasManageWebhooksPermission } from '../../../utils/checkPermissions.js';
import { logger } from '../../../utils/logger.js';
import { formatWebhookList } from '../utils/helpers.js';
import { MESSAGES as MESSAGES } from '../utils/messages.js';
import { EMBED_LIMITS } from '../utils/constants.js';
import { webhookRepository } from '../repositories/index.js';

export default {
  name: 'whlist',
  aliases: ['whs'],
  description: 'Hiển thị danh sách tất cả webhook trong server',

  async execute(message) {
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

      // Query all webhooks for guild
      const result = await webhookRepository.findByGuild(message.guild.id, {
        sort: { createdAt: -1 } // Newest first
      });

      if (!result.success) {
        const embed = createErrorEmbed({
          title: MESSAGES.ERRORS.CANNOT_LOAD_LIST.title,
          description: MESSAGES.ERRORS.CANNOT_LOAD_LIST.description
        });
        return message.reply({ embeds: [embed] });
      }

      const webhooks = result.data;

      // Check if there are any webhooks
      if (webhooks.length === 0) {
        const embed = createWarningEmbed({
          title: MESSAGES.WARNINGS.NO_WEBHOOKS.title,
          description: MESSAGES.WARNINGS.NO_WEBHOOKS.description
        });
        return message.reply({ embeds: [embed] });
      }

      // Format webhook list
      const webhookChunks = formatWebhookList(webhooks);

      // Create embed
      const embed = createInfoEmbed({
        title: MESSAGES.INFO.LIST_TITLE,
        description: `Server **${message.guild.name}** có tổng cộng **${webhooks.length}** webhook`,
        fields: [],
        footer: {
          text: MESSAGES.INFO.USAGE_GUIDE
        },
        hasTimestamp: true
      });

      // Add fields (Discord limit: 25 fields per embed)
      let fieldCount = 0;

      for (let i = 0; i < webhookChunks.length && fieldCount < EMBED_LIMITS.MAX_FIELDS; i++) {
        const fieldName = fieldCount === 0 ? 'Danh sách webhook' : `Webhook (tiếp)`;
        embed.addFields({
          name: fieldName,
          value: webhookChunks[i],
          inline: false
        });
        fieldCount++;
      }

      // Add detail fields if not too many webhooks
      if (webhooks.length <= EMBED_LIMITS.MAX_WEBHOOKS_DETAILED) {
        const detailFields = webhooks
          .slice(0, EMBED_LIMITS.MAX_WEBHOOKS_DETAILED)
          .map((webhook, index) => ({
            name: `Webhook #${index + 1}`,
            value:
              `**ID:** \`${webhook.webhookId}\`\n` +
              `**Tên:** ${webhook.name}\n` +
              `**Người tạo:** <@${webhook.createdBy}>\n` +
              `**Ngày tạo:** <t:${Math.floor(new Date(webhook.createdAt).getTime() / 1000)}:R>`,
            inline: true
          }));

        // Only add if not exceeding field limit
        if (fieldCount + Math.ceil(detailFields.length / 3) <= EMBED_LIMITS.MAX_FIELDS) {
          embed.addFields(detailFields);
        }
      }

      await message.reply({ embeds: [embed] });

      // Log
      logger.info(`📋 [whlist] Displayed ${webhooks.length} webhooks`, {
        module: 'WhListCommand',
        function: 'execute',
        user: message.author?.id,
        webhooksCount: webhooks.length
      });
    } catch (error) {
      logger.error('❌ [whlist] Unexpected error', error, {
        module: 'WhListCommand',
        function: 'execute',
        user: message.author?.id
      });
      const errorEmbed = createErrorEmbed({
        title: MESSAGES.ERRORS.CANNOT_LOAD_LIST.title,
        description: MESSAGES.ERRORS.CANNOT_LOAD_LIST.description
      });
      await message.reply({ embeds: [errorEmbed] }).catch(() => {});
    }
  }
};
