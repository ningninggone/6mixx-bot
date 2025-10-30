import { EmbedBuilder } from 'discord.js';
import Webhook from '../../database/models/Webhook.js';
import { isModerationManager } from '../../utils/checkPermissions.js';

export default {
  name: 'whremove',
  description: 'Xóa webhook theo ID',

  async execute(message, args) {
    try {
      // Kiểm tra quyền Moderate Members
      if (!isModerationManager(message)) {
        return message.reply('Bạn không có quyền sử dụng lệnh này!');
      }

      // Kiểm tra syntax: whremove <webhook_id>
      if (args.length < 1) {
        return message.reply('Cách dùng: `m.whremove <webhook_id>`');
      }

      const webhookId = args[0];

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

      // Kiểm tra quyền xóa (chỉ người tạo hoặc admin)
      if (
        webhookData.createdBy !== message.author.id &&
        !message.member.permissions.has('Administrator')
      ) {
        return message.reply(
          'Bạn chỉ có thể xóa webhook do chính mình tạo (hoặc cần quyền Administrator)!'
        );
      }

      try {
        // Xóa webhook thực tế từ Discord
        const webhookUrlParts = webhookData.webhookUrl.split('/');
        const webhookIdFromUrl = webhookUrlParts[webhookUrlParts.length - 2];
        const webhookToken = webhookUrlParts[webhookUrlParts.length - 1];

        const deleteResponse = await fetch(
          `https://discord.com/api/webhooks/${webhookIdFromUrl}/${webhookToken}`,
          {
            method: 'DELETE',
          }
        );

        if (!deleteResponse.ok && deleteResponse.status !== 404) {
          console.warn(
            `Failed to delete webhook ${webhookId}: HTTP ${deleteResponse.status}`
          );
        }

        // Xóa khỏi database
        await Webhook.deleteOne({ _id: webhookData._id });

        // Tạo embed thông báo
        const embed = new EmbedBuilder()
          .setColor('#FF4444')
          .setTitle('Webhook đã được xóa')
          .addFields(
            {
              name: 'ID',
              value: `\`${webhookId}\``,
              inline: true,
            },
            {
              name: 'Tên',
              value: webhookData.name,
              inline: true,
            },
            {
              name: 'Xóa bởi',
              value: message.author.tag,
              inline: true,
            }
          )
          .setFooter({
            text: `Webhook URL đã bị xóa`,
          })
          .setTimestamp();

        await message.reply({ embeds: [embed] });

        // Log
        console.log(
          `Webhook removed: ${webhookId} (${webhookData.name}) by ${message.author.tag} in ${message.guild.name}`
        );
      } catch (deleteError) {
        console.error('[WebhookDeleteError]:', deleteError);

        // Vẫn xóa khỏi database nếu webhook đã bị xóa từ Discord
        await Webhook.deleteOne({ _id: webhookData._id });
        return message.reply(
          'Webhook đã được xóa khỏi database (có thể đã bị xóa từ Discord trước đó)!'
        );
      }
    } catch (error) {
      console.error('[WHRemoveCommandError]:', error);
      await message.reply('Có lỗi xảy ra khi xóa webhook!');
    }
  },
};
