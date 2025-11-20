// External dependencies
import { hasAdministratorPermission } from '../../../utils/checkPermissions.js';
import {
  createErrorEmbed,
  createWarningEmbed,
  createSuccessEmbed
} from '../../../utils/createEmbed.js';

// Feature imports
import {
  werewolfGameService,
  werewolfChannelService,
  werewolfGameRepository
} from '../services/index.js';
import { MESSAGES } from '../utils/messages.js';
import { WEREWOLF_CONFIG } from '../utils/config.js';
import { logger } from '../../../utils/logger.js';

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
              title: MESSAGES.PERMISSIONS.NO_PERMISSION.title,
              description: MESSAGES.PERMISSIONS.NO_PERMISSION.description('Quản trị viên')
            })
          ]
        });
      }

      const guildId = message.guild.id;

      // Check if there's an active game
      const gameResult = await werewolfGameRepository.findActiveByGuild(guildId);
      if (!gameResult.success) {
        return message
          .reply({
            embeds: [
              createWarningEmbed({
                title: MESSAGES.WWCANCEL.NO_ACTIVE_GAME.title,
                description: MESSAGES.WWCANCEL.NO_ACTIVE_GAME.description
              })
            ]
          })
          .then(reply => {
            setTimeout(
              () => reply.delete().catch(() => {}),
              WEREWOLF_CONFIG.TIMING.LOBBY_MESSAGE_AUTO_DELETE
            );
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
        logger.info('Đã archive threads của game Ma Sói', {
          module: 'WwCancelCommand',
          function: 'execute',
          gameId: game._id,
          user: message.author?.id
        });
      }

      // Delete game from database
      const deleteResult = await werewolfGameService.cancelGame(game._id);
      if (deleteResult.success) {
        logger.info('Đã xóa game Ma Sói khỏi database', {
          module: 'WwCancelCommand',
          function: 'execute',
          gameId: game._id,
          user: message.author?.id
        });
      }

      // Send success message
      const successEmbed = createSuccessEmbed({
        title: MESSAGES.WWCANCEL.SUCCESS.title,
        description: MESSAGES.WWCANCEL.SUCCESS.description(game.hostId),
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
      logger.error('[wwcancel] Command error', error, {
        module: 'WwCancelCommand',
        function: 'execute',
        user: message.author?.id
      });
      await message.reply({
        embeds: [
          createErrorEmbed({
            title: MESSAGES.SYSTEM.ERROR.title,
            description: MESSAGES.SYSTEM.ERROR.description
          })
        ]
      });
    }
  }
};
