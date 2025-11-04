import {
  createErrorEmbed,
  createSuccessEmbed,
  createWarningEmbed,
} from '../../utils/createEmbed.js';
import { hasAdministratorPermission } from '../../utils/checkPermissions.js';
import { Webhook } from '../../database/models/Webhook.js';
import { getWebhookById, deleteDiscordWebhook, invalidateWebhookAutocompleteCache } from './utils/webhookHelpers.js';
import { MESSAGES } from '../../messages/webhook.js';

export default {
  name: 'whremove',
  aliases: ['whr', 'whdelete', 'webhookremove'],
  description: 'Xóa webhook theo ID',

  async execute(message, args) {
    try {
      // Validation 1: Kiểm tra quyền Administrator (cần để xóa webhook)
      if (!hasAdministratorPermission(message.member)) {
        const embed = createErrorEmbed(MESSAGES.ERRORS.INSUFFICIENT_PERMISSION_REMOVE);
        return message.reply({ embeds: [embed] });
      }

      // Validation 2: Kiểm tra arguments
      if (args.length < 1) {
        const embed = createWarningEmbed({
          ...MESSAGES.WARNINGS.MISSING_ARGS_REMOVE,
          fields: [
            MESSAGES.FIELDS.USAGE_REMOVE,
            MESSAGES.FIELDS.EXAMPLE_REMOVE,
          ],
        });
        return message.reply({ embeds: [embed] });
      }

      const webhookId = args[0];

      // Validation 3: Query webhook từ DB
      const webhookData = await getWebhookById(webhookId, message.guild.id);
      if (!webhookData) {
        const embed = createErrorEmbed({
          title: MESSAGES.ERRORS.NOT_FOUND_WEBHOOK.title,
          description: MESSAGES.ERRORS.NOT_FOUND_WEBHOOK.description(webhookId),
        });
        return message.reply({ embeds: [embed] });
      }

      // Validation 4: Kiểm tra quyền xóa (chỉ người tạo hoặc admin)
      const isCreator = webhookData.createdBy === message.author.id;
      const isAdmin = message.member.permissions.has('Administrator');

      if (!isCreator && !isAdmin) {
        const embed = createErrorEmbed(MESSAGES.ERRORS.INSUFFICIENT_PERMISSION_REMOVE);
        return message.reply({ embeds: [embed] });
      }

      // Xóa webhook từ Discord API
      const discordDeleteSuccess = await deleteDiscordWebhook(webhookData.webhookUrl);

      // Xóa khỏi database (luôn thực hiện để đồng bộ)
      try {
        await Webhook.deleteOne({ _id: webhookData._id });

        // Invalidate autocomplete cache cho guild này
        invalidateWebhookAutocompleteCache(message.guild.id);

        // Success response
        const successEmbed = createSuccessEmbed({
          ...MESSAGES.SUCCESS.WEBHOOK_REMOVED,
          fields: [
            {
              name: 'ID Webhook',
              value: `\`${webhookId}\``,
              inline: true,
            },
            {
              name: 'Tên webhook',
              value: webhookData.name,
              inline: true,
            },
            {
              name: 'Người xóa',
              value: message.author.tag,
              inline: true,
            },
          ],
          thumbnail: webhookData.avatarUrl,
        });

        await message.reply({ embeds: [successEmbed] });

        // Log
        console.log(
          `🗑️ Webhook removed: ${webhookId} (${webhookData.name}) by ${message.author.tag} in ${message.guild.name}`
        );

        // Warning nếu không xóa được từ Discord
        if (!discordDeleteSuccess) {
          console.warn(`⚠️ Webhook ${webhookId} was removed from DB but may still exist in Discord`);
        }
      } catch (dbError) {
        console.error('❌ Lỗi xóa webhook khỏi DB:', dbError);

        // Nếu xóa DB thất bại nhưng đã xóa Discord thành công
        if (discordDeleteSuccess) {
          const embed = createErrorEmbed({
            title: 'XÓA WEBHOOK KHÔNG HOÀN CHỈNH',
            description:
              'Webhook đã được xóa khỏi Discord nhưng chưa được xóa khỏi hệ thống. Vui lòng thử lại hoặc liên hệ Quản trị viên.',
          });
          return message.reply({ embeds: [embed] });
        }

        const embed = createErrorEmbed(MESSAGES.ERRORS.CANNOT_DELETE_WEBHOOK);
        return message.reply({ embeds: [embed] });
      }
    } catch (error) {
      console.error('❌ Lỗi lệnh whremove:', error);
      const errorEmbed = createErrorEmbed(MESSAGES.ERRORS.CANNOT_DELETE_WEBHOOK);
      await message.reply({ embeds: [errorEmbed] }).catch(() => {});
    }
  },
};
