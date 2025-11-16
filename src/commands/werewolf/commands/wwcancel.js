// External dependencies
import { hasAdministratorPermission } from '../../../utils/checkPermissions.js';
import { createErrorEmbed, createWarningEmbed, createSuccessEmbed } from '../../../utils/createEmbed.js';

// Feature imports
import { werewolfGameService, werewolfChannelService, werewolfGameRepository } from '../services/index.js';
import { MESSAGES } from '../utils/messages.js';
import { WEREWOLF_CONFIG } from '../utils/config.js';

export default {
  name: 'wwcancel',
  description: 'Hủy toàn bộ game Ma Sói đang diễn ra (chỉ admin)',
  usage: 'wwcancel',

  async execute(message) {
    try {
      // Validation: Check Administrator permission
      if (!hasAdministratorPermission(message.member)) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: MESSAGES.PERMISSIONS.NO_PERMISSION.TITLE,
              description: MESSAGES.PERMISSIONS.NO_PERMISSION.DESCRIPTION('Quản trị viên')
            })
          ]
        });
      }

      const guildId = message.guild.id;

      // Check if there's an active game
      const gameResult = await werewolfGameRepository.findActiveByGuild(guildId);
      if (!gameResult.success) {
        return message.reply({
          embeds: [
            createWarningEmbed({
              title: MESSAGES.WWCANCEL.NO_ACTIVE_GAME.TITLE,
              description: MESSAGES.WWCANCEL.NO_ACTIVE_GAME.DESCRIPTION
            })
          ]
        }).then(reply => {
          setTimeout(() => reply.delete().catch(() => {}), WEREWOLF_CONFIG.TIMING.LOBBY_MESSAGE_AUTO_DELETE);
        });
      }

      const game = gameResult.data;

      // Cleanup threads (archive)
      const cleanupResult = await werewolfChannelService.cleanupGameChannels(
        guildId,
        game._id,
        true, // archiveOnly
        message.client
      );

      if (cleanupResult.success) {
        console.log(`🗑️ Đã archive threads của game Ma Sói`);
      }

      // Delete game from database
      const deleteResult = await werewolfGameService.cancelGame(game._id);
      if (deleteResult.success) {
        console.log(`🗑️ Đã xóa game Ma Sói khỏi database`);
      }

      // Send success message
      const successEmbed = createSuccessEmbed({
        title: MESSAGES.WWCANCEL.SUCCESS.TITLE,
        description: MESSAGES.WWCANCEL.SUCCESS.DESCRIPTION(game.hostId),
        fields: [
          {
            name: MESSAGES.WWCANCEL.SUCCESS.NEXT_STEP_FIELD.NAME,
            value: MESSAGES.WWCANCEL.SUCCESS.NEXT_STEP_FIELD.VALUE,
            inline: false
          }
        ]
      });

      await message.reply({ embeds: [successEmbed] });

      // Delete command message
      await message.delete().catch(() => {});
    } catch (error) {
      console.error('[wwcancel] Command error:', error);
      await message.reply({
        embeds: [
          createErrorEmbed({
            title: MESSAGES.SYSTEM.ERROR.TITLE,
            description: MESSAGES.SYSTEM.ERROR.DESCRIPTION
          })
        ]
      });
    }
  }
};
