import mongoose from 'mongoose';
import { userRepository, cacheRepository } from '../repositories/index.js';
import { transactionService } from './TransactionService.js';
import { SHOP_DATA, ROLE_MAPPING } from '../../../database/data/shop.js';
import { ShopPurchaseItem, ShopPurchase, ShopProduct } from '../../../database/models/index.js';
import { logger } from '../../../utils/logger.js';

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
      logger.error('[ShopService] Error getting user albums', error, {
        module: 'ShopService',
        function: 'getUserAlbums',
        userId
      });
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
      logger.error('[ShopService] Error checking album ownership', error, {
        module: 'ShopService',
        function: 'hasAlbum',
        userId,
        albumId
      });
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
          logger.warn('Cannot remove old roles', err, {
            module: 'ShopService',
            function: 'updateUserRoles',
            user: guildMember.id
          });
        });
      }

      // Add new role if not already present
      if (!guildMember.roles.cache.has(newRoleId)) {
        await guildMember.roles.add(newRoleId).catch(err => {
          logger.warn('Cannot add new role', err, {
            module: 'ShopService',
            function: 'updateUserRoles',
            user: guildMember.id
          });
        });
      }

      return { success: true, roleId: newRoleId };
    } catch (error) {
      logger.error('[ShopService] Error updating user roles', error, {
        module: 'ShopService',
        function: 'updateUserRoles',
        user: guildMember?.id
      });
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

      // Log transaction - chỉ outgoing (chuyển đi)
      await transactionService.logTransaction({
        fromUserId: userId,
        amount: album.value,
        type: 'shop_purchase_album',
        description: album.name
      });

      logger.info(`${userId} mua album ${album.name} với giá ${album.value} coin`, {
        module: 'ShopService',
        function: 'purchaseAlbum',
        userId,
        albumId,
        albumName: album.name,
        price: album.value,
        totalAlbums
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
      logger.error('[ShopService] Error purchasing album', error, {
        module: 'ShopService',
        function: 'purchaseAlbum',
        userId,
        albumId
      });
      return { success: false, error: 'DATABASE_ERROR' };
    }
  }

  /**
   * Purchase an upgrade package
   * @param {string} userId - Discord user ID
   * @param {string} upgradeId - Upgrade package ID (e.g., 'UPGRADE_20')
   * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
   */
  async purchaseUpgrade(userId, upgradeId) {
    try {
      // Validate upgrade exists
      const { UPGRADE_PACKAGES } = await import('../../../database/data/shop.js');
      const upgrade = Object.values(UPGRADE_PACKAGES).find(pkg => pkg.id === upgradeId);

      if (!upgrade) {
        return { success: false, error: 'UPGRADE_NOT_FOUND' };
      }

      // Get user current multiplier
      const user = await userRepository.findByUserId(userId);
      if (!user) {
        return { success: false, error: 'USER_NOT_FOUND' };
      }

      const currentMultiplier = user.coinMultiplier || 1.0;

      // Check if user already has higher or equal multiplier
      if (currentMultiplier >= upgrade.multiplier) {
        return { success: false, error: 'ALREADY_HAS_HIGHER_MULTIPLIER' };
      }

      // Find current package to calculate effective cost
      const currentPackage = Object.values(UPGRADE_PACKAGES)
        .filter(pkg => pkg.multiplier <= currentMultiplier)
        .sort((a, b) => b.multiplier - a.multiplier)[0];

      const currentPackageCost = currentPackage ? currentPackage.cost : 0;
      const effectiveCost = upgrade.cost - currentPackageCost;

      // Check balance
      if (user.coins < effectiveCost) {
        return {
          success: false,
          error: 'INSUFFICIENT_BALANCE',
          currentBalance: user.coins,
          required: effectiveCost
        };
      }

      // Deduct coins
      const deductResult = await userRepository.removeCoins(userId, effectiveCost);
      if (!deductResult.success) {
        return { success: false, error: deductResult.error };
      }

      // Update multiplier in database
      const { User } = await import('../../../database/models/User.js');
      await User.findOneAndUpdate({ userId }, { coinMultiplier: upgrade.multiplier });

      // Update cache
      cacheRepository.setMultiplier(userId, upgrade.multiplier);

      // Log transaction - chỉ outgoing (chuyển đi)
      await transactionService.logTransaction({
        fromUserId: userId,
        amount: effectiveCost,
        type: 'shop_purchase_upgrade',
        description: upgrade.name
      });

      logger.info(
        `${userId} mua upgrade ${upgrade.name} với giá ${effectiveCost} coin (multiplier: ${currentMultiplier} → ${upgrade.multiplier})`,
        {
          module: 'ShopService',
          function: 'purchaseUpgrade',
          userId,
          upgradeId,
          upgradeName: upgrade.name,
          effectiveCost,
          oldMultiplier: currentMultiplier,
          newMultiplier: upgrade.multiplier
        }
      );

      return {
        success: true,
        data: {
          upgradeId: upgrade.id,
          upgradeName: upgrade.name,
          newMultiplier: upgrade.multiplier,
          oldMultiplier: currentMultiplier,
          cost: effectiveCost,
          fullPrice: upgrade.cost,
          newBalance: deductResult.newBalance
        }
      };
    } catch (error) {
      logger.error('[ShopService] Error purchasing upgrade', error, {
        module: 'ShopService',
        function: 'purchaseUpgrade',
        userId,
        upgradeId
      });
      return { success: false, error: 'DATABASE_ERROR' };
    }
  }

  /**
   * Get upgrade package by ID
   * @param {string} upgradeId - Upgrade package ID
   * @returns {Object|null} Upgrade package or null
   */
  async getUpgradeById(upgradeId) {
    try {
      const { UPGRADE_PACKAGES } = await import('../../../database/data/shop.js');
      return Object.values(UPGRADE_PACKAGES).find(pkg => pkg.id === upgradeId) || null;
    } catch (error) {
      logger.error('[ShopService] Error getting upgrade by ID', error, {
        module: 'ShopService',
        function: 'getUpgradeById',
        upgradeId
      });
      return null;
    }
  }

  /**
   * Create a purchase with proper item aggregation
   * @param {string} userId - Discord user ID
   * @param {Array} cartItems - Array of { productId, productVersionId?, quantity }
   * @returns {Promise<{success: boolean, purchase?: Object, error?: string}>}
   */
  async createPurchase(userId, cartItems) {
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      // Calculate total amount
      let totalAmount = 0;
      for (const item of cartItems) {
        const product = await ShopProduct.findById(item.productId);
        if (!product) {
          throw new Error(`Product ${item.productId} not found`);
        }
        totalAmount += product.price * item.quantity;
      }

      // Create ShopPurchase record
      const purchase = await ShopPurchase.create(
        [
          {
            userId,
            totalAmount
          }
        ],
        { session }
      );

      // Group items by productId + productVersionId to aggregate quantities
      const groupedItems = this.groupPurchaseItems(cartItems);

      // Create ShopPurchaseItem records
      const purchaseItems = [];
      for (const item of groupedItems) {
        const purchaseItem = await ShopPurchaseItem.create(
          [
            {
              purchaseId: purchase[0]._id,
              productId: item.productId,
              productVersionId: item.productVersionId || null,
              quantity: item.quantity
            }
          ],
          { session }
        );

        purchaseItems.push(purchaseItem[0]);
      }

      await session.commitTransaction();

      logger.info(`Purchase created successfully`, {
        module: 'ShopService',
        function: 'createPurchase',
        userId,
        purchaseId: purchase[0]._id,
        totalAmount,
        itemCount: purchaseItems.length
      });

      return {
        success: true,
        purchase: {
          ...purchase[0].toObject(),
          items: purchaseItems
        }
      };
    } catch (error) {
      await session.abortTransaction();

      logger.error('Error creating purchase', error, {
        module: 'ShopService',
        function: 'createPurchase',
        userId
      });

      return {
        success: false,
        error: error.message
      };
    } finally {
      session.endSession();
    }
  }

  /**
   * Group cart items by productId + productVersionId for quantity aggregation
   * @param {Array} cartItems - Array of { productId, productVersionId?, quantity }
   * @returns {Array} Grouped items with aggregated quantities
   */
  groupPurchaseItems(cartItems) {
    const grouped = new Map();

    for (const item of cartItems) {
      // Key includes both productId and versionId to separate different versions
      const key = `${item.productId}_${item.productVersionId || 'no_version'}`;

      if (grouped.has(key)) {
        // Aggregate quantity for same product + version
        grouped.get(key).quantity += item.quantity;
      } else {
        // Create new grouped item
        grouped.set(key, {
          productId: item.productId,
          productVersionId: item.productVersionId || null,
          quantity: item.quantity
        });
      }
    }

    return Array.from(grouped.values());
  }

  /**
   * Get user's purchased items with full details
   * @param {string} userId - Discord user ID
   * @returns {Promise<{success: boolean, purchases?: Array, error?: string}>}
   */
  async getUserPurchases(userId) {
    try {
      logger.info('Getting user purchases', { userId });

      // Get all purchase items for user with full details in single query
      const purchaseItems = await ShopPurchaseItem.find()
        .populate({
          path: 'purchaseId',
          match: { userId: userId },
          select: 'createdAt'
        })
        .populate({
          path: 'productId',
          populate: {
            path: 'subcategoryId',
            select: 'name position',
            populate: {
              path: 'categoryId',
              select: 'name position'
            }
          }
        })
        .populate('productVersionId', 'versionName')
        .sort({ 'purchaseId.createdAt': -1 })
        .lean();

      logger.info(`Found ${purchaseItems.length} total purchase items`, { userId });

      // Filter out items where purchase doesn't belong to user
      const userPurchaseItems = purchaseItems.filter(item => item.purchaseId);

      logger.info(`After filtering: ${userPurchaseItems.length} user purchase items`, { userId });

      if (!userPurchaseItems || userPurchaseItems.length === 0) {
        logger.info('No purchases found for user', { userId });
        return { success: true, purchases: [] };
      }

      // Process items efficiently without N+1 queries
      const purchaseDetails = userPurchaseItems
        .filter(item => item.productId && item.purchaseId)
        .map(item => {
          const product = item.productId;
          const subcategory = product.subcategoryId;
          const category = subcategory?.categoryId;

          return {
            purchaseId: item.purchaseId._id,
            productId: product._id,
            productCode: product.code,
            productName: product.name,
            category: category?.name || 'Unknown',
            subcategory: subcategory?.name || 'Unknown',
            categoryPosition: category?.position || 0,
            subcategoryPosition: subcategory?.position || 0,
            quantity: item.quantity,
            price: product.price || 0,
            totalPrice: (product.price || 0) * item.quantity,
            versionId: item.productVersionId?._id,
            versionName: item.productVersionId?.versionName || null,
            purchasedAt: item.purchaseId.createdAt,
            dailyIncome: product.dailyIncome * item.quantity
          };
        });

      logger.info(`Returning ${purchaseDetails.length} purchase details`, { userId });

      return { success: true, purchases: purchaseDetails };
    } catch (error) {
      logger.error('[ShopService] Error getting user purchases', error, {
        module: 'ShopService',
        function: 'getUserPurchases',
        userId
      });
      return { success: false, error: 'DATABASE_ERROR' };
    }
  }
}

export const shopService = new ShopService();
