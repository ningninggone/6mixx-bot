/**
 * Add Coin Handler
 * Handles button interactions for coin add confirmations
 */

import { logger } from '../../../shared/utils/logger.js';
import { addService } from './AddService.js';
import { getAddSuccessEmbed, getAddErrorEmbed } from './messages.js';
import { createSuccessEmbed, createErrorEmbed } from '../../../shared/utils/embed.js';

class AddHandler {
  constructor() {
    this.addTimeouts = new Map();
  }

  /**
   * Handle add-related interactions
   * @param {Interaction} interaction - Discord interaction
   * @returns {Promise<boolean>} - True if handled
   */
  async handleInteraction(interaction) {
    if (!interaction.isButton()) return false;

    const { customId } = interaction;

    if (customId.startsWith('add_confirm_')) {
      await this.handleAddConfirm(interaction);
      return true;
    }

    if (customId.startsWith('add_cancel_')) {
      await this.handleAddCancel(interaction);
      return true;
    }

    return false;
  }

  /**
   * Handle add confirmation
   * @param {ButtonInteraction} interaction - Button interaction
   */
  async handleAddConfirm(interaction) {
    await interaction.deferUpdate();

    try {
      const parts = interaction.customId.split('_');
      if (parts.length !== 5) {
        logger.warn('Invalid add confirm customId format', {
          customId: interaction.customId,
          parts: parts.length,
          module: 'AddHandler',
          function: 'handleAddConfirm'
        });
        return;
      }

      const [, , adminId, targetUserId, amountStr] = parts;
      const amount = parseInt(amountStr);

      // Security check: only initiator can confirm
      if (interaction.user.id !== adminId) {
        logger.warn('Non-admin tried to confirm add', {
          adminId,
          targetUserId,
          amount,
          unauthorizedUserId: interaction.user.id,
          module: 'AddHandler',
          function: 'handleAddConfirm'
        });

        // Silently ignore
        return;
      }

      logger.info('Processing add confirmation', {
        adminId,
        targetUserId,
        amount,
        messageId: interaction.message.id,
        module: 'AddHandler',
        function: 'handleAddConfirm'
      });

      // Clear auto-cancel timeout
      const timeoutId = global.addTimeouts?.get(interaction.message.id);
      if (timeoutId) {
        clearTimeout(timeoutId);
        global.addTimeouts.delete(interaction.message.id);

        logger.info('Cleared auto-cancel timeout', {
          messageId: interaction.message.id,
          module: 'AddHandler',
          function: 'handleAddConfirm'
        });
      }

      // Execute add operation
      const result = await addService.executeAdd(adminId, targetUserId, amount);

      if (result.success) {
        const { transactionId, newBalance } = result.data;

        logger.info('Add operation successful', {
          adminId,
          targetUserId,
          amount,
          newBalance,
          transactionId,
          module: 'AddHandler',
          function: 'handleAddConfirm'
        });

        // Update with success embed
        const successEmbed = createSuccessEmbed(
          getAddSuccessEmbed({
            admin: `<@${adminId}>`,
            target: `<@${targetUserId}>`,
            amount,
            newBalance,
            transactionId
          })
        );

        await interaction.editReply({
          embeds: [successEmbed],
          components: []
        });

      } else {
        logger.error('Add operation failed', result.error, {
          adminId,
          targetUserId,
          amount,
          module: 'AddHandler',
          function: 'handleAddConfirm',
          errorType: result.error
        });

        // Update with error embed
        let errorEmbed;
        switch (result.error) {
          case 'ADD_OPERATION_ERROR':
            errorEmbed = createErrorEmbed(getAddErrorEmbed('TRANSACTION_FAILED'));
            break;
          default:
            errorEmbed = createErrorEmbed(getAddErrorEmbed('UNKNOWN_ERROR'));
        }

        if (interaction.deferred) {
          await interaction.editReply({
            embeds: [errorEmbed],
            components: []
          });
        } else {
          await interaction.update({
            embeds: [errorEmbed],
            components: []
          });
        }
      }

    } catch (error) {
      logger.error('Error handling add confirmation', error, {
        customId: interaction.customId,
        userId: interaction.user.id,
        module: 'AddHandler',
        function: 'handleAddConfirm',
        errorType: 'CONFIRMATION_ERROR'
      });

      try {
        const errorEmbed = createErrorEmbed(getAddErrorEmbed('UNKNOWN_ERROR'));

        if (interaction.deferred) {
          await interaction.editReply({
            embeds: [errorEmbed],
            components: []
          });
        } else {
          await interaction.update({
            embeds: [errorEmbed],
            components: []
          });
        }
      } catch (updateError) {
        logger.error('Failed to update interaction after error', updateError, {
          customId: interaction.customId,
          module: 'AddHandler',
          function: 'handleAddConfirm'
        });
      }
    }
  }

  /**
   * Handle add cancellation
   * @param {ButtonInteraction} interaction - Button interaction
   */
  async handleAddCancel(interaction) {
    await interaction.deferUpdate();

    try {
      const parts = interaction.customId.split('_');
      if (parts.length !== 3) {
        logger.warn('Invalid add cancel customId format', {
          customId: interaction.customId,
          parts: parts.length,
          module: 'AddHandler',
          function: 'handleAddCancel'
        });
        return;
      }

      const [, , adminId] = parts;

      // Security check: only initiator can cancel
      if (interaction.user.id !== adminId) {
        logger.warn('Non-admin tried to cancel add', {
          adminId,
          unauthorizedUserId: interaction.user.id,
          module: 'AddHandler',
          function: 'handleAddCancel'
        });

        // Silently ignore
        return;
      }

      logger.info('Processing add cancellation', {
        adminId,
        messageId: interaction.message.id,
        module: 'AddHandler',
        function: 'handleAddCancel'
      });

      // Clear auto-cancel timeout
      const timeoutId = global.addTimeouts?.get(interaction.message.id);
      if (timeoutId) {
        clearTimeout(timeoutId);
        global.addTimeouts.delete(interaction.message.id);
      }

      // Update with cancel embed
      const cancelEmbed = createErrorEmbed({
        title: 'Giao dịch đã bị hủy',
        description: 'Giao dịch thêm coin đã được hủy bởi người thực hiện.'
      });

      await interaction.editReply({
        embeds: [cancelEmbed],
        components: []
      });

    } catch (error) {
      logger.error('Error handling add cancellation', error, {
        customId: interaction.customId,
        userId: interaction.user.id,
        module: 'AddHandler',
        function: 'handleAddCancel',
        errorType: 'CANCELLATION_ERROR'
      });

      try {
        const errorEmbed = createErrorEmbed(getAddErrorEmbed('UNKNOWN_ERROR'));

        if (interaction.deferred) {
          await interaction.editReply({
            embeds: [errorEmbed],
            components: []
          });
        }
      } catch (updateError) {
        logger.error('Failed to update interaction after cancel error', updateError, {
          customId: interaction.customId,
          module: 'AddHandler',
          function: 'handleAddCancel'
        });
      }
    }
  }
}

export const addHandler = new AddHandler();
