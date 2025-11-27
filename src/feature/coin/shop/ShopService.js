/**
 * Shop Service
 * Business logic for shop system
 */

import { shopRepository } from './ShopRepository.js';
import { shopCache } from './ShopCache.js';
import { SHOP_CONFIG } from './config.js';
import { logger } from '../../../shared/utils/logger.js';

/**
 * Shop Service class for business logic
 */
class ShopService {
  /**
   * Helper function for standardized error handling
   * @param {Error} error - Error object
   * @param {string} functionName - Name of the calling function
   * @param {Object} context - Additional context for logging
   * @returns {Object} Standardized error response
   */
  _handleServiceError(error, functionName, context = {}) {
    logger.error(`Error in ${functionName} service`, error, {
      module: 'ShopService',
      function: functionName,
      ...context
    });

    return { success: false, error: 'DATABASE_ERROR' };
  }
  /**
   * Get shop categories
   * @returns {Promise<{success: boolean, categories?: Array, error?: string}>}
   */
  async getCategories() {
    try {
      const cacheKey = 'shop_categories';
      let categories = shopCache.get(cacheKey);

      if (!categories) {
        categories = await shopRepository.getCategories();
        shopCache.set(cacheKey, categories);

        // Cache miss - categories fetched from database
      } else {
        // Cache hit - categories served from cache
      }

      return {
        success: true,
        categories
      };
    } catch (error) {
      return this._handleServiceError(error, 'getCategories');
    }
  }

  /**
   * Get subcategories for a category
   * @param {string} categoryId - Category ID
   * @returns {Promise<{success: boolean, subcategories?: Array, error?: string}>}
   */
  async getSubcategories(categoryId) {
    try {
      if (!categoryId) {
        return { success: false, error: 'INVALID_CATEGORY_ID' };
      }

      const cacheKey = `shop_subcategories_${categoryId}`;
      let subcategories = shopCache.get(cacheKey);

      if (!subcategories) {
        subcategories = await shopRepository.getSubcategories(categoryId);
        shopCache.set(cacheKey, subcategories);

        // Cache miss - subcategories fetched from database
      } else {
        // Cache hit - subcategories served from cache
      }

      return {
        success: true,
        subcategories
      };
    } catch (error) {
      logger.error('Error in getSubcategories service', error, {
        module: 'ShopService',
        function: 'getSubcategories',
        categoryId
      });

      return { success: false, error: 'DATABASE_ERROR' };
    }
  }

  /**
   * Get products for a subcategory with pagination
   * @param {string} subcategoryId - Subcategory ID
   * @param {number} page - Page number (1-based)
   * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
   */
  async getProducts(subcategoryId, page = 1) {
    try {
      if (!subcategoryId) {
        return { success: false, error: 'INVALID_SUBCATEGORY_ID' };
      }

      const cacheKey = `shop_products_${subcategoryId}_${page}`;
      let result = shopCache.get(cacheKey);

      if (!result) {
        result = await shopRepository.getProductsBySubcategory(
          subcategoryId,
          page,
          SHOP_CONFIG.PRODUCTS_PER_PAGE
        );
        // Products change more frequently, use shorter TTL (5 minutes)
        shopCache.set(cacheKey, result, 5 * 60 * 1000);

        // Cache miss - products fetched from database
      } else {
        // Cache hit - products served from cache
      }

      return {
        success: true,
        data: result
      };
    } catch (error) {
      logger.error('Error in getProducts service', error, {
        module: 'ShopService',
        function: 'getProducts',
        subcategoryId,
        page
      });

      return { success: false, error: 'DATABASE_ERROR' };
    }
  }

  /**
   * Invalidate cache by pattern
   * @param {string} pattern - Pattern to match
   */
  invalidateCache(pattern) {
    shopCache.invalidate(pattern);
    logger.info(`Invalidated shop cache with pattern: ${pattern}`, {
      module: 'ShopService',
      function: 'invalidateCache'
    });
  }

  /**
   * Clear all shop cache
   */
  clearCache() {
    shopCache.clear();
    logger.info('Cleared all shop cache', {
      module: 'ShopService',
      function: 'clearCache'
    });
  }

  /**
   * Warm up cache on startup (load frequently accessed data)
   * @returns {Promise<void>}
   */
  async warmCache() {
    try {
      logger.info('Starting cache warm-up...', { module: 'ShopService', function: 'warmCache' });

      // Warm categories (always needed)
      await this.getCategories();

      // Warm subcategories for all categories
      const categoriesResult = await this.getCategories();
      if (categoriesResult.success) {
        for (const category of categoriesResult.categories) {
          await this.getSubcategories(category._id);
        }
      }

      // Warm first page of popular subcategories (optional - can be expensive)
      // This could be configurable based on usage patterns

      logger.info('Cache warm-up completed', { module: 'ShopService', function: 'warmCache' });
    } catch (error) {
      logger.error('Error during cache warm-up', error, { module: 'ShopService', function: 'warmCache' });
    }
  }

