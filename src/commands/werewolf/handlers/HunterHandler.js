import { werewolfVoteService } from '../services/index.js';
import { MessageFlags, ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import { createErrorEmbed, createInfoEmbed } from '../../../utils/createEmbed.js';
import { MESSAGES } from '../utils/messages.js';
import { logger } from '../../../utils/logger.js';

/**
 * HunterHandler - Handle hunter-related interactions
 * Singleton pattern
 *
 * Responsibilities:
 * - Hunter shooting actions when dying
 */
class HunterHandler {
  /**
   * Handle hunter action
   * @param {ButtonInteraction} interaction - Discord button interaction
   * @returns {Promise<boolean>} True if handled
   */
  async handleHunterAction(interaction) {
    try {
      const [, , target, gameId] = interaction.customId.split('_');

      const userId = interaction.user.id;
      const targetUserId = target === 'none' ? null : target;

      const result = await werewolfVoteService.handleHunterShot(
        gameId,
        userId,
        targetUserId,
        interaction.client
      );

      if (!result.success) {
        await interaction.reply({
          embeds: [
            createErrorEmbed({
              title: MESSAGES.NIGHT_ACTION_HANDLERS.INVALID_PHASE.TITLE,
              description: MESSAGES.NIGHT_ACTION_HANDLERS.INVALID_PHASE.DESCRIPTION
            })
          ],
          flags: [MessageFlags.Ephemeral]
        });
        return true;
      }

      // Disable buttons
      await interaction.message.edit({ components: [] });

      return true;
    } catch (error) {
      const gameId = interaction.customId?.split('_')[3];
      logger.error('[HunterHandler] Error handling hunter action', error, {
        module: 'HunterHandler',
        function: 'handleHunterAction',
        user: interaction.user?.id,
        gameId
      });
      return false;
    }
  }

  /**
   * Handle hunter death (called when hunter dies)
   * @param {string} hunterId - Hunter user ID
   * @param {string} gameId - Game ID
   * @param {Client} client - Discord client
   * @param {Channel} discussionChannel - Discussion channel
   * @returns {Promise<void>}
   */
  async handleHunterDeath(hunterId, gameId, client, discussionChannel) {
    try {
      // Get game data
      const { werewolfGameService } = await import('../services/index.js');
      const gameResult = await werewolfGameService.werewolfGameRepository.findById(gameId);
      if (!gameResult.success) return;

      const game = gameResult.data;

      // Get available targets (alive players except self)
      const targets = game.players.filter(p => p.isAlive && p.userId !== hunterId);

      // Send DM with shooting options
      await this.sendHunterShootingDM(hunterId, targets, gameId, client);

      // Wait for hunter action (give time for decision)
      const { WEREWOLF_CONFIG } = await import('../utils/config.js');
      await new Promise(resolve =>
        setTimeout(resolve, WEREWOLF_CONFIG.TIMING.HUNTER_SHOOT_TIMEOUT)
      );

      // Check if hunter has made a choice
      const updatedGameResult = await werewolfGameService.werewolfGameRepository.findById(gameId);
      if (updatedGameResult.success && !updatedGameResult.data.currentNightActions.hunterVoted) {
        // Hunter didn't choose, skip
        await discussionChannel.send({
          embeds: [
            {
              title: '🏹 Thợ Săn đã chọn không bắn ai',
              description: 'Thợ Săn không chọn ai để bắn.',
              color: 0x999999
            }
          ]
        });
      }
    } catch (error) {
      logger.error('[HunterHandler] Error handling hunter death', error, {
        module: 'HunterHandler',
        function: 'handleHunterDeath',
        hunterId,
        gameId
      });
    }
  }

  /**
   * Send hunter shooting DM with buttons
   * @param {string} hunterId - Hunter user ID
   * @param {Array} targets - Available targets
   * @param {string} gameId - Game ID
   * @param {Client} client - Discord client
   * @returns {Promise<void>}
   */
  async sendHunterShootingDM(hunterId, targets, gameId, client) {
    try {
      const user = await client.users.fetch(hunterId);
      const dmChannel = await user.createDM();

      // Create player buttons
      const playerButtons = targets.map(p =>
        new ButtonBuilder()
          .setCustomId(`ww_hunter_${p.userId}_${gameId}`)
          .setLabel(p.displayName || p.username)
          .setStyle(ButtonStyle.Danger)
      );

      // Add skip button
      const skipButton = new ButtonBuilder()
        .setCustomId(`ww_hunter_none_${gameId}`)
        .setLabel('⏭️ Bỏ qua')
        .setStyle(ButtonStyle.Secondary);

      const allButtons = [...playerButtons, skipButton];

      // Create rows (max 5 buttons per row)
      const rows = [];
      for (let i = 0; i < allButtons.length; i += 5) {
        rows.push(new ActionRowBuilder().addComponents(allButtons.slice(i, i + 5)));
      }

      await dmChannel.send({
        embeds: [
          createInfoEmbed({
            title: '🏹 Thợ Săn - Lượt bắn cuối cùng!',
            description:
              'Bạn vừa bị treo cổ! Trước khi chết, bạn có thể bắn một người chơi. Chọn mục tiêu của bạn:\n\n⚠️ **Lưu ý:** Bạn không thể bắn chính mình.'
          })
        ],
        components: rows
      });
    } catch (error) {
      logger.error('[HunterHandler] Error sending hunter shooting DM', error, {
        module: 'HunterHandler',
        function: 'sendHunterShootingDM',
        hunterId,
        gameId
      });
    }
  }
}

export const hunterHandler = new HunterHandler();
