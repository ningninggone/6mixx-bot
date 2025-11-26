/**
 * Shop Repository
 * Database operations for shop system
 */

import mongoose from 'mongoose';
import { User } from '../../../database/models/User.js';
import { CoinTransaction } from '../../../database/models/CoinTransaction.js';
import { ShopCategory } from '../../../database/models/ShopCategory.js';
import { ShopSubcategory } from '../../../database/models/ShopSubcategory.js';
import { ShopProduct } from '../../../database/models/ShopProduct.js';
import { ShopProductVersion } from '../../../database/models/ShopProductVersion.js';
import { SHOP_CONFIG } from './config.js';
import { logger } from '../../../shared/utils/logger.js';

/**
 * Shop Repository class for database operations
 */
class ShopRepository {
  /**
   * Get all shop categories
   * @returns {Promise<Array>} Array of categories
   */
  async getCategories() {
    try {
      const categories = await ShopCategory.find({})
        .select('name position')
        .sort({ position: 1, name: 1 })
        .lean();

      logger.info(`Retrieved ${categories.length} shop categories`, {
        module: 'ShopRepository',
        function: 'getCategories'
      });

      return categories;
    } catch (error) {
      logger.error('Error getting shop categories', error, {
        module: 'ShopRepository',
        function: 'getCategories'
      });
      throw error;
    }
  }

  /**
   * Get subcategories by category ID
   * @param {string} categoryId - Category ID
   * @returns {Promise<Array>} Array of subcategories
   */
  async getSubcategories(categoryId) {
    try {
      const subcategories = await ShopSubcategory.find({ categoryId })
        .select('name position')
        .sort({ position: 1, name: 1 })
        .lean();

      logger.info(`Retrieved ${subcategories.length} subcategories for category ${categoryId}`, {
        module: 'ShopRepository',
        function: 'getSubcategories',
        categoryId
      });

      return subcategories;
    } catch (error) {
      logger.error('Error getting shop subcategories', error, {
        module: 'ShopRepository',
        function: 'getSubcategories',
        categoryId
      });
      throw error;
    }
  }

  /**
   * Get products by subcategory ID with pagination
   * @param {string} subcategoryId - Subcategory ID
   * @param {number} page - Page number (1-based)
   * @param {number} limit - Items per page
   * @returns {Promise<{products: Array, totalPages: number, totalItems: number}>}
   */
  async getProductsBySubcategory(subcategoryId, page = 1, limit = SHOP_CONFIG.PRODUCTS_PER_PAGE) {
    try {
      const skip = (page - 1) * limit;

      // Optimized: Single aggregation pipeline instead of 2 queries
      const result = await ShopProduct.aggregate([
        // Match products by subcategory
        { $match: { subcategoryId: new mongoose.Types.ObjectId(subcategoryId) } },

        // Facet to get both items and count in single query
        {
          $facet: {
            // Get paginated items
            items: [
              { $sort: { name: 1 } },
              { $skip: skip },
              { $limit: limit },
              {
                $project: {
                  name: 1,
                  code: 1,
                  price: 1,
                  dailyIncome: 1,
                  hasVersions: 1
                }
              }
            ],
            // Get total count
            totalCount: [
              { $count: "count" }
            ]
          }
        },

        // Extract results
        {
          $project: {
            products: '$items',
            totalItems: { $arrayElemAt: ['$totalCount.count', 0] }
          }
        }
      ]);

      const data = result[0] || { products: [], totalItems: 0 };
      const totalPages = Math.ceil(data.totalItems / limit);

      logger.info(`Retrieved ${data.products.length} products for subcategory ${subcategoryId} (page ${page}/${totalPages})`, {
        module: 'ShopRepository',
        function: 'getProductsBySubcategory',
        subcategoryId,
        page,
        limit,
        totalItems: data.totalItems
      });

      return {
        products: data.products,
        totalPages,
        totalItems: data.totalItems,
        currentPage: page
      };
    } catch (error) {
      logger.error('Error getting products by subcategory', error, {
        module: 'ShopRepository',
        function: 'getProductsBySubcategory',
        subcategoryId,
        page
      });
      throw error;
    }
  }

  /**
   * Get product by code
   * @param {string} productCode - Product code
   * @returns {Promise<Object|null>} Product data or null
   */
  async getProductByCode(productCode) {
    try {
      const product = await ShopProduct.findOne({ code: productCode })
        .select('name code price dailyIncome hasVersions subcategoryId')
        .lean();

      if (product) {
        logger.info(`Found product ${productCode}`, {
          module: 'ShopRepository',
          function: 'getProductByCode',
          productCode,
          productId: product._id
        });
      } else {
        logger.warn(`Product ${productCode} not found`, {
          module: 'ShopRepository',
          function: 'getProductByCode',
          productCode
        });
      }

      return product;
    } catch (error) {
      logger.error('Error getting product by code', error, {
        module: 'ShopRepository',
        function: 'getProductByCode',
        productCode
      });
      throw error;
    }
  }

