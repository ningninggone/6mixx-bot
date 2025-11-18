import { AuditLogEvent } from 'discord.js';
import { logService } from '../commands/log/index.js';
import { greetService } from '../commands/greet/index.js';
import { logger } from '../utils/logger.js';

export default {
  name: 'guildMemberRemove',

  async execute(member) {
    try {
      const guild = member.guild;
      if (!guild) return;
      // Bỏ qua nếu là bot rời
      if (member.user?.bot) return;

      // Determine if this was a kick (vs voluntary leave)
      let isKick = false;
      try {
        const logs = await guild.fetchAuditLogs({
          type: AuditLogEvent.MemberKick,
          limit: 3
        });
        const entry = logs.entries.find(e => e?.target?.id === member.id);
        if (!entry) {
          isKick = false;
        } else {
          isKick = true;

          const moderatorId = entry.executor?.id || null;
          const moderatorMention = entry.executor ? `<@${entry.executor.id}>` : null;
          const reason = entry.reason || '';

          await logService.sendModerationLog(guild, 'KICK', {
            targetId: member.id,
            targetMention: `<@${member.id}>`,
            moderatorId,
            moderatorMention,
            reason
          });
        }
      } catch {
        // ignore audit failures
      }

      // Farewell message for voluntary leave (not kick)
      if (!isKick) {
        await greetService.sendGoodbyeGreeting(member);
      }
    } catch (error) {
      logger.error('Lỗi guildMemberRemove event', error, {
        module: 'GuildMemberRemove',
        function: 'execute',
        user: member.user?.id
      });
    }
  }
};
