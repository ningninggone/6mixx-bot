/**
 * whhelp - Webhook Help Command
 * Displays comprehensive guide for webhook system
 */

import { createErrorEmbed, createInfoEmbed } from '../../../utils/createEmbed.js';
import { hasManageWebhooksPermission } from '../../../utils/checkPermissions.js';
import { MESSAGES as MESSAGES } from '../utils/messages.js';

export default {
  name: 'whhelp',
  aliases: ['whh', 'webhookhelp'],
  description: 'Hiển thị hướng dẫn đầy đủ về hệ thống webhook',

  async execute(message) {
    try {
      // Validation: Check Manage Webhooks permission
      if (!hasManageWebhooksPermission(message.member)) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: MESSAGES.PERMISSIONS.NO_PERMISSION.TITLE,
              description: MESSAGES.PERMISSIONS.NO_PERMISSION.DESCRIPTION('Quản Lý Webhook')
            })
          ]
        });
      }

      const embed = createInfoEmbed({
        title: MESSAGES.HELP.MAIN_TITLE,
        description: MESSAGES.HELP.MAIN_DESCRIPTION,
        fields: [
          {
            name: MESSAGES.HELP.SECTIONS.SETUP.NAME,
            value: MESSAGES.HELP.SECTIONS.SETUP.VALUE,
            inline: false
          },
          {
            name: MESSAGES.HELP.SECTIONS.MANAGEMENT.NAME,
            value: MESSAGES.HELP.SECTIONS.MANAGEMENT.VALUE,
            inline: false
          }
        ]
      });

      await message.reply({ embeds: [embed] });

      // Log
      console.log(`📖 [whhelp] Help displayed for ${message.author.tag} in ${message.guild.name}`);
    } catch (error) {
      console.error('❌ [whhelp] Unexpected error:', error);
      const errorEmbed = createErrorEmbed(MESSAGES.ERRORS.CANNOT_LOAD_LIST);
      await message.reply({ embeds: [errorEmbed] }).catch(() => {});
    }
  }
};
