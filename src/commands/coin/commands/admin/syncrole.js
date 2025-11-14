import { hasModerateMembersPermission } from '../../../../utils/checkPermissions.js';
import { createErrorEmbed, createSuccessEmbed } from '../../../../utils/createEmbed.js';
import { shopService } from '../../services/index.js';
import { COIN_MESSAGES } from '../../utils/messages.js';

export default {
  name: 'syncrole',
  aliases: ['sr', 'syncroles'],
  description: 'Sync all users and roles for guild members',

  async execute(message) {
    try {
      // Check permissions
      if (!hasModerateMembersPermission(message.member)) {
        const embed = createErrorEmbed({
          title: COIN_MESSAGES.ERROR.PERMISSION_DENIED.title,
          description: COIN_MESSAGES.ERROR.PERMISSION_DENIED.description
        });
        return await message.reply({ embeds: [embed] });
      }

      // Send initial message
      const initialEmbed = createSuccessEmbed({
        title: '🔄 Syncing Users & Roles...',
        description: 'Please wait while I sync all users and their roles...'
      });
      const reply = await message.reply({ embeds: [initialEmbed] });

      // Sync users and roles
      const syncResult = await shopService.syncAllUsersAndRoles(message.guild);

      if (!syncResult.success) {
        const embed = createErrorEmbed({
          title: '❌ Sync Failed',
          description: 'Failed to sync users and roles. Please try again later.'
        });
        return await reply.edit({ embeds: [embed] });
      }

      // Success embed
      const embed = createSuccessEmbed({
        title: '✅ User & Role Sync Complete',
        description: `Successfully synced **${syncResult.synced}** users and created **${syncResult.created}** new user records.`,
        fields: [
          {
            name: '📊 What was done:',
            value:
              '• Created user records for members without database entries\n' +
              '• Synced roles based on current album ownership\n' +
              '• Assigned default role to members with no roles',
            inline: false
          },
          {
            name: '🎯 Role Mapping',
            value:
              'Roles are assigned based on the number of albums owned:\n• 0 albums: Default role\n• 1+ albums: Higher tier roles',
            inline: false
          }
        ]
      });

      await reply.edit({ embeds: [embed] });
    } catch (error) {
      console.error('❌ Syncrole command error:', error);

      const embed = createErrorEmbed({
        title: COIN_MESSAGES.ERROR.UNEXPECTED.title,
        description: COIN_MESSAGES.ERROR.UNEXPECTED.description
      });

      await message.reply({ embeds: [embed] });
    }
  }
};
