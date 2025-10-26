export default {
  name: 'messageCreate',

  async execute(message, client) {
    // 🚫 Bỏ qua tin nhắn từ bot hoặc tin nhắn DM
    if (message.author.bot || !message.guild) return;

    // 🔑 Lấy prefix từ biến môi trường (.env) hoặc mặc định
    const prefix = process.env.DEFAULT_PREFIX ?? 'm.';

    // ⚡ Bỏ qua nếu message không bắt đầu bằng prefix
    if (!message.content.startsWith(prefix)) return;

    // 🧩 Cắt prefix và tách command/arguments
    const [commandName, ...args] = message.content
      .slice(prefix.length)
      .trim()
      .split(/\s+/); // dùng \s+ để nhận cả tab, newline (ổn định hơn / +/)

    if (!commandName) return;

    // 🔍 Tìm command trong Collection
    const command = client.commands.get(commandName.toLowerCase());
    if (!command) return;

    // 🛠️ Thực thi command
    try {
      await command.execute(message, args, client);
    } catch (error) {
      console.error(`Lỗi khi thực thi lệnh "${commandName}":`, error);

      // 🗨️ Thông báo lỗi cho user (chỉ khi có thể)
      if (message.channel?.send) {
        await message.channel.send('Có lỗi xảy ra khi thực thi lệnh này!');
      }
    }
  },
};
