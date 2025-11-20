import { createErrorEmbed, createInfoEmbed } from '../../utils/createEmbed.js';
import { MESSAGES } from './utils/messages.js';
import { logger } from '../../utils/logger.js';
import { hasAdministratorPermission } from '../../utils/checkPermissions.js';

export default {
  name: 'server',
  aliases: ['guild', 'serverinfo'],
  description: 'Hiển thị thông tin về máy chủ (chỉ dành cho Quản trị viên)',

  async execute(message) {
    try {
      // Kiểm tra quyền Quản trị viên
      if (!hasAdministratorPermission(message.member)) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: MESSAGES.SERVER.PERMISSION_DENIED.title,
              description: MESSAGES.SERVER.PERMISSION_DENIED.description
            })
          ]
        });
      }

      const guild = message.guild;
      if (!guild) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: MESSAGES.SYSTEM.ERROR.title,
              description: 'Không thể lấy thông tin máy chủ.'
            })
          ]
        });
      }

      // Fetch owner
      const owner = await guild.fetchOwner().catch(() => null);

      // Count members
      const totalMembers = guild.memberCount;
      const onlineMembers = guild.members.cache.filter(m => m.presence?.status === 'online').size;
      const botMembers = guild.members.cache.filter(m => m.user.bot).size;
      const humanMembers = totalMembers - botMembers;

      // Count channels
      const textChannels = guild.channels.cache.filter(c => c.type === 0).size; // TextChannel
      const voiceChannels = guild.channels.cache.filter(c => c.type === 2).size; // VoiceChannel
      const categories = guild.channels.cache.filter(c => c.type === 4).size; // CategoryChannel
      const totalChannels = guild.channels.cache.size;

      // Count roles (excluding @everyone)
      const roles = guild.roles.cache.size - 1;

      // Count emojis and stickers
      const emojis = guild.emojis.cache.size;
      const stickers = guild.stickers.cache.size;

      // Boost info
      const boostLevel = guild.premiumTier;
      const boostCount = guild.premiumSubscriptionCount || 0;
      const boostLevelText = {
        0: 'Không có',
        1: 'Cấp 1',
        2: 'Cấp 2',
        3: 'Cấp 3'
      };

      // Build fields array
      const fields = [
        {
          name: MESSAGES.SERVER.DISPLAYED.FIELD_NAME,
          value: guild.name,
          inline: true
        },
        {
          name: MESSAGES.SERVER.DISPLAYED.FIELD_OWNER,
          value: owner ? `<@${owner.id}>` : 'Không xác định',
          inline: true
        },
        {
          name: MESSAGES.SERVER.DISPLAYED.FIELD_CREATED,
          value: guild.createdAt
            ? `<t:${Math.floor(guild.createdAt.getTime() / 1000)}:F>\n(<t:${Math.floor(guild.createdAt.getTime() / 1000)}:R>)`
            : 'Không xác định',
          inline: false
        },
        {
          name: MESSAGES.SERVER.DISPLAYED.FIELD_MEMBERS,
          value: `Tổng: **${totalMembers}**\nNgười dùng: **${humanMembers}**\nBot: **${botMembers}**\nTrực tuyến: **${onlineMembers}**`,
          inline: true
        },
        {
          name: MESSAGES.SERVER.DISPLAYED.FIELD_CHANNELS,
          value: `Tổng: **${totalChannels}**\nText: **${textChannels}**\nVoice: **${voiceChannels}**\nDanh mục: **${categories}**`,
          inline: true
        },
        {
          name: MESSAGES.SERVER.DISPLAYED.FIELD_ROLES,
          value: `**${roles}** vai trò`,
          inline: true
        },
        {
          name: MESSAGES.SERVER.DISPLAYED.FIELD_EMOJIS,
          value: `**${emojis}** emoji`,
          inline: true
        },
        {
          name: MESSAGES.SERVER.DISPLAYED.FIELD_STICKERS,
          value: `**${stickers}** sticker`,
          inline: true
        },
        {
          name: MESSAGES.SERVER.DISPLAYED.FIELD_BOOSTS,
          value: `Cấp: **${boostLevelText[boostLevel] || 'Không xác định'}**\nSố lượng: **${boostCount}**`,
          inline: true
        }
      ];

      // Get icon URL
      const iconURL = guild.iconURL({
        size: 4096,
        dynamic: true,
        extension: 'png'
      });

      const embed = createInfoEmbed({
        title: MESSAGES.SERVER.DISPLAYED.title,
        fields,
        thumbnail: iconURL || null
      });

      await message.reply({ embeds: [embed] });
    } catch (error) {
      logger.error('Lỗi lệnh server', error, {
        module: 'ServerCommand',
        function: 'execute',
        user: message.author?.id,
        guild: message.guild?.id
      });
      const errorEmbed = createErrorEmbed({
        title: MESSAGES.SYSTEM.ERROR.title,
        description: MESSAGES.SYSTEM.ERROR.description
      });
      await message.reply({ embeds: [errorEmbed] });
    }
  }
};
