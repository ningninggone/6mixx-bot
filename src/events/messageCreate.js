import { handleWordChainMessage } from '../commands/wordchain/utils/handleWordChainMessage.js';
import { getOnlyMediaConfig } from '../commands/onlymedia/utils/getOnlyMediaConfig.js';
import { hasMediaAttachments } from '../commands/onlymedia/utils/onlyMediaHelpers.js';
import { createWarningEmbed } from '../utils/createEmbed.js';
import { MESSAGES } from '../messages/onlymedia.js';
import { VALIDATION } from '../config/onlymedia.js';
import { scheduleRefresh } from '../commands/pin/utils/pinRuntime.js';
import { awardCoin } from '../commands/coin/utils/coinService.js';
import { canAwardCoinForMessage } from '../commands/coin/utils/getCoinConfig.js';

export default {
  name: 'messageCreate',

  async execute(message, client) {
    // Bỏ qua bot messages và DMs
    if (message.author.bot || !message.guild) return;

    // Lấy prefix từ environment variables
    const prefix = process.env.DEFAULT_PREFIX ?? '.';

    // Kiểm tra onlyMedia channels TRƯỚC xử lý commands
    try {
      const onlyMediaConfig = await getOnlyMediaConfig(message.guild.id);

      if (onlyMediaConfig?.channelIds?.includes(message.channel.id)) {
        // Nếu là command thì cho phép
        if (!message.content.startsWith(prefix)) {
          // Kiểm tra tin nhắn có media không
          if (!hasMediaAttachments(message)) {
            // Xóa message
            await message.delete().catch(() => {});

            // Gửi warning tạm thời
            const warningEmbed = createWarningEmbed(MESSAGES.WARNINGS.MISSING_MEDIA);
            const warningMsg = await message.channel
              .send({
                content: `<@${message.author.id}>`,
                embeds: [warningEmbed]
              })
              .catch(() => null);

            // Tự xóa sau 5 giây
            if (warningMsg) {
              setTimeout(
                () => warningMsg.delete().catch(() => {}),
                VALIDATION.DELETE_WARNING_TIMEOUT
              );
            }

            return;
          }
        }
      }
    } catch (error) {
      console.error('❌ Lỗi khi xử lý onlyMedia:', error);
    }

    // Auto Pin: lên lịch refresh nếu không phải command
    if (!message.content.startsWith(prefix)) {
      try {
        scheduleRefresh(message.channel);
      } catch (error) {
        console.error('❌ Lỗi auto pin:', error);
      }

      // Award coin cho user nếu đủ điều kiện (không phải command)
      // awardCoin() sẽ tự check cooldown per-user
      try {
        const coinConfig = await import('../commands/coin/utils/getCoinConfig.js').then(m => m.getCoinConfig(message.guild.id));
        if (canAwardCoinForMessage(message, coinConfig)) {
          await awardCoin(message.author.id, message.guild.id);
        }
      } catch (error) {
        console.error('❌ Lỗi khi award coin:', error);
      }

      // Xử lý word chain game (nếu không phải command)
      try {
        await handleWordChainMessage(message);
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
