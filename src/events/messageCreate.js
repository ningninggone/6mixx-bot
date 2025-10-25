import { Guild } from '../database/models/Guild.js';

export default {
  name: 'messageCreate',

  async execute(message, client) {
    // Bỏ qua bot messages
    if (message.author.bot) return;

    // Chỉ xử lý message trong guild
    if (!message.guild) return;

    // Debug log
    console.log(
      `📨 Message nhận: "${message.content}" từ ${message.author.tag}`
    );

    try {
      // Lấy prefix từ database
      let guildData = await Guild.findOne({ guildId: message.guild.id });

      // Nếu chưa có guild trong database, tạo mới với prefix mặc định
      if (!guildData) {
        guildData = new Guild({
          guildId: message.guild.id,
          prefix: 'm.',
        });
        await guildData.save();
      }

      const prefix = guildData.prefix;
      console.log(`🔑 Prefix của guild này: "${prefix}"`);

      // Kiểm tra message có bắt đầu bằng prefix không
      if (!message.content.startsWith(prefix)) {
        console.log(`⏭️ Message không bắt đầu với prefix "${prefix}"`);
        return;
      }

      // Parse command và arguments
      const args = message.content.slice(prefix.length).trim().split(/ +/);
      const commandName = args.shift().toLowerCase();
      console.log(`🎯 Command: "${commandName}", Args:`, args);

      // Tìm command
      const command = client.commands.get(commandName);

      if (!command) {
        console.log(`❌ Không tìm thấy command: "${commandName}"`);
        return;
      }

      console.log(`✅ Đang thực thi command: ${commandName}`);
      // Execute command
      await command.execute(message, args, client);
    } catch (error) {
      console.error('❌ Lỗi khi xử lý message:', error);

      try {
        await message.reply('❌ Có lỗi xảy ra khi thực thi lệnh!');
      } catch (replyError) {
        console.error('❌ Không thể reply:', replyError);
      }
    }
  },
};
