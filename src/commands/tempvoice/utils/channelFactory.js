import { ChannelType, PermissionFlagsBits } from 'discord.js';

/**
 * Tạo kênh thoại tạm trong category với tên và limit mặc định
 */
export async function createTempVoiceChannel(guild, name, categoryId, ownerId, userLimit = null) {
  const channel = await guild.channels.create({
    name,
    type: ChannelType.GuildVoice,
    parent: categoryId || null,
    userLimit: typeof userLimit === 'number' ? userLimit : 0,
    permissionOverwrites: [
      // Owner luôn có toàn quyền quản lý kênh của mình
      { id: ownerId, allow: [PermissionFlagsBits.Connect, PermissionFlagsBits.ManageChannels] },
    ],
  });
  return channel;
}
