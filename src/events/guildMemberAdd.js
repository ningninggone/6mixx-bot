import { greetService } from '../commands/greet/index.js';
import { statService } from '../commands/stat/index.js';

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
      console.error('❌ Lỗi guildMemberAdd (greet):', error);
    }

    // 2) Stats updates
    try {
      const guildId = member.guild.id;
      await statService
        .updateAllStatChannels(client, guildId)
        .catch(error => console.error('❌ Lỗi update stat channels khi member join:', error));
    } catch (error) {
      console.error('❌ Lỗi guildMemberAdd (stats):', error);
    }
  }
};
