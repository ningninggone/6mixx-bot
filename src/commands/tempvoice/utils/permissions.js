import { PermissionFlagsBits } from 'discord.js';

/**
 * Áp dụng trạng thái lock cho kênh thoại tạm
 * - Deny @everyone CONNECT
 * - Luôn allow owner CONNECT
 * - Allow CONNECT cho danh sách trusted (users/roles)
 */
export async function applyLockState(channel, ownerId, trustedUserIds, trustedRoleIds) {
  if (!channel?.permissionOverwrites) return;

  const overwrites = [];

  // deny everyone connect
  overwrites.push({ id: channel.guild.roles.everyone.id, deny: [PermissionFlagsBits.Connect] });

  // allow owner connect
  overwrites.push({ id: ownerId, allow: [PermissionFlagsBits.Connect] });

  // allow trusted roles
  for (const roleId of trustedRoleIds || []) {
    overwrites.push({ id: roleId, allow: [PermissionFlagsBits.Connect] });
  }

  // allow trusted users
  for (const userId of trustedUserIds || []) {
    overwrites.push({ id: userId, allow: [PermissionFlagsBits.Connect] });
  }

  await channel.permissionOverwrites.set(overwrites).catch(() => {});
}

/**
 * Bỏ lock: reset về công khai (mọi người có thể CONNECT)
 */
export async function applyUnlockState(channel) {
  if (!channel?.permissionOverwrites) return;
  // Clear all overwrites → thừa hưởng từ category/server
  await channel.permissionOverwrites.set([]).catch(() => {});
}

/**
 * Cập nhật allow CONNECT cho danh sách trusted (không thay đổi others)
 */
export async function allowTrusted(channel, ids) {
  if (!channel?.permissionOverwrites) return;
  for (const id of ids) {
    await channel.permissionOverwrites.edit(id, { Connect: true }).catch(() => {});
  }
}

/**
 * Gỡ allow CONNECT cho danh sách untrusted (không thay đổi others)
 */
export async function removeTrusted(channel, ids) {
  if (!channel?.permissionOverwrites) return;
  for (const id of ids) {
    await channel.permissionOverwrites.edit(id, { Connect: null }).catch(() => {});
  }
}
