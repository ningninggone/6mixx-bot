/**
 * Admin Coin Handler
 * Handles button interactions for coin add and remove confirmations
 */

import { logger } from '../../../shared/utils/logger.js';
import { managementService } from './ManagementService.js';
import {
  getUnifiedSuccessEmbed,
  getUnifiedErrorEmbed
} from './messages.js';
import { createSuccessEmbed, createErrorEmbed } from '../../../shared/utils/embed.js';

class ManagementHandler {
  // Static Maps to manage timeout IDs for auto-cancel cleanup
  static addTimeouts = new Map();
  static removeTimeouts = new Map();

  /**
   * Handle admin-related interactions (add and remove)
   * @param {Interaction} interaction - Discord interaction
   * @returns {Promise<boolean>} - True if handled
   */
  async handleInteraction(interaction) {
    if (!interaction.isButton()) return false;

    const { customId } = interaction;

    // Handle add operations
    if (customId.startsWith('add_confirm_')) {
      await this.handleGenericConfirm(interaction, 'ADD', 'cộng xu', ManagementHandler.addTimeouts);
      return true;
    }

    if (customId.startsWith('add_cancel_')) {
      await this.handleGenericCancel(interaction, 'ADD', 'cộng xu', ManagementHandler.addTimeouts);
      return true;
    }

    // Handle remove operations
    if (customId.startsWith('remove_confirm_')) {
      await this.handleGenericConfirm(interaction, 'REMOVE', 'trừ xu', ManagementHandler.removeTimeouts);
      return true;
    }

    if (customId.startsWith('remove_cancel_')) {
      await this.handleGenericCancel(interaction, 'REMOVE', 'trừ xu', ManagementHandler.removeTimeouts);
      return true;
    }

    return false;
  }



