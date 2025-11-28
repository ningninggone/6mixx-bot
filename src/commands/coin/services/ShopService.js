// DEPRECATED: This service has been replaced by UserInventory-based system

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
  /*
  async createPurchase(userId, purchaseItem) {
    // DEPRECATED: This method uses ShopOrder which has been replaced by UserInventory
    // Use the main shop flow in src/feature/coin/shop/ instead
    throw new Error('This method is deprecated. Use UserInventory-based shop system.');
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
  /*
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
  */
}

export const shopService = new ShopService();
