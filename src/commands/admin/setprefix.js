import { PermissionFlagsBits } from 'discord.js';
import { Guild } from '../../database/models/Guild.js';

export default {
  name: 'setprefix',
  description: 'Đổi prefix bot',

  async execute(message, args) {
    // Check quyền Administrator
    if (!message.member.permissions.has(PermissionFlagsBits.Administrator)) {
      return message.reply('❌ Chỉ Administrator mới có thể đổi prefix!');
    }

    // Lấy prefix mới từ args
    const newPrefix = args[0];

    // Validate input
    if (!newPrefix) {
      return message.reply(
        '❌ Vui lòng cung cấp prefix mới!\nCách dùng: `m.setprefix <prefix_mới>`'
      );
    }

    if (newPrefix.length > 5) {
      return message.reply('❌ Prefix không được dài quá 5 ký tự!');
    }

    const guildId = message.guild.id;

    try {
      // Tìm guild trong database
      let guild = await Guild.findOne({ guildId });

      // Nếu chưa có, tạo mới
      if (!guild) {
        guild = new Guild({
          guildId,
          prefix: newPrefix,
        });
      } else {
        // Nếu có rồi, update prefix
        guild.prefix = newPrefix;
      }

      // Lưu vào database
      await guild.save();

      // Thông báo thành công
      await message.reply(`✅ Đã đổi prefix thành: \`${newPrefix}\``);
    } catch (error) {
      console.error('Lỗi khi đổi prefix:', error);
      await message.reply('❌ Có lỗi xảy ra khi đổi prefix!');
    }
  },
};
