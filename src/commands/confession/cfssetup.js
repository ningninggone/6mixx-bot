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
  createInfoEmbed,
} from '../../utils/createEmbed.js';
import { Guild } from '../../database/models/Guild.js';
import { invalidateConfessionCache } from './utils/getConfessionConfig.js';
import { MESSAGES } from '../../messages/confession.js';

export default {
  name: 'cfssetup',
  aliases: ['cfscaidat'],
  description: 'Setup kênh confession và tạo thread hướng dẫn',

  async execute(message, args, client) {
    try {
      // Kiểm tra quyền Admin
      if (!hasAdministratorPermission(message.member)) {
        const embed = createErrorEmbed(
          MESSAGES.ERRORS.INSUFFICIENT_PERMISSION_SETUP
        );
        return message.reply({ embeds: [embed] });
      }

      // Validation 1: Kiểm tra arguments
      if (args.length < 2) {
        const embed = createWarningEmbed({
          ...MESSAGES.WARNINGS.MISSING_ARGS_SETUP,
          fields: [MESSAGES.FIELDS.USAGE_SETUP, MESSAGES.FIELDS.EXAMPLE_SETUP],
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
          title: MESSAGES.ERRORS.NOT_FOUND_CHANNEL.title,
          description:
            MESSAGES.ERRORS.NOT_FOUND_CHANNEL.description(threadChannelId),
        });
        return message.reply({ embeds: [embed] });
      }

      // Kiểm tra threadChannel CHỈ là Forum Channel
      if (threadChannel.type !== ChannelType.GuildForum) {
        const embed = createErrorEmbed(
          MESSAGES.ERRORS.INVALID_CHANNEL_TYPE_THREAD
        );
        return message.reply({ embeds: [embed] });
      }

      const approvalChannel = await client.channels
        .fetch(approvalChannelId)
        .catch(() => null);
      if (!approvalChannel) {
        const embed = createErrorEmbed({
          title: MESSAGES.ERRORS.NOT_FOUND_CHANNEL.title,
          description:
            MESSAGES.ERRORS.NOT_FOUND_CHANNEL.description(approvalChannelId),
        });
        return message.reply({ embeds: [embed] });
      }

      // Kiểm tra approvalChannel có thể gửi message
      if (
        !approvalChannel.isTextBased() ||
        approvalChannel.type === ChannelType.DM
      ) {
        const embed = createErrorEmbed(
          MESSAGES.ERRORS.INVALID_CHANNEL_TYPE_APPROVAL
        );
        return message.reply({ embeds: [embed] });
      }

      // Validation 3: Kiểm tra bot có quyền trong channels
      if (
        !threadChannel
          .permissionsFor(client.user)
          .has(['CreatePublicThreads', 'SendMessagesInThreads', 'ViewChannel'])
      ) {
        const embed = createErrorEmbed(
          MESSAGES.ERRORS.MISSING_PERMISSIONS_THREAD
        );
        return message.reply({ embeds: [embed] });
      }

      if (
        !approvalChannel
          .permissionsFor(client.user)
          .has(['SendMessages', 'ViewChannel'])
      ) {
        const embed = createErrorEmbed(
          MESSAGES.ERRORS.MISSING_PERMISSIONS_APPROVAL
        );
        return message.reply({ embeds: [embed] });
      }

      // Tạo embed hướng dẫn
      const guideEmbed = createInfoEmbed(MESSAGES.EMBEDS.GUIDE);

      // Tạo buttons
      const buttonsRow = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId('cfs_submit_anonymous')
          .setLabel(MESSAGES.BUTTON_LABELS.SUBMIT_ANONYMOUS)
          .setStyle(ButtonStyle.Primary),
        new ButtonBuilder()
          .setCustomId('cfs_submit_named')
          .setLabel(MESSAGES.BUTTON_LABELS.SUBMIT_NAMED)
          .setStyle(ButtonStyle.Danger)
      );

      // Tạo thread trực tiếp trong Forum Channel
      const thread = await threadChannel.threads.create({
        name: '💌 HƯỚNG DẪN CHI TIẾT CÁCH GỬI CONFESSION 💌',
        message: {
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
        ...MESSAGES.SUCCESS.SETUP_COMPLETE,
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
      const errorEmbed = createErrorEmbed(MESSAGES.ERRORS.CANNOT_SETUP);
      await message.reply({ embeds: [errorEmbed] });
    }
  },
};
