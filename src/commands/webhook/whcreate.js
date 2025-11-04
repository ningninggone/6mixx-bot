import {
  createErrorEmbed,
  createSuccessEmbed,
  createWarningEmbed,
} from '../../utils/createEmbed.js';
import { hasManageWebhooksPermission } from '../../utils/checkPermissions.js';
import { Webhook } from '../../database/models/Webhook.js';
import {
  parseName,
  validateWebhookId,
  validateAvatarUrl,
  invalidateWebhookAutocompleteCache,
} from './utils/webhookHelpers.js';
import { MESSAGES } from '../../messages/webhook.js';

export default {
  name: 'whcreate',
  aliases: ['whc', 'webhookcreate'],
  description: 'Tạo webhook mới cho server',

  async execute(message, args, client) {
    try {
      // Validation 1: Kiểm tra quyền Manage Webhooks
      if (!hasManageWebhooksPermission(message.member)) {
        const embed = createErrorEmbed(MESSAGES.ERRORS.INSUFFICIENT_PERMISSION_CREATE);
        return message.reply({ embeds: [embed] });
      }

      // Validation 2: Kiểm tra arguments
      if (args.length < 3) {
        const embed = createWarningEmbed({
          ...MESSAGES.WARNINGS.MISSING_ARGS_CREATE,
          fields: [
            MESSAGES.FIELDS.USAGE_CREATE,
            MESSAGES.FIELDS.EXAMPLE_CREATE,
          ],
        });
        return message.reply({ embeds: [embed] });
      }

      const [webhookId, rawName, avatarUrl] = args;

      // Validation 3: Validate webhook ID
      if (!validateWebhookId(webhookId)) {
        const embed = createErrorEmbed(MESSAGES.ERRORS.INVALID_WEBHOOK_ID);
        return message.reply({ embeds: [embed] });
      }

      // Validation 4: Validate avatar URL
      if (!validateAvatarUrl(avatarUrl)) {
        const embed = createErrorEmbed(MESSAGES.ERRORS.INVALID_AVATAR_URL);
        return message.reply({ embeds: [embed] });
      }

      // Validation 5: Check duplicate webhook ID trong guild
      const existingWebhook = await Webhook.findOne({
        webhookId: webhookId.trim(),
        guildId: message.guild.id,
      });

      if (existingWebhook) {
        const embed = createErrorEmbed({
          title: MESSAGES.ERRORS.WEBHOOK_ID_EXISTS.title,
          description: MESSAGES.ERRORS.WEBHOOK_ID_EXISTS.description(webhookId),
        });
        return message.reply({ embeds: [embed] });
      }

      // Validation 6: Kiểm tra bot có quyền tạo webhook trong kênh
      const channel = message.channel;
      const botMember = await message.guild.members.fetch(client.user.id);

      if (!channel.permissionsFor(botMember).has(['ManageWebhooks', 'ViewChannel'])) {
        const embed = createErrorEmbed(MESSAGES.ERRORS.MISSING_PERMISSIONS_CHANNEL);
        return message.reply({ embeds: [embed] });
      }

      // Parse tên từ camelCase
      const parsedName = parseName(rawName);

      // Tạo webhook trong Discord
      let webhook;
      try {
        webhook = await channel.createWebhook({
          name: parsedName,
          avatar: avatarUrl,
          reason: `Webhook created by ${message.author.tag} via whcreate command`,
        });
      } catch (webhookError) {
        console.error('❌ Lỗi tạo webhook Discord:', webhookError);

        // Handle specific Discord API errors
        if (webhookError.code === 30007) { // Maximum webhooks per channel reached
          const embed = createErrorEmbed(MESSAGES.ERRORS.MAX_WEBHOOKS_REACHED);
          return message.reply({ embeds: [embed] });
        }

        if (webhookError.code === 50013) { // Missing permissions
          const embed = createErrorEmbed(MESSAGES.ERRORS.MISSING_PERMISSIONS_CHANNEL);
          return message.reply({ embeds: [embed] });
        }

        // Generic error
        const embed = createErrorEmbed(MESSAGES.ERRORS.CANNOT_CREATE_WEBHOOK);
        return message.reply({ embeds: [embed] });
      }

      // Lưu webhook vào database
      try {
        const webhookData = new Webhook({
          webhookId: webhookId.trim(),
          webhookUrl: webhook.url,
          name: parsedName,
          avatarUrl,
          guildId: message.guild.id,
          createdBy: message.author.id,
        });

        await webhookData.save();

        // Invalidate autocomplete cache cho guild này
        invalidateWebhookAutocompleteCache(message.guild.id);

        // Success response
        const successEmbed = createSuccessEmbed({
          ...MESSAGES.SUCCESS.WEBHOOK_CREATED,
          fields: [
            {
              name: 'ID Webhook',
              value: `\`${webhookId}\``,
              inline: true,
            },
            {
              name: 'Tên hiển thị',
              value: parsedName,
              inline: true,
            },
            {
              name: 'Kênh',
              value: `<#${channel.id}>`,
              inline: true,
            },
            {
              name: 'Người tạo',
              value: message.author.tag,
              inline: true,
            },
          ],
          thumbnail: avatarUrl,
        });

        await message.reply({ embeds: [successEmbed] });

        // Log
        console.log(
          `✅ Webhook created: ${webhookId} (${parsedName}) by ${message.author.tag} in ${message.guild.name}`
        );
      } catch (dbError) {
        console.error('❌ Lỗi lưu webhook vào DB:', dbError);

        // Try to delete the webhook we just created
        try {
          await webhook.delete();
        } catch (deleteError) {
          console.error('❌ Không thể xóa webhook sau khi lỗi DB:', deleteError);
        }

        const embed = createErrorEmbed(MESSAGES.ERRORS.CANNOT_CREATE_WEBHOOK);
        return message.reply({ embeds: [embed] });
      }
    } catch (error) {
      console.error('❌ Lỗi lệnh whcreate:', error);
      const errorEmbed = createErrorEmbed(MESSAGES.ERRORS.CANNOT_CREATE_WEBHOOK);
      await message.reply({ embeds: [errorEmbed] }).catch(() => {});
    }
  },
};
