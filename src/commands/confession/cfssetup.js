import {
  EmbedBuilder,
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
import { Guild } from '../../database/models/Guild.js';
import { invalidateConfessionCache } from './utils/getConfessionConfig.js';
import { CONFESSION_MESSAGES } from './messages.js';

export default {
  name: 'cfssetup',
  aliases: ['cfscaidat'],
  description: 'Setup kênh confession và tạo thread hướng dẫn',

  async execute(message, args, client) {
    try {
      // Kiểm tra quyền Admin
      if (!hasAdministratorPermission(message.member)) {
        const embed = createErrorEmbed({
          title: 'Không đủ quyền!',
          description: 'Chỉ Admin mới có thể setup confession system.',
        });
        return message.reply({ embeds: [embed] });
      }

      // Validation 1: Kiểm tra arguments
      if (args.length < 2) {
        const embed = createWarningEmbed({
          title: 'Thiếu thông tin!',
          description:
            'Cách dùng: `.cfssetup <thread_channel_id> <approval_channel_id>`',
          fields: [
            {
              name: 'Ví dụ',
              value: '`.cfssetup 1234567890 9876543210`',
              inline: true,
            },
          ],
        });
        return message.reply({ embeds: [embed] });
      }

      const [threadChannelId, approvalChannelId] = args;

      // Validation 2: Validate channels tồn tại và đúng loại
      const threadChannel = await client.channels
        .fetch(threadChannelId)
        .catch(() => null);
      if (!threadChannel) {
        const embed = createErrorEmbed({
          title: 'Kênh không tồn tại!',
          description: `Không tìm thấy kênh với ID: \`${threadChannelId}\``,
        });
        return message.reply({ embeds: [embed] });
      }

      // Kiểm tra threadChannel CHỈ là Forum Channel
      if (threadChannel.type !== ChannelType.GuildForum) {
        const embed = createErrorEmbed({
          title: 'Loại kênh không hợp lệ!',
          description: 'Kênh thread phải là Forum Channel (kênh diễn đàn).',
        });
        return message.reply({ embeds: [embed] });
      }

      const approvalChannel = await client.channels
        .fetch(approvalChannelId)
        .catch(() => null);
      if (!approvalChannel) {
        const embed = createErrorEmbed({
          title: 'Kênh không tồn tại!',
          description: `Không tìm thấy kênh với ID: \`${approvalChannelId}\``,
        });
        return message.reply({ embeds: [embed] });
      }

      // Kiểm tra approvalChannel có thể gửi message
      if (
        !approvalChannel.isTextBased() ||
        approvalChannel.type === ChannelType.DM
      ) {
        const embed = createErrorEmbed({
          title: 'Loại kênh không hợp lệ!',
          description: 'Kênh duyệt phải là Text Channel hoặc News Channel.',
        });
        return message.reply({ embeds: [embed] });
      }

      // Validation 3: Kiểm tra bot có quyền trong channels
      if (
        !threadChannel
          .permissionsFor(client.user)
          .has(['CreatePublicThreads', 'SendMessagesInThreads', 'ViewChannel'])
      ) {
        const embed = createErrorEmbed({
          title: 'Thiếu quyền!',
          description:
            'Bot cần quyền Create Public Threads, Send Messages In Threads và View Channel trong Forum Channel.',
        });
        return message.reply({ embeds: [embed] });
      }

      if (
        !approvalChannel
          .permissionsFor(client.user)
          .has(['SendMessages', 'ViewChannel'])
      ) {
        const embed = createErrorEmbed({
          title: 'Thiếu quyền!',
          description:
            'Bot cần quyền Send Messages và View Channel trong approval channel.',
        });
        return message.reply({ embeds: [embed] });
      }

      // Tạo embed hướng dẫn
      const guideEmbed = new EmbedBuilder()
        .setColor('#00D9FF')
        .setTitle(CONFESSION_MESSAGES.GUIDE_EMBED.title)
        .setDescription(CONFESSION_MESSAGES.GUIDE_EMBED.description)
        .addFields(CONFESSION_MESSAGES.GUIDE_EMBED.fields)
        .setFooter(CONFESSION_MESSAGES.GUIDE_EMBED.footer);

      // Tạo buttons
      const buttonsRow = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId('cfs_submit_named')
          .setLabel('👤 Gửi hiện tên')
          .setStyle(ButtonStyle.Primary),
        new ButtonBuilder()
          .setCustomId('cfs_submit_anonymous')
          .setLabel('🔒 Gửi ẩn danh')
          .setStyle(ButtonStyle.Secondary)
      );

      // Tạo thread trực tiếp trong Forum Channel
      const thread = await threadChannel.threads.create({
        name: 'Hướng dẫn Confession',
        message: {
          content: 'Hãy đọc kỹ hướng dẫn trước khi sử dụng.',
          embeds: [guideEmbed],
          components: [buttonsRow],
        },
        autoArchiveDuration: 1440, // 24 hours
      });

      // Lưu config vào Guild model
      const guildId = message.guild.id;
      let guild = await Guild.findOne({ guildId });

      if (!guild) {
        guild = new Guild({
          guildId,
          confessionConfig: {
            guideThreadId: thread.id,
            approvalChannelId,
            postThreadChannelId: threadChannelId,
          },
        });
        await guild.save();
      } else {
        guild.confessionConfig = {
          guideThreadId: thread.id,
          approvalChannelId,
          postThreadChannelId: threadChannelId,
        };
        await guild.save();
      }

      // Invalidate cache
      invalidateConfessionCache(guildId);

      // Success message
      const successEmbed = createSuccessEmbed({
        title: 'Setup thành công!',
        description: `Đã tạo thread hướng dẫn và cấu hình confession system.`,
        fields: [
          {
            name: 'Thread hướng dẫn',
            value: `<#${thread.id}>`,
            inline: true,
          },
          {
            name: 'Kênh duyệt',
            value: `<#${approvalChannelId}>`,
            inline: true,
          },
        ],
      });

      await message.reply({ embeds: [successEmbed] });
    } catch (error) {
      console.error('❌ Lỗi lệnh cfssetup:', error);
      const errorEmbed = createErrorEmbed({
        title: 'Có lỗi xảy ra!',
        description:
          'Vui lòng thử lại hoặc liên hệ Admin nếu lỗi vẫn tiếp tục.',
      });
      await message.reply({ embeds: [errorEmbed] });
    }
  },
};
