export default {
  name: 'messageCreate',

  async execute(message, client) {
    // Bỏ qua bot messages
    if (message.author.bot) return;

    // Chỉ xử lý message trong guild
    if (!message.guild) return;

    // Lấy prefix từ .env
    const prefix = process.env.DEFAULT_PREFIX || 'm.';

    // Kiểm tra message có bắt đầu bằng prefix không
    if (!message.content.startsWith(prefix)) return;

    try {
      // Parse command và arguments
      const args = message.content.slice(prefix.length).trim().split(/ +/);
      const commandName = args.shift().toLowerCase();

      // Tìm command
      const command = client.commands.get(commandName);

      if (!command) return;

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
