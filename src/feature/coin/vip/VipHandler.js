/**
 * VIP Handler
 * Handles UI interactions for VIP upgrade system
 */

import { ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import { createErrorEmbed } from '../../../shared/utils/embed.js';
import { MIXXCOIN_EMOJI } from '../../../shared/constants/emojis.js';
import { vipService } from './VipService.js';
import { createVipListEmbed, createVipUpgradeConfirmEmbed, createVipUpgradeSuccessEmbed, getVipErrorEmbed } from './messages.js';
import { VIP_CONFIG } from './config.js';
import { logger } from '../../../shared/utils/logger.js';

/**
 * VIP Handler class for UI interactions
 */
class VipHandler {
  constructor() {
    // Map to store timeout IDs for auto-cancel
    this.vipTimeouts = new Map();
  }

  /**
   * Handle VIP-related interactions
   * @param {Interaction} interaction - Discord interaction
   * @returns {Promise<boolean>} - True if handled
   */
  async handleInteraction(interaction) {
    if (!interaction.isButton()) return false;

    const { customId } = interaction;

    try {
      // Handle VIP list navigation
      if (customId.startsWith('vip_nav_')) {
        return await this.handleVipNavigation(interaction, customId);
      }

      // Handle VIP upgrade button
      if (customId.startsWith('vip_upgrade_')) {
        return await this.handleVipUpgradeRequest(interaction, customId);
      }

      // Handle VIP upgrade confirmation
      if (customId.startsWith('vip_confirm_upgrade_')) {
        return await this.handleVipUpgradeConfirmation(interaction, customId);
      }

      // Handle VIP upgrade cancellation
      if (customId.startsWith('vip_cancel_upgrade_')) {
        return await this.handleVipUpgradeCancellation(interaction, customId);
      }

      return false;
    } catch (error) {
      // Silently ignore interaction errors (expired, already acknowledged, etc.)
      if (error.code === 10062 || error.code === 40060) {
        return false;
      }
      logger.error('Error handling VIP interaction', error, {
        customId,
        userId: interaction.user.id,
        module: 'VipHandler',
        function: 'handleInteraction'
      });

      // Try to respond with error if possible
      try {
        if (!interaction.replied && !interaction.deferred) {
          await interaction.reply({
            embeds: [getVipErrorEmbed('UNKNOWN_ERROR')],
            ephemeral: true
          });
        }
      } catch {
        // Silently ignore reply errors (interaction already acknowledged, expired, etc.)
      }

      return true;
    }
  }

  /**
   * Handle VIP list navigation
   * @param {Interaction} interaction - Button interaction
   * @param {string} customId - Custom ID
   * @returns {Promise<boolean>}
   */
  async handleVipNavigation(interaction, customId) {
    try {
      await interaction.deferUpdate();
    } catch (deferError) {
      logger.warn('Failed to defer update, interaction may be expired', {
        customId,
        userId: interaction.user?.id,
        error: deferError.message
      });
      return true; // Don't process further if defer failed
    }

    try {
      const parts = customId.split('_');
      if (parts.length !== 4) return false;

      const [, , direction, userId] = parts;

      if (interaction.user.id !== userId) {
        return false; // Not the initiator
      }

      // Get current VIP info
      const vipInfo = await vipService.getVipUpgradeInfo(userId);
      if (!vipInfo.success) {
        await interaction.editReply({
          embeds: [getVipErrorEmbed('UNKNOWN_ERROR')],
          components: []
        });
        return true;
      }

      // Parse current page from embed title
      const embedTitle = interaction.message.embeds[0]?.title || '';
      const pageMatch = embedTitle.match(/(\d+)\/(\d+)/);
      let currentPage = 1;

      if (pageMatch) {
        currentPage = parseInt(pageMatch[1]);
      }

      // Calculate new page based on direction
      // We need to get total pages first
      const tempPagination = vipService.getPaginatedVipLevels(
        vipInfo.currentLevel,
        1, // dummy page
        VIP_CONFIG.ITEMS_PER_PAGE
      );

      if (!tempPagination.success) {
        await interaction.editReply({
          embeds: [getVipErrorEmbed('UNKNOWN_ERROR')],
          components: []
        });
        return true;
      }

      const totalPages = tempPagination.pagination.totalPages;
      let newPage;

      switch (direction) {
        case 'first':
          newPage = 1;
          break;
        case 'prev':
          newPage = Math.max(1, currentPage - 1);
          break;
        case 'next':
          newPage = Math.min(totalPages, currentPage + 1);
          break;
        case 'last':
          newPage = totalPages;
          break;
        default:
          newPage = currentPage;
      }

      // Get paginated data
      const paginatedData = vipService.getPaginatedVipLevels(
        vipInfo.currentLevel,
        newPage,
        VIP_CONFIG.ITEMS_PER_PAGE
      );

      if (!paginatedData.success) {
        await interaction.editReply({
          embeds: [getVipErrorEmbed('UNKNOWN_ERROR')],
          components: []
        });
        return true;
      }

      // Create embed and buttons
      const vipFields = this.createVipFields(paginatedData.vipLevels, vipInfo.currentLevel);
      const embed = createVipListEmbed(vipFields, paginatedData.pagination.currentPage, paginatedData.pagination.totalPages);
      const components = this.createVipComponents(paginatedData.pagination, userId, vipInfo.availableUpgrades);

      await interaction.editReply({
        embeds: [embed],
        components: components
      });

      logger.info('VIP navigation handled successfully', {
        userId: interaction.user.id,
        direction,
        fromPage: currentPage,
        toPage: newPage,
        totalPages,
        module: 'VipHandler',
        function: 'handleVipNavigation'
      });

      return true;
    } catch (error) {
      logger.error('Error handling VIP navigation', error, {
        customId,
        userId: interaction.user.id,
        module: 'VipHandler',
        function: 'handleVipNavigation'
      });

      return true;
    }
  }

  /**
   * Handle VIP upgrade request
   * @param {Interaction} interaction - Button interaction
   * @param {string} customId - Custom ID
   * @returns {Promise<boolean>}
   */
  async handleVipUpgradeRequest(interaction, customId) {
    try {
      await interaction.deferUpdate();
    } catch (deferError) {
      logger.warn('Failed to defer update, interaction may be expired', {
        customId,
        userId: interaction.user?.id,
        error: deferError.message
      });
      return true; // Don't process further if defer failed
    }

    try {
      const parts = customId.split('_');
      if (parts.length !== 3) return false;

      const [, , userId] = parts;

      if (interaction.user.id !== userId) {
        return false; // Not the initiator
      }

      // Validate upgrade
      const validation = await vipService.validateVipUpgrade(userId, null); // Will get next level
      if (!validation.success) {
        const errorEmbed = getVipErrorEmbed(validation.error, {
          cost: validation.cost,
          balance: validation.balance
        });

        await interaction.editReply({
          embeds: [errorEmbed],
          components: []
        });
        return true;
      }

      const { targetVip, currentBalance } = validation;

      // Create confirmation embed
      const confirmEmbed = createVipUpgradeConfirmEmbed({
        cost: targetVip.costUpgrade,
        targetLevel: targetVip.level,
        currentBalance,
        targetVipData: targetVip
      });

      // Create confirmation buttons
      const confirmButton = new ButtonBuilder()
        .setCustomId(`vip_confirm_upgrade_${userId}_${targetVip.level}`)
        .setLabel('Xác nhận nâng cấp')
        .setStyle(ButtonStyle.Success);

      const cancelButton = new ButtonBuilder()
        .setCustomId(`vip_cancel_upgrade_${userId}`)
        .setLabel('Hủy')
        .setStyle(ButtonStyle.Danger);

      const row = new ActionRowBuilder().addComponents(confirmButton, cancelButton);

      await interaction.editReply({
        embeds: [confirmEmbed],
        components: [row]
      });

      // Set auto-cancel timeout
      const timeoutId = setTimeout(async () => {
        try {
          if (this.vipTimeouts.has(interaction.message.id)) {
            const cancelEmbed = createErrorEmbed({
              title: 'Hết thời gian',
              description: 'Yêu cầu nâng cấp VIP đã tự động hủy do quá thời gian chờ.'
            });

            await interaction.editReply({
              embeds: [cancelEmbed],
              components: []
            });

            this.vipTimeouts.delete(interaction.message.id);
          }
        } catch (error) {
          logger.error('Error in VIP auto-cancel timeout', error, {
            userId,
            messageId: interaction.message.id
          });
        }
      }, VIP_CONFIG.AUTO_CANCEL_TIMEOUT);

      this.vipTimeouts.set(interaction.message.id, timeoutId);

      return true;
    } catch (error) {
      logger.error('Error handling VIP upgrade request', error, {
        customId,
        userId: interaction.user.id,
        module: 'VipHandler',
        function: 'handleVipUpgradeRequest'
      });

      return true;
    }
  }

  /**
   * Handle VIP upgrade confirmation
   * @param {Interaction} interaction - Button interaction
   * @param {string} customId - Custom ID
   * @returns {Promise<boolean>}
   */
  async handleVipUpgradeConfirmation(interaction, customId) {
    try {
      await interaction.deferUpdate();
    } catch (deferError) {
      logger.warn('Failed to defer update, interaction may be expired', {
        customId,
        userId: interaction.user?.id,
        error: deferError.message
      });
      return true; // Don't process further if defer failed
    }

    try {
      const parts = customId.split('_');
      if (parts.length !== 5) return false;

      const [, , , userId, targetLevelStr] = parts;
      const targetLevel = parseInt(targetLevelStr);

      if (interaction.user.id !== userId) {
        return false; // Not the initiator
      }

      // Clear timeout
      const messageId = interaction.message?.id;
      if (messageId && this.vipTimeouts.has(messageId)) {
        clearTimeout(this.vipTimeouts.get(messageId));
        this.vipTimeouts.delete(messageId);
      }

      // Process upgrade
      const guild = interaction.guild;
      const result = await vipService.processVipUpgrade(userId, targetLevel, guild);

      if (result.success) {
        const successEmbed = createVipUpgradeSuccessEmbed({
          newLevel: result.newLevel,
          cost: result.cost,
          newBalance: result.newBalance
        });

        await interaction.editReply({
          embeds: [successEmbed],
          components: []
        });

        logger.info('VIP upgrade completed successfully', {
          userId: interaction.user.id,
          targetLevel,
          newLevel: result.newLevel,
          cost: result.cost,
          newBalance: result.newBalance,
          module: 'VipHandler',
          function: 'handleVipUpgradeConfirmation'
        });
      } else {
        const errorEmbed = getVipErrorEmbed(result.error || 'UNKNOWN_ERROR');
        await interaction.editReply({
          embeds: [errorEmbed],
          components: []
        });
      }

      return true;
    } catch (error) {
      logger.error('Error handling VIP upgrade confirmation', error, {
        customId,
        userId: interaction.user.id,
        module: 'VipHandler',
        function: 'handleVipUpgradeConfirmation'
      });

      return true;
    }
  }

  /**
   * Handle VIP upgrade cancellation
   * @param {Interaction} interaction - Button interaction
   * @param {string} customId - Custom ID
   * @returns {Promise<boolean>}
   */
  async handleVipUpgradeCancellation(interaction, customId) {
    try {
      await interaction.deferUpdate();
    } catch (deferError) {
      logger.warn('Failed to defer update, interaction may be expired', {
        customId,
        userId: interaction.user?.id,
        error: deferError.message
      });
      return true; // Don't process further if defer failed
    }

    try {
      const parts = customId.split('_');
      if (parts.length !== 4) return false;

      const [, , , userId] = parts;

      if (interaction.user.id !== userId) {
        return false; // Not the initiator
      }

      // Clear timeout
      const messageId = interaction.message?.id;
      if (messageId && this.vipTimeouts.has(messageId)) {
        clearTimeout(this.vipTimeouts.get(messageId));
        this.vipTimeouts.delete(messageId);
      }

      const cancelEmbed = createErrorEmbed({
        title: 'Đã hủy lệnh nâng cấp',
        description: 'Lệnh nâng cấp VIP đã được hủy bởi bạn.'
      });

      await interaction.editReply({
        embeds: [cancelEmbed],
        components: []
      });

      return true;
    } catch (error) {
      logger.error('Error handling VIP upgrade cancellation', error, {
        customId,
        userId: interaction.user.id,
        module: 'VipHandler',
        function: 'handleVipUpgradeCancellation'
      });

      return true;
    }
  }

  /**
   * Create VIP fields for embed
   * @param {Array} vipLevels - VIP levels data
   * @param {number} currentLevel - Current user VIP level
   * @returns {Array} Embed fields
   */
  createVipFields(vipLevels, currentLevel) {
    return vipLevels.map(vip => ({
      name: `VIP ${vip.level}${vip.level === currentLevel ? ' (Hiện tại)' : ''}`,
      value:
        `• Phí nâng cấp: **${vip.costUpgrade.toLocaleString()}** ${MIXXCOIN_EMOJI}\n` +
        `• Khả năng nhận ${MIXXCOIN_EMOJI}: **${vip.multiplier}x**\n` +
        `• Hạn mức chuyển tiền mỗi ngày: **${vip.dailyTransferLimit.toLocaleString()}** ${MIXXCOIN_EMOJI}\n` +
        `• Phí chuyển: **${(vip.transferFee * 100).toFixed(1)}%**\n` +
        `• Thu nhập hàng ngày: **${vip.dailyReward.toLocaleString()}** ${MIXXCOIN_EMOJI}`,
      inline: false
    }));
  }

  /**
   * Create VIP components (buttons)
   * @param {Object} pagination - Pagination data
   * @param {string} userId - User ID
   * @param {Array} availableUpgrades - Available upgrades
   * @returns {Array} Action rows
   */
  /**
   * Create navigation button
   * @param {string} direction - Navigation direction
   * @param {string} userId - User ID
   * @param {boolean} disabled - Whether button is disabled
   * @returns {ButtonBuilder} Navigation button
   */
  createNavButton(direction, userId, disabled) {
    const navConfig = {
      first: { label: '⏪ Đầu', emoji: '⏪' },
      prev: { label: '⬅️ Trước', emoji: '⬅️' },
      next: { label: 'Tiếp ➡️', emoji: '➡️' },
      last: { label: 'Cuối ⏩', emoji: '⏩' }
    };

    const config = navConfig[direction];
    return new ButtonBuilder()
      .setCustomId(`vip_nav_${direction}_${userId}`)
      .setLabel(config.label)
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(disabled);
  }

  createVipComponents(pagination, userId, availableUpgrades) {
    const components = [];

    // Navigation buttons if multiple pages
    if (pagination.totalPages > 1) {
      const isFirstPage = pagination.currentPage === 1;
      const isLastPage = pagination.currentPage === pagination.totalPages;

      const navButtons = [
        this.createNavButton('first', userId, isFirstPage),
        this.createNavButton('prev', userId, isFirstPage),
        this.createNavButton('next', userId, isLastPage),
        this.createNavButton('last', userId, isLastPage)
      ];

      components.push(new ActionRowBuilder().addComponents(navButtons));
    }

    // Upgrade button if available
    if (availableUpgrades && availableUpgrades.length > 0) {
      const upgradeButton = new ButtonBuilder()
        .setCustomId(`vip_upgrade_${userId}`)
        .setLabel('Nâng cấp')
        .setStyle(ButtonStyle.Primary);

      components.push(new ActionRowBuilder().addComponents(upgradeButton));
    }

    return components;
  }
}

export const vipHandler = new VipHandler();
