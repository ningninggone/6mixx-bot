import { greetService } from '../commands/greet/index.js';
import { statService } from '../commands/stat/index.js';
import { logger } from '../utils/logger.js';

export default {
  name: 'guildMemberAdd',
  once: false,

  async execute(member, client) {
    // 1) Greet message
    try {
      // Bỏ qua nếu là bot join
      if (!member.user?.bot) {
        await greetService.sendHelloGreeting(member);
      }
    } catch (error) {
      logger.error('Lỗi guildMemberAdd (greet)', error, {
        module: 'GuildMemberAdd',
        function: 'execute',
        user: member.user?.id,
        guild: member.guild?.id
      });
    }

    // 2) Stats updates
    try {
      const guildId = member.guild.id;
      await statService
        .updateAllStatChannels(client, guildId)
        .catch(error =>
          logger.error('Lỗi update stat channels khi member join', error, {
            module: 'GuildMemberAdd',
            function: 'execute',
            guild: guildId
          })
        );
    } catch (error) {
      logger.error('Lỗi guildMemberAdd (stats)', error, {
        module: 'GuildMemberAdd',
        function: 'execute',
        user: member.user?.id,
        guild: member.guild?.id
      });
    }
  }
};
