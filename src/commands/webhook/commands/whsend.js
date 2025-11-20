/**
 * whsend - Send Message via Webhook (Slash Command)
 * Sends messages through webhook with file attachments support
 */

import { SlashCommandBuilder, MessageFlags } from 'discord.js';
import { hasAdministratorPermission } from '../../../utils/checkPermissions.js';
import { logger } from '../../../utils/logger.js';
import { webhookRepository, cacheRepository, MESSAGES } from '../index.js';
import { createErrorEmbed } from '../../../utils/createEmbed.js';
import axios from 'axios';
import FormData from 'form-data';

/**
 * Slash command: /whsend
 * Gửi tin nhắn qua webhook với autocomplete
 */
export const data = new SlashCommandBuilder()
  .setName('whsend')
  .setDescription('Gửi tin nhắn qua webhook với đính kèm files')
  .addStringOption(option =>
    option
      .setName('webhook')
      .setDescription('ID của webhook')
      .setRequired(true)
      .setAutocomplete(true)
  )
  .addStringOption(option =>
    option
      .setName('message')
      .setDescription('Nội dung tin nhắn')
      .setRequired(true)
      .setMaxLength(2000)
  )
  .addAttachmentOption(option =>
    option.setName('file1').setDescription('File đính kèm 1 (tùy chọn)').setRequired(false)
  )
  .addAttachmentOption(option =>
    option.setName('file2').setDescription('File đính kèm 2 (tùy chọn)').setRequired(false)
  )
  .addAttachmentOption(option =>
    option.setName('file3').setDescription('File đính kèm 3 (tùy chọn)').setRequired(false)
  )
  .addAttachmentOption(option =>
    option.setName('file4').setDescription('File đính kèm 4 (tùy chọn)').setRequired(false)
  );

export async function execute(interaction) {
  try {
    // Defer reply để tránh timeout (sẽ delete sau)
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    // Validation: Check Administrator permission
    if (!hasAdministratorPermission(interaction.member)) {
      const embed = createErrorEmbed({
        title: MESSAGES.PERMISSIONS.NO_PERMISSION.TITLE,
        description: MESSAGES.PERMISSIONS.NO_PERMISSION.DESCRIPTION('Quản trị viên')
      });
      return interaction.editReply({ embeds: [embed] });
    }

    // Lấy options từ interaction
    const webhookId = interaction.options.getString('webhook');
    const content = interaction.options.getString('message');

    // Lấy tất cả attachments (tối đa 4 files)
    const attachments = [];
    for (let i = 1; i <= 4; i++) {
      const attachment = interaction.options.getAttachment(`file${i}`);
      if (attachment) {
        attachments.push(attachment);
      }
    }

    // Query webhook từ DB
    const findResult = await webhookRepository.findByIdAndGuild(webhookId, interaction.guild.id);
    if (!findResult.success || !findResult.data) {
      const embed = createErrorEmbed({
        title: MESSAGES.ERRORS.NOT_FOUND_WEBHOOK.title,
        description: MESSAGES.ERRORS.NOT_FOUND_WEBHOOK.description(webhookId)
      });
      return interaction.editReply({ embeds: [embed] });
    }

    const webhookData = findResult.data;

    try {
      let webhookPayload;
      let requestConfig = {};

      if (attachments.length > 0) {
        // Gửi với multiple attachments bằng FormData
        const formData = new FormData();
        const payload = {
          username: webhookData.name,
          avatar_url: webhookData.avatarUrl,
          content: content
        };
        formData.append('payload_json', JSON.stringify(payload));

        // Download và append tối đa 4 files
        for (let i = 0; i < attachments.length; i++) {
          const attachment = attachments[i];

          // Download file từ Discord CDN
          const response = await axios.get(attachment.url, {
            responseType: 'arraybuffer',
            timeout: 30000
          });

          // Append file vào FormData với index
          formData.append(`files[${i}]`, Buffer.from(response.data), {
            filename: attachment.name,
            contentType: attachment.contentType
          });
        }

        webhookPayload = formData;
        requestConfig = {
          headers: { ...formData.getHeaders() },
          timeout: Math.max(60000, attachments.length * 15000) // Dynamic timeout
        };
      } else {
        // Gửi text message bình thường
        webhookPayload = {
          content: content,
          username: webhookData.name,
          avatar_url: webhookData.avatarUrl
        };
        requestConfig = {
          headers: { 'Content-Type': 'application/json' },
          timeout: 10000
        };
      }

      // Gửi qua webhook
      const webhookResponse = await axios.post(
        webhookData.webhookUrl,
        webhookPayload,
        requestConfig
      );

      if (webhookResponse.status === 204 || webhookResponse.status === 200) {
        // Success - delete the deferred reply to complete silently
        await interaction.deleteReply().catch(() => {});

        // Log
        logger.info(`📨 [whsend] Message sent: ${webhookId}`, {
          module: 'WhSendCommand',
          function: 'execute',
          user: interaction.user?.id,
          webhookId,
          attachmentsCount: attachments.length
        });
      } else {
        throw new Error(`Webhook returned status ${webhookResponse.status}`);
      }
    } catch (webhookError) {
      logger.error('❌ [whsend] Webhook send error', webhookError, {
        module: 'WhSendCommand',
        function: 'execute',
        user: interaction.user?.id,
        webhookId
      });
      const embed = createErrorEmbed({
        title: MESSAGES.ERRORS.CANNOT_SEND_WEBHOOK.TITLE,
        description: MESSAGES.ERRORS.CANNOT_SEND_WEBHOOK.DESCRIPTION
      });
      return interaction.editReply({ embeds: [embed] });
    }
  } catch (error) {
    logger.error('❌ [whsend] Unexpected error', error, {
      module: 'WhSendCommand',
      function: 'execute',
      user: interaction.user?.id
    });
    const errorEmbed = createErrorEmbed({
      title: MESSAGES.ERRORS.CANNOT_SEND_WEBHOOK.TITLE,
      description: MESSAGES.ERRORS.CANNOT_SEND_WEBHOOK.DESCRIPTION
    });
    await interaction.editReply({ embeds: [errorEmbed] }).catch(() => {});
  }
}

/**
 * Autocomplete handler cho webhook option
 */
export async function autocomplete(interaction) {
  try {
    const focusedValue = interaction.options.getFocused();

    // Lấy webhooks từ cache
    const result = await cacheRepository.getCachedWebhooksForAutocomplete(interaction.guild.id);
    const webhooks = result.success ? result.data : [];

    // Filter theo input user (case-insensitive)
    const filtered = webhooks.filter(webhook =>
      webhook.webhookId.toLowerCase().includes(focusedValue.toLowerCase())
    );

    // Format và limit cho Discord (25 max)
    const choices = filtered.slice(0, 25).map(webhook => ({
      name: `${webhook.webhookId} - ${webhook.name}`,
      value: webhook.webhookId
    }));

    await interaction.respond(choices);
  } catch (error) {
    logger.error('❌ [whsend] Autocomplete error', error, {
      module: 'WhSendCommand',
      function: 'autocomplete',
      user: interaction.user?.id
    });
    // Don't respond with error, just return empty choices
    await interaction.respond([]);
  }
}
