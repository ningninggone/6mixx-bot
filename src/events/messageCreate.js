import { messageHandler } from '../commands/wordchain/handlers/index.js';
import { onlyMediaHandler } from '../commands/onlymedia/index.js';
import { pinHandler } from '../commands/pin/handlers/index.js';
import { coinService, guildRepository as coinGuildRepo } from '../commands/coin/index.js';
import { COIN_CONFIG } from '../commands/coin/utils/config.js';

export default {
  name: 'messageCreate',

  async execute(message, client) {
    // Bỏ qua bot messages và DMs
    if (message.author.bot || !message.guild) return;

    // Lấy prefix từ environment variables
    const prefix = process.env.DEFAULT_PREFIX ?? '.';

    // Kiểm tra onlyMedia channels TRƯỚC xử lý commands
    // Chỉ xử lý nếu không phải command
    if (!message.content.startsWith(prefix)) {
      try {
        await onlyMediaHandler.handleMessage(message);
        // If message was deleted by handler, return early
        if (message.deletedTimestamp) return;
      } catch (error) {
        console.error('❌ Lỗi khi xử lý onlyMedia:', error);
      }
    }

    // Auto Pin: lên lịch refresh nếu không phải command
    if (!message.content.startsWith(prefix)) {
      try {
        await pinHandler.handleMessageCreate(message);
      } catch (error) {
        console.error('❌ Lỗi auto pin:', error);
      }

      // Award coin cho user nếu đủ điều kiện (không phải command)
      try {
        const coinConfig = await coinGuildRepo.getCoinConfig(message.guild.id);

        if (coinService.canAwardCoinForMessage(message, coinConfig)) {
          const result = await coinService.awardCoinForMessage(
            message.author.id,
            message.channel.id,
            coinConfig
          );

          if (result.success) {
            // Log với thông tin kênh
            let channelInfo = '';
            if (result.channelType === 'premium') {
              channelInfo = ' từ kênh premium';
            } else if (result.channelType === 'special') {
              channelInfo = ' từ kênh đặc biệt';
            }

            console.log(`🎉 ${message.author.username} nhận ${result.awarded} coin${channelInfo}`);

            // Gửi thông báo vào kênh notification
            try {
              const notificationChannel = message.guild.channels.cache.get(
                COIN_CONFIG.COIN_NOTIFICATION_CHANNEL_ID
              );
              if (notificationChannel && notificationChannel.isTextBased()) {
                await notificationChannel.send(
                  `🎉 **${message.author.username}** nhận **${result.awarded}** ${COIN_CONFIG.EMOJI_MIXX_COIN}${channelInfo}!`
                );
              }
            } catch (error) {
              console.error('❌ Lỗi khi gửi thông báo coin:', error);
            }
          }
        }
      } catch (error) {
        console.error('❌ Lỗi khi award coin:', error);
      }

      // Xử lý word chain game (nếu không phải command)
      try {
        await messageHandler.handleMessage(message);
      } catch (error) {
        console.error('Lỗi khi xử lý word chain message:', error);
      }
      return;
    }

    // Parse command name và arguments
    const [commandName, ...args] = message.content.slice(prefix.length).trim().split(/\s+/);

    if (!commandName) return;

    // Tìm command trong client.commands
    const command = client.commands.get(commandName.toLowerCase());

    // Log command execution
    console.log(`Lệnh ${commandName} được gọi bởi ${message.author.username}`);

    if (!command) return;

    // Execute command với error handling
    try {
      await command.execute(message, args, client);
    } catch (error) {
      console.error(`Lỗi khi thực thi lệnh "${commandName}":`, error);
      if (message.channel?.send) {
        const { EVENT_MESSAGES } = await import('../messages/events.js');
        await message.channel.send(EVENT_MESSAGES.MESSAGE_CREATE.COMMAND_EXECUTION_ERROR);
      }
    }
  }
};
