import {
  updateMemberStatChannel,
  updateAllRoleStatChannels,
} from '../commands/stat/utils/updateStatChannels.js';

export default {
  name: 'guildMemberAdd',
  once: false,

  async execute(member, client) {
    try {
      const guildId = member.guild.id;

      // Update member stat channel
      await updateMemberStatChannel(guildId, client).catch((error) =>
        console.error('❌ Lỗi update member stat khi member join:', error)
      );

      // Update tất cả role stat channels
      await updateAllRoleStatChannels(guildId, client).catch((error) =>
        console.error('❌ Lỗi update role stats khi member join:', error)
      );
    } catch (error) {
      console.error('❌ Lỗi guildMemberAdd event:', error);
    }
  },
};
