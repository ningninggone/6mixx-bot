/**
 * Transfer Handler - UI interaction layer for transfer operations
 * Handles button clicks, form submissions, and other UI interactions for transfers
 */

import { logger } from '../../../../shared/utils/logger.js';
import { transferService } from './TransferService.js';
import { getTransferSuccessEmbed, getTransferErrorEmbed } from './messages.js';
import { createSuccessEmbed, createErrorEmbed } from '../../../../shared/utils/embed.js';

class TransferHandler {
  // Static Map to manage transfer timeout IDs for auto-cancel cleanup
  static transferTimeouts = new Map();
  /**
   * Handle transfer-related button interactions
   * @param {ButtonInteraction} interaction - Discord button interaction
   * @returns {Promise<boolean>} True if handled
   */
  async handleButton(interaction) {
    try {
      const customId = interaction.customId;

      // Handle transfer-specific buttons
      if (customId.startsWith('transfer_confirm_')) {
        return this.handleTransferConfirm(interaction);
      } else if (customId.startsWith('transfer_cancel_')) {
        return this.handleTransferCancel(interaction);
      }

      return false;
    } catch (error) {
      logger.error('TransferHandler: Error handling button interaction', error, {
        customId: interaction.customId,
        userId: interaction.user?.id
      });
      return false;
    }
  }

  /**
   * Handle transfer confirmation
   * @param {ButtonInteraction} interaction - Discord button interaction
   * @returns {Promise<boolean>} True if handled
   */
  async handleTransferConfirm(interaction) {
    try {
      // Check if interaction is expired or already handled
      if (interaction.replied || interaction.deferred) {
        logger.warn('TransferHandler: Interaction already replied/deferred', {
          customId: interaction.customId,
          userId: interaction.user?.id,
          replied: interaction.replied,
          deferred: interaction.deferred
        });
        return true;
      }

      // Defer update to prevent timeout
      await interaction.deferUpdate();

      const customId = interaction.customId;
      const parts = customId.split('_');

      logger.info('TransferHandler: Processing transfer confirmation', {
        customId,
        userId: interaction.user?.id,
        partsCount: parts.length
      });

      if (parts.length !== 5 || parts[0] !== 'transfer' || parts[1] !== 'confirm') {
        logger.warn('TransferHandler: Invalid customId format', { customId, parts });
        return false;
      }

      // Clear auto-cancel timeout since user clicked a button
      const messageId = interaction.message?.id;
      if (messageId && this.constructor.transferTimeouts.has(messageId)) {
        clearTimeout(this.constructor.transferTimeouts.get(messageId));
        this.constructor.transferTimeouts.delete(messageId);
        logger.info('TransferHandler: Cleared auto-cancel timeout', { messageId });
      }

      const senderId = parts[2];
      const receiverId = parts[3];
      const amount = parseInt(parts[4]);

      logger.info('TransferHandler: Parsed transfer data', {
        senderId,
        receiverId,
        amount,
        clickerId: interaction.user.id
      });

      // Verify the user clicking is the one who initiated
      if (interaction.user.id !== senderId) {
        logger.info('TransferHandler: Ignoring click from non-initiator', {
          clickerId: interaction.user.id,
          senderId
        });
        return true;
      }

      // Execute the transfer
      logger.info('TransferHandler: Executing transfer', { senderId, receiverId, amount });
      const result = await transferService.executeTransfer(senderId, receiverId, amount);
      logger.info('TransferHandler: Transfer result', {
        success: result.success,
        error: result.error
      });

      if (!result.success) {
        let errorEmbed;

        switch (result.error) {
          case 'SELF_TRANSFER':
            errorEmbed = createErrorEmbed(getTransferErrorEmbed('SELF_TRANSFER'));
            break;
          case 'INSUFFICIENT_BALANCE':
            errorEmbed = createErrorEmbed(
              getTransferErrorEmbed('INSUFFICIENT_BALANCE', {
                required: result.data?.required || 0,
                current: result.data?.balance || 0
              })
            );
            break;
          case 'DAILY_LIMIT_EXCEEDED':
            errorEmbed = createErrorEmbed(
              getTransferErrorEmbed('DAILY_LIMIT_EXCEEDED', {
                limit: result.data?.dailyLimit || 0,
                remaining: result.data?.remainingLimit || 0
              })
            );
            break;
          default:
            errorEmbed = createErrorEmbed(getTransferErrorEmbed('UNKNOWN_ERROR'));
        }

        logger.info('TransferHandler: Updating with error embed', { error: result.error });
        await interaction.editReply({
          embeds: [errorEmbed],
          components: [] // Remove buttons
        });
        return true;
      }

      // Success - show transfer result
      logger.info('TransferHandler: Transfer successful, updating with success embed', {
        transferFee: result.data.transferFee,
        totalAmount: result.data.totalAmount
      });

      const embedData = getTransferSuccessEmbed({
        sender: `<@${senderId}>`,
        receiver: `<@${receiverId}>`,
        amount: amount,
        fee: result.data.transferFee,
        feeRate: result.data.feePercentage,
        total: result.data.totalAmount,
        currentBalance: result.data.currentBalance
      });
      const embed = createSuccessEmbed(embedData);

      await interaction.editReply({
        embeds: [embed],
        components: [] // Remove buttons
      });

      return true;
    } catch (error) {
      logger.error('TransferHandler: Error handling transfer confirmation', error, {
        customId: interaction.customId,
        userId: interaction.user?.id,
        errorMessage: error.message,
        errorCode: error.code,
        errorStack: error.stack
      });

      // Handle expired interactions gracefully
      if (error.code === 10062 || error.message.includes('Unknown interaction')) {
        logger.warn('TransferHandler: Interaction expired, cannot respond', {
          customId: interaction.customId,
          userId: interaction.user?.id
        });
        return true;
      }

      try {
        if (interaction.deferred) {
          await interaction.editReply({
            embeds: [
              createErrorEmbed({
                title: 'Giao dịch đã hủy',
                description: 'Thao tác hủy giao dịch đã được xử lý thành công.'
              })
            ],
            components: []
          });
        } else if (!interaction.replied) {
          await interaction.update({
            embeds: [createErrorEmbed(getTransferErrorEmbed('UNKNOWN_ERROR'))],
            components: []
          });
        }
      } catch (updateError) {
        logger.error('TransferHandler: Failed to update interaction after error', updateError, {
          customId: interaction.customId,
          userId: interaction.user?.id
        });
      }

      return true;
    }
  }

