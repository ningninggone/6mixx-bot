import { AuditLogEvent } from 'discord.js';
import { sendModerationLog } from '../commands/log/utils/sendModerationLog.js';

export default {
  name: 'guildMemberRemove',

  async execute(member) {
    try {
      const guild = member.guild;
      if (!guild) return;

      // Determine if this was a kick (vs voluntary leave)
      try {
        const logs = await guild.fetchAuditLogs({
          type: AuditLogEvent.MemberKick,
          limit: 3,
        });
        const entry = logs.entries.find((e) => e?.target?.id === member.id);
        if (!entry) return; // looks like a normal leave

        const moderatorId = entry.executor?.id || null;
        const moderatorTag = entry.executor?.tag || null;
        const reason = entry.reason || '';

        await sendModerationLog(guild, 'KICK', {
          targetId: member.id,
          targetTag: member.user?.tag,
          moderatorId,
          moderatorTag,
          reason,
        });
      } catch {
        // ignore audit failures
      }
    } catch (error) {
      console.error('❌ Lỗi guildMemberRemove event:', error);
    }
  },
};
