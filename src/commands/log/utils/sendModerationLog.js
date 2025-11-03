import { createInfoEmbed } from '../../../utils/createEmbed.js';
import { getModerationLogChannelId } from './getLogConfig.js';

/**
 * Gửi log moderation (timeout, untimeout, kick, ban, unban)
 * @param {import('discord.js').Guild} guild
 * @param {'TIMEOUT'|'UNTIMEOUT'|'KICK'|'BAN'|'UNBAN'} action
 * @param {Object} payload
 * @param {string} payload.targetId
 * @param {string} payload.targetTag
 * @param {string} payload.moderatorId
 * @param {string} payload.moderatorTag
 * @param {string} [payload.reason]
 * @param {string} [payload.duration] // human readable for TIMEOUT
 */
export async function sendModerationLog(guild, action, payload) {
  try {
    const channelId = await getModerationLogChannelId(guild.id);
    if (!channelId) return;
    const logChannel = guild.channels.cache.get(channelId);
    if (!logChannel) return;

    const { targetId, moderatorId, reason, duration } = payload || {};

    const titleMap = {
      TIMEOUT: 'ĐÃ TIMEOUT',
      UNTIMEOUT: 'ĐÃ GỠ TIMEOUT',
      KICK: 'ĐÃ KICK',
      BAN: 'ĐÃ BAN',
      UNBAN: 'ĐÃ UNBAN',
    };

    const fields = [
      {
        name: 'Thành viên',
        value: targetId ? `<@${targetId}>` : 'N/A',
        inline: false,
      },
      {
        name: 'Người thực hiện',
        value: moderatorId ? `<@${moderatorId}>` : 'Không xác định',
        inline: false,
      },
    ];

    if (duration && action === 'TIMEOUT') {
      fields.push({ name: 'Thời gian', value: duration, inline: true });
    }
    if (reason && reason.trim().length > 0) {
      fields.push({ name: 'Lý do', value: reason, inline: false });
    }

    const embed = createInfoEmbed({
      title: `${titleMap[action] || 'HÀNH ĐỘNG MODERATION'}`,
      fields,
      hasTimestamp: true,
    });

    await logChannel.send({ embeds: [embed] }).catch(() => {});
  } catch (err) {
    console.error('❌ Lỗi gửi moderation log:', err);
  }
}
