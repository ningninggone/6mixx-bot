/**
 * voiceStateUpdate Event Handler
 * Handles temp voice channel creation and deletion
 */

import {
  guildRepository,
  tempVoiceRepository,
  channelService,
  permissionService,
  getDefaultChannelName
} from '../commands/tempvoice/index.js';
import { TIMING } from '../commands/tempvoice/utils/constants.js';

// Lock to prevent concurrent channel creation for same user
const creationLocks = new Map();

export default {
  name: 'voiceStateUpdate',

  async execute(oldState, newState) {
    try {
      const guild = newState?.guild || oldState?.guild;
      if (!guild) return;

      const member = newState.member || oldState.member;
      if (!member || member.user.bot) return;

      // Get temp voice config
      const configResult = await guildRepository.getTempVoiceConfig(guild.id);
      if (!configResult.success) return;

      const { lobbyChannelId, categoryId } = configResult.data;
      if (!lobbyChannelId || !categoryId) return;

      const joinedChannelId = newState.channelId;
      const leftChannelId = oldState.channelId;

      // ============================================
      // 1) JOIN LOBBY → CREATE OR RESTORE ROOM
      // ============================================
      if (joinedChannelId && joinedChannelId === lobbyChannelId) {
        const lockKey = `${guild.id}-${member.id}`;

        // Check if user is already in creation process
        if (creationLocks.has(lockKey)) {
          console.log(
            `⚠️ [voiceStateUpdate] Skipping duplicate creation for ${member.id} in ${guild.id}`
          );
          return;
        }

        // Set lock to prevent concurrent creations
        creationLocks.set(lockKey, true);

        try {
          // Find existing temp voice record
          const findResult = await tempVoiceRepository.findByOwner(guild.id, member.id);
          if (!findResult.success) return;

          let tempVoice = findResult.data;

          // If user already has a temp voice record
          if (tempVoice) {
            // Check if channel still exists and is active
            const existingChannel =
              !tempVoice.isDeleted && tempVoice.channelId
                ? guild.channels.cache.get(tempVoice.channelId)
                : null;

            if (existingChannel) {
              // Move user to existing channel
              if (newState.channelId === lobbyChannelId) {
                await member.voice.setChannel(existingChannel).catch(() => {});
              }
              return;
            }

            // Channel doesn't exist or is deleted, recreate it
            const name = tempVoice.name || getDefaultChannelName(member);
            const createResult = await channelService.createTempVoiceChannel(
              guild,
              name,
              categoryId,
              member.id,
              tempVoice.userLimit ?? 0
            );

            if (!createResult.success) return;
            const channel = createResult.data;

            // Apply permissions based on lock state
            if (tempVoice.isLocked) {
              await permissionService.applyLockState(
                channel,
                tempVoice.ownerId,
                tempVoice.trustedUserIds,
                tempVoice.trustedRoleIds
              );
            } else {
              await permissionService.applyUnlockState(channel);
            }

            // Update channel ID and mark as active
            tempVoice.channelId = channel.id;
            tempVoice.isDeleted = false;
            await tempVoiceRepository.update(tempVoice);

            // Move user to new channel
            if (newState.channelId === lobbyChannelId) {
              await member.voice.setChannel(channel).catch(() => {});
            }

            console.log(
              `🔊 [voiceStateUpdate] Restored temp voice for ${member.user.tag} in ${guild.name}`
            );
            return;
          }

          // Create new temp voice for first-time user
          const defaultName = getDefaultChannelName(member);
          const createResult = await channelService.createTempVoiceChannel(
            guild,
            defaultName,
            categoryId,
            member.id
          );

          if (!createResult.success) return;
          const channel = createResult.data;

          // Create temp voice record in database
          await tempVoiceRepository.create({
            guildId: guild.id,
            channelId: channel.id,
            ownerId: member.id,
            isDeleted: false,
            name: channel.name,
            userLimit: null,
            isLocked: false,
            trustedUserIds: [],
            trustedRoleIds: []
          });

          // Move user to new channel
          if (newState.channelId === lobbyChannelId) {
            await member.voice.setChannel(channel).catch(() => {});
          }

          console.log(
            `✅ [voiceStateUpdate] Created new temp voice for ${member.user.tag} in ${guild.name}`
          );
        } finally {
          // Always remove lock after processing
          creationLocks.delete(lockKey);
        }
      }

      // ============================================
      // 2) WHEN TEMP ROOM BECOMES EMPTY → DELETE IT
      // ============================================
      const checkIds = [leftChannelId, joinedChannelId].filter(Boolean);
      for (const channelId of checkIds) {
        const findResult = await tempVoiceRepository.findByChannelId(channelId);
        if (!findResult.success || !findResult.data) continue;

        const tempVoice = findResult.data;
        const channel = guild.channels.cache.get(channelId);

        // Count only non-bot members
        const humanMembers = channel?.members.filter(m => !m.user.bot).size || 0;

        if (!channel || humanMembers === 0) {
          setTimeout(async () => {
            try {
              const freshChannel = guild.channels.cache.get(channelId);
              // Check again: only count human members, ignore bots
              const freshHumanMembers = freshChannel?.members.filter(m => !m.user.bot).size || 0;
              if (freshChannel && freshHumanMembers > 0) return;

              if (freshChannel) {
                await channelService.deleteChannel(freshChannel);
              }

              // Update database: mark as deleted (keep record and channelId for future restoration)
              tempVoice.isDeleted = true;
              await tempVoiceRepository.update(tempVoice);

              console.log(
                `🗑️ [voiceStateUpdate] Deleted empty temp voice: ${channelId} in ${guild.name}`
              );
            } catch (error) {
              console.error('❌ [voiceStateUpdate] Error deleting temp voice:', error);
            }
          }, TIMING.DELETE_GRACE_MS);
        }
      }
    } catch (error) {
      console.error('❌ [voiceStateUpdate] Unexpected error:', error);
    }
  }
};
