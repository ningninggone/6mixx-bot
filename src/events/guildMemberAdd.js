import { getCachedGuild } from '../utils/cacheManager.js';
import { GREET_MESSAGES } from '../messages/greet.js';
import {
  updateMemberStatChannel,
  updateAllRoleStatChannels,
} from '../commands/stat/utils/updateStatChannels.js';

export default {
  name: 'guildMemberAdd',
  once: false,

  async execute(member, client) {
    // 1) Greet message
    try {
      const guild = member.guild;
      if (guild) {
        // Bỏ qua nếu là bot join
        if (member.user?.bot) return;
        const data = await getCachedGuild(guild.id);
        const channelId = data?.greetConfig?.helloChannelId || null;
        if (channelId) {
          const channel = guild.channels.cache.get(channelId);
          if (channel) {
            const tpl = data?.greetConfig?.helloMessage;
            const content =
              tpl && tpl.length > 0
                ? tpl.replace(/<tag>/gi, `<@${member.id}>`)
                : GREET_MESSAGES.TEMPLATES.HELLO(member.id);
            await channel.send({ content }).catch(() => {});
          }
        }
      }
    } catch (error) {
      console.error('❌ Lỗi guildMemberAdd (greet):', error);
    }

    // 2) Stats updates
    try {
      const guildId = member.guild.id;
      await updateMemberStatChannel(guildId, client).catch((error) =>
        console.error('❌ Lỗi update member stat khi member join:', error)
      );
      await updateAllRoleStatChannels(guildId, client).catch((error) =>
        console.error('❌ Lỗi update role stats khi member join:', error)
      );
    } catch (error) {
      console.error('❌ Lỗi guildMemberAdd (stats):', error);
    }
  },
};
