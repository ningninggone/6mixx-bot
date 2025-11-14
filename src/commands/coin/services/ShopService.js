import { userRepository } from '../repositories/index.js';
import { transactionService } from './TransactionService.js';
import { SHOP_DATA, ROLE_MAPPING } from '../../../database/data/shop.js';

/**
 * ShopService - Shop and album purchase logic
 * Singleton pattern
 */
class ShopService {
  /**
   * Get album by ID
   * @param {string} albumId - Album ID
   * @returns {Object|null} Album object or null
   */
  getAlbumById(albumId) {
    return SHOP_DATA.albums.find(album => album.id === albumId) || null;
  }

  /**
   * Get all albums
   * @returns {Array} Array of albums
   */
  getAllAlbums() {
    return SHOP_DATA.albums;
  }

  /**
   * Get user's owned albums
   * @param {string} userId - Discord user ID
   * @returns {Promise<{success: boolean, albums?: Array, error?: string}>}
   */
  async getUserAlbums(userId) {
    try {
      const user = await userRepository.findByUserId(userId);
      if (!user) {
        return { success: false, error: 'USER_NOT_FOUND' };
      }

      return {
        success: true,
        albums: user.ownedAlbums || []
      };
    } catch (error) {
      console.error('[ShopService] Error getting user albums:', error);
      return { success: false, error: 'DATABASE_ERROR' };
    }
  }

  /**
   * Check if user owns an album
   * @param {string} userId - Discord user ID
   * @param {string} albumId - Album ID
   * @returns {Promise<boolean>}
   */
  async hasAlbum(userId, albumId) {
    try {
      const result = await this.getUserAlbums(userId);
      if (!result.success) return false;

      return result.albums.some(album => album.albumId === albumId);
    } catch (error) {
      console.error('[ShopService] Error checking album ownership:', error);
      return false;
    }
  }

  /**
   * Update user roles based on total albums owned
   * @param {GuildMember} guildMember - Discord guild member
   * @param {number} totalAlbums - Total albums owned
   * @returns {Promise<{success: boolean, roleId?: string, error?: string}>}
   */
  async updateUserRoles(guildMember, totalAlbums) {
    try {
      // Get new role based on album count
      const newRoleId = ROLE_MAPPING[totalAlbums];

      // If no role mapping for this count, return success with no role
      if (!newRoleId) {
        return { success: true, roleId: null };
      }

      // Find roles to remove (roles with lower album counts)
      const rolesToRemove = [];
      for (const [albumCount, roleId] of Object.entries(ROLE_MAPPING)) {
        if (parseInt(albumCount) < totalAlbums && guildMember.roles.cache.has(roleId)) {
          rolesToRemove.push(roleId);
        }
      }

      // Remove old roles
      if (rolesToRemove.length > 0) {
        await guildMember.roles.remove(rolesToRemove).catch(err => {
          console.error('⚠️ Cannot remove old roles:', err);
        });
      }

      // Add new role if not already present
      if (!guildMember.roles.cache.has(newRoleId)) {
        await guildMember.roles.add(newRoleId).catch(err => {
          console.error('⚠️ Cannot add new role:', err);
        });
      }

      return { success: true, roleId: newRoleId };
    } catch (error) {
      console.error('[ShopService] Error updating user roles:', error);
      return { success: false, error: 'ROLE_UPDATE_FAILED' };
    }
  }

  /**
   * Purchase an album for user
   * @param {string} userId - Discord user ID
   * @param {string} albumId - Album ID to purchase
   * @param {GuildMember} guildMember - Discord guild member for role assignment
   * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
   */
  async purchaseAlbum(userId, albumId, guildMember) {
    try {
      // Validate album exists
      const album = this.getAlbumById(albumId);
      if (!album) {
        return { success: false, error: 'ALBUM_NOT_FOUND' };
      }

      // Check if user already owns this album
      const alreadyOwned = await this.hasAlbum(userId, albumId);
      if (alreadyOwned) {
        return { success: false, error: 'ALREADY_OWNED' };
      }

      // Get user and check balance
      const user = await userRepository.findByUserId(userId);
      if (!user) {
        return { success: false, error: 'USER_NOT_FOUND' };
      }

      if (user.coins < album.value) {
        return {
          success: false,
          error: 'INSUFFICIENT_BALANCE',
          currentBalance: user.coins,
          required: album.value
        };
      }

      // Deduct coins
      const deductResult = await userRepository.removeCoins(userId, album.value);
      if (!deductResult.success) {
        return { success: false, error: deductResult.error };
      }

      // Add album to user's collection (using MongoDB update)
      const { User } = await import('../../../database/models/User.js');
      await User.findOneAndUpdate(
        { userId },
        {
          $push: {
            ownedAlbums: {
              albumId: album.id,
              purchasedAt: new Date()
            }
          }
        }
      );

      // Get updated album count
      const albumsResult = await this.getUserAlbums(userId);
      const totalAlbums = albumsResult.success ? albumsResult.albums.length : 0;

      // Update roles
      const roleResult = await this.updateUserRoles(guildMember, totalAlbums);

      // Log transaction
      await transactionService.logTransaction({
        fromUserId: userId,
        toUserId: userId,
        amount: album.value,
        type: 'shop_purchase',
        description: `Mua album: ${album.name}`
      });

      return {
        success: true,
        data: {
          newBalance: deductResult.newBalance,
          totalAlbums,
          roleId: roleResult.roleId,
          album
        }
      };
    } catch (error) {
      console.error('[ShopService] Error purchasing album:', error);
      return { success: false, error: 'DATABASE_ERROR' };
    }
  }

  /**
   * Sync all users and roles for guild members
   * 1. Create user records if not exist
   * 2. Sync roles based on current album count
   * 3. Assign role 0 if user has no roles
   * @param {Guild} guild - Discord guild
   * @returns {Promise<{success: boolean, created?: number, synced?: number, error?: string}>}
   */
  async syncAllUsersAndRoles(guild) {
    try {
      let created = 0;
      let synced = 0;

      // Get all guild members (exclude bots)
      const members = guild.members.cache.filter(member => !member.user.bot);

      for (const [memberId, member] of members) {
        try {
          // Check if user exists in database
          let user = await userRepository.findByUserId(memberId);

          // 1. Create user if not exists
          if (!user) {
            user = await userRepository.create({
              userId: memberId,
              username: member.user.username,
              coins: 0,
              ownedAlbums: []
            });
            created++;
            console.log(`✅ Created user record for ${member.user.username}`);
          }

          // 2. Get current album count
          const totalAlbums = user.ownedAlbums ? user.ownedAlbums.length : 0;

          // 3. Sync role based on album count
          const roleResult = await this.updateUserRoles(member, totalAlbums);
          if (roleResult.success) {
            synced++;
          }

          // 4. If user has no roles at all, assign role 0
          const hasAnyRole = member.roles.cache.size > 0; // @everyone doesn't count
          if (!hasAnyRole) {
            const defaultRoleId = ROLE_MAPPING[0];
            if (defaultRoleId) {
              await member.roles.add(defaultRoleId).catch(err => {
                console.error(`⚠️ Cannot assign default role to ${member.user.username}:`, err);
              });
            }
          }
        } catch (error) {
          console.error(`[ShopService] Error syncing user ${memberId}:`, error);
        }
      }

      console.log(`✅ Synced ${synced} users, created ${created} new users`);
      return { success: true, created, synced };
    } catch (error) {
      console.error('[ShopService] Error syncing all users and roles:', error);
      return { success: false, error: 'SYNC_FAILED' };
    }
  }
}

export const shopService = new ShopService();
