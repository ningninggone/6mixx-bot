/**
 * Base Management Command
 * Contains common logic for coin add/remove operations
 */

import { createSuccessEmbed, createErrorEmbed } from '../../../shared/utils/embed.js';
import { hasAdministratorPermission } from '../../../shared/utils/checkPermissions.js';
import { logger } from '../../../shared/utils/logger.js';
import { ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import { managementService } from './ManagementService.js';
import { getUnifiedConfirmEmbed, getUnifiedErrorEmbed } from './messages.js';

export class BaseManagementCommand {
  constructor(operation, commandName, confirmButtonText, cancelButtonText, confirmCustomIdPrefix, cancelCustomIdPrefix, timeoutMap) {
    this.operation = operation;
    this.commandName = commandName;
    this.confirmButtonText = confirmButtonText;
    this.cancelButtonText = cancelButtonText;
    this.confirmCustomIdPrefix = confirmCustomIdPrefix;
    this.cancelCustomIdPrefix = cancelCustomIdPrefix;
    this.timeoutMap = timeoutMap;

    // Must be implemented by subclasses
    this.getCommandSyntax = null;
  }

  async execute(message, args) {
    try {
      const adminId = message.author.id;
      const adminMention = `<@${adminId}>`;

      logger.info(`${this.commandName} command executed`, {
        adminId,
        args,
        operation: this.operation,
        module: `${this.commandName}Command`,
        function: 'execute'
      });

      // Check admin permissions
      if (!hasAdministratorPermission(message.member)) {
        const embed = createErrorEmbed(getUnifiedErrorEmbed(this.operation, 'NO_PERMISSION'));
        return await message.reply({ embeds: [embed] });
      }

      // Parse arguments
      if (args.length !== 2) {
        const embed = createErrorEmbed(getUnifiedErrorEmbed(this.operation, 'INVALID_AMOUNT'));
        embed.description = this.getCommandSyntax();
        return await message.reply({ embeds: [embed] });
      }

      const [targetMention, amountStr] = args;

      // Parse target user
      const targetMatch = targetMention.match(/^<@!?(\d+)>$/);
      if (!targetMatch) {
        const embed = createErrorEmbed(getUnifiedErrorEmbed(this.operation, 'INVALID_USER'));
        return await message.reply({ embeds: [embed] });
      }

      const targetUserId = targetMatch[1];

      // Verify target user exists in guild
      const targetMember = message.guild.members.cache.get(targetUserId);
      if (!targetMember) {
        const embed = createErrorEmbed(getUnifiedErrorEmbed(this.operation, 'INVALID_USER'));
        return await message.reply({ embeds: [embed] });
      }

      const targetMentionStr = `<@${targetUserId}>`;

      // Parse amount
      const amount = parseInt(amountStr);
      if (isNaN(amount) || amount <= 0) {
        const embed = createErrorEmbed(getUnifiedErrorEmbed(this.operation, 'INVALID_AMOUNT'));
        return await message.reply({ embeds: [embed] });
      }

      logger.info('Parsed command arguments', {
        adminId,
        targetUserId,
        amount,
        operation: this.operation,
        module: `${this.commandName}Command`,
        function: 'execute'
      });

      // Validate operation and get current balance
      const validation = await managementService.validateManagementOperation(adminId, targetUserId, amount, this.operation);
      if (!validation.success) {
        logger.warn(`${this.operation} operation validation failed`, {
          adminId,
          targetUserId,
          amount,
          error: validation.error,
          operation: this.operation,
          module: `${this.commandName}Command`,
          function: 'execute'
        });

        let embed;
        switch (validation.error) {
          case 'Số lượng coin tối thiểu là 1':
            embed = createErrorEmbed(getUnifiedErrorEmbed(this.operation, 'AMOUNT_TOO_LOW', { minAmount: 1 }));
            break;
          case 'Số lượng coin tối đa là 10,000,000':
            embed = createErrorEmbed(getUnifiedErrorEmbed(this.operation, 'AMOUNT_TOO_HIGH', { maxAmount: 10000000 }));
            break;
          case 'Người dùng không đủ coin để bớt':
            embed = createErrorEmbed(getUnifiedErrorEmbed(this.operation, 'INSUFFICIENT_BALANCE'));
            break;
          default:
            embed = createErrorEmbed(getUnifiedErrorEmbed(this.operation, 'UNKNOWN_ERROR'));
        }

        return await message.reply({ embeds: [embed] });
      }

      const { newBalance } = validation.data;

      // Create confirmation embed
      const confirmEmbed = createSuccessEmbed(
        getUnifiedConfirmEmbed(this.operation, {
          admin: adminMention,
          target: targetMentionStr,
          amount: amount,
          newBalance: newBalance
        })
      );

      // Create confirmation buttons
      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId(`${this.confirmCustomIdPrefix}_${adminId}_${targetUserId}_${amount}`)
          .setLabel(this.confirmButtonText)
          .setStyle(ButtonStyle.Success),
        new ButtonBuilder()
          .setCustomId(`${this.cancelCustomIdPrefix}_${adminId}`)
          .setLabel(this.cancelButtonText)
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
          logger.info(`${this.operation} auto-cancelled due to timeout`, {
            adminId,
            targetUserId,
            amount,
            messageId: replyMessage.id,
            timeout: 30000,
            operation: this.operation,
            module: `${this.commandName}Command`,
            function: 'autoCancel'
          });

          const cancelEmbed = createErrorEmbed({
            title: 'Giao dịch đã bị hủy',
            description: `Giao dịch ${this.operation === 'ADD' ? 'thêm' : 'bớt'} coin đã tự động hủy do không có phản hồi.`
          });

          await replyMessage.edit({
            embeds: [cancelEmbed],
            components: []
          });
        } catch (error) {
          logger.error(`Failed to auto-cancel ${this.operation}`, error, {
            adminId,
            targetUserId,
            amount,
            messageId: replyMessage.id,
            operation: this.operation,
            module: `${this.commandName}Command`,
            function: 'autoCancel',
            errorType: 'AUTO_CANCEL_ERROR'
          });
        }
      }, 30000);

      // Store timeout for cleanup
      this.timeoutMap.set(replyMessage.id, timeoutId);

    } catch (error) {
      logger.error(`Critical error in ${this.commandName} command`, error, {
        adminId: message.author?.id,
        args,
        operation: this.operation,
        module: `${this.commandName}Command`,
        function: 'execute',
        errorType: 'COMMAND_ERROR'
      });

      const errorEmbed = createErrorEmbed(getUnifiedErrorEmbed(this.operation, 'UNKNOWN_ERROR'));
      await message.reply({ embeds: [errorEmbed] }).catch(() => {});
    }
  }
}
