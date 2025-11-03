import { ChannelType } from 'discord.js';
import { hasAdministratorPermission } from '../../utils/checkPermissions.js';
import {
  createErrorEmbed,
  createSuccessEmbed,
} from '../../utils/createEmbed.js';
import { ADMIN_MESSAGES } from '../../messages/admin.js';
import { MESSAGE_LOG_MESSAGES } from '../../messages/messagelog.js';
import { Guild } from '../../database/models/Guild.js';
import {
  setCachedMessageLogChannelId,
  setCachedModerationLogChannelId,
  setCachedMessageLogSourceChannelIds,
  setCachedModerationLogSourceChannelIds,
} from '../../utils/cacheManager.js';

export default {
  name: 'log',
  aliases: [],
  description:
    'Thiết lập kênh log: `.log message <kênh log> <kênh1> <kênh2>,...` hoặc `.log mute <kênh log> <kênh1> <kênh2>,...`',

  async execute(message, args) {
    try {
      // Yêu cầu quyền Administrator
      if (!hasAdministratorPermission(message.member)) {
        const embed = createErrorEmbed({
          title: ADMIN_MESSAGES.PERMISSIONS.ADMINISTRATOR.TITLE,
          description: ADMIN_MESSAGES.PERMISSIONS.ADMINISTRATOR.DESCRIPTION,
        });
        return message.reply({ embeds: [embed] });
      }

      const sub = args?.[0]?.toLowerCase();
      const channelArg = args?.[1]; // kênh đích (log channel)
      const sourceArgs = args?.slice(2) || []; // các kênh nguồn

      if (!sub || !['message', 'mute'].includes(sub)) {
        const embed = createErrorEmbed({
          title: 'KHÔNG THỂ XỬ LÝ LỆNH',
          description: `Cú pháp không đúng. Hãy dùng: \`${
            process.env.DEFAULT_PREFIX ?? '.'
          }log message <#kênh>\` hoặc \`${
            process.env.DEFAULT_PREFIX ?? '.'
          }log mute <#kênh>\``,
        });
        return message.reply({ embeds: [embed] });
      }

      // Parse kênh đích: mention hoặc ID
      const mentioned = message.mentions.channels.first();
      const targetChannel = mentioned
        ? mentioned
        : channelArg
        ? message.guild.channels.cache.get(channelArg)
        : null;

      if (!targetChannel) {
        const embed = createErrorEmbed(
          MESSAGE_LOG_MESSAGES.ERRORS.NOT_FOUND_CHANNEL(channelArg || 'N/A')
        );
        return message.reply({ embeds: [embed] });
      }

      // Chỉ chấp nhận Text hoặc Announcement
      const validTypes = new Set([
        ChannelType.GuildText,
        ChannelType.GuildAnnouncement,
      ]);
      if (!validTypes.has(targetChannel.type)) {
        const embed = createErrorEmbed(
          MESSAGE_LOG_MESSAGES.ERRORS.INVALID_CHANNEL_TYPE
        );
        return message.reply({ embeds: [embed] });
      }

      // Parse danh sách kênh nguồn: hỗ trợ mention, ID, và tách dấu phẩy
      const mentionedChannels = message.mentions.channels;
      const mentionedIds = new Set(mentionedChannels.map((c) => c.id));
      // Thu thập từ sourceArgs (có thể có dạng "123,456" hoặc "123" "456")
      const flatTokens = sourceArgs
        .flatMap((token) => token.split(',').map((t) => t.trim()))
        .filter((t) => t.length > 0);
      const resolvedSourceIds = new Set();
      for (const token of flatTokens) {
        if (mentionedIds.has(token)) {
          resolvedSourceIds.add(token);
          continue;
        }
        const ch = message.guild.channels.cache.get(token);
        if (ch) resolvedSourceIds.add(ch.id);
      }

      // Lưu cấu hình
      if (sub === 'message') {
        await Guild.findOneAndUpdate(
          { guildId: message.guild.id },
          {
            $set: {
              'logConfig.message.channelId': targetChannel.id,
              'logConfig.message.sourceChannelIds':
                resolvedSourceIds.size > 0 ? Array.from(resolvedSourceIds) : [],
            },
          },
          { upsert: true, new: true }
        );

        // update cache ngay
        setCachedMessageLogChannelId(message.guild.id, targetChannel.id);
        setCachedMessageLogSourceChannelIds(
          message.guild.id,
          Array.from(resolvedSourceIds)
        );

        const success = createSuccessEmbed({
          title: MESSAGE_LOG_MESSAGES.SUCCESS.CONFIGURED.title,
          description: MESSAGE_LOG_MESSAGES.SUCCESS.CONFIGURED.description(
            `<#${targetChannel.id}>`
          ),
        });
        return message.reply({ embeds: [success] });
      }

      if (sub === 'mute') {
        await Guild.findOneAndUpdate(
          { guildId: message.guild.id },
          {
            $set: {
              'logConfig.moderation.channelId': targetChannel.id,
              'logConfig.moderation.sourceChannelIds':
                resolvedSourceIds.size > 0 ? Array.from(resolvedSourceIds) : [],
            },
          },
          { upsert: true, new: true }
        );

        // update cache ngay
        setCachedModerationLogChannelId(message.guild.id, targetChannel.id);
        setCachedModerationLogSourceChannelIds(
          message.guild.id,
          Array.from(resolvedSourceIds)
        );

        const success = createSuccessEmbed({
          title: MESSAGE_LOG_MESSAGES.SUCCESS.CONFIGURED_MUTE.title,
          description: MESSAGE_LOG_MESSAGES.SUCCESS.CONFIGURED_MUTE.description(
            `<#${targetChannel.id}>`
          ),
        });
        return message.reply({ embeds: [success] });
      }
    } catch (error) {
      console.error('❌ Lỗi lệnh log:', error);
      const embed = createErrorEmbed(MESSAGE_LOG_MESSAGES.ERRORS.SYSTEM_ERROR);
      await message.reply({ embeds: [embed] });
    }
  },
};