  /**
   * Get cache statistics
   * @returns {Object} Cache stats
   */
  getCacheStats() {
    return shopCache.getStats();
  }

  /**
   * Get product details by code
   * @param {string} productCode - Product code
   * @returns {Promise<{success: boolean, product?: Object, versions?: Array, error?: string}>}
   */
  async getProductDetails(productCode) {
    try {
      if (!productCode) {
        return { success: false, error: 'INVALID_PRODUCT_CODE' };
      }

      const product = await shopRepository.getProductByCode(productCode.toUpperCase());

      if (!product) {
        return { success: false, error: 'PRODUCT_NOT_FOUND' };
      }

      // Get versions if product has versions
      let versions = [];
      if (product.hasVersions) {
        versions = await shopRepository.getProductVersions(product._id);
      }

      return {
        success: true,
        product,
        versions
      };
    } catch (error) {
      logger.error('Error in getProductDetails service', error, {
        module: 'ShopService',
        function: 'getProductDetails',
        productCode
      });

      return { success: false, error: 'DATABASE_ERROR' };
    }
  }

  /**
   * Validate and prepare purchase
   * @param {string} userId - User ID
   * @param {string} productCode - Product code
   * @param {number} quantity - Purchase quantity
   * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
   */
  async validatePurchase(userId, productCode, quantity = 1) {
    try {
      // Validate inputs
      if (!userId || !productCode) {
        return { success: false, error: 'INVALID_INPUT' };
      }

      if (quantity < 1) {
        return { success: false, error: 'INVALID_QUANTITY' };
      }

      // Get product
      const productResult = await this.getProductDetails(productCode);
      if (!productResult.success) {
        return productResult;
      }

      const product = productResult.product;

      // Note: Shop products have unlimited stock, no stock check needed

      // Calculate costs
      const price = product.price || 0;
      const totalCost = Math.round(price * quantity);

      // Get user balance
      const balanceResult = await shopRepository.getUserBalance(userId);
      if (!balanceResult.success) {
        return { success: false, error: 'BALANCE_CHECK_ERROR' };
      }

      // Check sufficient balance
      if (balanceResult.balance < totalCost) {
        return {
          success: false,
          error: 'INSUFFICIENT_COINS',
          data: {
            required: totalCost,
            current: balanceResult.balance
          }
        };
      }

      return {
        success: true,
        data: {
          product,
          quantity,
          price,
          totalCost,
          userBalance: balanceResult.balance
        }
      };
    } catch (error) {
      logger.error('Error in validatePurchase service', error, {
        module: 'ShopService',
        function: 'validatePurchase',
        userId,
        productCode,
        quantity
      });

      return { success: false, error: 'VALIDATION_ERROR' };
    }
  }

  /**
   * Execute purchase
   * @param {string} userId - User ID
   * @param {string} productCode - Product code
   * @param {number} quantity - Purchase quantity
   * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
   */
  async executePurchase(userId, productCode, quantity = 1) {
    try {
      // Validate purchase first
      const validation = await this.validatePurchase(userId, productCode, quantity);
      if (!validation.success) {
        return validation;
      }

      const { product, totalCost } = validation.data;

      // Get all versions for reveal animation (if product has versions)
      let allVersions = [];
      if (product.hasVersions) {
        const versionsResult = await this.getProductVersions(product._id);
        if (versionsResult.success && versionsResult.versions.length > 0) {
          allVersions = versionsResult.versions;
        }
      }

      // Execute purchase transaction
      const purchaseResult = await shopRepository.executePurchase(userId, product, quantity, totalCost, allVersions);
      if (!purchaseResult.success) {
        return purchaseResult;
      }

      logger.info('Purchase completed successfully', {
        userId,
        productCode,
        productName: product.name,
        quantity,
        totalCost,
        versionsCount: allVersions.length,
        transactionId: purchaseResult.transactionId,
        module: 'ShopService',
        function: 'executePurchase'
      });

      return {
        success: true,
        data: {
          product,
          quantity,
          totalCost,
          transactionId: purchaseResult.transactionId,
          orderId: purchaseResult.orderId,
          newBalance: purchaseResult.newBalance,
          allVersions,
          dailyIncomeIncrease: purchaseResult.dailyIncomeIncrease || 0,
          newDailyIncome: purchaseResult.newDailyIncome || 0
        }
      };
    } catch (error) {
      logger.error('Error in executePurchase service', error, {
        module: 'ShopService',
        function: 'executePurchase',
        userId,
        productCode,
        quantity
      });

      return { success: false, error: 'UNKNOWN_ERROR' };
    }
  }


  /**
   * Get product versions
   * @param {string} productId - Product ID
   * @returns {Promise<{success: boolean, versions?: Array, error?: string}>}
   */
  async getProductVersions(productId) {
    try {
      if (!productId) {
        return { success: false, error: 'INVALID_PRODUCT_ID' };
      }

      const versions = await shopRepository.getProductVersions(productId);

      return {
        success: true,
        versions
      };
    } catch (error) {
      logger.error('Error in getProductVersions service', error, {
        module: 'ShopService',
        function: 'getProductVersions',
        productId
      });

      return { success: false, error: 'DATABASE_ERROR' };
    }
  }

