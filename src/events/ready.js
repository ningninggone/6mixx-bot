import { ActivityType } from 'discord.js';
import { BOT_ACTIVITY } from '../config/bot.js';
import { logger } from '../utils/logger.js';
import { cacheRepository } from '../commands/games/blackjack/index.js';

export default {
  name: 'clientReady',

  execute(client) {
    // Log bot info khi ready
    logger.info(`Bot sẵn sàng | ${client.user.tag} | ${client.guilds.cache.size} servers`, {
      module: 'ReadyEvent',
      function: 'execute',
      guild: `${client.guilds.cache.size} servers`
    });

    // Set bot presence/activity
    // Map string to ActivityType enum
    const activityTypeMap = {
      Playing: ActivityType.Playing,
      Listening: ActivityType.Listening,
      Watching: ActivityType.Watching,
      Competing: ActivityType.Competing,
      Streaming: ActivityType.Streaming
    };
    const activityType = activityTypeMap[BOT_ACTIVITY.TYPE] || ActivityType.Listening;

    client.user.setPresence({
      activities: [
        {
          name: BOT_ACTIVITY.NAME,
          type: activityType
        }
      ],
      status: 'online'
    });

    // Periodic cleanup for Blackjack stale locks
    setInterval(
      () => {
        try {
          const cleanedCount = cacheRepository.cleanupStaleLocks();
          if (cleanedCount > 0) {
            logger.info(`Đã cleanup ${cleanedCount} stale locks từ Blackjack games`, {
              module: 'ReadyEvent',
              function: 'cleanupStaleLocks'
            });
          }
        } catch (error) {
          logger.error('Lỗi khi cleanup stale locks', error, {
            module: 'ReadyEvent',
            function: 'cleanupStaleLocks'
          });
        }
      },
      5 * 60 * 1000
    ); // Run every 5 minutes
  }
};
