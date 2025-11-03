import { createInfoEmbed } from '../utils/createEmbed.js';
import { MESSAGE_LOG_MESSAGES } from '../messages/messagelog.js';
import {
  getCachedMessageLogChannelId,
  getCachedMessageLogSourceChannelIds,
} from '../utils/cacheManager.js';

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
      const channelId = await getCachedMessageLogChannelId(message.guild.id);
      if (!channelId) return; // Chưa cấu hình → bỏ qua

      // Kiểm tra kênh nguồn (nếu có cấu hình)
      const sourceIds = await getCachedMessageLogSourceChannelIds(
        message.guild.id
      );
      if (Array.isArray(sourceIds) && sourceIds.length > 0) {
        if (!sourceIds.includes(message.channel.id)) return;
      }

      const logChannel = message.guild.channels.cache.get(channelId);
      if (!logChannel) return;

      // Chuẩn bị dữ liệu
      const userTag = author
        ? `${author.tag} (${author.id})`
        : 'Không xác định';
      const content = message.content ? truncate(message.content) : null;

      const attachmentInfo = message.attachments?.size
        ? Array.from(message.attachments.values())
            .slice(0, 5)
            .map((a) => `- ${a.name} (${a.url})`)
            .join('\n')
        : null;

      const fields = [
        {
          name: MESSAGE_LOG_MESSAGES.INFO.AUTHOR_FIELD,
          value: author ? `<@${author.id}>` : userTag,
          inline: true,
        },
        {
          name: MESSAGE_LOG_MESSAGES.INFO.CHANNEL_FIELD,
          value: `<#${message.channel.id}>`,
          inline: true,
        },
      ];

      if (content) {
        fields.push({
          name: MESSAGE_LOG_MESSAGES.INFO.CONTENT_FIELD,
          value: content,
          inline: false,
        });
      }

      if (attachmentInfo) {
        fields.push({
          name: MESSAGE_LOG_MESSAGES.INFO.ATTACHMENTS_FIELD,
          value: attachmentInfo,
          inline: false,
        });
      }

      const embed = createInfoEmbed({
        title: MESSAGE_LOG_MESSAGES.INFO.DELETE_TITLE,
        fields,
        hasTimestamp: true,
      });

      await logChannel.send({ embeds: [embed] }).catch(() => {});
    } catch (error) {
      console.error('❌ Lỗi xử lý messageDelete:', error);
    }
  },
};
