import Webhook from '../../database/models/Webhook.js';
import { isModerationManager } from '../../utils/checkPermissions.js';

export default {
  name: 'whsend',
  description: 'Gửi tin nhắn qua webhook',

  async execute(message, args) {
    try {
      // Kiểm tra quyền Moderate Members
      if (!isModerationManager(message)) {
        return message.reply('Bạn không có quyền sử dụng lệnh này!');
      }

      // Kiểm tra syntax: whsend <webhook_id> <message>
      if (args.length < 2) {
        return message.reply(
          'Cách dùng: `m.whsend <webhook_id> <nội_dung>`\n' +
            'Có thể đính kèm tập tin cùng với lệnh.'
        );
      }

      const webhookId = args[0];
      const content = args.slice(1).join(' ');

      // Tìm webhook trong database
      const webhookData = await Webhook.findOne({
        webhookId,
        guildId: message.guild.id,
      });

      if (!webhookData) {
        return message.reply(
          `Không tìm thấy webhook với ID \`${webhookId}\` trong server này!`
        );
      }

      // Chuẩn bị payload cho webhook
      const payload = {
        content: content,
        username: webhookData.name,
        avatar_url: webhookData.avatarUrl,
      };

      // Thêm attachments nếu có
      if (message.attachments.size > 0) {
        const attachments = message.attachments.map((attachment) => ({
          url: attachment.url,
          name: attachment.name,
        }));

        // Nếu có nhiều file, thêm vào content
        if (attachments.length > 1) {
          payload.content +=
            '\n\n**Đính kèm:**\n' +
            attachments.map((att) => att.name).join('\n');
        }

        // Webhook Discord không hỗ trợ trực tiếp attachments trong payload
        // Thay vào đó, chúng ta có thể embed URL
        if (attachments.length === 1) {
          payload.content += `\n${attachments[0].url}`;
        } else if (attachments.length > 1) {
          payload.content +=
            '\n' + attachments.map((att) => att.url).join('\n');
        }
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
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }

        // Xóa tin nhắn lệnh nếu thành công
        await message.delete().catch(() => {});

        // Log
        console.log(
          `Webhook message sent: ${webhookId} by ${message.author.tag} in ${message.guild.name}`
        );
      } catch (webhookError) {
        console.error('[WebhookSendError]:', webhookError);
        return message.reply('Có lỗi xảy ra khi gửi tin nhắn qua webhook!');
      }
    } catch (error) {
      console.error('[WHSendCommandError]:', error);
      await message.reply('Có lỗi xảy ra khi gửi tin nhắn!');
    }
  },
};
