import { EmbedBuilder } from 'discord.js';
import Webhook from '../../database/models/Webhook.js';
import { isModerationManager } from '../../utils/checkPermissions.js';

/**
 * Tách tên từ viết hoa thành từ có khoảng trắng
 * @param {string} name - Tên cần tách (VD: "CảnhSátTrưởng")
 * @returns {string} Tên đã tách (VD: "Cảnh Sát Trưởng")
 */
function parseName(name) {
  // Tách từ viết hoa thành từ có khoảng trắng
  return name.replace(/([a-z])([A-Z])/g, '$1 $2');
}

export default {
  name: 'whcreate',
  description: 'Tạo webhook mới cho server',

  async execute(message, args) {
    try {
      // Kiểm tra quyền Moderate Members
      if (!isModerationManager(message)) {
        return message.reply('Bạn không có quyền sử dụng lệnh này!');
      }

      // Kiểm tra syntax: whcreate <id> <name> <avatar_url>
      if (args.length < 3) {
        return message.reply(
          'Cách dùng: `m.whcreate <id> <tên> <link_avatar>`\n' +
            'Ví dụ: `m.whcreate cst CảnhSátTrưởng https://example.com/avatar.png`\n' +
            'Tên sẽ được tự động tách: CảnhSátTrưởng → Cảnh Sát Trưởng'
        );
      }

      const [webhookId, rawName, avatarUrl] = args;

      // Validate webhook ID (chỉ chữ cái, số, underscore, dash)
      if (!/^[a-zA-Z0-9_-]+$/.test(webhookId)) {
        return message.reply(
          'ID webhook chỉ được chứa chữ cái, số, gạch dưới (_) và gạch ngang (-)!'
        );
      }

      // Validate avatar URL
      try {
        new URL(avatarUrl);
      } catch {
        return message.reply('Link avatar không hợp lệ!');
      }

      // Parse tên từ viết hoa
      const parsedName = parseName(rawName);

      // Kiểm tra webhook ID đã tồn tại chưa
      const existingWebhook = await Webhook.findOne({
        webhookId,
        guildId: message.guild.id,
      });

      if (existingWebhook) {
        return message.reply(
          `Webhook với ID \`${webhookId}\` đã tồn tại trong server này!`
        );
      }

      // Tạo webhook mới
      const channel = message.channel;

      try {
        const webhook = await channel.createWebhook({
          name: parsedName,
          avatar: avatarUrl,
          reason: `Webhook created by ${message.author.tag}`,
        });

        // Lưu vào database
        const webhookData = new Webhook({
          webhookId,
          webhookUrl: webhook.url,
          name: parsedName,
          avatarUrl,
          guildId: message.guild.id,
          createdBy: message.author.id,
        });

        await webhookData.save();

        // Tạo embed thông báo
        const embed = new EmbedBuilder()
          .setColor('#00FF00')
          .setTitle('Webhook đã được tạo')
          .setThumbnail(avatarUrl)
          .addFields(
            {
              name: 'ID',
              value: `\`${webhookId}\``,
              inline: true,
            },
            {
              name: 'Tên',
              value: parsedName,
              inline: true,
            },
            {
              name: 'Kênh',
              value: channel.toString(),
              inline: true,
            },
            {
              name: 'Tạo bởi',
              value: message.author.tag,
              inline: false,
            }
          )
          .setFooter({
            text: `Webhook URL: ${webhook.url}`,
          })
          .setTimestamp();

        await message.reply({ embeds: [embed] });

        // Log
        console.log(
          `Webhook created: ${webhookId} (${parsedName}) by ${message.author.tag} in ${message.guild.name}`
        );
      } catch (webhookError) {
        console.error('[WebhookCreateError]:', webhookError);

        if (webhookError.code === 30007) {
          return message.reply('Kênh này đã đạt giới hạn 15 webhook!');
        }

        if (webhookError.code === 50013) {
          return message.reply(
            'Bot không có quyền tạo webhook trong kênh này!'
          );
        }

        return message.reply('Có lỗi xảy ra khi tạo webhook!');
      }
    } catch (error) {
      console.error('[WHCreateCommandError]:', error);

      // Handle duplicate key error
      if (error.code === 11000) {
        return message.reply('ID webhook này đã tồn tại trong server!');
      }

      await message.reply('Có lỗi xảy ra khi tạo webhook!');
    }
  },
};
