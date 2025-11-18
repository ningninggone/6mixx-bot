import { hasAdministratorPermission } from '../../../utils/checkPermissions.js';
import {
  createErrorEmbed,
  createSuccessEmbed,
  createWarningEmbed
} from '../../../utils/createEmbed.js';
import { onlyMediaService } from '../services/index.js';
import { ONLYMEDIA_MESSAGES } from '../utils/messages.js';
import { parseChannelIds } from '../utils/helpers.js';
import { logger } from '../../../utils/logger.js';

export default {
  name: 'onlymedia',
  aliases: [],
  description: 'Thêm hoặc xóa kênh khỏi danh sách kênh chỉ được nhắn kèm ảnh/video',

  async execute(message, args, client) {
    try {
      // Validation: Check Administrator permission
      if (!hasAdministratorPermission(message.member)) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: ONLYMEDIA_MESSAGES.PERMISSIONS.NO_PERMISSION.TITLE,
              description: ONLYMEDIA_MESSAGES.PERMISSIONS.NO_PERMISSION.DESCRIPTION('Quản trị viên')
            })
          ]
        });
      }

      // Validation: Check subcommand
      if (args.length < 2) {
        const embed = createWarningEmbed({
          ...ONLYMEDIA_MESSAGES.WARNINGS.INVALID_SUBCOMMAND,
          fields: [
            ONLYMEDIA_MESSAGES.FIELDS.USAGE_ADD,
            ONLYMEDIA_MESSAGES.FIELDS.EXAMPLE_ADD,
            ONLYMEDIA_MESSAGES.FIELDS.USAGE_REMOVE,
            ONLYMEDIA_MESSAGES.FIELDS.EXAMPLE_REMOVE
          ]
        });
        return message.reply({ embeds: [embed] });
      }

      const subcommand = args[0].toLowerCase();
      const channelArgs = args.slice(1);

      // Validation: Check valid subcommand
      if (subcommand !== 'add' && subcommand !== 'remove') {
        const embed = createWarningEmbed(ONLYMEDIA_MESSAGES.WARNINGS.INVALID_SUBCOMMAND);
        return message.reply({ embeds: [embed] });
      }

      // Parse channel IDs from arguments
      const channelIds = parseChannelIds(channelArgs);

      if (channelIds.length === 0) {
        const embed = createWarningEmbed(ONLYMEDIA_MESSAGES.WARNINGS.MISSING_ARGS);
        return message.reply({ embeds: [embed] });
      }

      // Execute add or remove via service
      let result;
      if (subcommand === 'add') {
        result = await onlyMediaService.addChannels(client, message.guild.id, channelIds);
      } else {
        result = await onlyMediaService.removeChannels(message.guild.id, channelIds);
      }

      // Handle result
      if (!result.success) {
        // Handle specific errors
        if (result.error === 'INVALID_CHANNELS') {
          const embed = createErrorEmbed({
            title: ONLYMEDIA_MESSAGES.ERRORS.NOT_FOUND_CHANNEL.title,
            description: ONLYMEDIA_MESSAGES.ERRORS.NOT_FOUND_CHANNEL.description(
              result.details.invalidIds.join(', ')
            )
          });
          return message.reply({ embeds: [embed] });
        }

        if (result.error === 'MISSING_BOT_PERMISSIONS') {
          const embed = createErrorEmbed({
            ...ONLYMEDIA_MESSAGES.ERRORS.MISSING_PERMISSIONS,
            description: `${ONLYMEDIA_MESSAGES.ERRORS.MISSING_PERMISSIONS.description}\n\nKênh cần quyền: ${result.details.missingPerms.join(', ')}`
          });
          return message.reply({ embeds: [embed] });
        }

        // Generic error
        const embed = createErrorEmbed(ONLYMEDIA_MESSAGES.ERRORS.CANNOT_SETUP);
        return message.reply({ embeds: [embed] });
      }

      // Success message
      const successMessage =
        subcommand === 'add'
          ? ONLYMEDIA_MESSAGES.SUCCESS.ADDED_CHANNELS
          : ONLYMEDIA_MESSAGES.SUCCESS.REMOVED_CHANNELS;

      const updatedChannelIds =
        subcommand === 'add' ? result.data.addedChannels : result.data.removedChannels;

      const successEmbed = createSuccessEmbed({
        ...successMessage,
        fields: [
          {
            name: subcommand === 'add' ? 'Đã thêm' : 'Đã xóa',
            value:
              updatedChannelIds.length > 0
                ? updatedChannelIds.map(id => `<#${id}>`).join('\n')
                : 'Đã thực hiện',
            inline: false
          }
        ]
      });

      await message.reply({ embeds: [successEmbed] });
    } catch (error) {
      logger.error('[ONLYMEDIA] Command error', error, {
        module: 'OnlyMediaCommand',
        function: 'execute',
        user: message.author?.id
      });
      const errorEmbed = createErrorEmbed(ONLYMEDIA_MESSAGES.ERRORS.CANNOT_SETUP);
      await message.reply({ embeds: [errorEmbed] });
    }
  }
};
