import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelType,
} from 'discord.js';
import { hasAdministratorPermission } from '../../utils/checkPermissions.js';
import {
  createErrorEmbed,
  createSuccessEmbed,
  createWarningEmbed,
  createInfoEmbed,
} from '../../utils/createEmbed.js';
import { Guild } from '../../database/models/Guild.js';
import { invalidateTicketCache } from './utils/getTicketConfig.js';
import { MESSAGES } from '../../messages/ticket.js';
import { BUTTON_PREFIXES } from '../../config/ticket.js';

export default {
  name: 'feedbacksetup',
  description: 'Setup kênh góp ý và tạo embed hướng dẫn',

  async execute(message, args, client) {
    try {
      // Kiểm tra quyền Admin
      if (!hasAdministratorPermission(message.member)) {
        const embed = createErrorEmbed(
          MESSAGES.ERRORS.INSUFFICIENT_PERMISSION_SETUP
        );
        return message.reply({ embeds: [embed] });
      }

      // Validation 1: Kiểm tra arguments
      if (args.length < 2) {
        const embed = createWarningEmbed({
          ...MESSAGES.WARNINGS.MISSING_ARGS_SETUP,
          fields: [
            MESSAGES.FIELDS.USAGE_FEEDBACK_SETUP,
            MESSAGES.FIELDS.EXAMPLE_FEEDBACK_SETUP,
          ],
        });
        return message.reply({ embeds: [embed] });
      }

      const [channelId, categoryId] = args;

      // Validation 2: Validate channel tồn tại và đúng loại
      const channel = await client.channels.fetch(channelId).catch(() => null);
      if (!channel) {
        const embed = createErrorEmbed({
          title: MESSAGES.ERRORS.NOT_FOUND_CHANNEL.title,
          description: MESSAGES.ERRORS.NOT_FOUND_CHANNEL.description(channelId),
        });
        return message.reply({ embeds: [embed] });
      }

      // Kiểm tra channel có thể gửi message
      if (!channel.isTextBased() || channel.type === ChannelType.DM) {
        const embed = createErrorEmbed(MESSAGES.ERRORS.INVALID_CHANNEL_TYPE);
        return message.reply({ embeds: [embed] });
      }

      // Validation 3: Validate category tồn tại và đúng loại
      const category = await client.channels
        .fetch(categoryId)
        .catch(() => null);
      if (!category || category.type !== ChannelType.GuildCategory) {
        const embed = createErrorEmbed({
          title: MESSAGES.ERRORS.NOT_FOUND_CATEGORY.title,
          description:
            MESSAGES.ERRORS.NOT_FOUND_CATEGORY.description(categoryId),
        });
        return message.reply({ embeds: [embed] });
      }

      // Validation 4: Kiểm tra bot có quyền trong channels
      if (
        !channel
          .permissionsFor(client.user)
          .has(['SendMessages', 'ViewChannel'])
      ) {
        const embed = createErrorEmbed(
          MESSAGES.ERRORS.MISSING_PERMISSIONS_CHANNEL
        );
        return message.reply({ embeds: [embed] });
      }

      if (!category.permissionsFor(client.user).has(['ManageChannels'])) {
        const embed = createErrorEmbed(
          MESSAGES.ERRORS.MISSING_PERMISSIONS_CATEGORY
        );
        return message.reply({ embeds: [embed] });
      }

      // Tạo embed hướng dẫn
      const guideEmbed = createInfoEmbed(MESSAGES.EMBEDS.FEEDBACK_SETUP);

      // Tạo button
      const buttonsRow = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId(BUTTON_PREFIXES.FEEDBACK_SUBMIT)
          .setLabel(MESSAGES.BUTTON_LABELS.FEEDBACK_SUBMIT)
          .setStyle(ButtonStyle.Primary)
      );

      // Gửi embed vào channel
      await channel.send({
        embeds: [guideEmbed],
        components: [buttonsRow],
      });

      // Lưu config vào Guild model
      const guildId = message.guild.id;
      let guild = await Guild.findOne({ guildId });

      if (!guild) {
        guild = new Guild({
          guildId,
          ticketConfig: {
            feedbackChannelId: channelId,
            feedbackCategoryId: categoryId,
          },
        });
        await guild.save();
      } else {
        if (!guild.ticketConfig) {
          guild.ticketConfig = {};
        }
        guild.ticketConfig.feedbackChannelId = channelId;
        guild.ticketConfig.feedbackCategoryId = categoryId;
        await guild.save();
      }

      // Invalidate cache
      invalidateTicketCache(guildId);

      // Success message
      const successEmbed = createSuccessEmbed({
        ...MESSAGES.SUCCESS.SETUP_COMPLETE,
        fields: [
          {
            name: 'Kênh góp ý',
            value: `<#${channelId}>`,
            inline: true,
          },
          {
            name: 'Danh mục ticket',
            value: `<#${categoryId}>`,
            inline: true,
          },
        ],
      });

      await message.reply({ embeds: [successEmbed] });
    } catch (error) {
      console.error('❌ Lỗi lệnh feedbacksetup:', error);
      const errorEmbed = createErrorEmbed(MESSAGES.ERRORS.CANNOT_SETUP);
      await message.reply({ embeds: [errorEmbed] });
    }
  },
};
