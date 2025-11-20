/**
 * cfsinfo - View confession details and manage
 */

// External dependencies
import { ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder } from 'discord.js';
import { hasAdministratorPermission } from '../../../utils/checkPermissions.js';
import { createErrorEmbed, createWarningEmbed } from '../../../utils/createEmbed.js';
import { EMBED_COLORS } from '../../../config/embeds.js';

// Feature imports
import { confessionService } from '../services/index.js';
import { MESSAGES } from '../utils/messages.js';
import { BUTTON_PREFIXES, STATUS } from '../utils/config.js';
import { getStatusText } from '../utils/helpers.js';
import { logger } from '../../../utils/logger.js';

export default {
  name: 'cfsinfo',
  aliases: ['cfs'],
  description: 'Xem chi tiết confession và quản lý',

  async execute(message, args) {
    try {
      // Validation: Check Manage Channels permission
      if (!hasAdministratorPermission(message.member)) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: MESSAGES.PERMISSIONS.NO_PERMISSION.title,
              description: MESSAGES.PERMISSIONS.NO_PERMISSION.description('Quản Trị')
            })
          ]
        });
      }

      // Validation: Check arguments
      if (args.length < 1) {
        const embed = createWarningEmbed({
          ...MESSAGES.ERRORS.MISSING_ARGS_INFO,
          fields: [MESSAGES.FIELDS.USAGE_INFO, MESSAGES.FIELDS.EXAMPLE_INFO]
        });
        return message.reply({ embeds: [embed] });
      }

      const confessionId = parseInt(args[0], 10);
      if (isNaN(confessionId) || confessionId < 1) {
        const embed = createWarningEmbed({
          title: MESSAGES.ERRORS.INVALID_ID.title,
          description: MESSAGES.ERRORS.INVALID_ID.description,
          fields: [MESSAGES.FIELDS.EXAMPLE_INFO]
        });
        return message.reply({ embeds: [embed] });
      }

      // Get confession from service
      const result = await confessionService.getConfessionById(message.guild.id, confessionId);

      if (!result.success) {
        const embed = createErrorEmbed({
          title: MESSAGES.ERRORS.NOT_FOUND_INFO.title,
          description: MESSAGES.ERRORS.NOT_FOUND_INFO.description(confessionId)
        });
        return message.reply({ embeds: [embed] });
      }

      const confession = result.data;

      // Create embed
      const embed = new EmbedBuilder()
        .setColor(EMBED_COLORS.INFO)
        .setTitle(`Confession #${confession.confessionId}`)
        .setDescription(confession.content)
        .addFields(
          {
            name: 'Tác giả',
            value: confession.isAnonymous ? 'Ẩn danh' : confession.authorName,
            inline: true
          },
          {
            name: 'Trạng thái',
            value: getStatusText(confession.status || 'pending'),
            inline: true
          }
        )
        .setTimestamp(confession.createdAt || new Date());

      // Create buttons based on status
      const buttonsRow = createInfoButtons(confession.status, confessionId);

      // Send reply
      await message.reply({
        embeds: [embed],
        components: buttonsRow ? [buttonsRow] : []
      });
    } catch (error) {
      logger.error('[CFSINFO] Command error', error, {
        module: 'CfsInfoCommand',
        function: 'execute',
        user: message.author?.id
      });
      const embed = createErrorEmbed({
        title: MESSAGES.ERRORS.CANNOT_LOAD_INFO.title,
        description: MESSAGES.ERRORS.CANNOT_LOAD_INFO.description
      });
      await message.reply({ embeds: [embed] }).catch(() => {});
    }
  }
};

/**
 * Create info buttons based on confession status
 * @param {string} status - Confession status
 * @param {number} confessionId - Confession ID
 * @returns {ActionRowBuilder|null}
 */
function createInfoButtons(status, confessionId) {
  const buttonsRow = new ActionRowBuilder();

  if (status === STATUS.PENDING) {
    buttonsRow.addComponents(
      new ButtonBuilder({
        customId: `${BUTTON_PREFIXES.INFO_APPROVE}${confessionId}`,
        label: MESSAGES.BUTTON_LABELS.APPROVE,
        style: ButtonStyle.Success
      }),
      new ButtonBuilder({
        customId: `${BUTTON_PREFIXES.INFO_REJECT}${confessionId}`,
        label: MESSAGES.BUTTON_LABELS.REJECT,
        style: ButtonStyle.Danger
      }),
      new ButtonBuilder({
        customId: `${BUTTON_PREFIXES.DELETE}${confessionId}`,
        label: MESSAGES.BUTTON_LABELS.DELETE,
        style: ButtonStyle.Danger
      })
    );
  } else if (status === STATUS.APPROVED) {
    buttonsRow.addComponents(
      new ButtonBuilder({
        customId: `${BUTTON_PREFIXES.DELETE}${confessionId}`,
        label: MESSAGES.BUTTON_LABELS.DELETE,
        style: ButtonStyle.Danger
      })
    );
  }

  return buttonsRow.components.length > 0 ? buttonsRow : null;
}
