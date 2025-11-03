import { AuditLogEvent } from 'discord.js';
import { sendModerationLog } from '../commands/log/utils/sendModerationLog.js';
import {
  updateMemberStatChannel,
  updateAllRoleStatChannels,
} from '../commands/stat/utils/updateStatChannels.js';
import { getStatConfig } from '../commands/stat/utils/getStatConfig.js';

function formatDuration(ms) {
  if (!ms || ms <= 0) return '';
  const totalSeconds = Math.floor(ms / 1000);
  const d = Math.floor(totalSeconds / 86400);
  const h = Math.floor((totalSeconds % 86400) / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const parts = [];
  if (d) parts.push(`${d} ngày`);
  if (h) parts.push(`${h} giờ`);
  if (m) parts.push(`${m} phút`);
  if (parts.length === 0) parts.push(`${totalSeconds % 60} giây`);
  return parts.join(' ');
}

export default {
  name: 'guildMemberUpdate',
  once: false,

  async execute(oldMember, newMember, client) {
    // 1) Moderation timeout/untimeout logging
    try {
      const guild = newMember.guild;
      if (guild) {
        const oldTs = oldMember?.communicationDisabledUntilTimestamp || 0;
        const newTs = newMember?.communicationDisabledUntilTimestamp || 0;

        if (oldTs !== newTs) {
          const targetUser = newMember.user;
          let moderatorId = null;
          let moderatorMention = null;
          let reason = '';

          try {
            const logs = await guild.fetchAuditLogs({
              type: AuditLogEvent.MemberUpdate,
              limit: 5,
            });
            const entry = logs.entries.find(
              (e) => e?.target?.id === targetUser.id
            );
            if (entry) {
              moderatorId = entry.executor?.id || null;
              moderatorMention = entry.executor
                ? `<@${entry.executor.id}>`
                : null;
              reason = entry.reason || '';
            }
          } catch {
            // ignore audit fetch errors
          }

          if (newTs > Date.now() && oldTs <= Date.now()) {
            const durationMs = newTs - Date.now();
            await sendModerationLog(guild, 'TIMEOUT', {
              targetId: targetUser.id,
              targetMention: `<@${targetUser.id}>`,
              moderatorId,
              moderatorMention,
              reason,
              duration: formatDuration(durationMs),
            });
          } else if (
            oldTs > Date.now() &&
            (newTs <= Date.now() || newTs === 0)
          ) {
            await sendModerationLog(guild, 'UNTIMEOUT', {
              targetId: targetUser.id,
              targetMention: `<@${targetUser.id}>`,
              moderatorId,
              moderatorMention,
              reason,
            });
          }
        }
      }
    } catch (error) {
      console.error('❌ Lỗi guildMemberUpdate (moderation):', error);
    }

    // 2) Stats updates (existing behavior)
    try {
      const guildId = newMember.guild.id;

      const boostChanged =
        oldMember.premiumSince !== newMember.premiumSince &&
        newMember.premiumSince !== null;

      const oldRoleIds = Array.from(oldMember.roles.cache.keys());
      const newRoleIds = Array.from(newMember.roles.cache.keys());
      const rolesChanged =
        oldRoleIds.length !== newRoleIds.length ||
        oldRoleIds.some((id) => !newRoleIds.includes(id)) ||
        newRoleIds.some((id) => !oldRoleIds.includes(id));

      const config = await getStatConfig(guildId);
      const trackedRoleIds =
        config?.roleStats?.map((rs) => rs.roleId).filter(Boolean) || [];

      if (boostChanged || rolesChanged) {
        await updateMemberStatChannel(guildId, client).catch((error) =>
          console.error('❌ Lỗi update member stat khi member update:', error)
        );
      }

      if (rolesChanged && trackedRoleIds.length > 0) {
        const trackedRoleAffected =
          oldRoleIds.some((id) => trackedRoleIds.includes(id)) !==
            newRoleIds.some((id) => trackedRoleIds.includes(id)) ||
          trackedRoleIds.some(
            (id) => oldRoleIds.includes(id) !== newRoleIds.includes(id)
          );

        if (trackedRoleAffected) {
          await updateAllRoleStatChannels(guildId, client).catch((error) =>
            console.error('❌ Lỗi update role stats khi role thay đổi:', error)
          );
        }
      } else if (boostChanged && trackedRoleIds.length > 0) {
        await updateAllRoleStatChannels(guildId, client).catch((error) =>
          console.error('❌ Lỗi update role stats khi boost thay đổi:', error)
        );
      }
    } catch (error) {
      console.error('❌ Lỗi guildMemberUpdate (stats):', error);
    }
  },
};
