import { hasAdministratorPermission } from '../../utils/checkPermissions.js';
import {
  createErrorEmbed,
  createSuccessEmbed,
  createWarningEmbed,
} from '../../utils/createEmbed.js';
import { TV_MESSAGES } from '../../messages/tempvoice.js';
import { setTempConfig } from './utils/helpers.js';
import { ChannelType } from 'discord.js';

export default {
  name: 'voicesetup',
  description:
    'Thiết lập danh mục chứa temp voice và tạo kênh "Ấn Để Tạo Phòng"',

  async execute(message, args, client) {
    try {
      if (!hasAdministratorPermission(message.member)) {
        const embed = createErrorEmbed(
          TV_MESSAGES.ERRORS.INSUFFICIENT_PERMISSION
        );
        return message.reply({ embeds: [embed] });
      }

      if (args.length < 1) {
        const embed = createWarningEmbed(TV_MESSAGES.WARNINGS.MISSING_ARGS);
        return message.reply({ embeds: [embed] });
      }

      const categoryId = args[0];

      // Validate category exists and is category
      const category = await client.channels
        .fetch(categoryId)
        .catch(() => null);
      if (!category || category.type !== 4) {
        // 4 = GuildCategory
        const embed = createErrorEmbed(TV_MESSAGES.ERRORS.INVALID_CATEGORY);
        return message.reply({ embeds: [embed] });
      }

      // Create lobby voice channel inside category
      const lobby = await message.guild.channels
        .create({
          name: 'Ấn Để Tạo Phòng',
          type: ChannelType.GuildVoice,
          parent: categoryId,
        })
        .catch(() => null);

      if (!lobby) {
        const embed = createErrorEmbed(TV_MESSAGES.ERRORS.LOAD_FAILED);
        return message.reply({ embeds: [embed] });
      }

      await setTempConfig(message.guild.id, lobby.id, categoryId);

      const success = createSuccessEmbed({
        ...TV_MESSAGES.SUCCESS.SETUP_DONE,
        fields: [
          { name: 'Kênh tạo phòng', value: `<#${lobby.id}>`, inline: true },
          { name: 'Danh mục', value: `<#${categoryId}>`, inline: true },
        ],
      });

      await message.reply({ embeds: [success] });
    } catch (error) {
      console.error('❌ Lỗi lệnh voicesetup:', error);
      const embed = createErrorEmbed(TV_MESSAGES.ERRORS.LOAD_FAILED);
      await message.reply({ embeds: [embed] });
    }
  },
};
