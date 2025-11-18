import { hasAdministratorPermission } from '../../../utils/checkPermissions.js';
import { createErrorEmbed, createSuccessEmbed } from '../../../utils/createEmbed.js';
import { logService, validationService } from '../services/index.js';
import { LOG_MESSAGES } from '../utils/messages.js';
import { VALID_SUBCOMMANDS } from '../utils/constants.js';
import { parseSourceChannelIds } from '../utils/helpers.js';
import { logger } from '../../../utils/logger.js';

export default {
  name: 'log',
  aliases: [],
  description:
    'Thiết lập kênh log: `.log message <kênh log> <kênh1> <kênh2>,...` hoặc `.log moderation <kênh log>`',

  async execute(message, args) {
    try {
      // Validation: Check Manage Channels permission
      if (!hasAdministratorPermission(message.member)) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: LOG_MESSAGES.PERMISSIONS.NO_PERMISSION.TITLE,
              description: LOG_MESSAGES.PERMISSIONS.NO_PERMISSION.DESCRIPTION('Quản Trị')
            })
          ]
        });
      }

      const sub = args?.[0]?.toLowerCase();
      const channelArg = args?.[1]; // Target channel (log channel)
      const sourceArgs = args?.slice(2) || []; // Source channels

      // Validation: Check subcommand
      const subValidation = validationService.validateSubcommand(sub, VALID_SUBCOMMANDS);
      if (!subValidation.success) {
        const prefix = process.env.DEFAULT_PREFIX ?? '.';
        const embed = createErrorEmbed(LOG_MESSAGES.ERRORS.INVALID_SYNTAX(prefix));
        return message.reply({ embeds: [embed] });
      }

      // Parse target channel: mention or ID
      const mentioned = message.mentions.channels.first();
      const targetChannel = mentioned
        ? mentioned
        : channelArg
          ? message.guild.channels.cache.get(channelArg)
          : null;

      // Validation: Check channel exists
      const channelValidation = validationService.validateChannel(targetChannel);
      if (!channelValidation.success) {
        const embed = createErrorEmbed(LOG_MESSAGES.ERRORS.NOT_FOUND_CHANNEL(channelArg || 'N/A'));
        return message.reply({ embeds: [embed] });
      }

      // Parse source channel IDs for message log
      const mentionedChannels = message.mentions.channels;
      const resolvedSourceIds = parseSourceChannelIds(mentionedChannels, sourceArgs);

      // Execute setup via service
      let result;
      if (sub === 'message') {
        result = await logService.setupMessageLog(
          message.guild.id,
          targetChannel.id,
          Array.from(resolvedSourceIds)
        );

        if (!result.success) {
          const embed = createErrorEmbed(LOG_MESSAGES.ERRORS.SYSTEM_ERROR);
          return message.reply({ embeds: [embed] });
        }

        const successMsg = LOG_MESSAGES.SUCCESS.MESSAGE_LOG_CONFIGURED(`<#${targetChannel.id}>`);
        const embed = createSuccessEmbed(successMsg);
        return message.reply({ embeds: [embed] });
      }

      if (sub === 'moderation') {
        result = await logService.setupModerationLog(message.guild.id, targetChannel.id);

        if (!result.success) {
          const embed = createErrorEmbed(LOG_MESSAGES.ERRORS.SYSTEM_ERROR);
          return message.reply({ embeds: [embed] });
        }

        const successMsg = LOG_MESSAGES.SUCCESS.MODERATION_LOG_CONFIGURED(`<#${targetChannel.id}>`);
        const embed = createSuccessEmbed(successMsg);
        return message.reply({ embeds: [embed] });
      }
    } catch (error) {
      logger.error('[LOG] Command error', error, {
        module: 'LogCommand',
        function: 'execute',
        user: message.author?.id
      });
      const embed = createErrorEmbed(LOG_MESSAGES.ERRORS.SYSTEM_ERROR);
      await message.reply({ embeds: [embed] });
    }
  }
};
