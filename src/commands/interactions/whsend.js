import { SlashCommandBuilder, EmbedBuilder } from 'discord.js';
import Webhook from '../../database/models/Webhook.js';
import { isModerationManager } from '../../utils/checkPermissions.js';
import {
  validateWebhookUrl,
  getWebhookErrorMessage,
} from '../../utils/webhookUtils.js';

export default {
  data: new SlashCommandBuilder()
    .setName('whsend')
    .setDescription('Gửi tin nhắn qua webhook')
    .addStringOption((option) =>
      option
        .setName('webhook')
        .setDescription('Webhook đang được lưu trữ')
        .setRequired(true)
        .setAutocomplete(true)
    )
    .addStringOption((option) =>
      option
        .setName('message')
        .setDescription('Nội dung tin nhắn')
        .setRequired(true)
    )
    .addAttachmentOption((option) =>
      option
        .setName('attachment1')
        .setDescription('File đính kèm 1')
        .setRequired(false)
    )
    .addAttachmentOption((option) =>
      option
        .setName('attachment2')
        .setDescription('File đính kèm 2')
        .setRequired(false)
    )
    .addAttachmentOption((option) =>
      option
        .setName('attachment3')
        .setDescription('File đính kèm 3')
        .setRequired(false)
    )
    .addAttachmentOption((option) =>
      option
        .setName('attachment4')
        .setDescription('File đính kèm 4')
        .setRequired(false)
    ),

  async autocomplete(interaction) {
    try {
      const focusedOption = interaction.options.getFocused(true);

      if (focusedOption.name === 'webhook') {
        // Lấy danh sách webhooks của server này
        const webhooks = await Webhook.find({
          guildId: interaction.guild.id,
        }).limit(25); // Limit để tránh quá nhiều choices

        const choices = webhooks.map((webhook) => ({
          name: webhook.name,
          value: webhook.webhookId,
        }));

        // Filter dựa trên input
        const filtered = choices.filter(
          (choice) =>
            choice.name
              .toLowerCase()
              .includes(focusedOption.value.toLowerCase()) ||
            choice.value
              .toLowerCase()
              .includes(focusedOption.value.toLowerCase())
        );

        await interaction.respond(filtered.slice(0, 25));
      }
    } catch (error) {
      console.error('[WHSendAutocompleteError]:', error);
      await interaction.respond([]);
    }
  },

  async execute(interaction) {
    try {
      // Kiểm tra quyền Moderate Members
      if (!isModerationManager(interaction)) {
        return interaction.reply({
          content: 'Bạn không có quyền sử dụng lệnh này!',
          ephemeral: true,
        });
      }

      const webhookId = interaction.options.getString('webhook');
      const content = interaction.options.getString('message');

      // Lấy attachments
      const attachments = [];
      for (let i = 1; i <= 4; i++) {
        const attachment = interaction.options.getAttachment(`attachment${i}`);
        if (attachment) {
          attachments.push({
            url: attachment.url,
            name: attachment.name,
          });
        }
      }

      // Tìm webhook trong database
      const webhookData = await Webhook.findOne({
        webhookId,
        guildId: interaction.guild.id,
      });

      if (!webhookData) {
        return interaction.reply({
          content: `Không tìm thấy webhook với ID \`${webhookId}\` trong server này!`,
          ephemeral: true,
        });
      }

      // Chuẩn bị payload cho webhook
      const payload = {
        content: content,
        username: webhookData.name,
        avatar_url: webhookData.avatarUrl,
      };

      // Thêm attachments nếu có
      if (attachments.length > 0) {
        // Nếu có nhiều file, thêm tên vào content
        if (attachments.length > 1) {
          payload.content +=
            '\n\n**Đính kèm:**\n' +
            attachments.map((att) => att.name).join('\n');
        }

        // Thêm URLs vào content
        payload.content += '\n' + attachments.map((att) => att.url).join('\n');
      }

      // Validate webhook URL trước khi gửi
      const validation = await validateWebhookUrl(webhookData.webhookUrl);
      if (!validation.isValid) {
        return interaction.reply({
          content: `❌ ${validation.error}!\nHãy kiểm tra webhook và thử lại.`,
          ephemeral: true,
        });
      }

      try {
        // Gửi qua webhook
        const response = await fetch(webhookData.webhookUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payload),
        });

        if (!response.ok) {
          const errorMessage = getWebhookErrorMessage(response.status);
          return interaction.reply({
            content: `❌ ${errorMessage}!`,
            ephemeral: true,
          });
        }

        // Phản hồi thành công
        const embed = new EmbedBuilder()
          .setColor('#00FF00')
          .setTitle('Tin nhắn đã được gửi')
          .addFields(
            {
              name: 'Webhook',
              value: `${webhookData.webhookId} - ${webhookData.name}`,
              inline: true,
            },
            {
              name: 'Kênh',
              value: interaction.channel.toString(),
              inline: true,
            },
            {
              name: 'Người gửi',
              value: interaction.user.tag,
              inline: true,
            }
          )
          .setTimestamp();

        if (attachments.length > 0) {
          embed.addFields({
            name: 'Đính kèm',
            value: attachments.map((att) => att.name).join('\n'),
            inline: false,
          });
        }

        await interaction.reply({ embeds: [embed], ephemeral: true });

        // Log
        console.log(
          `Webhook message sent via slash: ${webhookId} by ${interaction.user.tag} in ${interaction.guild.name}`
        );
      } catch (webhookError) {
        console.error('[WebhookSendError]:', webhookError);
        return interaction.reply({
          content: `❌ Lỗi không mong muốn khi gửi tin nhắn: ${webhookError.message}`,
          ephemeral: true,
        });
      }
    } catch (error) {
      console.error('[WHSendSlashCommandError]:', error);
      await interaction.reply({
        content: 'Có lỗi xảy ra khi gửi tin nhắn!',
        ephemeral: true,
      });
    }
  },
};
