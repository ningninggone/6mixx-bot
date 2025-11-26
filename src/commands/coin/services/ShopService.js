import mongoose from 'mongoose';
import { ShopOrder, ShopProduct } from '../../../database/models/index.js';
import { logger } from '../../../utils/logger.js';

/**
 * ShopService - Shop purchase logic using Shop models
 * Singleton pattern
 */
class ShopService {
  /**
   * Create a purchase for single product
   * @param {string} userId - Discord user ID
   * @param {Object} purchaseItem - { productId, productVersionId?, quantity }
   * @returns {Promise<{success: boolean, purchase?: Object, error?: string}>}
   */
  async createPurchase(userId, purchaseItem) {
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      // Get product with category/subcategory info
      const product = await ShopProduct.findById(purchaseItem.productId)
        .populate({
          path: 'subcategoryId',
          populate: { path: 'categoryId' }
        })
        .session(session);

      if (!product?.subcategoryId?.categoryId) {
        throw new Error(`Product ${purchaseItem.productId} category info missing`);
        }

      console.log('DEBUG ShopService - Product info:', {
        productId: purchaseItem.productId,
        productName: product.name,
        hasVersions: product.hasVersions,
        versionsCount: product.versions?.length || 0,
        quantity: purchaseItem.quantity
      });

      // Generate random versions and count them
      const versionCounts = new Map();
      console.log('DEBUG ShopService - Starting version generation for quantity:', purchaseItem.quantity);
      for (let i = 0; i < purchaseItem.quantity; i++) {
        let versionId = null;

        // If product has versions, assign a random version
        if (product.hasVersions && product.versions?.length > 0) {
          const randomVersion = product.versions[Math.floor(Math.random() * product.versions.length)];
          versionId = randomVersion._id.toString();
        }

        const key = versionId || 'no_version';
        versionCounts.set(key, (versionCounts.get(key) || 0) + 1);
      }

      // Create versions array - always include at least one entry
      const versions = [];
      console.log('DEBUG ShopService - versionCounts map:', Object.fromEntries(versionCounts));

      let hasValidVersions = false;
      for (const [versionId, count] of versionCounts) {
        if (versionId !== 'no_version') {
          versions.push({
            versionId: versionId,
            quantity: count
          });
          hasValidVersions = true;
        }
      }

      // If no valid versions but we have quantity, add a null version entry
      if (!hasValidVersions && purchaseItem.quantity > 0) {
        versions.push({
          versionId: null,
          quantity: purchaseItem.quantity
        });
      }

      console.log('DEBUG ShopService - Final versions array:', versions);

      // For single product purchase, totalQuantity is always purchaseItem.quantity
      // regardless of whether versions are generated or not
      const totalQuantity = purchaseItem.quantity;

      // Create single ShopOrder
      const order = await ShopOrder.create({
        userId,
        categoryId: product.subcategoryId.categoryId._id,
        subcategoryId: product.subcategoryId._id,
        productId: purchaseItem.productId,
        versions: versions,
        totalQuantity: totalQuantity,
        totalAmount: Math.round(product.price * purchaseItem.quantity)
      }, { session });

      await session.commitTransaction();

      logger.info(`Purchase created successfully`, {
        module: 'ShopService',
        function: 'createPurchase',
        userId,
        productCode: product.code,
        quantity: purchaseItem.quantity,
        totalAmount: Math.round(product.price * purchaseItem.quantity),
        versionCount: versions.length
      });

      return {
        success: true,
        purchase: {
          id: order._id,
          totalAmount: Math.round(product.price * purchaseItem.quantity),
          order: order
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

      // Get all orders for user with full details
      const orders = await ShopOrder.find({ userId })
        .populate({
          path: 'categoryId',
          select: 'name position'
        })
        .populate({
          path: 'subcategoryId',
          select: 'name position'
        })
        .populate({
          path: 'productId',
          select: 'name code price'
        })
        .populate('versions.versionId', 'versionName')
        .sort({ createdAt: -1 })
        .lean();

      logger.info(`Found ${orders.length} orders for user`, { userId });

      if (!orders || orders.length === 0) {
        logger.info('No purchases found for user', { userId });
        return { success: true, purchases: [] };
      }

      // Process orders to extract purchase details
      const purchaseDetails = [];
      for (const order of orders) {
        for (const version of order.versions) {
          purchaseDetails.push({
            orderId: order._id,
            productId: order.productId._id,
            productCode: order.productId.code,
            productName: order.productId.name,
            category: order.categoryId?.name || 'Unknown',
            subcategory: order.subcategoryId?.name || 'Unknown',
            categoryPosition: order.categoryId?.position || 0,
            subcategoryPosition: order.subcategoryId?.position || 0,
            quantity: version.quantity,
            price: order.productId.price || 0,
            totalPrice: (order.productId.price || 0) * version.quantity,
            versionId: version.versionId?._id,
            versionName: version.versionId?.versionName || null,
            purchasedAt: order.createdAt,
            dailyIncome: order.productId.dailyIncome
          });
        }
      }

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
