/**
 * Admin Coin Handler
 * Handles button interactions for coin add and remove confirmations
 */

import { logger } from '../../../shared/utils/logger.js';
import { managementService } from './ManagementService.js';
import {
  getAddSuccessEmbed,
  getAddErrorEmbed,
  getRemoveSuccessEmbed,
  getRemoveErrorEmbed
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
      await this.handleAddConfirm(interaction);
      return true;
    }

    if (customId.startsWith('add_cancel_')) {
      await this.handleAddCancel(interaction);
      return true;
    }

    // Handle remove operations
    if (customId.startsWith('remove_confirm_')) {
      await this.handleRemoveConfirm(interaction);
      return true;
    }

    if (customId.startsWith('remove_cancel_')) {
      await this.handleRemoveCancel(interaction);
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
      const timeoutId = ManagementHandler.addTimeouts?.get(interaction.message.id);
      if (timeoutId) {
        clearTimeout(timeoutId);
        ManagementHandler.addTimeouts.delete(interaction.message.id);

        logger.info('Cleared auto-cancel timeout', {
          messageId: interaction.message.id,
          module: 'AddHandler',
          function: 'handleAddConfirm'
        });
      }

      // Execute add operation
      const result = await managementService.confirmManagementOperation(
        adminId,
        targetUserId,
        amount,
        'ADD'
      );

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
      const timeoutId = ManagementHandler.addTimeouts?.get(interaction.message.id);
      if (timeoutId) {
        clearTimeout(timeoutId);
        ManagementHandler.addTimeouts.delete(interaction.message.id);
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

  /**
   * Handle remove confirmation
   * @param {ButtonInteraction} interaction - Button interaction
   */
  async handleRemoveConfirm(interaction) {
    await interaction.deferUpdate();

    try {
      const parts = interaction.customId.split('_');
      if (parts.length !== 5) {
        logger.warn('Invalid remove confirm customId format', {
          customId: interaction.customId,
          module: 'AdminHandler',
          function: 'handleRemoveConfirm'
        });
        return;
      }

      const [, , adminId, targetUserId, amountStr] = parts;

      // Validate parameters
      if (adminId !== interaction.user.id) {
        logger.warn('Unauthorized remove confirmation attempt', {
          customId: interaction.customId,
          attemptingUser: interaction.user.id,
          authorizedUser: adminId,
          module: 'AdminHandler',
          function: 'handleRemoveConfirm'
        });

        const errorEmbed = createErrorEmbed(getRemoveErrorEmbed('NO_PERMISSION'));
        await interaction.editReply({
          embeds: [errorEmbed],
          components: []
        });
        return;
      }

      const amount = parseInt(amountStr);
      if (isNaN(amount) || amount <= 0) {
        logger.warn('Invalid amount in remove confirmation', {
          customId: interaction.customId,
          amount: amountStr,
          module: 'AdminHandler',
          function: 'handleRemoveConfirm'
        });

        const errorEmbed = createErrorEmbed(getRemoveErrorEmbed('INVALID_AMOUNT'));
        await interaction.editReply({
          embeds: [errorEmbed],
          components: []
        });
        return;
      }

      // Execute remove
      const result = await managementService.confirmManagementOperation(
        adminId,
        targetUserId,
        amount,
        'REMOVE'
      );

      if (!result.success) {
        logger.error('Remove operation failed', {
          adminId,
          targetUserId,
          amount,
          error: result.error,
          module: 'AdminHandler',
          function: 'handleRemoveConfirm'
        });

        const errorEmbed = createErrorEmbed({
          title: 'Lỗi giao dịch',
          description: result.error || 'Không thể hoàn tất giao dịch bớt coin.'
        });

        await interaction.editReply({
          embeds: [errorEmbed],
          components: []
        });
        return;
      }

      // Clear auto-cancel timeout
      const timeoutId = ManagementHandler.removeTimeouts?.get(interaction.message.id);
      if (timeoutId) {
        clearTimeout(timeoutId);
        ManagementHandler.removeTimeouts.delete(interaction.message.id);
      }

      // Update with success embed
      const adminMention = `<@${adminId}>`;
      const targetMention = `<@${targetUserId}>`;

      const successEmbed = createSuccessEmbed(
        getRemoveSuccessEmbed({
          admin: adminMention,
          target: targetMention,
          amount: amount,
          newBalance: result.data.newBalance,
          transactionId: result.data.transactionId
        })
      );

      await interaction.editReply({
        embeds: [successEmbed],
        components: []
      });

      logger.info('Remove operation completed successfully via button', {
        adminId,
        targetUserId,
        amount,
        newBalance: result.data.newBalance,
        transactionId: result.data.transactionId,
        module: 'AdminHandler',
        function: 'handleRemoveConfirm'
      });
    } catch (error) {
      logger.error('Error handling remove confirmation', error, {
        customId: interaction.customId,
        userId: interaction.user.id,
        module: 'AdminHandler',
        function: 'handleRemoveConfirm',
        errorType: 'CONFIRMATION_ERROR'
      });

      try {
        const errorEmbed = createErrorEmbed(getRemoveErrorEmbed('UNKNOWN_ERROR'));

        if (interaction.deferred) {
          await interaction.editReply({
            embeds: [errorEmbed],
            components: []
          });
        }
      } catch (updateError) {
        logger.error('Failed to update interaction after confirm error', updateError, {
          customId: interaction.customId,
          module: 'AdminHandler',
          function: 'handleRemoveConfirm'
        });
      }
    }
  }

  /**
   * Handle remove cancellation
   * @param {ButtonInteraction} interaction - Button interaction
   */
  async handleRemoveCancel(interaction) {
    await interaction.deferUpdate();

    try {
      const parts = interaction.customId.split('_');
      if (parts.length !== 3) {
        logger.warn('Invalid remove cancel customId format', {
          customId: interaction.customId,
          module: 'AdminHandler',
          function: 'handleRemoveCancel'
        });
        return;
      }

      const [, , adminId] = parts;

      // Validate authorization
      if (adminId !== interaction.user.id) {
        logger.warn('Unauthorized remove cancellation attempt', {
          customId: interaction.customId,
          attemptingUser: interaction.user.id,
          authorizedUser: adminId,
          module: 'AdminHandler',
          function: 'handleRemoveCancel'
        });
        return;
      }

      logger.info('Remove operation cancelled by user', {
        adminId,
        customId: interaction.customId,
        module: 'AdminHandler',
        function: 'handleRemoveCancel'
      });

      // Clear auto-cancel timeout
      const timeoutId = ManagementHandler.removeTimeouts?.get(interaction.message.id);
      if (timeoutId) {
        clearTimeout(timeoutId);
        ManagementHandler.removeTimeouts.delete(interaction.message.id);
      }

      // Update with cancel embed
      const cancelEmbed = createErrorEmbed({
        title: 'Giao dịch đã bị hủy',
        description: 'Giao dịch bớt coin đã được hủy bởi người thực hiện.'
      });

      await interaction.editReply({
        embeds: [cancelEmbed],
        components: []
      });
    } catch (error) {
      logger.error('Error handling remove cancellation', error, {
        customId: interaction.customId,
        userId: interaction.user.id,
        module: 'AdminHandler',
        function: 'handleRemoveCancel',
        errorType: 'CANCELLATION_ERROR'
      });

      try {
        const errorEmbed = createErrorEmbed(getRemoveErrorEmbed('UNKNOWN_ERROR'));

        if (interaction.deferred) {
          await interaction.editReply({
            embeds: [errorEmbed],
            components: []
          });
        }
      } catch (updateError) {
        logger.error('Failed to update interaction after cancel error', updateError, {
          customId: interaction.customId,
          module: 'AdminHandler',
          function: 'handleRemoveCancel'
        });
      }
    }
  }
}

export const managementHandler = new ManagementHandler();
