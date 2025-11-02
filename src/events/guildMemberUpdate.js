import {
  updateMemberStatChannel,
  updateAllRoleStatChannels,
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

      // Get stat config để check tracked roles
      const config = await getStatConfig(guildId);
      const trackedRoleIds =
        config?.roleStats?.map((rs) => rs.roleId).filter(Boolean) || [];

      // Update member stat nếu boost changed hoặc roles changed
      if (boostChanged || rolesChanged) {
        await updateMemberStatChannel(guildId, client).catch((error) =>
          console.error('❌ Lỗi update member stat khi member update:', error)
        );
      }

      // Update role stats nếu:
      // 1. Roles changed VÀ có tracked role bị ảnh hưởng
      // 2. Hoặc boost changed (vì boost có thể affect role stats)
      if (rolesChanged && trackedRoleIds.length > 0) {
        // Kiểm tra xem có tracked role nào bị thay đổi không
        const trackedRoleAffected =
          oldRoleIds.some((id) => trackedRoleIds.includes(id)) !==
            newRoleIds.some((id) => trackedRoleIds.includes(id)) ||
          trackedRoleIds.some(
            (id) => oldRoleIds.includes(id) !== newRoleIds.includes(id)
          );

        if (trackedRoleAffected) {
          await updateAllRoleStatChannels(guildId, client).catch((error) =>
            console.error(
              '❌ Lỗi update role stats khi role thay đổi:',
              error
            )
          );
        }
      } else if (boostChanged && trackedRoleIds.length > 0) {
        // Boost changed và có tracked roles, update để đảm bảo accuracy
        await updateAllRoleStatChannels(guildId, client).catch((error) =>
          console.error('❌ Lỗi update role stats khi boost thay đổi:', error)
        );
      }
    } catch (error) {
      console.error('❌ Lỗi guildMemberUpdate event:', error);
    }
  },
};
