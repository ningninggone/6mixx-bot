import { getTempConfig } from '../commands/tempvoice/utils/helpers.js';
import { TempVoice } from '../database/models/TempVoice.js';
import { createTempVoiceChannel } from '../commands/tempvoice/utils/channelFactory.js';
import { TEMPVOICE_CONFIG } from '../config/tempvoice.js';
import {
  applyLockState,
  applyUnlockState,
} from '../commands/tempvoice/utils/permissions.js';

// Lock để prevent concurrent channel creation cho cùng user
const creationLocks = new Map();

export default {
  name: 'voiceStateUpdate',

  async execute(oldState, newState) {
    try {
      const guild = newState?.guild || oldState?.guild;
      if (!guild) return;
      const member = newState.member || oldState.member;
      if (!member || member.user.bot) return;

      const { lobbyChannelId, categoryId } = await getTempConfig(guild.id);
      if (!lobbyChannelId || !categoryId) return;

      const joinedChannelId = newState.channelId;
      const leftChannelId = oldState.channelId;

      // 1) Join lobby → create or restore room
      if (joinedChannelId && joinedChannelId === lobbyChannelId) {
        // Check if user is already in creation process
        const lockKey = `${guild.id}-${member.id}`;
        if (creationLocks.has(lockKey)) {
          console.log(`⚠️ Skipping duplicate creation for user ${member.id} in guild ${guild.id}`);
          return;
        }

        // Set lock to prevent concurrent creations
        creationLocks.set(lockKey, true);

        try {
          let tv = await TempVoice.findOne({
            guildId: guild.id,
            ownerId: member.id,
          });

          if (tv) {
            const existingChannel = tv.channelId
              ? guild.channels.cache.get(tv.channelId)
              : null;
            if (existingChannel) {
              if (newState.channelId === lobbyChannelId) {
                await member.voice.setChannel(existingChannel).catch(() => {});
              }
              return;
            }

            const name = tv.name || member.displayName || member.user.username;
            const channel = await createTempVoiceChannel(
              guild,
              name,
              categoryId,
              member.id,
              tv.userLimit ?? null
            );
            if (!channel) return;

            if (tv.isLocked) {
              await applyLockState(
                channel,
                tv.ownerId,
                tv.trustedUserIds,
                tv.trustedRoleIds
              );
            } else {
              await applyUnlockState(channel);
            }

            tv.channelId = channel.id;
            await tv.save();

            if (newState.channelId === lobbyChannelId) {
              await member.voice.setChannel(channel).catch(() => {});
            }
            return;
          }

          const defaultName = member.displayName || member.user.username;
          const channel = await createTempVoiceChannel(
            guild,
            defaultName,
            categoryId,
            member.id
          );
          if (!channel) return;

          tv = await TempVoice.create({
            guildId: guild.id,
            channelId: channel.id,
            ownerId: member.id,
            name: channel.name,
            userLimit: null,
            isLocked: false,
            trustedUserIds: [],
            trustedRoleIds: [],
          });

          if (newState.channelId === lobbyChannelId) {
            await member.voice.setChannel(channel).catch(() => {});
          }
        } finally {
          // Always remove lock after processing
          creationLocks.delete(lockKey);
        }
      }

      // 2) When a temp room becomes empty → delete it
      // Check for left/moved from any channel
      const checkIds = [leftChannelId, joinedChannelId].filter(Boolean);
      for (const cid of checkIds) {
        const tv = await TempVoice.findOne({
          guildId: guild.id,
          channelId: cid,
        });
        if (!tv) continue;
        const ch = guild.channels.cache.get(cid);
        if (!ch || ch.members.size === 0) {
          setTimeout(async () => {
            try {
              const fresh = guild.channels.cache.get(cid);
              if (fresh && fresh.members.size > 0) return;
              if (fresh) await fresh.delete().catch(() => {});
              await TempVoice.updateOne(
                { _id: tv._id },
                { $set: { channelId: null } }
              );
            } catch {
              // Do nothing
            }
          }, TEMPVOICE_CONFIG.DELETE_GRACE_MS);
        }
      }
    } catch (error) {
      console.error('❌ Lỗi voiceStateUpdate (tempvoice):', error);
    }
  },
};
