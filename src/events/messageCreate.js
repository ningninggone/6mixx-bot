import { handleWordChainMessage } from '../commands/wordchain/utils/handleWordChainMessage.js';
import { getOnlyMediaConfig } from '../commands/onlymedia/utils/getOnlyMediaConfig.js';
import { hasMediaAttachments } from '../commands/onlymedia/utils/onlyMediaHelpers.js';
import { createWarningEmbed } from '../utils/createEmbed.js';
import { MESSAGES } from '../messages/onlymedia.js';
import { VALIDATION } from '../config/onlymedia.js';
import { scheduleRefresh } from '../commands/pin/utils/pinRuntime.js';
import { addCoins, logTransaction } from '../commands/coin/utils/coinService.js';
import {
  canAwardCoinForMessage,
  isSpecialChannel,
  isPremiumChannel
} from '../commands/coin/utils/getCoinConfig.js';
import { COIN_CONFIG } from '../config/coin.js';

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
      try {
        const coinConfig = await import('../commands/coin/utils/getCoinConfig.js').then(m =>
          m.getCoinConfig(message.guild.id)
        );
        if (canAwardCoinForMessage(message, coinConfig)) {
          // Check cooldown per-user (từ awardCoin logic)
          const { canAwardCoin } = await import('../commands/coin/utils/cooldownManager.js');
          const canAward = await canAwardCoin(message.author.id);

          if (canAward) {
            // Update cooldown
            const { updateCooldown } = await import('../commands/coin/utils/cooldownManager.js');
            await updateCooldown(message.author.id);

            // Xác định số coin dựa trên kênh
            let coinAmount;
            if (isPremiumChannel(message.channel.id)) {
              // Premium channel: random 800-1000 coin
              coinAmount =
                Math.floor(
                  Math.random() *
                    (COIN_CONFIG.PREMIUM_CHANNEL_MAX - COIN_CONFIG.PREMIUM_CHANNEL_MIN + 1)
                ) + COIN_CONFIG.PREMIUM_CHANNEL_MIN;
            } else if (isSpecialChannel(message.channel.id, coinConfig)) {
              coinAmount = COIN_CONFIG.SPECIAL_CHANNEL_BONUS; // 1000 coin cố định
            } else {
              // Normal channel: random 200-500 coin
              coinAmount =
                Math.floor(
                  Math.random() * (COIN_CONFIG.COIN_AMOUNT_MAX - COIN_CONFIG.COIN_AMOUNT_MIN + 1)
                ) + COIN_CONFIG.COIN_AMOUNT_MIN;
            }

            // Award coin
            await addCoins(message.author.id, coinAmount);

            // Log transaction cho premium/special channel bonus
            if (isPremiumChannel(message.channel.id)) {
              await logTransaction({
                toUserId: message.author.id,
                amount: coinAmount,
                type: 'premium_channel_bonus',
                description: `Premium channel bonus trong <#${message.channel.id}>`,
                channelId: message.channel.id,
                messageId: message.id
              });
            } else if (isSpecialChannel(message.channel.id, coinConfig)) {
              await logTransaction({
                toUserId: message.author.id,
                amount: coinAmount,
                type: 'special_channel_bonus',
                description: `Special channel bonus trong <#${message.channel.id}>`,
                channelId: message.channel.id,
                messageId: message.id
              });
            }

            // Log với thông tin kênh
            let channelInfo = '';
            if (isPremiumChannel(message.channel.id)) {
              channelInfo = ' từ kênh premium';
            } else if (isSpecialChannel(message.channel.id, coinConfig)) {
              channelInfo = ' từ kênh đặc biệt';
            }

            console.log(`🎉 ${message.author.username} nhận ${coinAmount} coin${channelInfo}`);

            // Gửi thông báo vào kênh notification
            try {
              const notificationChannel = message.guild.channels.cache.get(
                COIN_CONFIG.COIN_NOTIFICATION_CHANNEL_ID
              );
              if (notificationChannel && notificationChannel.isTextBased()) {
                await notificationChannel.send(
                  `🎉 **${message.author.username}** nhận **${coinAmount}** ${COIN_CONFIG.EMOJI_VNMIXX_COIN}${channelInfo}!`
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
