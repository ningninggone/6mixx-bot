import { EmbedBuilder } from 'discord.js';
import { hasModerateMembersPermission } from '../../../../utils/checkPermissions.js';
import { createErrorEmbed, createSuccessEmbed } from '../../../../utils/createEmbed.js';
import { shopService } from '../../services/index.js';
import { COIN_CONFIG } from '../../utils/config.js';
import { COIN_MESSAGES } from '../../utils/messages.js';

export const data = {
  name: 'syncrole',
  description: 'Sync all users and roles for guild members',
  options: []
};

export const execute = async interaction => {
  try {
    // Check permissions
    if (!hasModerateMembersPermission(interaction.member)) {
      const embed = createErrorEmbed({
        title: COIN_MESSAGES.ERROR.PERMISSION_DENIED.title,
        description: COIN_MESSAGES.ERROR.PERMISSION_DENIED.description
      });
      return await interaction.reply({ embeds: [embed], ephemeral: true });
    }

    // Defer reply
    await interaction.deferReply();

    // Sync users and roles
    const syncResult = await shopService.syncAllUsersAndRoles(interaction.guild);

    if (!syncResult.success) {
      const embed = createErrorEmbed({
        title: '❌ Sync Failed',
        description: 'Failed to sync users and roles. Please try again later.'
      });
      return await interaction.editReply({ embeds: [embed] });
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
          value: 'Roles are assigned based on the number of albums owned:\n• 0 albums: Default role\n• 1+ albums: Higher tier roles',
          inline: false
        }
      ]
    });

    await interaction.editReply({ embeds: [embed] });

  } catch (error) {
    console.error('❌ Syncrole command error:', error);

    const embed = createErrorEmbed({
      title: COIN_MESSAGES.ERROR.UNEXPECTED.title,
      description: COIN_MESSAGES.ERROR.UNEXPECTED.description
    });

    if (interaction.deferred) {
      await interaction.editReply({ embeds: [embed] });
    } else {
      await interaction.reply({ embeds: [embed], ephemeral: true });
    }
  }
};
