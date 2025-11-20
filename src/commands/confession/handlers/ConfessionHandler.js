/**
 * ConfessionHandler - Handle Discord events/messages for confession feature
 * Singleton pattern
 *
 * Responsibilities:
 * - Handle button interactions
 * - Handle modal submissions
 * - Coordinate with services and send Discord responses
 */

import {
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
  MessageFlags,
  ChannelType
} from 'discord.js';

// Services
import { confessionService, validationService } from '../services/index.js';

// Utils
import { BUTTON_PREFIXES, MODAL_PREFIXES, LIMITS, STATUS, FILTERS } from '../utils/config.js';
import { MESSAGES } from '../utils/messages.js';
import {
  parseConfessionId,
  splitForPosting,
  splitIntoChunks,
  getStatusText,
  buildConfessionQuery,
  createConfessionListField
} from '../utils/helpers.js';
import {
  createErrorEmbed,
  createSuccessEmbed,
  createWarningEmbed,
  createInfoEmbed
} from '../../../utils/createEmbed.js';
import { EMBED_COLORS } from '../../../config/embeds.js';
import { hasAdministratorPermission } from '../../../utils/checkPermissions.js';
import { logger } from '../../../utils/logger.js';

// Database
import { Confession } from '../../../database/models/Confession.js';

// Coin integration
import { User } from '../../../database/models/User.js';
import { transactionService, cacheRepository } from '../../coin/index.js';
import { COIN_CONFIG } from '../../coin/utils/config.js';

/**
 * Send DM notification with error handling
 * @param {Object} user - Discord user
 * @param {Object} embed - Embed to send
 * @returns {Promise<boolean>}
 */
async function sendDM(user, embed) {
  try {
    if (!user || !embed) return false;
    await user.send({ embeds: [embed] });
    return true;
  } catch (error) {
    if (error.code === 50007) {
      logger.warn(`Cannot DM ${user.username}: User blocked bot or DMs disabled`, {
        module: 'ConfessionHandler',
        function: 'sendDM',
        user: user.id
      });
    } else {
      logger.error(`Error sending DM to ${user.username}`, error, {
        module: 'ConfessionHandler',
        function: 'sendDM',
        user: user.id
      });
    }
    return false;
  }
}

class ConfessionHandler {
  // ============================================
  // MAIN ROUTER
  // ============================================

  /**
   * Route button interactions
   * @param {Object} interaction - Discord button interaction
   * @param {Object} client - Discord client
   */
  async handleButtonInteraction(interaction, client) {
    const { customId } = interaction;

    // Submit buttons
    if (customId.startsWith(BUTTON_PREFIXES.SUBMIT)) {
      return this.handleSubmitButton(interaction);
    }

    // Approval buttons
    if (customId.startsWith(BUTTON_PREFIXES.APPROVE)) {
      return this.handleApproveButton(interaction, client);
    }
    if (customId.startsWith(BUTTON_PREFIXES.REJECT)) {
      return this.handleRejectButton(interaction, client);
    }

    // Info buttons (from cfsinfo command)
    if (customId.startsWith(BUTTON_PREFIXES.INFO_APPROVE)) {
      // Rewrite customId to reuse approval handler
      interaction.customId = customId.replace(
        BUTTON_PREFIXES.INFO_APPROVE,
        BUTTON_PREFIXES.APPROVE
      );
      await this.handleApproveButton(interaction, client);
      return this.#updateInfoMessage(interaction);
    }
    if (customId.startsWith(BUTTON_PREFIXES.INFO_REJECT)) {
      // Rewrite customId to reuse rejection handler
      interaction.customId = customId.replace(BUTTON_PREFIXES.INFO_REJECT, BUTTON_PREFIXES.REJECT);
      await this.handleRejectButton(interaction, client);
      return this.#updateInfoMessage(interaction);
    }

    // Delete buttons
    if (customId.startsWith(BUTTON_PREFIXES.DELETE_CONFIRM)) {
      return this.handleDeleteConfirm(interaction);
    }
    if (customId.startsWith(BUTTON_PREFIXES.DELETE_CANCEL)) {
      return this.handleDeleteCancel(interaction);
    }
    if (customId.startsWith(BUTTON_PREFIXES.DELETE)) {
      return this.handleDeleteButton(interaction);
    }

    // Comment button
    if (customId.startsWith(BUTTON_PREFIXES.COMMENT)) {
      return this.handleCommentButton(interaction);
    }

    // List pagination buttons
    if (customId.startsWith('cfs_list_') || customId.startsWith('cfs_filter_')) {
      return this.handleListInteraction(interaction);
    }
  }

  /**
   * Route modal submissions
   * @param {Object} interaction - Discord modal submit interaction
   */
  async handleModalSubmit(interaction) {
    const { customId } = interaction;

    // Submit confession modals
    if (
      customId.startsWith(MODAL_PREFIXES.SUBMIT_ANONYMOUS) ||
      customId.startsWith(MODAL_PREFIXES.SUBMIT_NAMED)
    ) {
      return this.handleSubmitModal(interaction);
    }

    // Comment modal
    if (customId.startsWith(MODAL_PREFIXES.COMMENT)) {
      return this.handleCommentModal(interaction);
    }
  }

  // ============================================
  // SUBMIT BUTTONS & MODALS
  // ============================================

