import { ChannelType } from 'discord.js';
import { hasAdministratorPermission } from '../../utils/checkPermissions.js';
import {
  createErrorEmbed,
  createSuccessEmbed,
  createWarningEmbed,
} from '../../utils/createEmbed.js';
import { STAT_MESSAGES } from '../../messages/stat.js';
import { saveStatConfig } from './utils/statHelpers.js';

export default {
  name: 'statsetup',
  aliases: ['statssetup'],
  description: 'Setup danh mục chứa các voice channel thống kê',

  async execute(message, args, client) {
    try {
      // Kiểm tra quyền Admin
      if (!hasAdministratorPermission(message.member)) {
        const embed = createErrorEmbed(
          STAT_MESSAGES.ERRORS.INSUFFICIENT_PERMISSION_SETUP
        );
        return message.reply({ embeds: [embed] });
      }

      // Validation 1: Kiểm tra arguments
      if (args.length < 1) {
        const embed = createWarningEmbed({
          ...STAT_MESSAGES.WARNINGS.MISSING_ARGS_SETUP,
          fields: [
            {
              name: 'Cách dùng',
              value: '`.statsetup <category_id>`',
              inline: false,
            },
            {
              name: 'Ví dụ',
              value: '`.statsetup 1234567890`',
              inline: true,
            },
          ],
        });
        return message.reply({ embeds: [embed] });
      }

      const categoryId = args[0];

      // Validation 2: Validate category tồn tại và đúng loại
      const category = await client.channels.fetch(categoryId).catch(() => null);
      if (!category || category.type !== ChannelType.GuildCategory) {
        const embed = createErrorEmbed({
          title: STAT_MESSAGES.ERRORS.NOT_FOUND_CATEGORY.title,
          description: STAT_MESSAGES.ERRORS.NOT_FOUND_CATEGORY.description(
            categoryId
          ),
        });
        return message.reply({ embeds: [embed] });
      }

      // Validation 3: Kiểm tra bot có quyền Manage Channels
      if (!category.permissionsFor(client.user).has(['ManageChannels'])) {
        const embed = createErrorEmbed(
          STAT_MESSAGES.ERRORS.MISSING_PERMISSIONS_CHANNEL
        );
        return message.reply({ embeds: [embed] });
      }

      // Lưu config vào database
      const guildId = message.guild.id;
      await saveStatConfig(guildId, { categoryId });

      // Success message
      const successEmbed = createSuccessEmbed({
        ...STAT_MESSAGES.SUCCESS.SETUP_COMPLETE,
        fields: [
          {
            name: 'Danh mục thống kê',
            value: `<#${categoryId}>`,
            inline: true,
          },
        ],
      });

      await message.reply({ embeds: [successEmbed] });
    } catch (error) {
      console.error('❌ Lỗi lệnh statsetup:', error);
      const errorEmbed = createErrorEmbed(STAT_MESSAGES.ERRORS.SYSTEM_ERROR);
      await message.reply({ embeds: [errorEmbed] });
    }
  },
};