  /**
   * Get product versions
   * @param {string} productId - Product ID
   * @returns {Promise<Array>} Array of product versions
   */
  async getProductVersions(productId) {
    try {
      const versions = await ShopProductVersion.find({ productId })
        .select('versionName')
        .sort({ versionName: 1 })
        .lean();

      logger.info(`Retrieved ${versions.length} versions for product ${productId}`, {
        module: 'ShopRepository',
        function: 'getProductVersions',
        productId
      });

      return versions;
    } catch (error) {
      logger.error('Error getting product versions', error, {
        module: 'ShopRepository',
        function: 'getProductVersions',
        productId
      });
      throw error;
    }
  }

  /**
   * Get user balance
   * @param {string} userId - User ID
   * @returns {Promise<{success: boolean, balance: number, error?: string}>}
   */
  async getUserBalance(userId) {
    try {
      const user = await User.findOne({ userId }).select('coins').lean();

      if (!user) {
        return { success: false, error: 'USER_NOT_FOUND', balance: 0 };
      }

      return {
        success: true,
        balance: user.coins || 0
      };
    } catch (error) {
      logger.error('Error getting user balance', error, {
        module: 'ShopRepository',
        function: 'getUserBalance',
        userId
      });
      throw error;
    }
  }

  /**
   * Execute purchase transaction
   * @param {string} userId - Buyer user ID
   * @param {Object} product - Product data
   * @param {number} quantity - Purchase quantity
   * @param {number} totalCost - Total cost
   * @returns {Promise<{success: boolean, transactionId?: string, error?: string}>}
   */
  async executePurchase(userId, product, quantity, totalCost) {
    const session = await mongoose.startSession();

    try {
      logger.info('Starting shop purchase transaction', {
        userId,
        productCode: product.code,
        productName: product.name,
        quantity,
        totalCost,
        module: 'ShopRepository',
        function: 'executePurchase'
      });

      let result = null;

      await session.withTransaction(async () => {
        // Get current user data
        const currentUser = await User.findOne({ userId }).select('coins dailyIncome').lean();
        if (!currentUser) {
          throw new Error('USER_NOT_FOUND');
        }

        // Calculate daily income increase
        const dailyIncomeIncrease = (product.dailyIncome || 0) * quantity;

        // Deduct coins and add daily income from user
        const userUpdate = await User.findOneAndUpdate(
          { userId, coins: { $gte: totalCost } },
          {
            $inc: {
              coins: -totalCost,
              dailyIncome: dailyIncomeIncrease
            }
          },
          { session, new: true }
        );

        if (!userUpdate) {
          throw new Error('INSUFFICIENT_BALANCE');
        }

        // Log transaction (matching old buy behavior - no inventory tracking)
        const transaction = await CoinTransaction.create([{
          fromUserId: userId,
          toUserId: null,
          amount: totalCost,
          type: SHOP_CONFIG.PURCHASE_TRANSACTION_TYPE,
          description: SHOP_CONFIG.TRANSACTION_DESCRIPTION_FORMAT
            .replace('${productName}', product.name)
            .replace('${quantity}', quantity)
        }], { session });

        result = {
          transactionId: transaction[0]._id.toString(),
          newBalance: userUpdate.coins,
          dailyIncomeIncrease,
          newDailyIncome: userUpdate.dailyIncome
        };

        logger.info('Purchase result data', {
          userId,
          dailyIncomeIncrease,
          newDailyIncome: userUpdate.dailyIncome,
          currentUserDailyIncome: currentUser.dailyIncome,
          module: 'ShopRepository',
          function: 'executePurchase'
        });
      });

      logger.info('Shop purchase transaction completed successfully', {
        userId,
        productCode: product.code,
        quantity,
        totalCost,
        transactionId: result.transactionId,
        newBalance: result.newBalance,
        module: 'ShopRepository',
        function: 'executePurchase'
      });

      return {
        success: true,
        ...result
      };
    } catch (error) {
      logger.error('Shop purchase transaction failed', error, {
        userId,
        productCode: product.code,
        quantity,
        totalCost,
        module: 'ShopRepository',
        function: 'executePurchase'
      });

      if (error.message === 'INSUFFICIENT_BALANCE') {
        return { success: false, error: 'INSUFFICIENT_BALANCE' };
      }

      return { success: false, error: 'TRANSACTION_FAILED' };
    } finally {
      await session.endSession();
    }
  }

}

export const shopRepository = new ShopRepository();
