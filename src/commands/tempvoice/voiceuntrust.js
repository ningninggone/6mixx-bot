import {
  createErrorEmbed,
  createSuccessEmbed,
  createWarningEmbed,
} from '../../utils/createEmbed.js';
import { TV_MESSAGES } from '../../messages/tempvoice.js';
import { assertOwnerOrThrow } from './utils/helpers.js';
import { removeTrusted } from './utils/permissions.js';

function extractIds(message) {
  const roleIds = message.mentions.roles.map((r) => r.id);
  const userIds = message.mentions.users.map((u) => u.id);
  return {
    roleIds: Array.from(new Set(roleIds)),
    userIds: Array.from(new Set(userIds)),
  };
}

export default {
  name: 'voiceuntrust',
  description: 'Gỡ quyền tham gia của user/role đối với kênh thoại tạm của bạn',

  async execute(message) {
    try {
      const channel = message.member?.voice?.channel;
      if (!channel) {
        const embed = createErrorEmbed(TV_MESSAGES.ERRORS.NOT_IN_VOICE);
        return message.reply({ embeds: [embed] });
      }

      const tv = await assertOwnerOrThrow(
        message.guild.id,
        message.member,
        channel.id
      ).catch(() => null);
      if (!tv) {
        const embed = createErrorEmbed(TV_MESSAGES.ERRORS.NOT_OWNER);
        return message.reply({ embeds: [embed] });
      }

      const { roleIds, userIds } = extractIds(message);
      if (roleIds.length === 0 && userIds.length === 0) {
        const embed = createWarningEmbed(TV_MESSAGES.WARNINGS.MISSING_ARGS);
        return message.reply({ embeds: [embed] });
      }

      // Update DB lists
      const roleSet = new Set(tv.trustedRoleIds || []);
      const userSet = new Set(tv.trustedUserIds || []);
      for (const r of roleIds) roleSet.delete(r);
      for (const u of userIds) userSet.delete(u);
      tv.trustedRoleIds = Array.from(roleSet);
      tv.trustedUserIds = Array.from(userSet);
      await tv.save();

      // Remove allows
      await removeTrusted(channel, [...roleIds, ...userIds]);

      const list = [
        ...roleIds.map((id) => `<@&${id}>`),
        ...userIds.map((id) => `<@${id}>`),
      ];
      const success = createSuccessEmbed({
        ...TV_MESSAGES.SUCCESS.TRUST_REMOVED,
        fields: [
          {
            name: 'Đã gỡ',
            value: list.length ? list.join(', ') : '—',
            inline: false,
          },
        ],
      });
      await message.reply({ embeds: [success] });
    } catch (error) {
      console.error('❌ Lỗi lệnh voiceuntrust:', error);
      const embed = createErrorEmbed(TV_MESSAGES.ERRORS.LOAD_FAILED);
      await message.reply({ embeds: [embed] });
    }
  },
};
