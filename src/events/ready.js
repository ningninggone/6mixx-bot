import { ActivityType } from 'discord.js';

export default {
  name: 'clientReady',

  execute(client) {
    console.log('✅ Bot đã sẵn sàng!');
    console.log(`📱 Đăng nhập với tên: ${client.user.tag}`);
    console.log(`🏠 Đang hoạt động trong ${client.guilds.cache.size} servers`);

    // Set bot status
    client.user.setPresence({
      activities: [
        { name: 'NMIXX - BLUE VALENTINE', type: ActivityType.Listening },
      ],
      status: 'online',
    });
  },
};
