import { EmbedBuilder } from 'discord.js';
import {
  handleJoinButton,
  handleLeaveButton,
  handleStartButton,
  handleCancelButton,
} from '../commands/werewolf/utils/lobbyHandlers.js';
import {
  handleGuardAction,
  handleSeerAction,
  handleSleepWolfAction,
  handleWolvesAction,
  handleCurseWolfAction,
  handleWitchAction,
  handleHunterAction,
} from '../commands/werewolf/utils/nightActionHandlers.js';
import {
  handleDayVote,
  handleMayorVote,
  handleMayorDecision,
} from '../commands/werewolf/utils/dayActionHandlers.js';
import {
  handleRestartButton,
  handleCleanupButton,
} from '../commands/werewolf/utils/endGameHandlers.js';

/**
 * Event: interactionCreate
 * Xử lý tất cả button/select menu interactions
 */
export default {
  name: 'interactionCreate',

  async execute(interaction, client) {
    try {
      // ============================================
      // SLASH COMMAND HANDLING
      // ============================================
      if (interaction.isChatInputCommand()) {
        const command = client.slashCommands.get(interaction.commandName);

        if (!command) {
          console.error(
            `No slash command matching ${interaction.commandName} was found.`
          );
          return;
        }

        try {
          await command.execute(interaction);
        } catch (error) {
          console.error(
            `Error executing slash command ${interaction.commandName}:`,
            error
          );

          if (!interaction.replied && !interaction.deferred) {
            await interaction.reply({
              content: 'There was an error while executing this command!',
              ephemeral: true,
            });
          }
        }
        return;
      }

      // ============================================
      // AUTOCOMPLETE HANDLING
      // ============================================
      if (interaction.isAutocomplete()) {
        const command = client.slashCommands.get(interaction.commandName);

        if (!command || !command.autocomplete) return;

        try {
          await command.autocomplete(interaction);
        } catch (error) {
          console.error(
            `Error handling autocomplete for ${interaction.commandName}:`,
            error
          );
        }
        return;
      }

      // Chỉ xử lý button interactions
      if (!interaction.isButton()) return;

      const customId = interaction.customId;

      // ============================================
      // LOBBY BUTTONS (Join/Leave/Start/Cancel)
      // ============================================
      if (customId.startsWith('ww_join_')) {
        await handleJoinButton(interaction);
        return;
      }

      if (customId.startsWith('ww_leave_')) {
        await handleLeaveButton(interaction);
        return;
      }

      if (customId.startsWith('ww_start_')) {
        await handleStartButton(interaction, client);
        return;
      }

      if (customId.startsWith('ww_cancel_')) {
        await handleCancelButton(interaction);
        return;
      }

      // ============================================
      // NIGHT ACTION BUTTONS
      // ============================================
      if (customId.startsWith('ww_guard_')) {
        await handleGuardAction(interaction);
        return;
      }

      if (customId.startsWith('ww_seer_')) {
        await handleSeerAction(interaction);
        return;
      }

      if (customId.startsWith('ww_sleepwolf_')) {
        await handleSleepWolfAction(interaction);
        return;
      }

      if (customId.startsWith('ww_wolves_')) {
        await handleWolvesAction(interaction);
        return;
      }

      if (customId.startsWith('ww_cursewolf_')) {
        await handleCurseWolfAction(interaction);
        return;
      }

      if (customId.startsWith('ww_witch_')) {
        await handleWitchAction(interaction);
        return;
      }

      if (customId.startsWith('ww_hunter_')) {
        await handleHunterAction(interaction);
        return;
      }

      // ============================================
      // DAY ACTION BUTTONS (Voting)
      // ============================================
      if (customId.startsWith('ww_dayvote_')) {
        await handleDayVote(interaction);
        return;
      }

      if (customId.startsWith('ww_mayorvote_')) {
        await handleMayorVote(interaction);
        return;
      }

      if (customId.startsWith('ww_mayordecide_')) {
        await handleMayorDecision(interaction, client);
        return;
      }

      // ============================================
      // END GAME BUTTONS (Restart/Cleanup)
      // ============================================
      if (customId.startsWith('ww_restart_')) {
        await handleRestartButton(interaction, client);
        return;
      }

      if (customId.startsWith('ww_cleanup_')) {
        await handleCleanupButton(interaction, client);
        return;
      }
    } catch (error) {
      console.error('❌ Lỗi interactionCreate event:', error);

      // Reply error nếu chưa reply
      if (!interaction.replied && !interaction.deferred) {
        const errorEmbed = new EmbedBuilder()
          .setColor('#FF0000')
          .setDescription('❌ Có lỗi xảy ra khi xử lý hành động này!');

        await interaction
          .reply({
            embeds: [errorEmbed],
            ephemeral: true,
          })
          .catch(() => {});
      }
    }
  },
};
