import { ActivityType } from 'discord.js';
import { BOT_ACTIVITY } from '../config/bot.js';

export default {
  name: 'clientReady',

  execute(client) {
    // Log bot info khi ready
    console.log(
      `Bot sẵn sàng | ${client.user.tag} | ${client.guilds.cache.size} servers`
    );

    // Set bot presence/activity
    // Map string to ActivityType enum
    const activityTypeMap = {
      Playing: ActivityType.Playing,
      Listening: ActivityType.Listening,
      Watching: ActivityType.Watching,
      Competing: ActivityType.Competing,
      Streaming: ActivityType.Streaming,
    };
    const activityType = activityTypeMap[BOT_ACTIVITY.TYPE] || ActivityType.Listening;

    client.user.setPresence({
      activities: [
        {
          name: BOT_ACTIVITY.NAME,
          type: activityType
        }
      ],
      status: 'online',
    });
  },
};