  /**
   * Generic confirm handler for both ADD and REMOVE operations
   * @param {ButtonInteraction} interaction - Discord button interaction
   * @param {string} operation - 'ADD' or 'REMOVE'
   * @param {string} operationName - Display name for operation
   * @param {Map} timeoutMap - Timeout map to use
   */
  async handleGenericConfirm(interaction, operation, operationName, timeoutMap) {
    await interaction.deferUpdate();

    try {
      const parts = interaction.customId.split('_');
      if (parts.length !== 5) {
        logger.warn(`Invalid ${operation.toLowerCase()} confirm customId format`, {
          customId: interaction.customId,
          parts: parts.length,
          operation,
          module: 'ManagementHandler',
          function: 'handleGenericConfirm'
        });
        return;
      }

      const [, , adminId, targetUserId, amountStr] = parts;
      const amount = parseInt(amountStr);

      // Security check: only initiator can confirm
      if (interaction.user.id !== adminId) {
        logger.warn(`Non-admin tried to confirm ${operation.toLowerCase()}`, {
          adminId,
          targetUserId,
          amount,
          unauthorizedUserId: interaction.user.id,
          operation,
          module: 'ManagementHandler',
          function: 'handleGenericConfirm'
        });
        // Silently ignore
        return;
      }

      logger.info(`Processing ${operation.toLowerCase()} confirmation`, {
        adminId,
        targetUserId,
        amount,
        messageId: interaction.message.id,
        operation,
        module: 'ManagementHandler',
        function: 'handleGenericConfirm'
      });

      // Clear auto-cancel timeout
      const timeoutId = timeoutMap.get(interaction.message.id);
      if (timeoutId) {
        clearTimeout(timeoutId);
        timeoutMap.delete(interaction.message.id);

        logger.info(`Cleared auto-cancel timeout for ${operation.toLowerCase()}`, {
          messageId: interaction.message.id,
          operation,
          module: 'ManagementHandler',
          function: 'handleGenericConfirm'
        });
      }

      // Execute operation
      const result = await managementService.confirmManagementOperation(
        adminId,
        targetUserId,
        amount,
        operation
      );

      if (result.success) {
        const { transactionId, newBalance } = result.data;

        logger.info(`${operation} operation successful`, {
          adminId,
          targetUserId,
          amount,
          newBalance,
          transactionId,
          operation,
          module: 'ManagementHandler',
          function: 'handleGenericConfirm'
        });

        // Update with success embed
        const successEmbed = createSuccessEmbed(
          getUnifiedSuccessEmbed(operation, {
            admin: `<@${adminId}>`,
            target: `<@${targetUserId}>`,
            amount: amount,
            newBalance: newBalance,
            transactionId
          })
        );

        await interaction.editReply({
          embeds: [successEmbed],
          components: []
        });
      } else {
        logger.error(`${operation} operation failed`, result.error, {
          adminId,
          targetUserId,
          amount,
          operation,
          module: 'ManagementHandler',
          function: 'handleGenericConfirm',
          errorType: `${operation}_EXECUTION_ERROR`
        });

        // Update with error embed
        let errorEmbed;
        switch (result.error) {
          case `${operation}_OPERATION_ERROR`:
            errorEmbed = createErrorEmbed(getUnifiedErrorEmbed(operation, 'TRANSACTION_FAILED'));
            break;
          default:
            errorEmbed = createErrorEmbed(getUnifiedErrorEmbed(operation, 'UNKNOWN_ERROR'));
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
      logger.error(`Error handling ${operation.toLowerCase()} confirmation`, error, {
        customId: interaction.customId,
        userId: interaction.user.id,
        operation,
        module: 'ManagementHandler',
        function: 'handleGenericConfirm',
        errorType: 'CONFIRMATION_ERROR'
      });

      try {
        const errorEmbed = createErrorEmbed(getUnifiedErrorEmbed(operation, 'UNKNOWN_ERROR'));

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
        logger.error(`Failed to update interaction after ${operation.toLowerCase()} error`, updateError, {
          customId: interaction.customId,
          operation,
          module: 'ManagementHandler',
          function: 'handleGenericConfirm'
        });
      }
    }
  }

  /**
   * Generic cancel handler for both ADD and REMOVE operations
   * @param {ButtonInteraction} interaction - Discord button interaction
   * @param {string} operation - 'ADD' or 'REMOVE'
   * @param {string} operationName - Display name for operation
   * @param {Map} timeoutMap - Timeout map to use
   */
  async handleGenericCancel(interaction, operation, operationName, timeoutMap) {
    await interaction.deferUpdate();

    try {
      const parts = interaction.customId.split('_');
      if (parts.length !== 3) {
        logger.warn(`Invalid ${operation.toLowerCase()} cancel customId format`, {
          customId: interaction.customId,
          parts: parts.length,
          operation,
          module: 'ManagementHandler',
          function: 'handleGenericCancel'
        });
        return;
      }

      const [, , adminId] = parts;

      // Security check: only initiator can cancel
      if (interaction.user.id !== adminId) {
        logger.warn(`Non-admin tried to cancel ${operation.toLowerCase()}`, {
          adminId,
          unauthorizedUserId: interaction.user.id,
          operation,
          module: 'ManagementHandler',
          function: 'handleGenericCancel'
        });
        // Silently ignore
        return;
      }

      logger.info(`Processing ${operation.toLowerCase()} cancellation`, {
        adminId,
        messageId: interaction.message.id,
        operation,
        module: 'ManagementHandler',
        function: 'handleGenericCancel'
      });

      // Clear auto-cancel timeout
      const timeoutId = timeoutMap.get(interaction.message.id);
      if (timeoutId) {
        clearTimeout(timeoutId);
        timeoutMap.delete(interaction.message.id);
      }

      // Update with cancel embed
      const cancelEmbed = createErrorEmbed({
        title: 'Giao dịch đã bị hủy',
        description: `Giao dịch ${operationName} đã được hủy bởi người thực hiện.`
      });

      await interaction.editReply({
        embeds: [cancelEmbed],
        components: []
      });
    } catch (error) {
      logger.error(`Error handling ${operation.toLowerCase()} cancellation`, error, {
        customId: interaction.customId,
        userId: interaction.user.id,
        operation,
        module: 'ManagementHandler',
        function: 'handleGenericCancel',
        errorType: 'CANCELLATION_ERROR'
      });

      try {
        const errorEmbed = createErrorEmbed({
          title: 'Lỗi không xác định',
          description: 'Có lỗi không xác định xảy ra. Vui lòng thử lại.'
        });

        if (interaction.deferred) {
          await interaction.editReply({
            embeds: [errorEmbed],
            components: []
          });
        }
      } catch (updateError) {
        logger.error(`Failed to update interaction after ${operation.toLowerCase()} cancel error`, updateError, {
          customId: interaction.customId,
          operation,
          module: 'ManagementHandler',
          function: 'handleGenericCancel'
        });
      }
    }
  }
}

export { ManagementHandler };
export const managementHandler = new ManagementHandler();
