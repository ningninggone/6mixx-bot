import { messageHandler } from '../commands/wordchain/handlers/index.js';
import { onlyMediaHandler } from '../commands/onlymedia/index.js';
import { pinHandler } from '../commands/pin/handlers/index.js';
import { coinService } from '../feature/coin/core/index.js';
import { logger } from '../utils/logger.js';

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
        logger.error('Lỗi khi xử lý onlyMedia', error, {
          module: 'MessageCreate',
          function: 'execute',
          user: message.author?.id,
          guild: message.guild?.id,
          channel: message.channel?.id
        });
      }
    }

    // Auto Pin: lên lịch refresh nếu không phải command
    if (!message.content.startsWith(prefix)) {
      try {
        await pinHandler.handleMessageCreate(message);
      } catch (error) {
        logger.error('Lỗi auto pin', error, {
          module: 'MessageCreate',
          function: 'execute',
          user: message.author?.id,
          guild: message.guild?.id,
          channel: message.channel?.id
        });
      }

      // Award coin cho user nếu đủ điều kiện (không phải command)
      try {
        if (coinService.canAwardCoinForMessage(message)) {
          const result = await coinService.awardCoinForMessage(
            message.author.id,
            message.channel.id
          );

          if (result.success) {
            // Log với thông tin kênh
            let channelInfo = '';
            if (result.channelType === 'premium') {
              channelInfo = ' từ kênh premium';
            } else if (result.channelType === 'special') {
              channelInfo = ' từ kênh đặc biệt';
            }

            logger.info(`${message.author.username} nhận ${result.awarded} coin${channelInfo}`, {
              module: 'MessageCreate',
              function: 'execute',
              user: message.author.id,
              guild: message.guild?.id,
              channel: message.channel?.id
            });
          }
        }
      } catch (error) {
        logger.error('Lỗi khi award coin', error, {
          module: 'MessageCreate',
          function: 'execute',
          user: message.author?.id,
          guild: message.guild?.id,
          channel: message.channel?.id
        });
      }

      // Xử lý word chain game (nếu không phải command)
      try {
        await messageHandler.handleMessage(message);
      } catch (error) {
        logger.error('Lỗi khi xử lý word chain message', error, {
          module: 'MessageCreate',
          function: 'execute',
          user: message.author?.id,
          guild: message.guild?.id,
          channel: message.channel?.id
        });
      }
      return;
    }

    // Parse command name và arguments
    const [commandName, ...args] = message.content.slice(prefix.length).trim().split(/\s+/);

    if (!commandName) return;

    // Tìm command trong client.commands
    const command = client.commands.get(commandName.toLowerCase());

    // Log command execution
    const argsInfo = args.length > 0 ? ` với args: ${JSON.stringify(args)}` : '';
    logger.info(`Lệnh ${commandName} được gọi bởi ${message.author.username}${argsInfo}`, {
      module: 'MessageCreate',
      function: 'execute',
      command: commandName,
      user: message.author.id,
      guild: message.guild?.id,
      channel: message.channel?.id,
      args: args
    });

    if (!command) return;

    // Execute command với error handling
    try {
      await command.execute(message, args, client);
    } catch (error) {
      logger.error(`Lỗi khi thực thi lệnh "${commandName}"`, error, {
        module: 'MessageCreate',
        function: 'execute',
        command: commandName,
        user: message.author?.id,
        guild: message.guild?.id,
        channel: message.channel?.id
      });
      if (message.channel?.send) {
        await message.channel.send('❌ Có lỗi xảy ra khi thực thi lệnh. Vui lòng thử lại sau.');
      }
    }
  }
};