  /**
   * Handle submit confession buttons (named/anonymous)
   * @param {Object} interaction - Discord button interaction
   */
  async handleSubmitButton(interaction) {
    try {
      const { customId, user } = interaction;

      if (!customId.startsWith(BUTTON_PREFIXES.SUBMIT)) return;

      const isAnonymous = customId === `${BUTTON_PREFIXES.SUBMIT}anonymous`;

      const modal = new ModalBuilder({
        customId: `${isAnonymous ? MODAL_PREFIXES.SUBMIT_ANONYMOUS : MODAL_PREFIXES.SUBMIT_NAMED}${user.id}`,
        title: MESSAGES.MODAL_TITLES.SUBMIT,
        components: [
          new ActionRowBuilder().addComponents(
            new TextInputBuilder({
              customId: 'cfs_content',
              label: 'Nội dung confession',
              style: TextInputStyle.Paragraph,
              placeholder: `Nhập nội dung confession của bạn (tối đa ${LIMITS.CONTENT_MAX_LENGTH} ký tự)...`,
              maxLength: LIMITS.CONTENT_MAX_LENGTH,
              required: true
            })
          )
        ]
      });

      await interaction.showModal(modal);
    } catch (error) {
      logger.error('[ConfessionHandler] Error showing submit modal', error, {
        module: 'ConfessionHandler',
        function: 'handleSubmitButton',
        user: interaction.user?.id
      });
      if (!interaction.replied && !interaction.deferred) {
        const errorEmbed = createErrorEmbed({
          title: MESSAGES.ERRORS.CANNOT_OPEN_SUBMIT_FORM.title,
          description: MESSAGES.ERRORS.CANNOT_OPEN_SUBMIT_FORM.description
        });
        await interaction
          .reply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral })
          .catch(() => {});
      }
    }
  }

  /**
   * Handle confession modal submission
   * @param {Object} interaction - Discord modal submit interaction
   */
  async handleSubmitModal(interaction) {
    try {
      const { customId, user, fields, guild, member } = interaction;

      let isAnonymous = false;
      let userId = '';

      if (customId.startsWith(MODAL_PREFIXES.SUBMIT_ANONYMOUS)) {
        isAnonymous = true;
        userId = customId.slice(MODAL_PREFIXES.SUBMIT_ANONYMOUS.length);
      } else if (customId.startsWith(MODAL_PREFIXES.SUBMIT_NAMED)) {
        userId = customId.slice(MODAL_PREFIXES.SUBMIT_NAMED.length);
      } else {
        return;
      }

      const userValidation = validationService.validateUserAuthorization(user.id, userId);
      if (!userValidation.success) {
        const errorEmbed = createErrorEmbed({
          title: MESSAGES.ERRORS.NOT_AUTHORIZED_USER.title,
          description: MESSAGES.ERRORS.NOT_AUTHORIZED_USER.description
        });
        await interaction.reply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral });
        return;
      }

      await interaction.deferReply({ flags: MessageFlags.Ephemeral });

      const content = fields.getTextInputValue('cfs_content').trim();

      const configResult = await confessionService.getConfessionConfig(guild.id);
      if (!configResult.success) {
        const errorEmbed = createErrorEmbed({
          title: MESSAGES.ERRORS.NOT_SETUP.title,
          description: MESSAGES.ERRORS.NOT_SETUP.description
        });
        await interaction.editReply({ embeds: [errorEmbed] });
        return;
      }

      const config = configResult.data;
      const authorName = member?.displayName || user.displayName || user.username;

      const confessionData = {
        guildId: guild.id,
        authorId: user.id,
        authorName,
        isAnonymous,
        content,
        approvalChannelId: config.approvalChannelId
      };

      const createResult = await confessionService.createConfession(confessionData);
      if (!createResult.success) {
        const errorEmbed = createErrorEmbed({
          title: MESSAGES.ERRORS.CANNOT_SUBMIT.title,
          description: MESSAGES.ERRORS.CANNOT_SUBMIT.description
        });
        await interaction.editReply({ embeds: [errorEmbed] });
        return;
      }

      const confession = createResult.data;

      const approvalChannel = await guild.channels
        .fetch(config.approvalChannelId)
        .catch(() => null);
      if (!approvalChannel) {
        const errorEmbed = createErrorEmbed({
          title: MESSAGES.ERRORS.NOT_FOUND_APPROVAL_CHANNEL.title,
          description: MESSAGES.ERRORS.NOT_FOUND_APPROVAL_CHANNEL.description
        });
        await interaction.editReply({ embeds: [errorEmbed] });
        return;
      }

      const approvalEmbed = this.#createConfessionEmbed(confession, true);
      const approvalButtons = this.#createApprovalButtons(confession.confessionId);

      const approvalMessage = await approvalChannel.send({
        embeds: [approvalEmbed],
        components: [approvalButtons]
      });

      await confessionService.updateApprovalMessageId(
        guild.id,
        confession.confessionId,
        approvalMessage.id
      );

      const successEmbed = createSuccessEmbed({
        title: MESSAGES.SUCCESS.SUBMITTED.title,
        description: MESSAGES.SUCCESS.SUBMITTED.description
      });
      await interaction.editReply({ embeds: [successEmbed] });
    } catch (error) {
      logger.error('[ConfessionHandler] Error handling submit modal', error, {
        module: 'ConfessionHandler',
        function: 'handleSubmitModal',
        user: interaction.user?.id
      });
      if (interaction.deferred) {
        const errorEmbed = createErrorEmbed({
          title: MESSAGES.ERRORS.CANNOT_SUBMIT.title,
          description: MESSAGES.ERRORS.CANNOT_SUBMIT.description
        });
        await interaction.editReply({ embeds: [errorEmbed] }).catch(() => {});
      }
    }
  }

  // ============================================
  // APPROVAL BUTTONS
  // ============================================

  /**
   * Handle approve button
   * @param {Object} interaction - Discord button interaction
   * @param {Object} client - Discord client
   */
  async handleApproveButton(interaction, client) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    try {
      const { customId, user, guild, message } = interaction;

      const confessionId = parseInt(customId.split('_')[2], 10);
      const idValidation = validationService.validateConfessionId(confessionId);
      if (!idValidation.success) {
        const errorEmbed = createErrorEmbed({
          title: MESSAGES.ERRORS.INVALID_ID.title,
          description: MESSAGES.ERRORS.INVALID_ID.description
        });
        await interaction.editReply({ embeds: [errorEmbed] });
        return;
      }

      if (!hasAdministratorPermission(interaction.member)) {
        const errorEmbed = createErrorEmbed({
          title: MESSAGES.ERRORS.INSUFFICIENT_PERMISSION.title,
          description: MESSAGES.ERRORS.INSUFFICIENT_PERMISSION.description
        });
        await interaction.editReply({ embeds: [errorEmbed] });
        return;
      }

      const confessionResult = await confessionService.getConfessionById(
        guild.id,
        confessionId,
        STATUS.PENDING
      );
      if (!confessionResult.success) {
        const errorEmbed = createErrorEmbed({
          title: MESSAGES.ERRORS.NOT_FOUND.title,
          description: MESSAGES.ERRORS.NOT_FOUND.description
        });
        await interaction.editReply({ embeds: [errorEmbed] });
        return;
      }

      const confession = confessionResult.data;

      const configResult = await confessionService.getConfessionConfig(guild.id);
      if (!configResult.success) {
        const errorEmbed = createErrorEmbed({
          title: MESSAGES.ERRORS.INVALID_CONFIG.title,
          description: MESSAGES.ERRORS.INVALID_CONFIG.description
        });
        await interaction.editReply({ embeds: [errorEmbed] });
        return;
      }

      const config = configResult.data;

      const postChannel = await guild.channels.fetch(config.postThreadChannelId).catch(() => null);
      if (!postChannel || postChannel.type !== ChannelType.GuildForum) {
        const errorEmbed = createErrorEmbed({
          title: MESSAGES.ERRORS.INVALID_CHANNEL_TYPE_POST.title,
          description: MESSAGES.ERRORS.INVALID_CHANNEL_TYPE_POST.description
        });
        await interaction.editReply({ embeds: [errorEmbed] });
        return;
      }

      const { posting, remaining } = splitForPosting(confession.content);
      const creditEmbed = this.#createCreditEmbed(confession);
      const commentButton = this.#createCommentButton(confessionId);

      const thread = await postChannel.threads.create({
        name: `Confession #${confessionId}`,
        message: remaining ? { content: posting } : { content: posting, embeds: [creditEmbed] },
        autoArchiveDuration: 4320
      });

      if (remaining) {
        const chunks = splitIntoChunks(remaining);
        for (let i = 0; i < chunks.length; i++) {
          const isLastChunk = i === chunks.length - 1;
          if (isLastChunk) {
            await thread.send({
              content: chunks[i],
              embeds: [creditEmbed],
              components: [commentButton]
            });
          } else {
            await thread.send({ content: chunks[i] });
          }
        }
      } else {
        await thread.send({ components: [commentButton] });
      }

      const approvalData = {
        threadId: thread.id,
        threadMessageId: thread.lastMessageId || thread.lastMessage?.id,
        approvedBy: user.id
      };

      await confessionService.approveConfession(guild.id, confessionId, approvalData);

      // Award coins
      try {
        const baseReward = COIN_CONFIG.CONFESSION_APPROVE_REWARD;

        // Apply multiplier
        let multiplier = cacheRepository.getMultiplier(confession.authorId);
        if (multiplier === null) {
          const user = await User.findOne({ userId: confession.authorId });
          multiplier = user?.coinMultiplier || 1.0;
          cacheRepository.setMultiplier(confession.authorId, multiplier);
        }

        const finalReward = Math.round(baseReward * multiplier);

        await User.findOneAndUpdate(
          { userId: confession.authorId },
          { $inc: { coins: finalReward } },
          { upsert: true }
        );

        await transactionService.logTransaction({
          toUserId: confession.authorId,
          amount: finalReward,
          type: 'confession_approve',
          channelId: thread.id,
          messageId: thread.id,
          description:
            multiplier !== 1.0 ? `Base: ${baseReward}, Multiplier: ${multiplier}x` : undefined
        });

        const logAmount =
          multiplier !== 1.0
            ? `${finalReward} ${COIN_CONFIG.EMOJI_MIXX_COIN} (${baseReward} × ${multiplier}x)`
            : `${finalReward} ${COIN_CONFIG.EMOJI_MIXX_COIN}`;

        logger.info(
          `Confession #${confessionId} approved: +${logAmount} for user ${confession.authorId}`,
          {
            module: 'ConfessionHandler',
            function: 'handleApproveButton',
            confessionId,
            user: confession.authorId
          }
        );
      } catch (error) {
        logger.error('[ConfessionHandler] Error awarding coins', error, {
          module: 'ConfessionHandler',
          function: 'handleApproveButton',
          confessionId,
          user: confession.authorId
        });
      }

      // Send DM
      const author = await client.users.fetch(confession.authorId).catch(() => null);
      if (author) {
        const dmEmbed = createSuccessEmbed({
          title: MESSAGES.SUCCESS.APPROVED_DM.title,
          description: MESSAGES.SUCCESS.APPROVED_DM.description(confessionId)
        });
        await sendDM(author, dmEmbed);
      }

      const successEmbed = createSuccessEmbed({
        title: MESSAGES.SUCCESS.APPROVED.title,
        description: MESSAGES.SUCCESS.APPROVED.description(confessionId, thread.id)
      });
      await interaction.editReply({ embeds: [successEmbed] });

      await message.edit({ embeds: [successEmbed], components: [] }).catch(() => {});
    } catch (error) {
      logger.error('[ConfessionHandler] Error handling approve button', error, {
        module: 'ConfessionHandler',
        function: 'handleApproveButton',
        user: interaction.user?.id
      });
      const errorEmbed = createErrorEmbed({
        title: MESSAGES.ERRORS.CANNOT_APPROVE.title,
        description: MESSAGES.ERRORS.CANNOT_APPROVE.description
      });
      await interaction.editReply({ embeds: [errorEmbed] }).catch(() => {});
    }
  }

  /**
   * Handle reject button
   * @param {Object} interaction - Discord button interaction
   * @param {Object} client - Discord client
   */
  async handleRejectButton(interaction, client) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    try {
      const { customId, guild, message } = interaction;

      const confessionId = parseInt(customId.split('_')[2], 10);
      const idValidation = validationService.validateConfessionId(confessionId);
      if (!idValidation.success) {
        const errorEmbed = createErrorEmbed({
          title: MESSAGES.ERRORS.INVALID_ID.title,
          description: MESSAGES.ERRORS.INVALID_ID.description
        });
        await interaction.editReply({ embeds: [errorEmbed] });
        return;
      }

      if (!hasAdministratorPermission(interaction.member)) {
        const errorEmbed = createErrorEmbed({
          title: MESSAGES.ERRORS.INSUFFICIENT_PERMISSION.title,
          description: MESSAGES.ERRORS.INSUFFICIENT_PERMISSION.description
        });
        await interaction.editReply({ embeds: [errorEmbed] });
        return;
      }

      const confessionResult = await confessionService.getConfessionById(
        guild.id,
        confessionId,
        STATUS.PENDING
      );
      if (!confessionResult.success) {
        const errorEmbed = createErrorEmbed({
          title: MESSAGES.ERRORS.NOT_FOUND.title,
          description: MESSAGES.ERRORS.NOT_FOUND.description
        });
        await interaction.editReply({ embeds: [errorEmbed] });
        return;
      }

      const confession = confessionResult.data;

      await confessionService.rejectConfession(guild.id, confessionId);

      const author = await client.users.fetch(confession.authorId).catch(() => null);
      if (author) {
        const dmEmbed = createWarningEmbed({
          title: MESSAGES.WARNINGS.REJECTED_DM.title,
          description: MESSAGES.WARNINGS.REJECTED_DM.description(confessionId)
        });
        await sendDM(author, dmEmbed);
      }

      const rejectedEmbed = createSuccessEmbed({
        title: MESSAGES.SUCCESS.REJECTED.title,
        description: MESSAGES.SUCCESS.REJECTED.description(confessionId)
      });
      await interaction.editReply({ embeds: [rejectedEmbed] });

      await message.edit({ embeds: [rejectedEmbed], components: [] }).catch(() => {});
    } catch (error) {
      logger.error('[ConfessionHandler] Error handling reject button', error, {
        module: 'ConfessionHandler',
        function: 'handleRejectButton',
        user: interaction.user?.id
      });
      const errorEmbed = createErrorEmbed({
        title: MESSAGES.ERRORS.CANNOT_REJECT.title,
        description: MESSAGES.ERRORS.CANNOT_REJECT.description
      });
      await interaction.editReply({ embeds: [errorEmbed] }).catch(() => {});
    }
  }

  // ============================================
  // DELETE BUTTONS
  // ============================================

  /**
   * Handle delete button (show confirmation dialog)
   * @param {Object} interaction - Discord button interaction
   */
  async handleDeleteButton(interaction) {
    try {
      const { customId, guild } = interaction;

      const confessionId = parseConfessionId(customId, BUTTON_PREFIXES.DELETE);
      if (!confessionId) {
        const errorEmbed = createErrorEmbed({
          title: MESSAGES.ERRORS.INVALID_ID.title,
          description: MESSAGES.ERRORS.INVALID_ID.description
        });
        await interaction.reply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral });
        return;
      }

      if (!hasAdministratorPermission(interaction.member)) {
        const errorEmbed = createErrorEmbed({
          title: MESSAGES.ERRORS.INSUFFICIENT_PERMISSION.title,
          description: MESSAGES.ERRORS.INSUFFICIENT_PERMISSION.description
        });
        await interaction.reply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral });
        return;
      }

      const confessionResult = await confessionService.getConfessionById(guild.id, confessionId);
      if (!confessionResult.success) {
        const errorEmbed = createErrorEmbed({
          title: MESSAGES.ERRORS.NOT_FOUND.title,
          description: MESSAGES.ERRORS.NOT_FOUND.description
        });
        await interaction.reply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral });
        return;
      }

      const confession = confessionResult.data;
      const statusText = getStatusText(confession.status);

      const confirmEmbed = createWarningEmbed({
        title: MESSAGES.WARNINGS.DELETE_CONFIRM.title,
        description: MESSAGES.WARNINGS.DELETE_CONFIRM.description(confessionId, statusText)
      });

      const confirmButtons = this.#createDeleteConfirmButtons(confessionId);

      await interaction.reply({
        embeds: [confirmEmbed],
        components: [confirmButtons],
        flags: MessageFlags.Ephemeral
      });
    } catch (error) {
      logger.error('[ConfessionHandler] Error showing delete confirmation', error, {
        module: 'ConfessionHandler',
        function: 'handleDeleteButton',
        user: interaction.user?.id
      });
      if (!interaction.replied && !interaction.deferred) {
        const errorEmbed = createErrorEmbed({
          title: MESSAGES.ERRORS.SYSTEM_ERROR.title,
          description: MESSAGES.ERRORS.SYSTEM_ERROR.description
        });
        await interaction
          .reply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral })
          .catch(() => {});
      }
    }
  }

  /**
   * Handle delete confirm button
   * @param {Object} interaction - Discord button interaction
   */
  async handleDeleteConfirm(interaction) {
    try {
      const { customId, guild } = interaction;

      const confessionId = parseConfessionId(customId, BUTTON_PREFIXES.DELETE_CONFIRM);
      if (!confessionId) {
        const errorEmbed = createErrorEmbed({
          title: MESSAGES.ERRORS.INVALID_ID.title,
          description: MESSAGES.ERRORS.INVALID_ID.description
        });
        await interaction.reply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral });
        return;
      }

      if (!hasAdministratorPermission(interaction.member)) {
        const errorEmbed = createErrorEmbed({
          title: MESSAGES.ERRORS.INSUFFICIENT_PERMISSION.title,
          description: MESSAGES.ERRORS.INSUFFICIENT_PERMISSION.description
        });
        await interaction.reply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral });
        return;
      }

      const deleteResult = await confessionService.deleteConfession(guild.id, confessionId);
      if (!deleteResult.success) {
        const errorEmbed = createErrorEmbed({
          title: MESSAGES.ERRORS.NOT_FOUND.title,
          description: MESSAGES.ERRORS.NOT_FOUND.description
        });
        await interaction.reply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral });
        return;
      }

      const confession = deleteResult.data;

      // Delete thread
      if (confession.threadId) {
        const thread = await guild.channels.fetch(confession.threadId).catch(() => null);
        if (thread) {
          await thread.delete('Confession đã bị xóa bởi admin').catch(() => {});
        }
      }

      // Delete approval message
      if (confession.approvalChannelId && confession.approvalMessageId) {
        const approvalChannel = await guild.channels
          .fetch(confession.approvalChannelId)
          .catch(() => null);
        if (approvalChannel) {
          const approvalMessage = await approvalChannel.messages
            .fetch(confession.approvalMessageId)
            .catch(() => null);
          if (approvalMessage) {
            await approvalMessage.delete().catch(() => {});
          }
        }
      }

      const successEmbed = createSuccessEmbed({
        title: MESSAGES.SUCCESS.DELETED.title,
        description: MESSAGES.SUCCESS.DELETED.description(confessionId)
      });

      await interaction.update({ embeds: [successEmbed], components: [] });
    } catch (error) {
      logger.error('[ConfessionHandler] Error deleting confession', error, {
        module: 'ConfessionHandler',
        function: 'handleConfirmDeleteButton',
        user: interaction.user?.id
      });
      if (!interaction.replied && !interaction.deferred) {
        const errorEmbed = createErrorEmbed({
          title: MESSAGES.ERRORS.CANNOT_DELETE.title,
          description: MESSAGES.ERRORS.CANNOT_DELETE.description
        });
        await interaction
          .reply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral })
          .catch(() => {});
      }
    }
  }

  /**
   * Handle delete cancel button
   * @param {Object} interaction - Discord button interaction
   */
  async handleDeleteCancel(interaction) {
    try {
      const { customId } = interaction;

      const confessionId = parseConfessionId(customId, BUTTON_PREFIXES.DELETE_CANCEL);
      if (!confessionId) {
        const errorEmbed = createErrorEmbed({
          title: MESSAGES.ERRORS.INVALID_ID.title,
          description: MESSAGES.ERRORS.INVALID_ID.description
        });
        await interaction.reply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral });
        return;
      }

      const cancelEmbed = createInfoEmbed({
        title: MESSAGES.INFO.DELETE_CANCELED.title,
        description: MESSAGES.INFO.DELETE_CANCELED.description(confessionId)
      });

      await interaction.update({ embeds: [cancelEmbed], components: [] });
    } catch (error) {
      logger.error('[ConfessionHandler] Error canceling delete', error, {
        module: 'ConfessionHandler',
        function: 'handleCancelDeleteButton',
        user: interaction.user?.id
      });
      if (!interaction.replied && !interaction.deferred) {
        const errorEmbed = createErrorEmbed({
          title: MESSAGES.ERRORS.SYSTEM_ERROR.title,
          description: MESSAGES.ERRORS.SYSTEM_ERROR.description
        });
        await interaction
          .reply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral })
          .catch(() => {});
      }
    }
  }

  // ============================================
  // COMMENT BUTTON & MODAL
  // ============================================

  /**
   * Handle comment button
   * @param {Object} interaction - Discord button interaction
   */
  async handleCommentButton(interaction) {
    try {
      const { customId, user, guild } = interaction;

      const confessionId = parseConfessionId(customId, BUTTON_PREFIXES.COMMENT);
      if (!confessionId) {
        const errorEmbed = createErrorEmbed({
          title: MESSAGES.ERRORS.INVALID_ID.title,
          description: MESSAGES.ERRORS.INVALID_ID.description
        });
        await interaction.reply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral });
        return;
      }

      const confessionResult = await confessionService.getConfessionById(
        guild.id,
        confessionId,
        STATUS.APPROVED
      );
      if (!confessionResult.success || !confessionResult.data.threadId) {
        const errorEmbed = createErrorEmbed({
          title: MESSAGES.ERRORS.NOT_FOUND_THREAD.title,
          description: MESSAGES.ERRORS.NOT_FOUND_THREAD.description
        });
        await interaction.reply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral });
        return;
      }

      const thread = await guild.channels.fetch(confessionResult.data.threadId).catch(() => null);
      if (!thread) {
        const errorEmbed = createErrorEmbed({
          title: MESSAGES.ERRORS.NOT_FOUND_THREAD.title,
          description: MESSAGES.ERRORS.NOT_FOUND_THREAD.description
        });
        await interaction.reply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral });
        return;
      }

      const modal = new ModalBuilder({
        customId: `${MODAL_PREFIXES.COMMENT}${confessionId}_${user.id}`,
        title: MESSAGES.MODAL_TITLES.COMMENT,
        components: [
          new ActionRowBuilder().addComponents(
            new TextInputBuilder({
              customId: 'cfs_comment_content',
              label: 'Nội dung bình luận',
              style: TextInputStyle.Paragraph,
              placeholder: `Nhập bình luận của bạn (tối đa ${LIMITS.COMMENT_MAX_LENGTH} ký tự)...`,
              maxLength: LIMITS.COMMENT_MAX_LENGTH,
              required: true
            })
          )
        ]
      });

      await interaction.showModal(modal);
    } catch (error) {
      logger.error('[ConfessionHandler] Error showing comment modal', error, {
        module: 'ConfessionHandler',
        function: 'handleCommentButton',
        user: interaction.user?.id
      });
      if (!interaction.replied && !interaction.deferred) {
        const errorEmbed = createErrorEmbed({
          title: MESSAGES.ERRORS.CANNOT_OPEN_COMMENT_FORM.title,
          description: MESSAGES.ERRORS.CANNOT_OPEN_COMMENT_FORM.description
        });
        await interaction
          .reply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral })
          .catch(() => {});
      }
    }
  }

  /**
   * Handle comment modal submission
   * @param {Object} interaction - Discord modal submit interaction
   */
  async handleCommentModal(interaction) {
    try {
      const { customId, user, guild, fields } = interaction;

      const parts = customId.split('_');
      if (parts.length < 5) return;

      const confessionId = parseInt(parts[3], 10);
      const userId = parts[4];

      const userValidation = validationService.validateUserAuthorization(user.id, userId);
      if (!userValidation.success) {
        const errorEmbed = createErrorEmbed({
          title: MESSAGES.ERRORS.NOT_AUTHORIZED_USER.title,
          description: MESSAGES.ERRORS.NOT_AUTHORIZED_USER.description
        });
        await interaction.reply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral });
        return;
      }

      const content = fields.getTextInputValue('cfs_comment_content').trim();
      const contentValidation = validationService.validateContent(
        content,
        LIMITS.COMMENT_MAX_LENGTH
      );
      if (!contentValidation.success) {
        const errorEmbed = createErrorEmbed({
          title: MESSAGES.ERRORS.INVALID_COMMENT_CONTENT.title,
          description: MESSAGES.ERRORS.INVALID_COMMENT_CONTENT.description
        });
        await interaction.reply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral });
        return;
      }

      const confessionResult = await confessionService.getConfessionById(
        guild.id,
        confessionId,
        STATUS.APPROVED
      );
      if (!confessionResult.success || !confessionResult.data.threadId) {
        const errorEmbed = createErrorEmbed({
          title: MESSAGES.ERRORS.NOT_FOUND_THREAD.title,
          description: MESSAGES.ERRORS.NOT_FOUND_THREAD.description
        });
        await interaction.reply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral });
        return;
      }

      const confession = confessionResult.data;
      const thread = await guild.channels.fetch(confession.threadId).catch(() => null);
      if (!thread) {
        const errorEmbed = createErrorEmbed({
          title: MESSAGES.ERRORS.NOT_FOUND_THREAD.title,
          description: MESSAGES.ERRORS.NOT_FOUND_THREAD.description
        });
        await interaction.reply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral });
        return;
      }

      const isAuthor = user.id === confession.authorId;

      const commentEmbed = new EmbedBuilder()
        .setColor(EMBED_COLORS.INFO)
        .setDescription(content)
        .setFooter({
          text: isAuthor ? 'Bình luận bởi tác giả' : 'Bình luận ẩn danh'
        });

      await thread.send({ embeds: [commentEmbed] });

      const successEmbed = createSuccessEmbed({
        title: MESSAGES.SUCCESS.COMMENT_SENT.title,
        description: MESSAGES.SUCCESS.COMMENT_SENT.description
      });
      await interaction.reply({ embeds: [successEmbed], flags: MessageFlags.Ephemeral });
    } catch (error) {
      logger.error('[ConfessionHandler] Error handling comment modal', error, {
        module: 'ConfessionHandler',
        function: 'handleCommentModal',
        user: interaction.user?.id
      });
      if (!interaction.replied && !interaction.deferred) {
        const errorEmbed = createErrorEmbed({
          title: MESSAGES.ERRORS.CANNOT_COMMENT.title,
          description: MESSAGES.ERRORS.CANNOT_COMMENT.description
        });
        await interaction
          .reply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral })
          .catch(() => {});
      }
    }
  }

  // ============================================
  // LIST INTERACTIONS
  // ============================================

  /**
   * Handle list pagination and filter buttons
   * @param {Object} interaction - Discord button interaction
   */
  async handleListInteraction(interaction) {
    try {
      const { customId, guild, message } = interaction;

      const parts = customId.split('_');
      if (parts.length < 3) return;

      const type = parts[1]; // 'list' or 'filter'
      const actionOrFilter = parts[2];

      let filter = FILTERS.ALL;
      let currentPage = 1;

      if (type === 'filter') {
        filter = actionOrFilter;
        currentPage = 1;
      } else {
        filter = parts[3];
        currentPage = parseInt(parts[4]) || 1;

        // Get current page from footer
        const footerText = message.embeds[0]?.footer?.text || '';
        const pageMatch = footerText.match(/Trang (\d+)\//);
        if (pageMatch) {
          currentPage = parseInt(pageMatch[1], 10);
        }

        // Calculate new page
        if (actionOrFilter === 'first') {
          currentPage = 1;
        } else if (actionOrFilter === 'prev') {
          currentPage = Math.max(1, currentPage - 1);
        } else if (actionOrFilter === 'next') {
          currentPage = currentPage + 1;
        }
        // 'last' will be calculated after getting totalPages
      }

      const query = buildConfessionQuery(guild.id, filter);
      const total = await Confession.countDocuments(query);
      const totalPages = Math.ceil(total / LIMITS.ITEMS_PER_PAGE);

      if (total === 0) {
        const embed = createWarningEmbed({
          title: MESSAGES.WARNINGS.NO_CONFESSIONS_FILTER.title,
          description: MESSAGES.WARNINGS.NO_CONFESSIONS_FILTER.description
        });
        const filterRow = this.#createFilterButtons(filter);
        await interaction.update({ embeds: [embed], components: [filterRow] });
        return;
      }

      if (type === 'list' && actionOrFilter === 'last') {
        currentPage = totalPages;
      }

      if (currentPage > totalPages) currentPage = totalPages;
      if (currentPage < 1) currentPage = 1;

      const skip = (currentPage - 1) * LIMITS.ITEMS_PER_PAGE;
      const confessions = await Confession.find(query)
        .sort({ confessionId: -1 })
        .skip(skip)
        .limit(LIMITS.ITEMS_PER_PAGE)
        .lean();

      const embed = createInfoEmbed({
        title: MESSAGES.INFO.LIST_TITLE,
        fields: [],
        footer: {
          text: `Trang ${currentPage}/${totalPages} | Tổng: ${total} confession${
            filter !== FILTERS.ALL ? ` (${getStatusText(filter)})` : ''
          }`
        },
        hasTimestamp: true
      });

      const fields = confessions.map(createConfessionListField);
      embed.addFields(fields);

      const navRow = this.#createNavigationButtons(filter, currentPage, totalPages);
      const filterRow = this.#createFilterButtons(filter);

      await interaction.update({ embeds: [embed], components: [navRow, filterRow] });
    } catch (error) {
      logger.error('[ConfessionHandler] Error handling list interaction', error, {
        module: 'ConfessionHandler',
        function: 'handleListInteraction',
        user: interaction.user?.id
      });
      if (!interaction.replied && !interaction.deferred) {
        const errorEmbed = createErrorEmbed({
          title: MESSAGES.ERRORS.CANNOT_UPDATE_LIST.title,
          description: MESSAGES.ERRORS.CANNOT_UPDATE_LIST.description
        });
        await interaction
          .reply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral })
          .catch(() => {});
      }
    }
  }

  // ============================================
  // PRIVATE HELPER METHODS
  // ============================================

  #createConfessionEmbed(confession, showStatus = true) {
    const embed = new EmbedBuilder()
      .setColor(EMBED_COLORS.INFO)
      .setTitle(`Confession #${confession.confessionId}`)
      .setDescription(confession.content)
      .addFields({
        name: 'Tác giả',
        value: confession.isAnonymous ? 'Ẩn danh' : confession.authorName,
        inline: true
      });

    if (showStatus) {
      embed.addFields({
        name: 'Trạng thái',
        value: getStatusText(confession.status || 'pending'),
        inline: true
      });
    }

    if (confession.createdAt) {
      embed.setTimestamp(confession.createdAt);
    } else {
      embed.setTimestamp();
    }

    return embed;
  }

  #createCreditEmbed(confession) {
    return new EmbedBuilder()
      .setColor(EMBED_COLORS.INFO)
      .setFooter({
        text: confession.isAnonymous ? 'Ẩn danh' : confession.authorName
      })
      .setTimestamp(confession.createdAt || new Date());
  }

  #createApprovalButtons(confessionId) {
    return new ActionRowBuilder().addComponents(
      new ButtonBuilder({
        customId: `${BUTTON_PREFIXES.APPROVE}${confessionId}`,
        label: MESSAGES.BUTTON_LABELS.APPROVE,
        style: ButtonStyle.Success
      }),
      new ButtonBuilder({
        customId: `${BUTTON_PREFIXES.REJECT}${confessionId}`,
        label: MESSAGES.BUTTON_LABELS.REJECT,
        style: ButtonStyle.Danger
      })
    );
  }

  #createCommentButton(confessionId) {
    return new ActionRowBuilder().addComponents(
      new ButtonBuilder({
        customId: `${BUTTON_PREFIXES.COMMENT}${confessionId}`,
        label: MESSAGES.BUTTON_LABELS.COMMENT_ANONYMOUS,
        style: ButtonStyle.Secondary
      })
    );
  }

  #createDeleteConfirmButtons(confessionId) {
    return new ActionRowBuilder().addComponents(
      new ButtonBuilder({
        customId: `${BUTTON_PREFIXES.DELETE_CONFIRM}${confessionId}`,
        label: MESSAGES.BUTTON_LABELS.DELETE_CONFIRM,
        style: ButtonStyle.Success
      }),
      new ButtonBuilder({
        customId: `${BUTTON_PREFIXES.DELETE_CANCEL}${confessionId}`,
        label: MESSAGES.BUTTON_LABELS.DELETE_CANCEL,
        style: ButtonStyle.Danger
      })
    );
  }

  #createNavigationButtons(filter, currentPage, totalPages) {
    return new ActionRowBuilder().addComponents(
      new ButtonBuilder({
        customId: `${BUTTON_PREFIXES.LIST_FIRST}${filter}_${currentPage}`,
        label: MESSAGES.BUTTON_LABELS.FIRST,
        style: ButtonStyle.Secondary,
        disabled: currentPage === 1
      }),
      new ButtonBuilder({
        customId: `${BUTTON_PREFIXES.LIST_PREV}${filter}_${currentPage}`,
        label: MESSAGES.BUTTON_LABELS.PREV,
        style: ButtonStyle.Secondary,
        disabled: currentPage === 1
      }),
      new ButtonBuilder({
        customId: `${BUTTON_PREFIXES.LIST_NEXT}${filter}_${currentPage}`,
        label: MESSAGES.BUTTON_LABELS.NEXT,
        style: ButtonStyle.Secondary,
        disabled: currentPage >= totalPages
      }),
      new ButtonBuilder({
        customId: `${BUTTON_PREFIXES.LIST_LAST}${filter}_${currentPage}`,
        label: MESSAGES.BUTTON_LABELS.LAST,
        style: ButtonStyle.Secondary,
        disabled: currentPage >= totalPages
      })
    );
  }

  #createFilterButtons(currentFilter) {
    return new ActionRowBuilder().addComponents(
      new ButtonBuilder({
        customId: `${BUTTON_PREFIXES.FILTER_ALL}`,
        label: MESSAGES.BUTTON_LABELS.FILTER_ALL,
        style: ButtonStyle.Secondary,
        disabled: currentFilter === FILTERS.ALL
      }),
      new ButtonBuilder({
        customId: `${BUTTON_PREFIXES.FILTER_APPROVED}`,
        label: MESSAGES.BUTTON_LABELS.FILTER_APPROVED,
        style: ButtonStyle.Success,
        disabled: currentFilter === FILTERS.APPROVED
      }),
      new ButtonBuilder({
        customId: `${BUTTON_PREFIXES.FILTER_PENDING}`,
        label: MESSAGES.BUTTON_LABELS.FILTER_PENDING,
        style: ButtonStyle.Primary,
        disabled: currentFilter === FILTERS.PENDING
      }),
      new ButtonBuilder({
        customId: `${BUTTON_PREFIXES.FILTER_DELETED}`,
        label: MESSAGES.BUTTON_LABELS.FILTER_DELETED,
        style: ButtonStyle.Danger,
        disabled: currentFilter === FILTERS.DELETED
      })
    );
  }

  async #updateInfoMessage(interaction) {
    try {
      const { guild, message, customId } = interaction;

      // Parse confession ID
      const parts = customId.split('_');
      const confessionId = parseInt(parts[parts.length - 1], 10);
      if (isNaN(confessionId)) return;

      const confessionResult = await confessionService.getConfessionById(guild.id, confessionId);
      if (!confessionResult.success) return;

      const confession = confessionResult.data;
      const updatedEmbed = this.#createConfessionEmbed(confession, true);

      // Create buttons based on status
      let buttonsRow = new ActionRowBuilder();

      if (confession.status === STATUS.PENDING) {
        buttonsRow.addComponents(
          new ButtonBuilder({
            customId: `${BUTTON_PREFIXES.INFO_APPROVE}${confessionId}`,
            label: MESSAGES.BUTTON_LABELS.APPROVE,
            style: ButtonStyle.Success
          }),
          new ButtonBuilder({
            customId: `${BUTTON_PREFIXES.INFO_REJECT}${confessionId}`,
            label: MESSAGES.BUTTON_LABELS.REJECT,
            style: ButtonStyle.Danger
          }),
          new ButtonBuilder({
            customId: `${BUTTON_PREFIXES.DELETE}${confessionId}`,
            label: MESSAGES.BUTTON_LABELS.DELETE,
            style: ButtonStyle.Danger
          })
        );
      } else if (confession.status === STATUS.APPROVED) {
        buttonsRow.addComponents(
          new ButtonBuilder({
            customId: `${BUTTON_PREFIXES.DELETE}${confessionId}`,
            label: MESSAGES.BUTTON_LABELS.DELETE,
            style: ButtonStyle.Danger
          })
        );
      }

      await message.edit({
        embeds: [updatedEmbed],
        components: buttonsRow.components.length > 0 ? [buttonsRow] : []
      });
    } catch (error) {
      logger.error('[ConfessionHandler] Error updating info message', error, {
        module: 'ConfessionHandler',
        function: 'updateInfoMessage'
      });
    }
  }
}

export const confessionHandler = new ConfessionHandler();
