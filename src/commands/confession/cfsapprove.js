import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelType,
} from 'discord.js';
import { hasAdministratorPermission } from '../../utils/checkPermissions.js';
import {
  createErrorEmbed,
  createSuccessEmbed,
  createWarningEmbed,
} from '../../utils/createEmbed.js';
import { Confession } from '../../database/models/Confession.js';
import { getConfessionConfig } from './utils/getConfessionConfig.js';
import { createPublishedConfessionEmbed } from './utils/createConfessionEmbed.js';
import { sendDMNotification } from './utils/sendDMNotification.js';
import { getContentPreview } from './utils/getContentPreview.js';

export default {
  name: 'cfsapprove',
  description: 'Duyệt confession bằng ID',

  async execute(message, args, client) {
    try {
      // Kiểm tra quyền Admin
      if (!hasAdministratorPermission(message.member)) {
        const embed = createErrorEmbed({
          title: 'Không đủ quyền!',
          description: 'Chỉ Admin mới có thể duyệt confession.',
        });
        return message.reply({ embeds: [embed] });
      }

      // Validation: Kiểm tra arguments
      if (args.length < 1) {
        const embed = createWarningEmbed({
          title: 'Thiếu thông tin!',
          description: 'Cách dùng: `.cfsapprove <confession_id>`',
          fields: [
            {
              name: 'Ví dụ',
              value: '`.cfsapprove 1`',
              inline: true,
            },
          ],
        });
        return message.reply({ embeds: [embed] });
      }

      const confessionId = parseInt(args[0], 10);
      if (isNaN(confessionId)) {
        const embed = createErrorEmbed({
          title: 'ID không hợp lệ!',
          description: 'Confession ID phải là số.',
        });
        return message.reply({ embeds: [embed] });
      }

      // Tìm confession trong DB
      const confession = await Confession.findOne({
        confessionId,
        guildId: message.guild.id,
        status: 'pending',
      });

      if (!confession) {
        const embed = createErrorEmbed({
          title: 'Confession không tồn tại!',
          description: `Không tìm thấy confession #${confessionId} đang chờ duyệt.`,
        });
        return message.reply({ embeds: [embed] });
      }

      // Lấy config
      const config = await getConfessionConfig(message.guild.id);
      if (!config || !config.postThreadChannelId) {
        const embed = createErrorEmbed({
          title: 'Cấu hình không hợp lệ!',
          description: 'Không tìm thấy cấu hình channel đăng confession.',
        });
        return message.reply({ embeds: [embed] });
      }

      // Lấy post channel
      const postChannel = await message.guild.channels
        .fetch(config.postThreadChannelId)
        .catch(() => null);
      if (!postChannel) {
        const embed = createErrorEmbed({
          title: 'Kênh đăng không tồn tại!',
          description: 'Không tìm thấy kênh để đăng confession.',
        });
        return message.reply({ embeds: [embed] });
      }

      // Kiểm tra postChannel phải là Forum Channel
      if (postChannel.type !== ChannelType.GuildForum) {
        const embed = createErrorEmbed({
          title: 'Loại kênh không hợp lệ!',
          description:
            'Kênh đăng confession phải là Forum Channel (kênh diễn đàn).',
        });
        return message.reply({ embeds: [embed] });
      }

      // Tạo embed cho confession được đăng
      const publishedEmbed = createPublishedConfessionEmbed(confession);

      // Tạo button bình luận ẩn danh
      const commentButtonRow = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId(`cfs_comment_anonymous_${confessionId}`)
          .setLabel('💬 Bình luận ẩn danh')
          .setStyle(ButtonStyle.Secondary)
      );

      // Lấy title đã có sẵn từ DB (đã được generate khi submit)
      const contentPreview =
        confession.title || getContentPreview(confession.content, 15);

      // Tạo thread trực tiếp trong Forum Channel
      const thread = await postChannel.threads.create({
        name: `Confession #${confessionId}`,
        message: {
          content: contentPreview,
          embeds: [publishedEmbed],
          components: [commentButtonRow],
        },
        autoArchiveDuration: 4320, // 7 days
      });

      // Update confession trong DB
      confession.status = 'approved';
      confession.threadId = thread.id;
      confession.threadMessageId =
        thread.lastMessageId || thread.lastMessage?.id;
      confession.approvedBy = message.author.id;
      confession.approvedAt = new Date();
      await confession.save();

      // Gửi DM cho author
      const author = await client.users
        .fetch(confession.authorId)
        .catch(() => null);
      if (author) {
        await sendDMNotification(
          author,
          '✅ Confession của bạn đã được duyệt và đăng!'
        );
      }

      // Success message
      const successEmbed = createSuccessEmbed({
        title: 'Đã duyệt confession!',
        description: `Confession #${confessionId} đã được đăng vào <#${thread.id}>`,
      });

      await message.reply({ embeds: [successEmbed] });
    } catch (error) {
      console.error('❌ Lỗi lệnh cfsapprove:', error);
      const errorEmbed = createErrorEmbed({
        title: 'Có lỗi xảy ra!',
        description:
          'Vui lòng thử lại hoặc liên hệ Admin nếu lỗi vẫn tiếp tục.',
      });
      await message.reply({ embeds: [errorEmbed] });
    }
  },
};
