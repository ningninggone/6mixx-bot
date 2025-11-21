import mongoose from 'mongoose';
import { ShopPurchaseItem, ShopPurchase, ShopProduct } from '../../../database/models/index.js';
import { logger } from '../../../utils/logger.js';

/**
 * ShopService - Shop purchase logic using Shop models
 * Singleton pattern
 */
class ShopService {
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
            dailyIncome: product.dailyIncome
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
