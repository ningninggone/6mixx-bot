import { createWarningEmbed } from '../utils/createEmbed.js';
import { LOG_MESSAGES } from '../commands/log/utils/messages.js';
import { guildRepository } from '../commands/log/index.js';
import { logger } from '../utils/logger.js';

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
      const channelId = await guildRepository.getMessageLogChannelId(msg.guild.id);
      if (!channelId) return; // Chưa cấu hình → bỏ qua

      // Kiểm tra kênh nguồn (nếu có cấu hình)
      const sourceIds = await guildRepository.getMessageLogSourceChannelIds(msg.guild.id);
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
          name: LOG_MESSAGES.INFO.FIELDS.AUTHOR,
          value: `<@${author.id}>`,
          inline: true
        },
        {
          name: LOG_MESSAGES.INFO.FIELDS.CHANNEL,
          value: `<#${msg.channel.id}>`,
          inline: true
        }
      ];

      const link = `https://discord.com/channels/${msg.guild.id}/${msg.channel.id}/${msg.id}`;
      fields.push({
        name: LOG_MESSAGES.INFO.FIELDS.MESSAGE_LINK,
        value: link,
        inline: false
      });

      if (before) {
        fields.push({
          name: LOG_MESSAGES.INFO.FIELDS.BEFORE,
          value: truncate(before),
          inline: false
        });
      }

      if (after) {
        fields.push({
          name: LOG_MESSAGES.INFO.FIELDS.AFTER,
          value: truncate(after),
          inline: false
        });
      }

      const embed = createWarningEmbed({
        title: LOG_MESSAGES.INFO.EDIT_TITLE,
        fields,
        hasTimestamp: true
      });

      await logChannel.send({ embeds: [embed] }).catch(() => {});
    } catch (error) {
      const msg = newMessage;
      logger.error('Lỗi xử lý messageUpdate', error, {
        module: 'MessageUpdate',
        function: 'execute',
        guild: msg?.guild?.id,
        channel: msg?.channel?.id,
        messageId: msg?.id
      });
    }
  }
};
