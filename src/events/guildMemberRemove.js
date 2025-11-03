import { AuditLogEvent } from 'discord.js';
import { sendModerationLog } from '../commands/log/utils/sendModerationLog.js';
import { getCachedGuild } from '../utils/cacheManager.js';
import { GREET_MESSAGES } from '../messages/greet.js';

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
          limit: 3,
        });
        const entry = logs.entries.find((e) => e?.target?.id === member.id);
        if (!entry) {
          isKick = false;
        } else {
          isKick = true;

          const moderatorId = entry.executor?.id || null;
          const moderatorMention = entry.executor ? `<@${entry.executor.id}>` : null;
          const reason = entry.reason || '';

          await sendModerationLog(guild, 'KICK', {
            targetId: member.id,
            targetMention: `<@${member.id}>`,
            moderatorId,
            moderatorMention,
            reason,
          });
        }
      } catch {
        // ignore audit failures
      }

      // Farewell message for voluntary leave (not kick)
      if (!isKick) {
        const data = await getCachedGuild(guild.id);
        const channelId = data?.greetConfig?.goodbyeChannelId || null;
        if (!channelId) return;
        const channel = guild.channels.cache.get(channelId);
        if (!channel) return;
        const tpl = data?.greetConfig?.goodbyeMessage;
        const content =
          tpl && tpl.length > 0
            ? tpl.replace(/<tag>/gi, `<@${member.id}>`)
            : GREET_MESSAGES.TEMPLATES.GOODBYE(member.id);
        await channel.send({ content }).catch(() => {});
      }
    } catch (error) {
      console.error('❌ Lỗi guildMemberRemove event:', error);
    }
  },
};
