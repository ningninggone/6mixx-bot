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
import { TIMING } from '../commands/tempvoice/utils/config.js';
import { TempVoice } from '../database/models/TempVoice.js';
import { logger } from '../utils/logger.js';

// Lock to prevent concurrent channel creation for same user
const creationLocks = new Map();
const LOCK_TIMEOUT_MS = 30000; // 30 seconds timeout for locks

// Cleanup old locks periodically to prevent memory leak
setInterval(() => {
  const now = Date.now();
  for (const [key, timestamp] of creationLocks.entries()) {
    if (now - timestamp > LOCK_TIMEOUT_MS) {
      creationLocks.delete(key);
      logger.info(`Cleaned up stale lock: ${key}`, {
        module: 'VoiceStateUpdate',
        function: 'lockCleanup'
      });
    }
  }
}, 60000); // Check every minute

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
        const existingLock = creationLocks.get(lockKey);
        if (existingLock) {
          const lockAge = Date.now() - existingLock;
          if (lockAge < LOCK_TIMEOUT_MS) {
            logger.warn(`Skipping duplicate creation for ${member.id} in ${guild.id}`, {
              module: 'VoiceStateUpdate',
              function: 'execute',
              user: member.id,
              guild: guild.id
            });
            return;
          }
          // Lock expired, remove it
          creationLocks.delete(lockKey);
        }

        // Set lock to prevent concurrent creations (store timestamp)
        creationLocks.set(lockKey, Date.now());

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
              await member.voice.setChannel(existingChannel).catch(() => {});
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
            await member.voice.setChannel(channel).catch(() => {});

            logger.info(`Restored temp voice for ${member.user.tag} in ${guild.name}`, {
              module: 'VoiceStateUpdate',
              function: 'execute',
              user: member.id,
              guild: guild.id,
              channel: channel.id
            });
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
          await member.voice.setChannel(channel).catch(() => {});

          logger.info(`Created new temp voice for ${member.user.tag} in ${guild.name}`, {
            module: 'VoiceStateUpdate',
            function: 'execute',
            user: member.id,
            guild: guild.id,
            channel: channel.id
          });
        } finally {
          // Always remove lock after processing
          creationLocks.delete(lockKey);
        }
      }

      // ============================================
      // 2) WHEN TEMP ROOM BECOMES EMPTY → DELETE IT
      // ============================================
      const checkIds = [leftChannelId, joinedChannelId].filter(Boolean);
      if (checkIds.length > 0) {
        // Batch query: Find all temp voices for channels being checked
        const tempVoices = await TempVoice.find({
          channelId: { $in: checkIds },
          isDeleted: false
        }).lean();

        // Create map for quick lookup
        const tempVoiceMap = new Map();
        tempVoices.forEach(tv => {
          if (tv.channelId) tempVoiceMap.set(tv.channelId, tv);
        });

        // Process each channel
        for (const channelId of checkIds) {
          const tempVoice = tempVoiceMap.get(channelId);
          if (!tempVoice) continue;

          const channel = guild.channels.cache.get(channelId);

          // Count only non-bot members
          const humanMembers = channel?.members.filter(m => !m.user.bot).size || 0;

          if (!channel || humanMembers === 0) {
            // Store tempVoice ID for use in setTimeout
            const tempVoiceId = tempVoice._id;
            setTimeout(async () => {
              try {
                const freshChannel = guild.channels.cache.get(channelId);

                // If channel doesn't exist anymore, it's already deleted
                if (!freshChannel) {
                  logger.info('Channel already deleted during cleanup', {
                    module: 'VoiceStateUpdate',
                    function: 'deleteEmptyChannel',
                    channelId
                  });
                  return;
                }

                // Check again: only count human members, ignore bots
                const freshHumanMembers = freshChannel.members.filter(m => !m.user.bot).size || 0;
                if (freshHumanMembers > 0) return;

                await channelService.deleteChannel(freshChannel);

                // Reload tempVoice from database to get latest state
                const reloadResult = await TempVoice.findById(tempVoiceId);
                if (reloadResult && !reloadResult.isDeleted) {
                  // Only update if not already deleted to avoid unnecessary updates
                  reloadResult.isDeleted = true;
                  await reloadResult.save();
                }

                logger.info(`Deleted empty temp voice: ${channelId} in ${guild.name}`, {
                  module: 'VoiceStateUpdate',
                  function: 'deleteEmptyChannel',
                  guild: guild.id,
                  channel: channelId
                });
              } catch (error) {
                logger.error('Error deleting temp voice', error, {
                  module: 'VoiceStateUpdate',
                  function: 'deleteEmptyChannel',
                  guild: guild.id,
                  channel: channelId
                });
              }
            }, TIMING.DELETE_GRACE_MS);
          }
        }
      }
    } catch (error) {
      logger.error('Unexpected error in voiceStateUpdate', error, {
        module: 'VoiceStateUpdate',
        function: 'execute',
        guild: newState?.guild?.id || oldState?.guild?.id
      });
    }
  }
};
