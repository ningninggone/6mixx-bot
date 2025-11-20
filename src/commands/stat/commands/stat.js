/**
 * Stat Command
 * Main command with subcommands: member, role
 */

import {
  createErrorEmbed,
  createWarningEmbed,
  createSuccessEmbed
} from '../../../utils/createEmbed.js';
import { hasAdministratorPermission } from '../../../utils/checkPermissions.js';
import { logger } from '../../../utils/logger.js';
import { STAT_MESSAGES } from '../utils/messages.js';
import { validationService, channelService, statService } from '../services/index.js';
import { guildRepository } from '../repositories/index.js';
import { parseRoleId } from '../utils/helpers.js';

export default {
  name: 'stat',
  aliases: [],
  description: 'Xem thống kê server',

  async execute(message, args, client) {
    try {
      // Validation: Check Administrator permission
      if (!hasAdministratorPermission(message.member)) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: STAT_MESSAGES.PERMISSIONS.NO_PERMISSION.title,
              description: STAT_MESSAGES.PERMISSIONS.NO_PERMISSION.description('Quản Trị')
            })
          ]
        });
      }

      const subcommand = args[0]?.toLowerCase();

      if (subcommand === 'member') {
        await handleMemberSubcommand(message, client);
      } else if (subcommand === 'role') {
        await handleRoleSubcommand(message, args, client);
      } else {
        const embed = createWarningEmbed(STAT_MESSAGES.WARNINGS.INVALID_SUBCOMMAND);
        await message.reply({ embeds: [embed] });
      }
    } catch (error) {
      logger.error('❌ [stat] Error', error, {
        module: 'StatCommand',
        function: 'execute',
        user: message.author?.id
      });
      const errorEmbed = createErrorEmbed(STAT_MESSAGES.ERRORS.SYSTEM_ERROR);
      await message.reply({ embeds: [errorEmbed] });
    }
  }
};

/**
 * Handle member subcommand
 * @param {Object} message - Discord message
 * @param {Object} client - Discord client
 */
async function handleMemberSubcommand(message, client) {
  const guild = message.guild;
  const guildId = guild.id;

  // Validation 1: Check config has category
  const configResult = await guildRepository.getStatConfig(guildId);
  if (!configResult.success || !configResult.data?.categoryId) {
    const embed = createWarningEmbed(STAT_MESSAGES.WARNINGS.NOT_SETUP);
    return message.reply({ embeds: [embed] });
  }

  const config = configResult.data;

  // Validation 2: Get category from config
  const categoryResult = await validationService.validateCategory(client, config.categoryId);
  if (!categoryResult.success) {
    const embed = createErrorEmbed({
      title: STAT_MESSAGES.ERRORS.NOT_FOUND_CATEGORY.title,
      description: STAT_MESSAGES.ERRORS.NOT_FOUND_CATEGORY.description(config.categoryId)
    });
    return message.reply({ embeds: [embed] });
  }

  const category = categoryResult.data;

  // Validation 3: Check bot has permissions
  if (!validationService.validateBotPermissions(category, client)) {
    const embed = createErrorEmbed(STAT_MESSAGES.ERRORS.MISSING_PERMISSIONS_CHANNEL);
    return message.reply({ embeds: [embed] });
  }

  // Calculate total members
  const countResult = await statService.calculateMemberCount(guild);
  if (!countResult.success) {
    const embed = createErrorEmbed(STAT_MESSAGES.ERRORS.SYSTEM_ERROR);
    return message.reply({ embeds: [embed] });
  }

  // Update or create member stat channel
  const result = await channelService.updateMemberStatChannel(
    client,
    guildId,
    category,
    countResult.data,
    config.memberStatChannelId
  );

  if (!result.success) {
    const embed = createErrorEmbed(STAT_MESSAGES.ERRORS.SYSTEM_ERROR);
    return message.reply({ embeds: [embed] });
  }

  const successEmbed = createSuccessEmbed(
    result.isNew ? STAT_MESSAGES.SUCCESS.CHANNEL_CREATED : STAT_MESSAGES.SUCCESS.CHANNEL_UPDATED
  );
  await message.reply({ embeds: [successEmbed] });
}

/**
 * Handle role subcommand
 * @param {Object} message - Discord message
 * @param {string[]} args - Command arguments
 * @param {Object} client - Discord client
 */
async function handleRoleSubcommand(message, args, client) {
  // Validation 1: Check arguments
  if (args.length < 2) {
    const embed = createWarningEmbed({
      ...STAT_MESSAGES.WARNINGS.MISSING_ARGS_ROLE,
      fields: [
        {
          name: 'Cách dùng',
          value: '`.stat role <role_id>` hoặc `.stat role @Role`',
          inline: false
        },
        {
          name: 'Ví dụ',
          value: '`.stat role 9876543210` hoặc `.stat role @Booster`',
          inline: true
        }
      ]
    });
    return message.reply({ embeds: [embed] });
  }

  const roleInput = args[1];
  const roleId = parseRoleId(roleInput);

  const guild = message.guild;
  const guildId = guild.id;

  // Validation 2: Validate role exists
  const roleResult = validationService.validateRole(guild, roleId);
  if (!roleResult.success) {
    const embed = createErrorEmbed({
      title: STAT_MESSAGES.ERRORS.NOT_FOUND_ROLE.title,
      description: STAT_MESSAGES.ERRORS.NOT_FOUND_ROLE.description(roleId)
    });
    return message.reply({ embeds: [embed] });
  }

  const role = roleResult.data;

  // Validation 3: Check config has category
  const configResult = await guildRepository.getStatConfig(guildId);
  if (!configResult.success || !configResult.data?.categoryId) {
    const embed = createWarningEmbed(STAT_MESSAGES.WARNINGS.NOT_SETUP);
    return message.reply({ embeds: [embed] });
  }

  const config = configResult.data;

  // Validation 4: Get category from config
  const categoryResult = await validationService.validateCategory(client, config.categoryId);
  if (!categoryResult.success) {
    const embed = createErrorEmbed({
      title: STAT_MESSAGES.ERRORS.NOT_FOUND_CATEGORY.title,
      description: STAT_MESSAGES.ERRORS.NOT_FOUND_CATEGORY.description(config.categoryId)
    });
    return message.reply({ embeds: [embed] });
  }

  const category = categoryResult.data;

  // Validation 5: Check bot has permissions
  if (!validationService.validateBotPermissions(category, client)) {
    const embed = createErrorEmbed(STAT_MESSAGES.ERRORS.MISSING_PERMISSIONS_CHANNEL);
    return message.reply({ embeds: [embed] });
  }

  // Calculate role member count
  const countResult = await statService.calculateRoleMemberCount(guild, role);
  if (!countResult.success) {
    const embed = createErrorEmbed(STAT_MESSAGES.ERRORS.SYSTEM_ERROR);
    return message.reply({ embeds: [embed] });
  }

  // Check if role already has a channel
  const existingRoleStat = config.roleStats?.find(rs => rs.roleId === roleId);

  // Update or create role stat channel
  const result = await channelService.updateRoleStatChannel(
    client,
    guildId,
    category,
    role,
    countResult.data,
    existingRoleStat?.channelId
  );

  if (!result.success) {
    const embed = createErrorEmbed(STAT_MESSAGES.ERRORS.SYSTEM_ERROR);
    return message.reply({ embeds: [embed] });
  }

  const successEmbed = createSuccessEmbed(
    result.isNew ? STAT_MESSAGES.SUCCESS.CHANNEL_CREATED : STAT_MESSAGES.SUCCESS.CHANNEL_UPDATED
  );
  await message.reply({ embeds: [successEmbed] });
}
