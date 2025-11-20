import { hasAdministratorPermission } from '../../../utils/checkPermissions.js';
import { createErrorEmbed, createSuccessEmbed } from '../../../utils/createEmbed.js';
import { greetService, validationService } from '../services/index.js';
import { GREET_MESSAGES } from '../utils/messages.js';
import { VALID_SUBCOMMANDS } from '../utils/constants.js';
import { logger } from '../../../utils/logger.js';

export default {
  name: 'greet',
  aliases: [],
  description:
    'Thiết lập greet: `.greet hello <#kênh> <message>` hoặc `.greet goodbye <#kênh> <message>` (dùng <tag> để mention)',

  async execute(message, args) {
    try {
      // Validation: Check Manage Channels permission
      if (!hasAdministratorPermission(message.member)) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: GREET_MESSAGES.PERMISSIONS.NO_PERMISSION.title,
              description: GREET_MESSAGES.PERMISSIONS.NO_PERMISSION.description('Quản Trị')
            })
          ]
        });
      }

      const sub = args?.[0]?.toLowerCase();
      const channelArg = args?.[1];
      const template = args?.slice(2).join(' ').trim();

      // Validation: Check subcommand
      const subValidation = validationService.validateSubcommand(sub, VALID_SUBCOMMANDS);
      if (!subValidation.success) {
        const prefix = process.env.DEFAULT_PREFIX ?? '.';
        const embed = createErrorEmbed(GREET_MESSAGES.ERRORS.INVALID_SYNTAX(prefix));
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
        const embed = createErrorEmbed(
          GREET_MESSAGES.ERRORS.NOT_FOUND_CHANNEL(channelArg || 'N/A')
        );
        return message.reply({ embeds: [embed] });
      }

      // Execute setup via service
      let result;
      if (sub === 'hello') {
        result = await greetService.setupHelloGreeting(
          message.guild.id,
          targetChannel.id,
          template || null
        );

        if (!result.success) {
          const embed = createErrorEmbed(GREET_MESSAGES.ERRORS.SYSTEM);
          return message.reply({ embeds: [embed] });
        }

        const successMsg = GREET_MESSAGES.SUCCESS.HELLO_SET(`<#${targetChannel.id}>`);
        const embed = createSuccessEmbed(successMsg);
        return message.reply({ embeds: [embed] });
      }

      if (sub === 'goodbye') {
        result = await greetService.setupGoodbyeGreeting(
          message.guild.id,
          targetChannel.id,
          template || null
        );

        if (!result.success) {
          const embed = createErrorEmbed(GREET_MESSAGES.ERRORS.SYSTEM);
          return message.reply({ embeds: [embed] });
        }

        const successMsg = GREET_MESSAGES.SUCCESS.GOODBYE_SET(`<#${targetChannel.id}>`);
        const embed = createSuccessEmbed(successMsg);
        return message.reply({ embeds: [embed] });
      }
    } catch (error) {
      logger.error('[GREET] Command error', error, {
        module: 'GreetCommand',
        function: 'execute',
        user: message.author?.id
      });
      const embed = createErrorEmbed(GREET_MESSAGES.ERRORS.SYSTEM);
      await message.reply({ embeds: [embed] });
    }
  }
};
