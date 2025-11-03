import { AuditLogEvent } from 'discord.js';
import { sendModerationLog } from '../commands/log/utils/sendModerationLog.js';

export default {
  name: 'guildBanAdd',

  async execute(ban) {
    try {
      const guild = ban.guild;
      const user = ban.user;
      if (!guild || !user) return;

      let moderatorId = null;
      let moderatorMention = null;
      let reason = ban.reason || '';

      try {
        const logs = await guild.fetchAuditLogs({ type: AuditLogEvent.MemberBanAdd, limit: 3 });
        const entry = logs.entries.find((e) => e?.target?.id === user.id);
        if (entry) {
          moderatorId = entry.executor?.id || null;
          moderatorMention = entry.executor ? `<@${entry.executor.id}>` : null;
          reason = reason || entry.reason || '';
        }
      } catch {
        // ignore audit failures
      }

      await sendModerationLog(guild, 'BAN', {
        targetId: user.id,
        targetMention: `<@${user.id}>`,
        moderatorId,
        moderatorMention,
        reason,
      });
    } catch (error) {
      console.error('❌ Lỗi guildBanAdd event:', error);
    }
  },
};


