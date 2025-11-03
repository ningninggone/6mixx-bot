import { ChannelType } from 'discord.js';
import { hasAdministratorPermission } from '../../utils/checkPermissions.js';
import {
  createErrorEmbed,
  createSuccessEmbed,
} from '../../utils/createEmbed.js';
import { GREET_MESSAGES } from '../../messages/greet.js';
import { Guild } from '../../database/models/Guild.js';
import { invalidateGuildCache } from '../../utils/cacheManager.js';

export default {
  name: 'greet',
  aliases: [],
  description:
    'Thiết lập greet: `.greet hello <#kênh> <message>` hoặc `.greet goodbye <#kênh> <message>` (dùng <tag> để mention)',

  async execute(message, args) {
    try {
      if (!hasAdministratorPermission(message.member)) {
        const e = createErrorEmbed(GREET_MESSAGES.ERRORS.PERMISSION);
        return message.reply({ embeds: [e] });
      }

      const sub = args?.[0]?.toLowerCase();
      const channelArg = args?.[1];
      const template = args?.slice(2).join(' ').trim();

      if (!sub || !['hello', 'goodbye'].includes(sub)) {
        const e = createErrorEmbed({
          title: GREET_MESSAGES.ERRORS.SYSTEM.title,
          description: `Cú pháp không đúng. Hãy dùng: \`${
            process.env.DEFAULT_PREFIX ?? '.'
          }greet hello <#kênh>\` hoặc \`${
            process.env.DEFAULT_PREFIX ?? '.'
          }greet goodbye <#kênh>\``,
        });
        return message.reply({ embeds: [e] });
      }

      const mentioned = message.mentions.channels.first();
      const targetChannel = mentioned
        ? mentioned
        : channelArg
        ? message.guild.channels.cache.get(channelArg)
        : null;

      if (!targetChannel) {
        const e = createErrorEmbed(
          GREET_MESSAGES.ERRORS.NOT_FOUND_CHANNEL(channelArg || 'N/A')
        );
        return message.reply({ embeds: [e] });
      }

      const validTypes = new Set([
        ChannelType.GuildText,
        ChannelType.GuildAnnouncement,
      ]);
      if (!validTypes.has(targetChannel.type)) {
        const e = createErrorEmbed(GREET_MESSAGES.ERRORS.INVALID_CHANNEL);
        return message.reply({ embeds: [e] });
      }

      if (sub === 'hello') {
        await Guild.findOneAndUpdate(
          { guildId: message.guild.id },
          {
            $set: {
              'greetConfig.helloChannelId': targetChannel.id,
              'greetConfig.helloMessage': template || null,
            },
          },
          { upsert: true, new: true }
        );
        invalidateGuildCache(message.guild.id);
        const ok = createSuccessEmbed(
          GREET_MESSAGES.SUCCESS.HELLO_SET(`<#${targetChannel.id}>`)
        );
        return message.reply({ embeds: [ok] });
      }

      if (sub === 'goodbye') {
        await Guild.findOneAndUpdate(
          { guildId: message.guild.id },
          {
            $set: {
              'greetConfig.goodbyeChannelId': targetChannel.id,
              'greetConfig.goodbyeMessage': template || null,
            },
          },
          { upsert: true, new: true }
        );
        invalidateGuildCache(message.guild.id);
        const ok = createSuccessEmbed(
          GREET_MESSAGES.SUCCESS.GOODBYE_SET(`<#${targetChannel.id}>`)
        );
        return message.reply({ embeds: [ok] });
      }
    } catch (error) {
      console.error('❌ Lỗi lệnh greet:', error);
      const e = createErrorEmbed(GREET_MESSAGES.ERRORS.SYSTEM);
      await message.reply({ embeds: [e] });
    }
  },
};
