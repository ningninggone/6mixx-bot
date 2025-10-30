import { EmbedBuilder } from 'discord.js';
import Webhook from '../../database/models/Webhook.js';
import { isModerationManager } from '../../utils/checkPermissions.js';

export default {
  name: 'whlist',
  description: 'Hiển thị danh sách tất cả webhook trong server',

  async execute(message) {
    try {
      // Kiểm tra quyền Moderate Members
      if (!isModerationManager(message)) {
        return message.reply('Bạn không có quyền sử dụng lệnh này!');
      }

      // Lấy tất cả webhooks của server
      const webhooks = await Webhook.find({
        guildId: message.guild.id,
      }).sort({ createdAt: -1 });

      if (webhooks.length === 0) {
        return message.reply('Server này chưa có webhook nào!');
      }

      // Tạo embed với danh sách webhooks
      const embed = new EmbedBuilder()
        .setColor('#0099FF')
        .setTitle(`Danh sách Webhook - ${message.guild.name}`)
        .setDescription(`Tổng cộng: ${webhooks.length} webhook`)
        .setTimestamp();

      // Chia thành các field (Discord limit 25 fields per embed)
      const maxFields = 25;
      let currentField = '';
      let fieldCount = 0;

      for (let i = 0; i < webhooks.length && fieldCount < maxFields; i++) {
        const webhook = webhooks[i];
        const line = `\`${webhook.webhookId}\` - ${webhook.name}\n`;

        // Nếu field hiện tại + line mới > 1024 chars, tạo field mới
        if (currentField.length + line.length > 1024) {
          embed.addFields({
            name: `Webhook ${fieldCount + 1}`,
            value: currentField,
            inline: true,
          });
          currentField = line;
          fieldCount++;
        } else {
          currentField += line;
        }
      }

      // Thêm field cuối cùng
      if (currentField && fieldCount < maxFields) {
        embed.addFields({
          name: `Webhook ${fieldCount + 1}`,
          value: currentField,
          inline: true,
        });
      }

      // Thêm thông tin tổng kết
      embed.addFields({
        name: 'Cách sử dụng',
        value:
          '`m.whsend <id> <nội_dung>` - Gửi tin nhắn\n' +
          '`m.whremove <id>` - Xóa webhook',
        inline: false,
      });

      await message.reply({ embeds: [embed] });
    } catch (error) {
      console.error('[WHListCommandError]:', error);
      await message.reply('Có lỗi xảy ra khi lấy danh sách webhook!');
    }
  },
};