  /**
   * Handle transfer cancellation
   * @param {ButtonInteraction} interaction - Discord button interaction
   * @returns {Promise<boolean>} True if handled
   */
  async handleTransferCancel(interaction) {
    try {
      // Check if interaction is expired or already handled
      if (interaction.replied || interaction.deferred) {
        logger.warn('TransferHandler: Interaction already replied/deferred', {
          customId: interaction.customId,
          userId: interaction.user?.id,
          replied: interaction.replied,
          deferred: interaction.deferred
        });
        return true;
      }

      // Defer update to prevent timeout
      await interaction.deferUpdate();

      const customId = interaction.customId;
      const parts = customId.split('_');

      logger.info('TransferHandler: Processing transfer cancellation', {
        customId,
        userId: interaction.user?.id
      });

      if (parts.length !== 3 || parts[0] !== 'transfer' || parts[1] !== 'cancel') {
        logger.warn('TransferHandler: Invalid cancel customId format', { customId, parts });
        return false;
      }

      // Clear auto-cancel timeout since user clicked a button
      const messageId = interaction.message?.id;
      if (messageId && this.constructor.transferTimeouts.has(messageId)) {
        clearTimeout(this.constructor.transferTimeouts.get(messageId));
        this.constructor.transferTimeouts.delete(messageId);
        logger.info('TransferHandler: Cleared auto-cancel timeout', { messageId });
      }

      const senderId = parts[2];

      // Verify the user clicking is the one who initiated
      if (interaction.user.id !== senderId) {
        logger.info('TransferHandler: Ignoring cancel click from non-initiator', {
          clickerId: interaction.user.id,
          senderId
        });
        return true;
      }

      logger.info('TransferHandler: Cancelling transfer', { senderId });

      const cancelEmbed = createErrorEmbed({
        title: 'Giao dịch đã hủy',
        description: 'Thao tác hủy giao dịch đã được xử lý thành công.'
      });

      await interaction.editReply({
        embeds: [cancelEmbed],
        components: [] // Remove buttons
      });

      return true;
    } catch (error) {
      logger.error('TransferHandler: Error handling transfer cancellation', error, {
        customId: interaction.customId,
        userId: interaction.user?.id,
        errorMessage: error.message,
        errorCode: error.code
      });

      // Handle expired interactions gracefully
      if (error.code === 10062 || error.message.includes('Unknown interaction')) {
        logger.warn('TransferHandler: Interaction expired, cannot respond', {
          customId: interaction.customId,
          userId: interaction.user?.id
        });
        return true;
      }

      // Try to reply if not already replied
      try {
        if (!interaction.replied && !interaction.deferred) {
          const cancelEmbed = createErrorEmbed({
            title: 'Giao dịch đã hủy',
            description: 'Thao tác hủy giao dịch đã được xử lý thành công.'
          });

          await interaction.reply({
            embeds: [cancelEmbed],
            ephemeral: true
          });
        }
      } catch (editError) {
        logger.error(
          'TransferHandler: Failed to update interaction after cancel error',
          editError,
          {
            customId: interaction.customId,
            userId: interaction.user?.id
          }
        );
      }

      return true;
    }
  }

  /**
   * Handle transfer-related select menu interactions
   * @param {SelectMenuInteraction} interaction - Discord select menu interaction
   * @returns {Promise<boolean>} True if handled
   */
  async handleSelectMenu(interaction) {
    try {
      const customId = interaction.customId;

      // Handle transfer-specific select menus
      if (customId.startsWith('transfer_')) {
        // Future: Handle transfer amount selection, recipient selection, etc.
        return false;
      }

      return false;
    } catch (error) {
      logger.error('TransferHandler: Error handling select menu interaction', error, {
        customId: interaction.customId,
        userId: interaction.user?.id
      });
      return false;
    }
  }

  /**
   * Handle transfer-related modal submissions
   * @param {ModalSubmitInteraction} interaction - Discord modal interaction
   * @returns {Promise<boolean>} True if handled
   */
  async handleModal(interaction) {
    try {
      const customId = interaction.customId;

      // Handle transfer-specific modals
      if (customId.startsWith('transfer_')) {
        // Future: Handle transfer confirmation modals, amount input, etc.
        return false;
      }

      return false;
    } catch (error) {
      logger.error('TransferHandler: Error handling modal interaction', error, {
        customId: interaction.customId,
        userId: interaction.user?.id
      });
      return false;
    }
  }

  /**
   * Main handler for all transfer interactions
   * @param {BaseInteraction} interaction - Discord interaction
   * @returns {Promise<boolean>} True if handled
   */
  async handleInteraction(interaction) {
    if (interaction.isButton()) {
      return await this.handleButton(interaction);
    }

    if (interaction.isSelectMenu()) {
      return await this.handleSelectMenu(interaction);
    }

    if (interaction.isModalSubmit()) {
      return await this.handleModal(interaction);
    }

    return false;
  }
}

export const transferHandler = new TransferHandler();
