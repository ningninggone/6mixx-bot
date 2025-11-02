import {
  updateMemberStatChannel,
  updateRoleStatChannel,
} from '../commands/stat/utils/updateStatChannels.js';
import { getStatConfig } from '../commands/stat/utils/getStatConfig.js';

export default {
  name: 'guildMemberUpdate',
  once: false,

  async execute(oldMember, newMember, client) {
    try {
      const guildId = newMember.guild.id;

      // Check if boost changed
      const boostChanged =
        oldMember.premiumSince !== newMember.premiumSince &&
        newMember.premiumSince !== null;

      // Check if roles changed
      const oldRoleIds = Array.from(oldMember.roles.cache.keys());
      const newRoleIds = Array.from(newMember.roles.cache.keys());
      const rolesChanged =
        oldRoleIds.length !== newRoleIds.length ||
        oldRoleIds.some((id) => !newRoleIds.includes(id)) ||
        newRoleIds.some((id) => !oldRoleIds.includes(id));

      // Get stat config để check tracked role
      const config = await getStatConfig(guildId);
      const trackedRoleId = config?.roleStatRoleId;

      // Update member stat nếu boost changed hoặc roles changed
      if (boostChanged || rolesChanged) {
        await updateMemberStatChannel(guildId, client).catch((error) =>
          console.error('❌ Lỗi update member stat khi member update:', error)
        );
      }

      // Update role stat nếu:
      // 1. Roles changed VÀ tracked role được thêm/xóa
      // 2. Hoặc boost changed (vì boost có thể affect role stats)
      if (rolesChanged && trackedRoleId) {
        const hadTrackedRole = oldRoleIds.includes(trackedRoleId);
        const hasTrackedRole = newRoleIds.includes(trackedRoleId);

        // Nếu role được thêm hoặc xóa
        if (hadTrackedRole !== hasTrackedRole) {
          await updateRoleStatChannel(guildId, client).catch((error) =>
            console.error('❌ Lỗi update role stat khi role thay đổi:', error)
          );
        }
      } else if (boostChanged && trackedRoleId) {
        // Boost changed và có tracked role, update để đảm bảo accuracy
        await updateRoleStatChannel(guildId, client).catch((error) =>
          console.error('❌ Lỗi update role stat khi boost thay đổi:', error)
        );
      }
    } catch (error) {
      console.error('❌ Lỗi guildMemberUpdate event:', error);
    }
  },
};
