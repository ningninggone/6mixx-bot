import {
  createErrorEmbed,
  createInfoEmbed,
  createWarningEmbed,
} from '../../utils/createEmbed.js';
import { hasAdministratorPermission } from '../../utils/checkPermissions.js';
import { getGuildWebhooks, formatWebhookList } from './utils/webhookHelpers.js';
import { MESSAGES } from '../../messages/webhook.js';

export default {
  name: 'whlist',
  aliases: ['whl', 'webhooklist'],
  description: 'Hiển thị danh sách tất cả webhook trong server',

  async execute(message) {
    try {
      // Validation 1: Kiểm tra quyền Administrator
      if (!hasAdministratorPermission(message.member)) {
        const embed = createErrorEmbed(MESSAGES.ERRORS.INSUFFICIENT_PERMISSION_LIST);
        return message.reply({ embeds: [embed] });
      }

      // Query tất cả webhooks của guild
      const webhooks = await getGuildWebhooks(message.guild.id, {
        sort: { createdAt: -1 }, // Mới nhất trước
      });

      // Kiểm tra có webhook nào không
      if (webhooks.length === 0) {
        const embed = createWarningEmbed(MESSAGES.WARNINGS.NO_WEBHOOKS);
        return message.reply({ embeds: [embed] });
      }

      // Format danh sách webhooks
      const webhookChunks = formatWebhookList(webhooks);

      // Tạo embed
      const embed = createInfoEmbed({
        title: MESSAGES.INFO.LIST_TITLE,
        description: `Server **${message.guild.name}** có tổng cộng **${webhooks.length}** webhook`,
        fields: [],
        footer: {
          text: MESSAGES.INFO.USAGE_GUIDE,
        },
        hasTimestamp: true,
      });

      // Chia thành các fields nếu cần (Discord limit 25 fields per embed)
      const maxFields = 25;
      let fieldCount = 0;

      for (let i = 0; i < webhookChunks.length && fieldCount < maxFields; i++) {
        const fieldName = fieldCount === 0 ? 'Danh sách webhook' : `Webhook (tiếp)`;
        embed.addFields({
          name: fieldName,
          value: webhookChunks[i],
          inline: false,
        });
        fieldCount++;
      }

      // Thêm thông tin chi tiết nếu không quá nhiều
      if (webhooks.length <= 10) {
        const detailFields = webhooks.slice(0, 10).map((webhook, index) => ({
          name: `Webhook #${index + 1}`,
          value:
            `**ID:** \`${webhook.webhookId}\`\n` +
            `**Tên:** ${webhook.name}\n` +
            `**Người tạo:** <@${webhook.createdBy}>\n` +
            `**Ngày tạo:** <t:${Math.floor(new Date(webhook.createdAt).getTime() / 1000)}:R>`,
          inline: true,
        }));

        // Chỉ thêm nếu không vượt quá limit fields
        if (fieldCount + Math.ceil(detailFields.length / 3) <= maxFields) {
          embed.addFields(detailFields);
        }
      }

      await message.reply({ embeds: [embed] });

      // Log
      console.log(
        `📋 Webhook list displayed: ${webhooks.length} webhooks for ${message.author.tag} in ${message.guild.name}`
      );
    } catch (error) {
      console.error('❌ Lỗi lệnh whlist:', error);
      const errorEmbed = createErrorEmbed(MESSAGES.ERRORS.CANNOT_LOAD_LIST);
      await message.reply({ embeds: [errorEmbed] }).catch(() => {});
    }
  },
};
