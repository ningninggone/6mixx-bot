import { Guild as GuildModel } from '../database/models/Guild.js';

export default {
  name: 'guildCreate',
  once: false,

  async execute(guild) {
    try {
      // Kiểm tra xem đã có bản ghi cho guild này chưa
      const existing = await GuildModel.findOne({ guildId: guild.id });

      if (existing) {
        console.log(
          `[guildCreate] Đã có bản ghi cho guild ${guild.name} (${guild.id})`
        );
        return;
      }

      // Tạo bản ghi mới cho guild
      const newGuild = new GuildModel({
        guildId: guild.id,
        wordChainConfig: {
          playChannelId: null,
          setupRoles: [],
        },
      });

      await newGuild.save();

      console.log(
        `[guildCreate] Đã tạo bản ghi mới cho guild ${guild.name} (${guild.id})`
      );
    } catch (error) {
      console.error(
        `[guildCreate] Lỗi khi tạo bản ghi cho guild ${guild.id}:`,
        error
      );
    }
  },
};
