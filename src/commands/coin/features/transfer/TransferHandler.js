/**
 * Transfer Handler - UI interaction layer for transfer operations
 * Handles button clicks, form submissions, and other UI interactions for transfers
 */

import { logger } from '../../../../utils/logger.js';
import { transferService } from './TransferService.js';
import { getTransferSuccessEmbed, getTransferErrorEmbed } from './messages.js';
import { createSuccessEmbed, createErrorEmbed } from '../../../../utils/createEmbed.js';

class TransferHandler {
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
      const customId = interaction.customId;
      const parts = customId.split('_');

      if (parts.length !== 5 || parts[0] !== 'transfer' || parts[1] !== 'confirm') {
        return false;
      }

      const senderId = parts[2];
      const receiverId = parts[3];
      const amount = parseInt(parts[4]);

      // Verify the user clicking is the one who initiated
      if (interaction.user.id !== senderId) {
        // Ignore silently if not the initiator
        return true;
      }

      // Execute the transfer
      const result = await transferService.executeTransfer(senderId, receiverId, amount);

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

        await interaction.update({
          embeds: [errorEmbed],
          components: [] // Remove buttons
        });
        return true;
      }

      // Success - show transfer result
      const embedData = getTransferSuccessEmbed({
        sender: `<@${senderId}>`,
        amount: amount,
        receiver: `<@${receiverId}>`,
        fee: result.data.transferFee,
        feeRate: result.data.transferFeeRate,
        total: result.data.totalAmount
      });
      const embed = createSuccessEmbed(embedData);

      await interaction.update({
        embeds: [embed],
        components: [] // Remove buttons
      });

      return true;
    } catch (error) {
      logger.error('TransferHandler: Error handling transfer confirmation', error, {
        customId: interaction.customId,
        userId: interaction.user?.id
      });

      await interaction.update({
        embeds: [createErrorEmbed(getTransferErrorEmbed('UNKNOWN_ERROR'))],
        components: []
      });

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
      const customId = interaction.customId;
      const parts = customId.split('_');

      if (parts.length !== 4 || parts[0] !== 'transfer' || parts[1] !== 'cancel') {
        return false;
      }

      const senderId = parts[2];

      // Verify the user clicking is the one who initiated
      if (interaction.user.id !== senderId) {
        // Ignore silently if not the initiator
        return true;
      }

      const cancelEmbed = createErrorEmbed({
        title: 'Đã hủy chuyển khoản',
        description: 'Chuyển khoản đã được hủy thành công.'
      });

      await interaction.update({
        embeds: [cancelEmbed],
        components: [] // Remove buttons
      });

      return true;
    } catch (error) {
      logger.error('TransferHandler: Error handling transfer cancellation', error, {
        customId: interaction.customId,
        userId: interaction.user?.id
      });

      await interaction.update({
        embeds: [createErrorEmbed(getTransferErrorEmbed('UNKNOWN_ERROR'))],
        components: []
      });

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
