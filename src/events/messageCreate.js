export default {
  name: 'messageCreate',

  async execute(message, client) {
    if (message.author.bot || !message.guild) return;

    const prefix = process.env.DEFAULT_PREFIX ?? 'm.';

    if (!message.content.startsWith(prefix)) return;

    const [commandName, ...args] = message.content
      .slice(prefix.length)
      .trim()
      .split(/\s+/);

    if (!commandName) return;

    const command = client.commands.get(commandName.toLowerCase());

    console.log(`Lệnh đến từ ${message.author.username}`);

    if (!command) return;

    try {
      await command.execute(message, args, client);
    } catch (error) {
      console.error(`Lỗi khi thực thi lệnh "${commandName}":`, error);
      if (message.channel?.send) {
        await message.channel.send('Có lỗi xảy ra khi thực thi lệnh này!');
      }
    }
  },
};
