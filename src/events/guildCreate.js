import { Guild as GuildModel } from '../database/models/Guild.js';
import { logger } from '../utils/logger.js';

export default {
  name: 'guildCreate',
  once: false,

  async execute(guild) {
    try {
      // Kiểm tra xem đã có bản ghi cho guild này chưa
      const existing = await GuildModel.findOne({ guildId: guild.id });

      if (existing) {
        logger.info(`Đã có bản ghi cho guild ${guild.name} (${guild.id})`, {
          module: 'GuildCreate',
          function: 'execute',
          guild: guild.id
        });
        return;
      }

      // Tạo bản ghi mới cho guild
      const newGuild = new GuildModel({
        guildId: guild.id,
        wordChainConfig: {
          playChannelId: null,
          setupRoles: []
        }
      });

      await newGuild.save();

      logger.info(`Đã tạo bản ghi mới cho guild ${guild.name} (${guild.id})`, {
        module: 'GuildCreate',
        function: 'execute',
        guild: guild.id
      });
    } catch (error) {
      logger.error(`Lỗi khi tạo bản ghi cho guild ${guild.id}`, error, {
        module: 'GuildCreate',
        function: 'execute',
        guild: guild.id
      });
    }
  }
};
