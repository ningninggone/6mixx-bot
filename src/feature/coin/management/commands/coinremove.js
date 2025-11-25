/**
 * Coin Remove Command
 * Admin command to remove coins from user accounts
 */

import { createSuccessEmbed, createErrorEmbed } from '../../../../shared/utils/embed.js';
import { managementService } from '../ManagementService.js';
import { getRemoveErrorEmbed, getRemoveConfirmEmbed } from '../messages.js';
import { hasAdministratorPermission } from '../../../../shared/utils/checkPermissions.js';
import { logger } from '../../../../shared/utils/logger.js';
import { ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';

const COMMAND_NAME = 'coinremove';
const COMMAND_ALIASES = ['botcoin'];

export default {
  name: COMMAND_NAME,
  aliases: COMMAND_ALIASES,
  description: 'Bớt coin từ tài khoản người dùng (Admin only)',
  usage: '!coinremove @user <amount>',
  permission: 'ADMINISTRATOR',

  async execute(message, args) {
    try {
      const adminId = message.author.id;
      const adminMention = `<@${adminId}>`;

      logger.info('Coinremove command executed', {
        adminId,
        args,
        module: 'CoinRemoveCommand',
        function: 'execute'
      });

      // Check admin permissions
      if (!hasAdministratorPermission(message.member)) {
        const embed = createErrorEmbed(getRemoveErrorEmbed('NO_PERMISSION'));
        return await message.reply({ embeds: [embed] });
      }

      // Parse arguments
      if (args.length !== 2) {
        const embed = createErrorEmbed(getRemoveErrorEmbed('INVALID_AMOUNT'));
        embed.description = 'Cú pháp: `!coinremove @user <amount>`';
        return await message.reply({ embeds: [embed] });
      }

      const [targetMention, amountStr] = args;

      // Parse target user
      const targetMatch = targetMention.match(/^<@!?(\d+)>$/);
      if (!targetMatch) {
        const embed = createErrorEmbed(getRemoveErrorEmbed('INVALID_USER'));
        return await message.reply({ embeds: [embed] });
      }

      const targetUserId = targetMatch[1];

      // Verify target user exists in guild
      const targetMember = message.guild.members.cache.get(targetUserId);
      if (!targetMember) {
        const embed = createErrorEmbed(getRemoveErrorEmbed('INVALID_USER'));
        return await message.reply({ embeds: [embed] });
      }

      const targetMentionStr = `<@${targetUserId}>`;

      // Parse amount
      const amount = parseInt(amountStr);
      if (isNaN(amount) || amount <= 0) {
        const embed = createErrorEmbed(getRemoveErrorEmbed('INVALID_AMOUNT'));
        return await message.reply({ embeds: [embed] });
      }

      logger.info('Parsed command arguments', {
        adminId,
        targetUserId,
        amount,
        module: 'CoinRemoveCommand',
        function: 'execute'
      });

      // Validate operation and get current balance
      const validation = await managementService.validateManagementOperation(adminId, targetUserId, amount, 'REMOVE');
      if (!validation.success) {
        logger.warn('Remove operation validation failed', {
          adminId,
          targetUserId,
          amount,
          error: validation.error,
          module: 'CoinRemoveCommand',
          function: 'execute'
        });

        let embed;
        switch (validation.error) {
          case 'Số lượng coin tối thiểu là 1':
            embed = createErrorEmbed(getRemoveErrorEmbed('AMOUNT_TOO_LOW', { minAmount: 1 }));
            break;
          case 'Số lượng coin tối đa là 10,000,000':
            embed = createErrorEmbed(
              getRemoveErrorEmbed('AMOUNT_TOO_HIGH', { maxAmount: 10000000 })
            );
            break;
          case 'Người dùng không đủ coin để bớt':
            embed = createErrorEmbed(getRemoveErrorEmbed('INSUFFICIENT_BALANCE'));
            break;
          default:
            embed = createErrorEmbed(getRemoveErrorEmbed('UNKNOWN_ERROR'));
        }

        return await message.reply({ embeds: [embed] });
      }

      const { currentBalance, newBalance } = validation.data;

      // Create confirmation embed
      const confirmEmbed = createSuccessEmbed(
        getRemoveConfirmEmbed({
          admin: adminMention,
          target: targetMentionStr,
          amount: amount,
          newBalance: newBalance
        })
      );

      // Create confirmation buttons
      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId(`remove_confirm_${adminId}_${targetUserId}_${amount}`)
          .setLabel('Xác nhận')
          .setStyle(ButtonStyle.Success),
        new ButtonBuilder()
          .setCustomId(`remove_cancel_${adminId}`)
          .setLabel('Hủy')
          .setStyle(ButtonStyle.Danger)
      );

      // Send confirmation message
      const replyMessage = await message.reply({
        embeds: [confirmEmbed],
        components: [row]
      });

      // Set auto-cancel timeout (30 seconds)
      const timeoutId = setTimeout(async () => {
        try {
          logger.info('Remove auto-cancelled due to timeout', {
            adminId,
            targetUserId,
            amount,
            messageId: replyMessage.id,
            timeout: 30000,
            module: 'CoinRemoveCommand',
            function: 'autoCancel'
          });

          const cancelEmbed = createErrorEmbed({
            title: 'Giao dịch đã bị hủy',
            description: 'Giao dịch bớt coin đã tự động hủy do không có phản hồi.'
          });

          await replyMessage.edit({
            embeds: [cancelEmbed],
            components: []
          });
        } catch (error) {
          logger.error('Failed to auto-cancel remove', error, {
            adminId,
            targetUserId,
            amount,
            messageId: replyMessage.id,
            module: 'CoinRemoveCommand',
            function: 'autoCancel',
            errorType: 'AUTO_CANCEL_ERROR'
          });
        }
      }, 30000);

      // Store timeout for cleanup
      const { ManagementHandler } = await import('../ManagementHandler.js');
      ManagementHandler.removeTimeouts.set(replyMessage.id, timeoutId);
    } catch (error) {
      logger.error('Critical error in coinremove command', error, {
        adminId: message.author?.id,
        args,
        module: 'CoinRemoveCommand',
        function: 'execute',
        errorType: 'COMMAND_ERROR'
      });

      const errorEmbed = createErrorEmbed(getRemoveErrorEmbed('UNKNOWN_ERROR'));
      await message.reply({ embeds: [errorEmbed] }).catch(() => {});
    }
  }
};
