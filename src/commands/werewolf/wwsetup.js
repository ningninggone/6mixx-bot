import { EmbedBuilder } from 'discord.js';
import { Guild } from '../../database/models/Guild.js';
import { hasAdministratorPermission } from '../../utils/checkPermissions.js';
import { createErrorEmbed } from '../../utils/createEmbed.js';
import { WEREWOLF_MESSAGES } from './messages.js';
import { WEREWOLF_CONFIG } from './config.js';

/**
 * Command: wwsetup
 * Cài đặt category cho game Ma Sói
 * Chỉ admin mới sử dụng được
 */
export default {
  name: 'wwsetup',
  description: 'Cài đặt category cho game Ma Sói (chỉ admin)',
  usage: 'wwsetup <category_id>',

  async execute(message, args) {
    try {
      // Validation 1: Kiểm tra quyền admin
      if (!hasAdministratorPermission(message.member)) {
        const errorEmbed = createErrorEmbed({
          title: WEREWOLF_MESSAGES.PERMISSIONS.ADMINISTRATOR.TITLE,
          description: WEREWOLF_MESSAGES.PERMISSIONS.ADMINISTRATOR.DESCRIPTION,
        });

        const errorMsg = await message.reply({ embeds: [errorEmbed] });
        setTimeout(() => errorMsg.delete().catch(() => {}), 5000);
        return;
      }

      // Validation 2: Kiểm tra arguments
      if (!args[0]) {
        const errorEmbed = new EmbedBuilder()
          .setColor(WEREWOLF_CONFIG.COLORS.ERROR)
          .setTitle('SAI CÚ PHÁP')
          .setDescription(WEREWOLF_MESSAGES.WWSETUP.MISSING_ARGS.DESCRIPTION);

        const errorMsg = await message.reply({ embeds: [errorEmbed] });
        setTimeout(() => errorMsg.delete().catch(() => {}), 10000);
        return;
      }

      const categoryId = args[0];

      // Validation 3: Kiểm tra category có tồn tại không
      const category = await message.guild.channels
        .fetch(categoryId)
        .catch(() => null);

      if (!category || category.type !== 4) {
        // Type 4 = GUILD_CATEGORY
        const errorEmbed = new EmbedBuilder()
          .setColor(WEREWOLF_CONFIG.COLORS.ERROR)
          .setTitle('KHÔNG TÌM THẤY CATEGORY')
          .setDescription(
            WEREWOLF_MESSAGES.WWSETUP.CATEGORY_NOT_FOUND.DESCRIPTION
          );

        const errorMsg = await message.reply({ embeds: [errorEmbed] });
        setTimeout(() => errorMsg.delete().catch(() => {}), 10000);
        return;
      }

      // Lưu vào database
      const guildId = message.guild.id;

      await Guild.findOneAndUpdate(
        { guildId },
        {
          $set: {
            'werewolfConfig.categoryId': categoryId,
          },
        },
        { upsert: true, new: true }
      );

      // Thông báo thành công
      const successEmbed = new EmbedBuilder()
        .setColor(WEREWOLF_CONFIG.COLORS.SUCCESS)
        .setDescription(
          WEREWOLF_MESSAGES.WWSETUP.SUCCESS.DESCRIPTION(
            category.name,
            categoryId
          )
        )
        .setFooter({ text: WEREWOLF_MESSAGES.WWSETUP.SUCCESS.FOOTER });

      await message.reply({ embeds: [successEmbed] });

      // Xóa lệnh của user
      await message.delete().catch(() => {});
    } catch (error) {
      console.error('❌ Lỗi lệnh wwsetup:', error);

      const errorEmbed = createErrorEmbed({
        title: WEREWOLF_MESSAGES.SYSTEM.ERROR.TITLE,
        description: WEREWOLF_MESSAGES.SYSTEM.ERROR.DESCRIPTION,
      });

      const errorMsg = await message.reply({ embeds: [errorEmbed] });
      setTimeout(() => errorMsg.delete().catch(() => {}), 5000);
    }
  },
};
