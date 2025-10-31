import { EmbedBuilder } from 'discord.js';
import { Guild } from '../../database/models/Guild.js';
import { hasAdministratorPermission } from '../../utils/checkPermissions.js';
import { createErrorEmbed } from '../../utils/createEmbed.js';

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
        const errorEmbed = createErrorEmbed(
          'Không đủ quyền!',
          'Bạn cần quyền **Quản trị viên** để sử dụng lệnh này.'
        );

        const errorMsg = await message.reply({ embeds: [errorEmbed] });
        setTimeout(() => errorMsg.delete().catch(() => {}), 5000);
        return;
      }

      // Validation 2: Kiểm tra arguments
      if (!args[0]) {
        const errorEmbed = new EmbedBuilder()
          .setColor('#FF0000')
          .setDescription(
            'Vui lòng cung cấp ID của category!\n\n' +
              '**Cách dùng:** `wwsetup <category_id>`\n' +
              '**Ví dụ:** `wwsetup 1234567890`\n\n' +
              '**Lưu ý:** Bật Developer Mode trong Discord để copy ID category'
          );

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
          .setColor('#FF0000')
          .setDescription(
            'Không tìm thấy category với ID này!\n\n' +
              'Đảm bảo rằng:\n' +
              '• ID là ID của một **kênh danh mục** (không phải kênh)\n' +
              '• Kênh danh mục tồn tại trong máy chủ này\n' +
              '• Bot có quyền xem category'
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
        .setColor('#00FF99')
        .setDescription(
          `**Đã cài đặt category cho game Ma Sói!**\n\n` +
            `**Category:** ${category.name}\n` +
            `**ID:** \`${categoryId}\`\n\n` +
            `Các kênh game Ma Sói sẽ được tạo trong category này khi bắt đầu trò chơi.`
        )
        .setFooter({ text: 'Dùng lệnh wwstart để tạo phòng chơi mới' });

      await message.reply({ embeds: [successEmbed] });

      // Xóa lệnh của user
      await message.delete().catch(() => {});
    } catch (error) {
      console.error('❌ Lỗi lệnh wwsetup:', error);

      const errorEmbed = createErrorEmbed(
        'Có lỗi xảy ra!',
        'Vui lòng thử lại hoặc liên hệ Quản Trị Viên nếu lỗi vẫn tiếp tục.'
      );

      const errorMsg = await message.reply({ embeds: [errorEmbed] });
      setTimeout(() => errorMsg.delete().catch(() => {}), 5000);
    }
  },
};