  /**
   * Get user balance
   * @param {string} userId - User ID
   * @returns {Promise<{success: boolean, balance?: number, error?: string}>}
   */
  async getUserBalance(userId) {
    try {
      const result = await shopRepository.getUserBalance(userId);
      return result;
    } catch (error) {
      logger.error('Error in getUserBalance service', error, {
        module: 'ShopService',
        function: 'getUserBalance',
        userId
      });

      return { success: false, error: 'BALANCE_CHECK_ERROR' };
    }
  }

  /**
   * Get inventory categories for user
   * @param {string} userId - User ID
   * @returns {Promise<{success: boolean, categories?: Array, error?: string}>}
   */
  async getInventoryCategories(userId) {
    try {
      if (!userId) {
        return { success: false, error: 'INVALID_USER_ID' };
      }

      // Cache inventory categories by userId (short-lived cache for better performance)
      const cacheKey = `inventory_categories_${userId}`;
      let categories = shopCache.get(cacheKey);

      if (!categories) {
        categories = await shopRepository.getInventoryCategories(userId);
        // Cache for 5 minutes (inventory doesn't change frequently)
        shopCache.set(cacheKey, categories, 5 * 60 * 1000);
      }

      return {
        success: true,
        categories
      };
    } catch (error) {
      return this._handleServiceError(error, 'getInventoryCategories', { userId });
    }
  }

  /**
   * Get inventory categories with detailed subcategories
   * @param {string} userId - User ID
   * @returns {Promise<{success: boolean, categories?: Array, error?: string}>}
   */
  async getInventoryCategoriesWithSubcategories(userId) {
    try {
      if (!userId) {
        return { success: false, error: 'INVALID_USER_ID' };
      }

      // Cache inventory categories with subcategories by userId
      const cacheKey = `inventory_categories_with_sub_${userId}`;
      let categories = shopCache.get(cacheKey);

      if (!categories) {
        categories = await shopRepository.getInventoryCategoriesWithSubcategories(userId);
        // Cache for 5 minutes
        shopCache.set(cacheKey, categories, 5 * 60 * 1000);
      }

      return {
        success: true,
        categories
      };
    } catch (error) {
      return this._handleServiceError(error, 'getInventoryCategoriesWithSubcategories', { userId });
    }
  }

  /**
   * Get inventory subcategories for user in category
   * @param {string} userId - User ID
   * @param {string} categoryId - Category ID
   * @returns {Promise<{success: boolean, subcategories?: Array, error?: string}>}
   */
  async getInventorySubcategories(userId, categoryId) {
    try {
      if (!userId || !categoryId) {
        return { success: false, error: 'INVALID_INPUT' };
      }

      const subcategories = await shopRepository.getInventorySubcategories(userId, categoryId);

      return {
        success: true,
        subcategories
      };
    } catch (error) {
      logger.error('Error in getInventorySubcategories service', error, {
        module: 'ShopService',
        function: 'getInventorySubcategories',
        userId,
        categoryId
      });

      return { success: false, error: 'DATABASE_ERROR' };
    }
  }

  /**
   * Get inventory products for user in subcategory with pagination
   * @param {string} userId - User ID
   * @param {string} subcategoryId - Subcategory ID
   * @param {number} page - Page number (1-based)
   * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
   */
  async getInventoryProducts(userId, subcategoryId, page = 1) {
    try {
      if (!userId || !subcategoryId) {
        return { success: false, error: 'INVALID_INPUT' };
      }

      const result = await shopRepository.getInventoryProducts(
        userId,
        subcategoryId,
        page,
        SHOP_CONFIG.PRODUCTS_PER_PAGE
      );

      return {
        success: true,
        data: result
      };
    } catch (error) {
      return this._handleServiceError(error, 'getInventoryProducts', { userId, subcategoryId, page });
    }
  }

  /**
   * Get inventory products for user in category (across all subcategories)
   * @param {string} userId - User ID
   * @param {string} categoryId - Category ID
   * @param {number} page - Page number
   * @param {number} limit - Items per page
   * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
   */
  async getInventoryProductsByCategory(userId, categoryId, page = 1, limit = SHOP_CONFIG.PRODUCTS_PER_PAGE) {
    try {
      if (!userId || !categoryId) {
        return { success: false, error: 'INVALID_PARAMETERS' };
      }

      const result = await shopRepository.getInventoryProductsByCategory(userId, categoryId, page, limit);

      return {
        success: true,
        data: result
      };
    } catch (error) {
      logger.error('Error in getInventoryProductsByCategory service', error, {
        module: 'ShopService',
        function: 'getInventoryProductsByCategory',
        userId,
        categoryId,
        page,
        limit
      });

      return { success: false, error: 'DATABASE_ERROR' };
    }
  }
}

export const shopService = new ShopService();
