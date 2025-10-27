import { ActivityType } from 'discord.js';

export default {
  name: 'clientReady',

  execute(client) {
    // Log bot info khi ready
    console.log(
      `Bot sẵn sàng | ${client.user.tag} | ${client.guilds.cache.size} servers`
    );

    // Set bot presence/activity
    client.user.setPresence({
      activities: [
        { 
          name: 'Always with NMIXX', 
          type: ActivityType.Listening 
        }
      ],
      status: 'online',
    });
  },
};
