import { createErrorEmbed } from '../utils/createEmbed.js';
import { LOG_MESSAGES } from '../commands/log/utils/messages.js';
import { guildRepository } from '../commands/log/index.js';
import { logger } from '../utils/logger.js';

function truncate(text, max = 1900) {
  if (!text) return '';
  return text.length > max ? text.slice(0, max) + '…' : text;
}

export default {
  name: 'messageDelete',

  async execute(message) {
    try {
      // Bỏ qua DM hoặc thiếu guild
      if (!message?.guild) return;

      // Bỏ qua bot và webhooks
      const author = message.author;
      if (author?.bot || message.webhookId) return;

      // Lấy config kênh log từ cache
      const channelId = await guildRepository.getMessageLogChannelId(message.guild.id);
      if (!channelId) return; // Chưa cấu hình → bỏ qua

      // Kiểm tra kênh nguồn (nếu có cấu hình)
      const sourceIds = await guildRepository.getMessageLogSourceChannelIds(message.guild.id);
      if (Array.isArray(sourceIds) && sourceIds.length > 0) {
        if (!sourceIds.includes(message.channel.id)) return;
      }

      const logChannel = message.guild.channels.cache.get(channelId);
      if (!logChannel) return;

      // Chuẩn bị dữ liệu
      const userMention = author ? `<@${author.id}>` : 'Không xác định';
      const content = message.content ? truncate(message.content) : null;

      const attachmentInfo = message.attachments?.size
        ? Array.from(message.attachments.values())
            .slice(0, 5)
            .map(a => `- ${a.name} (${a.url})`)
            .join('\n')
        : null;

      const fields = [
        {
          name: LOG_MESSAGES.INFO.FIELDS.AUTHOR,
          value: userMention,
          inline: true
        },
        {
          name: LOG_MESSAGES.INFO.FIELDS.CHANNEL,
          value: `<#${message.channel.id}>`,
          inline: true
        }
      ];

      if (content) {
        fields.push({
          name: LOG_MESSAGES.INFO.FIELDS.CONTENT,
          value: content,
          inline: false
        });
      }

      if (attachmentInfo) {
        fields.push({
          name: LOG_MESSAGES.INFO.FIELDS.ATTACHMENTS,
          value: attachmentInfo,
          inline: false
        });
      }

      const embed = createErrorEmbed({
        title: LOG_MESSAGES.INFO.DELETE_TITLE,
        fields,
        hasTimestamp: true
      });

      await logChannel.send({ embeds: [embed] }).catch(() => {});
    } catch (error) {
      logger.error('Lỗi xử lý messageDelete', error, {
        module: 'MessageDelete',
        function: 'execute',
        guild: message?.guild?.id,
        channel: message?.channel?.id,
        messageId: message?.id
      });
    }
  }
};
