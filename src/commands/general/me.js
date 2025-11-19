import { createErrorEmbed, createInfoEmbed } from '../../utils/createEmbed.js';
import { MESSAGES } from './utils/messages.js';
import { logger } from '../../utils/logger.js';

export default {
  name: 'me',
  aliases: [],
  description: 'Hiển thị thông tin về bạn',

  async execute(message) {
    try {
      const user = message.author;
      const member = message.member;
      const guild = message.guild;

      // Get user roles (excluding @everyone)
      const roles =
        member && member.roles
          ? member.roles.cache
              .filter(role => role.id !== guild?.id)
              .map(role => role.toString())
              .slice(0, 20) // Limit to 20 roles to avoid embed limits
          : [];

      // Build fields array
      const fields = [
        {
          name: MESSAGES.ME.DISPLAYED.FIELD_USERNAME,
          value: `${user.tag} ${user.bot ? '🤖' : ''}`,
          inline: true
        },
        {
          name: MESSAGES.ME.DISPLAYED.FIELD_ID,
          value: `\`${user.id}\``,
          inline: true
        },
        {
          name: MESSAGES.ME.DISPLAYED.FIELD_ACCOUNT_CREATED,
          value: `<t:${Math.floor(user.createdTimestamp / 1000)}:F>\n(<t:${Math.floor(user.createdTimestamp / 1000)}:R>)`,
          inline: false
        }
      ];

      // Add server-specific info if in a guild
      if (member && guild) {
        if (member.joinedTimestamp) {
          fields.push({
            name: MESSAGES.ME.DISPLAYED.FIELD_JOINED_SERVER,
            value: `<t:${Math.floor(member.joinedTimestamp / 1000)}:F>\n(<t:${Math.floor(member.joinedTimestamp / 1000)}:R>)`,
            inline: false
          });
        }

        if (roles.length > 0) {
          const rolesDisplay =
            roles.length > 10
              ? `${roles.slice(0, 10).join(', ')} và ${roles.length - 10} vai trò khác`
              : roles.join(', ');
          fields.push({
            name: `${MESSAGES.ME.DISPLAYED.FIELD_ROLES} (${roles.length})`,
            value: rolesDisplay,
            inline: false
          });
        } else {
          fields.push({
            name: MESSAGES.ME.DISPLAYED.FIELD_ROLES,
            value: 'Không có vai trò',
            inline: false
          });
        }

        // Add status if available (requires PresenceUpdate intent)
        try {
          const presence = member.presence;
          if (presence) {
            const statusEmoji = {
              online: '🟢',
              idle: '🟡',
              dnd: '🔴',
              offline: '⚫'
            };
            const status = presence.status || 'offline';
            const statusText = {
              online: 'Trực tuyến',
              idle: 'Không hoạt động',
              dnd: 'Không làm phiền',
              offline: 'Ngoại tuyến'
            };
            fields.push({
              name: MESSAGES.ME.DISPLAYED.FIELD_STATUS,
              value: `${statusEmoji[status] || '⚫'} ${statusText[status] || status.toUpperCase()}`,
              inline: true
            });
          }
        } catch {
          // Presence not available (missing intent or other error)
        }
      }

      // Get avatar URL
      const avatarURL = user.displayAvatarURL({
        size: 4096,
        dynamic: true,
        extension: 'png'
      });

      const embed = createInfoEmbed({
        title: MESSAGES.ME.DISPLAYED.TITLE,
        fields,
        thumbnail: avatarURL,
        hasTimestamp: true
      });

      await message.reply({ embeds: [embed] });
    } catch (error) {
      logger.error('Lỗi lệnh me', error, {
        module: 'MeCommand',
        function: 'execute',
        user: message.author?.id
      });
      const errorEmbed = createErrorEmbed({
        title: MESSAGES.SYSTEM.ERROR.TITLE,
        description: MESSAGES.SYSTEM.ERROR.DESCRIPTION
      });
      await message.reply({ embeds: [errorEmbed] });
    }
  }
};
