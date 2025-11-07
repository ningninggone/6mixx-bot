import { hasAdministratorPermission } from '../../../utils/checkPermissions.js';
import {
  createErrorEmbed,
  createSuccessEmbed,
  createInfoEmbed
} from '../../../utils/createEmbed.js';
import { COIN_MESSAGES } from '../../../messages/coin.js';
import { getCoinConfig, updateExcludedItems } from '../utils/getCoinConfig.js';

export default {
  name: 'coinsetup',
  aliases: ['csetup', 'setupcoin'],
  description: 'Cấu hình coin system (Admin only)',

  async execute(message, args) {
    try {
      // Check permission
      if (!hasAdministratorPermission(message.member)) {
        const embed = createErrorEmbed(COIN_MESSAGES.ERRORS.PERMISSION_DENIED);
        return message.reply({ embeds: [embed] });
      }

      const subcommand = args[0]?.toLowerCase();

      if (!subcommand || subcommand === 'help') {
        const embed = createErrorEmbed(COIN_MESSAGES.ADMIN_SETUP.VALIDATION);
        return message.reply({ embeds: [embed] });
      }

      const guildId = message.guild.id;

      // Handle different subcommands
      switch (subcommand) {
        case 'list':
          await handleList(message, guildId);
          break;

        case 'exclude':
          await handleExclude(message, args.slice(1), guildId);
          break;

        case 'remove':
          await handleRemove(message, args.slice(1), guildId);
          break;

        default: {
          const embed = createErrorEmbed(COIN_MESSAGES.ADMIN_SETUP.VALIDATION);
          await message.reply({ embeds: [embed] });
        }
      }
    } catch (error) {
      console.error('❌ Lỗi lệnh coinsetup:', error);
      const errorEmbed = createErrorEmbed({
        title: COIN_MESSAGES.ERRORS.UNKNOWN_ERROR.TITLE,
        description: COIN_MESSAGES.ERRORS.UNKNOWN_ERROR.DESCRIPTION
      });
      await message.reply({ embeds: [errorEmbed] });
    }
  }
};

/**
 * Handle list subcommand - show current excluded items
 */
async function handleList(message, guildId) {
  const config = await getCoinConfig(guildId);

  const embed = createInfoEmbed({
    title: COIN_MESSAGES.ADMIN_SETUP.SUCCESS.TITLE,
    fields: [
      {
        name: COIN_MESSAGES.ADMIN_SETUP.EXCLUDED_CHANNELS.TITLE,
        value: COIN_MESSAGES.ADMIN_SETUP.EXCLUDED_CHANNELS.DESCRIPTION(config.excludedChannelIds),
        inline: false
      },
      {
        name: COIN_MESSAGES.ADMIN_SETUP.EXCLUDED_ROLES.TITLE,
        value: COIN_MESSAGES.ADMIN_SETUP.EXCLUDED_ROLES.DESCRIPTION(config.excludedRoleIds),
        inline: false
      }
    ]
  });

  await message.reply({ embeds: [embed] });
}

/**
 * Handle exclude subcommand - add channels/roles to exclude list
 */
async function handleExclude(message, subArgs, guildId) {
  const type = subArgs[0]?.toLowerCase();
  const items = subArgs.slice(1);

  if (!type || !['channel', 'role'].includes(type) || items.length === 0) {
    const embed = createErrorEmbed(COIN_MESSAGES.ADMIN_SETUP.VALIDATION);
    return message.reply({ embeds: [embed] });
  }

  // Parse mentioned channels/roles
  let ids = [];
  if (type === 'channel') {
    ids = message.mentions.channels.map(ch => ch.id);
  } else if (type === 'role') {
    ids = message.mentions.roles.map(role => role.id);
  }

  if (ids.length === 0) {
    const embed = createErrorEmbed(COIN_MESSAGES.ADMIN_SETUP.VALIDATION);
    return message.reply({ embeds: [embed] });
  }

  // Update config
  await updateExcludedItems(guildId, type, ids, 'add');

  const embed = createSuccessEmbed({
    title: COIN_MESSAGES.ADMIN_SETUP.SUCCESS.TITLE,
    description: COIN_MESSAGES.ADMIN_SETUP.SUCCESS.DESCRIPTION
  });

  await message.reply({ embeds: [embed] });
}

/**
 * Handle remove subcommand - remove channels/roles from exclude list
 */
async function handleRemove(message, subArgs, guildId) {
  const type = subArgs[0]?.toLowerCase();
  const items = subArgs.slice(1);

  if (!type || !['channel', 'role'].includes(type) || items.length === 0) {
    const embed = createErrorEmbed(COIN_MESSAGES.ADMIN_SETUP.VALIDATION);
    return message.reply({ embeds: [embed] });
  }

  // Parse mentioned channels/roles
  let ids = [];
  if (type === 'channel') {
    ids = message.mentions.channels.map(ch => ch.id);
  } else if (type === 'role') {
    ids = message.mentions.roles.map(role => role.id);
  }

  if (ids.length === 0) {
    const embed = createErrorEmbed(COIN_MESSAGES.ADMIN_SETUP.VALIDATION);
    return message.reply({ embeds: [embed] });
  }

  // Update config
  await updateExcludedItems(guildId, type, ids, 'remove');

  const embed = createSuccessEmbed({
    title: COIN_MESSAGES.ADMIN_SETUP.SUCCESS.TITLE,
    description: COIN_MESSAGES.ADMIN_SETUP.SUCCESS.DESCRIPTION
  });

  await message.reply({ embeds: [embed] });
}
