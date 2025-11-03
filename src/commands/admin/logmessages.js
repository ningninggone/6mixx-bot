import { ChannelType } from 'discord.js';
import { hasAdministratorPermission } from '../../utils/checkPermissions.js';
import { createErrorEmbed, createSuccessEmbed } from '../../utils/createEmbed.js';
import { ADMIN_MESSAGES } from '../../messages/admin.js';
import { MESSAGE_LOG_MESSAGES } from '../../messages/messagelog.js';
import { Guild } from '../../database/models/Guild.js';

export default {
  name: 'logmessages',
  aliases: ['logmsg', 'msglog', 'logmessage'],
  description: 'Thiết lập kênh log cho tin nhắn bị chỉnh sửa/xóa',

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

      // Validate args
      const channelMention = message.mentions.channels.first();
      const channelIdArg = args?.[0];
      const targetChannel = channelMention
        ? channelMention
        : (channelIdArg
            ? message.guild.channels.cache.get(channelIdArg)
            : null);

      if (!targetChannel) {
        const embed = createErrorEmbed(
          MESSAGE_LOG_MESSAGES.ERRORS.NOT_FOUND_CHANNEL(
            channelIdArg || 'N/A'
          )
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

      // Lưu vào DB
      await Guild.findOneAndUpdate(
        { guildId: message.guild.id },
        { $set: { messageLogConfig: { channelId: targetChannel.id } } },
        { upsert: true, new: true }
      );

      // Phản hồi
      const success = createSuccessEmbed({
        title: MESSAGE_LOG_MESSAGES.SUCCESS.CONFIGURED.title,
        description: MESSAGE_LOG_MESSAGES.SUCCESS.CONFIGURED.description(
          `<#${targetChannel.id}>`
        ),
      });
      await message.reply({ embeds: [success] });
    } catch (error) {
      console.error('❌ Lỗi lệnh logmessages:', error);
      const embed = createErrorEmbed(
        MESSAGE_LOG_MESSAGES.ERRORS.SYSTEM_ERROR
      );
      await message.reply({ embeds: [embed] });
    }
  },
};


