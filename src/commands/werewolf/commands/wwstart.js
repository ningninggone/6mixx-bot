// External dependencies
import { createErrorEmbed, createInfoEmbed } from '../../../utils/createEmbed.js';

// Feature imports
import { werewolfLobbyService } from '../services/index.js';
import { MESSAGES } from '../utils/messages.js';
import { WEREWOLF_CONFIG } from '../utils/config.js';
import { logger } from '../../../utils/logger.js';

export default {
  name: 'wwstart',
  description: 'Tạo phòng chờ game Ma Sói (ai cũng có thể dùng)',
  usage: 'wwstart',

  async execute(message) {
    try {
      const guildId = message.guild.id;
      const channelId = message.channel.id;
      const hostId = message.author.id;

      // Call service
      const result = await werewolfLobbyService.createLobby(guildId, channelId, hostId);

      // Handle result
      if (!result.success) {
        let errorMessage = MESSAGES.WWSTART.GAME_ALREADY_RUNNING.description;
        if (result.error === 'GAME_ALREADY_RUNNING') {
          return message
            .reply({
              embeds: [
                createErrorEmbed({
                  title: MESSAGES.WWSTART.GAME_ALREADY_RUNNING.title,
                  description: errorMessage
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

        return message.reply({
          embeds: [
            createErrorEmbed({
              title: MESSAGES.SYSTEM.ERROR.title,
              description: MESSAGES.SYSTEM.ERROR.description
            })
          ]
        });
      }

      // Get lobby embed data
      const embedResult = await werewolfLobbyService.getLobbyEmbedData(result.data._id);
      if (!embedResult.success) {
        return message.reply({
          embeds: [
            createErrorEmbed({
              title: MESSAGES.SYSTEM.ERROR.title,
              description: MESSAGES.SYSTEM.ERROR.description
            })
          ]
        });
      }

      // Create buttons
      const { ActionRowBuilder, ButtonBuilder, ButtonStyle } = await import('discord.js');
      const buttons = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId(`ww_join_${result.data._id}`)
          .setLabel(MESSAGES.WWSTART.BUTTONS.JOIN)
          .setStyle(ButtonStyle.Success),
        new ButtonBuilder()
          .setCustomId(`ww_leave_${result.data._id}`)
          .setLabel(MESSAGES.WWSTART.BUTTONS.LEAVE)
          .setStyle(ButtonStyle.Secondary),
        new ButtonBuilder()
          .setCustomId(`ww_start_${result.data._id}`)
          .setLabel(MESSAGES.WWSTART.BUTTONS.START)
          .setStyle(ButtonStyle.Primary),
        new ButtonBuilder()
          .setCustomId(`ww_cancel_${result.data._id}`)
          .setLabel(MESSAGES.WWSTART.BUTTONS.CANCEL)
          .setStyle(ButtonStyle.Danger)
      );

      // Send lobby message
      await message.channel.send({
        embeds: [createInfoEmbed(embedResult.data)],
        components: [buttons]
      });

      // Delete command message
      await message.delete().catch(() => {});
    } catch (error) {
      logger.error('[wwstart] Command error', error, {
        module: 'WwStartCommand',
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
