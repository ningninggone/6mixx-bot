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
// import { ShopOrder } from '../../../database/models/ShopOrder.js'; // Deprecated
import { UserInventory } from '../../../database/models/UserInventory.js';
import { SHOP_CONFIG } from './config.js';
import { shopCache } from './ShopCache.js';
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
      // Check cache first (categories rarely change)
      const cacheKey = 'shop_categories';
      const cached = shopCache.get(cacheKey);
      if (cached) {
        return { success: true, categories: cached };
      }

      const categories = await ShopCategory.find({})
        .select('name position _id')
        .sort({ position: 1, name: 1 })
        .lean();

      // Cache for 30 minutes (categories don't change often)
      shopCache.set(cacheKey, categories, SHOP_CONFIG.CACHE_TTL.CATEGORIES_MS);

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
      // Check cache first
      const cacheKey = `shop_subcategories_${categoryId}`;
      const cached = shopCache.get(cacheKey);
      if (cached) {
        return { success: true, subcategories: cached };
      }

      const subcategories = await ShopSubcategory.find({ categoryId })
        .select('name position _id')
        .sort({ position: 1, name: 1 })
        .lean();

      // Cache for 15 minutes
      shopCache.set(cacheKey, subcategories, SHOP_CONFIG.CACHE_TTL.SUBCATEGORIES_MS);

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
            totalCount: [{ $count: 'count' }]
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

      logger.info(
        `Retrieved ${data.products.length} products for subcategory ${subcategoryId} (page ${page}/${totalPages})`,
        {
          module: 'ShopRepository',
          function: 'getProductsBySubcategory',
          subcategoryId,
          page,
          limit,
          totalItems: data.totalItems
        }
      );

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
      // Check cache first (products may be frequently accessed)
      const cacheKey = `shop_product_${productCode}`;
      const cached = shopCache.get(cacheKey);
      if (cached) {
        return cached;
      }

      const product = await ShopProduct.findOne({ code: productCode })
        .select('name code price dailyIncome hasVersions subcategoryId')
        .lean();

      if (product) {
        // Cache for 10 minutes
        shopCache.set(cacheKey, product, SHOP_CONFIG.CACHE_TTL.PRODUCTS_MS);
      }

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
      // Check cache first
      const cacheKey = `shop_versions_${productId}`;
      const cached = shopCache.get(cacheKey);
      if (cached) {
        // Reduced logging for cache hits to avoid spam
        return cached;
      }

      const versions = await ShopProductVersion.find({ productId })
        .select('versionName')
        .sort({ versionName: 1 })
        .lean();

      if (versions.length > 0) {
        // Cache for 20 minutes (versions don't change often)
        shopCache.set(cacheKey, versions, SHOP_CONFIG.CACHE_TTL.VERSIONS_MS);
      }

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
   * @param {Array} allVersions - All available versions for the product
   * @returns {Promise<{success: boolean, transactionId?: string, error?: string}>}
   */
  async executePurchase(userId, product, quantity, totalCost, allVersions = []) {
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
        const currentUser = await User.findOne({ userId }).select('coins').lean();
        if (!currentUser) {
          throw new Error('USER_NOT_FOUND');
        }

        // Calculate daily income increase (for logging only)
        const dailyIncomeIncrease = (product.dailyIncome || 0) * quantity;

        // Deduct coins from user (dailyIncome will be calculated real-time)
        const userUpdate = await User.findOneAndUpdate(
          { userId, coins: { $gte: totalCost } },
          {
            $inc: {
              coins: -totalCost
            }
          },
          { session, new: true }
        );

        if (!userUpdate) {
          throw new Error('INSUFFICIENT_BALANCE');
        }

        // Create coin transaction
        const transaction = await CoinTransaction.create(
          [
            {
              fromUserId: userId,
              amount: totalCost,
              type: 'shop_purchase',
              description: `${product.name}|${quantity}`
            }
          ],
          { session }
        );

        // Generate purchased versions for return to UI
        let purchasedVersions = [];
        if (product.hasVersions && allVersions.length > 0) {
          // Generate random versions for each quantity
          const versionCounts = new Map();
          for (let i = 0; i < quantity; i++) {
            const randomVersion = allVersions[Math.floor(Math.random() * allVersions.length)];
            const versionId = randomVersion._id.toString();
            versionCounts.set(versionId, (versionCounts.get(versionId) || 0) + 1);
          }

          // Convert to versions array for UserInventory and UI
          for (const [versionId, count] of versionCounts) {
            purchasedVersions.push({
              versionId: versionId,
              quantity: count,
              versionName: allVersions.find(v => v._id.toString() === versionId)?.versionName
            });
          }
        }

        // Update or create UserInventory record
        let inventoryUpdate;
        try {
          if (product.hasVersions && purchasedVersions.length > 0) {
            // Product with versions: add to versions array
            inventoryUpdate = await UserInventory.findOneAndUpdate(
              { userId, productId: product._id },
              [
                {
                  $set: {
                    versions: {
                      $concatArrays: [
                        '$versions',
                        purchasedVersions.map(v => ({
                          versionId: new mongoose.Types.ObjectId(v.versionId),
                          quantity: v.quantity
                        }))
                      ]
                    }
                  }
                },
                {
                  $set: {
                    totalQuantity: { $sum: '$versions.quantity' }
                  }
                }
              ],
              {
                session,
                upsert: true,
                new: true,
                runValidators: true
              }
            );
          } else {
            // Product without versions: just increase totalQuantity
            inventoryUpdate = await UserInventory.findOneAndUpdate(
              { userId, productId: product._id },
              {
                $inc: { totalQuantity: quantity },
                $setOnInsert: { versions: [] }
              },
              {
                session,
                upsert: true,
                new: true,
                runValidators: true
              }
            );
          }

          logger.info('UserInventory updated successfully', {
            userId,
            productId: product._id,
            productName: product.name,
            quantity,
            totalQuantity: inventoryUpdate.totalQuantity,
            hasVersions: product.hasVersions
          });
        } catch (updateError) {
          logger.error('Failed to update UserInventory', updateError, {
            userId,
            productId: product._id,
            productName: product.name,
            quantity,
            hasVersions: product.hasVersions
          });
          throw updateError;
        }

        result = {
          transactionId: transaction[0]._id.toString(),
          inventoryId: inventoryUpdate._id.toString(),
          purchasedVersions: purchasedVersions,
          newBalance: userUpdate.coins,
          dailyIncomeIncrease
          // newDailyIncome removed - will be calculated real-time
        };

        logger.info('Purchase result data', {
          userId,
          dailyIncomeIncrease,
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

  /**
   * Get inventory categories for user (categories where user has products)
   * @param {string} userId - User ID
   * @returns {Promise<Array>} Array of categories with product count
   */
  async getInventoryCategories(userId) {
    try {
      if (!userId) {
        throw new Error('User ID is required');
      }

      // Query from UserInventory with product population to get category info
      const categories = await UserInventory.aggregate([
        // Match user's inventory
        { $match: { userId, totalQuantity: { $gt: 0 } } },

        // Lookup product info
        {
          $lookup: {
            from: 'shopproducts',
            localField: 'productId',
            foreignField: '_id',
            as: 'product'
          }
        },
        { $unwind: '$product' },

        // Lookup subcategory info
        {
          $lookup: {
            from: 'shopsubcategories',
            localField: 'product.subcategoryId',
            foreignField: '_id',
            as: 'subcategory'
          }
        },
        { $unwind: '$subcategory' },

        // Lookup category info
        {
          $lookup: {
            from: 'shopcategories',
            localField: 'subcategory.categoryId',
            foreignField: '_id',
            as: 'category'
          }
        },
        { $unwind: '$category' },

        // Group by category
        {
          $group: {
            _id: '$category._id',
            name: { $first: '$category.name' },
            position: { $first: '$category.position' },
            productCount: { $sum: '$totalQuantity' },
            subcategoryIds: { $addToSet: '$subcategory._id' }
          }
        },

        // Final projection
        {
          $project: {
            _id: 1,
            name: 1,
            position: 1,
            productCount: 1,
            subcategoryCount: { $size: '$subcategoryIds' }
          }
        },

        // Sort by position
        { $sort: { position: 1 } }
      ]);

      return categories;
    } catch (error) {
      logger.error('Error getting inventory categories', error, {
        module: 'ShopRepository',
        function: 'getInventoryCategories',
        userId
      });
      throw error;
    }
  }

  /**
   * Get inventory categories with detailed subcategories for overview display
   * @param {string} userId - User ID
   * @returns {Promise<Array>} Categories with subcategories
   */
  async getInventoryCategoriesWithSubcategories(userId) {
    try {
      if (!userId) {
        throw new Error('User ID is required');
      }

      // Get all user's inventory with populated data
      const inventories = await UserInventory.find({ userId, totalQuantity: { $gt: 0 } })
        .populate({
          path: 'productId',
          populate: {
            path: 'subcategoryId',
            populate: {
              path: 'categoryId',
              select: 'name position'
            }
          }
        })
        .lean();

      logger.info(`Found ${inventories.length} inventory items for user`, { userId });

      // Group by category and subcategory
      const categoryMap = new Map();

      for (const inventory of inventories) {
        const product = inventory.productId;
        if (!product || !product.subcategoryId || !product.subcategoryId.categoryId) {
          logger.warn('Invalid inventory item - missing product/subcategory/category data', {
            inventoryId: inventory._id,
            productId: inventory.productId
          });
          continue;
        }

        const category = product.subcategoryId.categoryId;
        const subcategory = product.subcategoryId;
        const categoryId = category._id.toString();
        const subcategoryId = subcategory._id.toString();

        if (!categoryMap.has(categoryId)) {
          categoryMap.set(categoryId, {
            _id: category._id,
            name: category.name,
            position: category.position,
            subcategories: new Map()
          });
        }

        const categoryData = categoryMap.get(categoryId);
        const subcategoryKey = subcategoryId;

        if (!categoryData.subcategories.has(subcategoryKey)) {
          categoryData.subcategories.set(subcategoryKey, {
            _id: subcategory._id,
            name: subcategory.name,
            position: subcategory.position,
            productCount: 0
          });
        }

        // Add total quantity to subcategory count
        const subcategoryData = categoryData.subcategories.get(subcategoryKey);
        subcategoryData.productCount += inventory.totalQuantity;
      }

      // Convert to array format and filter out empty subcategories
      const categories = Array.from(categoryMap.values())
        .map(category => ({
          ...category,
          subcategories: Array.from(category.subcategories.values())
            .filter(subcategory => subcategory.productCount > 0) // Only show subcategories with products
            .sort((a, b) => a.position - b.position)
        }))
        .filter(category => category.subcategories.length > 0) // Only show categories with subcategories
        .sort((a, b) => a.position - b.position);

      return categories;
    } catch (error) {
      logger.error('Error getting inventory categories with subcategories', error, {
        module: 'ShopRepository',
        function: 'getInventoryCategoriesWithSubcategories',
        userId
      });
      throw error;
    }
  }

  /**
   * Get inventory subcategories for user in a specific category
   * @param {string} userId - User ID
   * @param {string} categoryId - Category ID
   * @returns {Promise<Array>} Array of subcategories with product count
   */
  async getInventorySubcategories(userId, categoryId) {
    try {
      if (!userId || !categoryId) {
        throw new Error('User ID and Category ID are required');
      }

      // Query from UserInventory with product population to get subcategory info
      const subcategories = await UserInventory.aggregate([
        // Match user's inventory
        { $match: { userId, totalQuantity: { $gt: 0 } } },

        // Lookup product info
        {
          $lookup: {
            from: 'shopproducts',
            localField: 'productId',
            foreignField: '_id',
            as: 'product'
          }
        },
        { $unwind: '$product' },

        // Lookup subcategory info
        {
          $lookup: {
            from: 'shopsubcategories',
            localField: 'product.subcategoryId',
            foreignField: '_id',
            as: 'subcategory'
          }
        },
        { $unwind: '$subcategory' },

        // Filter by category
        {
          $match: {
            'subcategory.categoryId': new mongoose.Types.ObjectId(categoryId)
          }
        },

        // Group by subcategory
        {
          $group: {
            _id: '$subcategory._id',
            name: { $first: '$subcategory.name' },
            position: { $first: '$subcategory.position' },
            productCount: { $sum: '$totalQuantity' }
          }
        },

        // Final projection
        {
          $project: {
            _id: 1,
            name: 1,
            position: 1,
            productCount: 1
          }
        },

        // Sort by position
        { $sort: { position: 1 } }
      ]);

      return subcategories;
    } catch (error) {
      logger.error('Error getting inventory subcategories', error, {
        module: 'ShopRepository',
        function: 'getInventorySubcategories',
        userId,
        categoryId
      });
      throw error;
    }
  }

  /**
   * Get inventory products for user in a specific subcategory with pagination
   * @param {string} userId - User ID
   * @param {string} subcategoryId - Subcategory ID
   * @param {number} page - Page number (1-based)
   * @param {number} limit - Items per page
   * @returns {Promise<Object>} Paginated result with products, total count, total pages
   */
  async getInventoryProducts(
    userId,
    subcategoryId,
    page = 1,
    limit = SHOP_CONFIG.PRODUCTS_PER_PAGE
  ) {
    try {
      if (!userId || !subcategoryId) {
        throw new Error('User ID and Subcategory ID are required');
      }

      const skip = (page - 1) * limit;

      // Query from UserInventory with pagination
      const result = await UserInventory.aggregate([
        // Match user's inventory in specific subcategory
        { $match: { userId, totalQuantity: { $gt: 0 } } },

        // Lookup product info and filter by subcategory
        {
          $lookup: {
            from: 'shopproducts',
            let: { productId: '$productId' },
            pipeline: [
              {
                $match: {
                  $expr: { $eq: ['$_id', '$$productId'] },
                  subcategoryId: new mongoose.Types.ObjectId(subcategoryId)
                }
              }
            ],
            as: 'product'
          }
        },
        { $unwind: '$product' },

        // Add computed fields
        {
          $addFields: {
            'product.versions': '$versions',
            'product.totalQuantity': '$totalQuantity'
          }
        },

        // Group to handle pagination
        {
          $group: {
            _id: null,
            products: { $push: '$product' },
            totalCount: { $sum: 1 }
          }
        },

        // Apply pagination
        {
          $project: {
            products: { $slice: ['$products', skip, limit] },
            totalCount: 1
          }
        }
      ]);

      const data = result[0] || { products: [], totalCount: 0 };
      const totalPages = Math.ceil(data.totalCount / limit);

      // Populate version names for products that have versions
      for (const product of data.products) {
        if (product.hasVersions && product.versions.some(v => v.versionId)) {
          const versionIds = product.versions.filter(v => v.versionId).map(v => v.versionId);

          if (versionIds.length > 0) {
            const versionDocs = await ShopProductVersion.find({
              _id: { $in: versionIds }
            })
              .select('versionName')
              .lean();

            const versionMap = new Map(versionDocs.map(v => [v._id.toString(), v.versionName]));

            // Update versions with names
            product.versions = product.versions.map(v => ({
              ...v,
              versionName: v.versionId ? versionMap.get(v.versionId.toString()) : null
            }));
          }
        }
      }

      return {
        products: data.products,
        currentPage: page,
        totalPages,
        totalProducts: data.totalCount,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1
      };
    } catch (error) {
      logger.error('Error getting inventory products', error, {
        module: 'ShopRepository',
        function: 'getInventoryProducts',
        userId,
        subcategoryId,
        page,
        limit
      });
      throw error;
    }
  }

  /**
   * Get inventory products for user in category (across all subcategories)
   * @param {string} userId - User ID
   * @param {string} categoryId - Category ID
   * @param {number} page - Page number
   * @param {number} limit - Items per page
   * @returns {Promise<Object>} Paginated products result
   */
  async getInventoryProductsByCategory(
    userId,
    categoryId,
    page = 1,
    limit = SHOP_CONFIG.PRODUCTS_PER_PAGE
  ) {
    try {
      if (!userId || !categoryId) {
        throw new Error('User ID and Category ID are required');
      }

      const skip = (page - 1) * limit;

      // Query from UserInventory with pagination
      const result = await UserInventory.aggregate([
        // Match user's inventory
        { $match: { userId, totalQuantity: { $gt: 0 } } },

        // Lookup product info
        {
          $lookup: {
            from: 'shopproducts',
            localField: 'productId',
            foreignField: '_id',
            as: 'product'
          }
        },
        { $unwind: '$product' },

        // Lookup subcategory and category info
        {
          $lookup: {
            from: 'shopsubcategories',
            localField: 'product.subcategoryId',
            foreignField: '_id',
            as: 'subcategory'
          }
        },
        { $unwind: '$subcategory' },

        // Filter by category
        {
          $match: {
            'subcategory.categoryId': new mongoose.Types.ObjectId(categoryId)
          }
        },

        // Add computed fields
        {
          $addFields: {
            'product.versions': '$versions',
            'product.totalQuantity': '$totalQuantity'
          }
        },

        // Group to handle pagination
        {
          $group: {
            _id: null,
            products: { $push: '$product' },
            totalCount: { $sum: 1 }
          }
        },

        // Apply pagination
        {
          $project: {
            products: { $slice: ['$products', skip, limit] },
            totalCount: 1
          }
        }
      ]);

      const data = result[0] || { products: [], totalCount: 0 };
      const totalPages = Math.ceil(data.totalCount / limit);

      // Populate version names for products that have versions
      for (const product of data.products) {
        if (product.hasVersions && product.versions.some(v => v.versionId)) {
          const versionIds = product.versions.filter(v => v.versionId).map(v => v.versionId);

          if (versionIds.length > 0) {
            const versionDocs = await ShopProductVersion.find({
              _id: { $in: versionIds }
            })
              .select('versionName')
              .lean();

            const versionMap = new Map(versionDocs.map(v => [v._id.toString(), v.versionName]));

            // Update versions with names
            product.versions = product.versions.map(v => ({
              ...v,
              versionName: v.versionId ? versionMap.get(v.versionId.toString()) : null
            }));
          }
        }
      }

      return {
        products: data.products,
        currentPage: page,
        totalPages,
        totalProducts: data.totalCount,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1
      };
    } catch (error) {
      logger.error('Error getting inventory products by category', error, {
        module: 'ShopRepository',
        function: 'getInventoryProductsByCategory',
        userId,
        categoryId,
        page,
        limit
      });
      throw error;
    }
  }
}

export const shopRepository = new ShopRepository();
