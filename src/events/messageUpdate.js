import { createInfoEmbed } from '../utils/createEmbed.js';
import { MESSAGE_LOG_MESSAGES } from '../messages/messagelog.js';
import { getCachedMessageLogChannelId, getCachedMessageLogSourceChannelIds } from '../utils/cacheManager.js';

function truncate(text, max = 950) {
  if (!text) return '';
  return text.length > max ? text.slice(0, max) + '…' : text;
}

export default {
  name: 'messageUpdate',

  async execute(oldMessage, newMessage) {
    try {
      const msg = newMessage;

      // Bỏ qua DM hoặc thiếu guild
      if (!msg?.guild) return;

      // Bỏ qua bot và webhooks
      const author = msg.author;
      if (author?.bot || msg.webhookId) return;

      // Lấy config kênh log từ cache
      const channelId = await getCachedMessageLogChannelId(msg.guild.id);
      if (!channelId) return; // Chưa cấu hình → bỏ qua

      // Kiểm tra kênh nguồn (nếu có cấu hình)
      const sourceIds = await getCachedMessageLogSourceChannelIds(msg.guild.id);
      if (Array.isArray(sourceIds) && sourceIds.length > 0) {
        if (!sourceIds.includes(msg.channel.id)) return;
      }

      const logChannel = msg.guild.channels.cache.get(channelId);
      if (!logChannel) return;

      // Nội dung cũ/mới
      const before = oldMessage?.content ?? null;
      const after = newMessage?.content ?? null;

      // Nếu không đổi nội dung (ví dụ chỉ edit embeds), bỏ qua
      if (before === after) return;

      const fields = [
        {
          name: MESSAGE_LOG_MESSAGES.INFO.AUTHOR_FIELD,
          value: `<@${author.id}>`,
          inline: true,
        },
        {
          name: MESSAGE_LOG_MESSAGES.INFO.CHANNEL_FIELD,
          value: `<#${msg.channel.id}>`,
          inline: true,
        },
      ];

      const link = `https://discord.com/channels/${msg.guild.id}/${msg.channel.id}/${msg.id}`;
      fields.push({
        name: MESSAGE_LOG_MESSAGES.INFO.MESSAGE_LINK_FIELD,
        value: link,
        inline: false,
      });

      if (before) {
        fields.push({
          name: MESSAGE_LOG_MESSAGES.INFO.BEFORE_FIELD,
          value: truncate(before),
          inline: false,
        });
      }

      if (after) {
        fields.push({
          name: MESSAGE_LOG_MESSAGES.INFO.AFTER_FIELD,
          value: truncate(after),
          inline: false,
        });
      }

      const embed = createInfoEmbed({
        title: MESSAGE_LOG_MESSAGES.INFO.EDIT_TITLE,
        fields,
        hasTimestamp: true,
      });

      await logChannel.send({ embeds: [embed] }).catch(() => {});
    } catch (error) {
      console.error('❌ Lỗi xử lý messageUpdate:', error);
    }
  },
};


