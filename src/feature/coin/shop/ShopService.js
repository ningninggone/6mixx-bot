/**
 * Shop Service
 * Business logic for shop system
 */

import { shopRepository } from './ShopRepository.js';
import { SHOP_CONFIG } from './config.js';
import { logger } from '../../../shared/utils/logger.js';

/**
 * Shop Service class for business logic
 */
class ShopService {
  /**
   * Get shop categories
   * @returns {Promise<{success: boolean, categories?: Array, error?: string}>}
   */
  async getCategories() {
    try {
      const categories = await shopRepository.getCategories();

      return {
        success: true,
        categories
      };
    } catch (error) {
      logger.error('Error in getCategories service', error, {
        module: 'ShopService',
        function: 'getCategories'
      });

      return { success: false, error: 'DATABASE_ERROR' };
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

      const subcategories = await shopRepository.getSubcategories(categoryId);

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

      const result = await shopRepository.getProductsBySubcategory(
        subcategoryId,
        page,
        SHOP_CONFIG.PRODUCTS_PER_PAGE
      );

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

      // Check stock
      if (!product.inStock) {
        return { success: false, error: 'OUT_OF_STOCK' };
      }

      // Calculate costs
      const price = product.price || 0;
      const totalCost = price * quantity;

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

      // Execute purchase transaction
      const purchaseResult = await shopRepository.executePurchase(userId, product, quantity, totalCost);
      if (!purchaseResult.success) {
        return purchaseResult;
      }

      logger.info('Purchase completed successfully', {
        userId,
        productCode,
        productName: product.name,
        quantity,
        totalCost,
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
          newBalance: purchaseResult.newBalance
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

      return { success: false, error: 'PURCHASE_FAILED' };
    }
  }

  /**
   * Get user's inventory categories
   * @param {string} userId - User ID
   * @returns {Promise<{success: boolean, categories?: Array, error?: string}>}
   */
  async getInventoryCategories(userId) {
    try {
      if (!userId) {
        return { success: false, error: 'INVALID_USER_ID' };
      }

      const categories = await shopRepository.getInventoryCategories(userId);

      return {
        success: true,
        categories
      };
    } catch (error) {
      logger.error('Error in getInventoryCategories service', error, {
        module: 'ShopService',
        function: 'getInventoryCategories',
        userId
      });

      return { success: false, error: 'DATABASE_ERROR' };
    }
  }

  /**
   * Get user's inventory by category
   * @param {string} userId - User ID
   * @param {string} categoryId - Category ID
   * @param {number} page - Page number (1-based)
   * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
   */
  async getInventoryByCategory(userId, categoryId, page = 1) {
    try {
      if (!userId || !categoryId) {
        return { success: false, error: 'INVALID_INPUT' };
      }

      const result = await shopRepository.getInventoryByCategory(
        userId,
        categoryId,
        page,
        SHOP_CONFIG.INVENTORY_ITEMS_PER_PAGE
      );

      return {
        success: true,
        data: result
      };
    } catch (error) {
      logger.error('Error in getInventoryByCategory service', error, {
        module: 'ShopService',
        function: 'getInventoryByCategory',
        userId,
        categoryId,
        page
      });

      return { success: false, error: 'DATABASE_ERROR' };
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
}

export const shopService = new ShopService();
