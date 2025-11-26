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
import { ShopOrder } from '../../../database/models/ShopOrder.js';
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
      shopCache.set(cacheKey, categories, 30 * 60 * 1000);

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
      shopCache.set(cacheKey, subcategories, 15 * 60 * 1000);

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
        shopCache.set(cacheKey, product, 10 * 60 * 1000);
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
        shopCache.set(cacheKey, versions, 20 * 60 * 1000);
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

        // Create coin transaction
        const transaction = await CoinTransaction.create([{
          fromUserId: userId,
          toUserId: null,
          amount: totalCost,
          type: SHOP_CONFIG.PURCHASE_TRANSACTION_TYPE,
          description: SHOP_CONFIG.TRANSACTION_DESCRIPTION_FORMAT
            .replace('${productName}', product.name)
            .replace('${quantity}', quantity)
        }], { session });

        // Debug: Log product info
        logger.info('Purchase product info', {
          productId: product._id,
          productName: product.name,
          productCode: product.code,
          hasSubcategoryId: !!product.subcategoryId,
          module: 'ShopRepository',
          function: 'executePurchase'
        });

        // Get category and subcategory info
        const populatedProduct = await ShopProduct.findById(product._id)
          .populate({
            path: 'subcategoryId',
            populate: {
              path: 'categoryId'
            }
          })
          .lean();

        if (!populatedProduct) {
          throw new Error(`Product not found: ${product._id}`);
        }

        if (!populatedProduct.subcategoryId) {
          throw new Error(`Product has no subcategory: ${product.name} (${product.code})`);
        }

        if (!populatedProduct.subcategoryId.categoryId) {
          throw new Error(`Subcategory has no category: ${populatedProduct.subcategoryId.name}`);
        }

        // Generate random versions and count them
        const versionCounts = new Map();
        for (let i = 0; i < quantity; i++) {
          let versionId = null;

          // If product has versions, assign a random version
          if (product.hasVersions && allVersions.length > 0) {
            const randomVersion = allVersions[Math.floor(Math.random() * allVersions.length)];
            versionId = randomVersion._id.toString();
          }

          const key = versionId || 'no_version';
          versionCounts.set(key, (versionCounts.get(key) || 0) + 1);
        }

        // Create versions array
        const orderVersions = [];
        for (const [versionId, count] of versionCounts) {
          if (versionId !== 'no_version') {
            orderVersions.push({
              versionId: versionId,
              quantity: count
            });
          }
        }

        // Create shop order with denormalized data
        let shopOrder;
        try {
          // For shop purchase, totalQuantity is always the quantity parameter
          // regardless of whether versions are generated or not
          const totalQuantity = quantity;

          shopOrder = await ShopOrder.create([{
            userId,
            categoryId: populatedProduct.subcategoryId.categoryId._id,
            subcategoryId: populatedProduct.subcategoryId._id,
            productId: product._id,
            versions: orderVersions,
            totalQuantity: totalQuantity,
            totalAmount: Math.round(totalCost)
          }], { session });

          logger.info('ShopOrder created successfully', {
            orderId: shopOrder[0]._id.toString(),
            userId,
            productId: product._id,
            totalCost
          });
        } catch (createError) {
          logger.error('Failed to create ShopOrder', createError, {
            userId,
            productId: product._id,
            categoryId: populatedProduct?.subcategoryId?.categoryId?._id,
            subcategoryId: populatedProduct?.subcategoryId?._id,
            totalCost,
            versions: orderVersions
          });
          throw createError;
        }

        result = {
          transactionId: transaction[0]._id.toString(),
          orderId: shopOrder[0]._id.toString(),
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

      // Query from ShopOrder (denormalized - no joins needed!)
      const categories = await ShopOrder.aggregate([
        // Match user's orders
        { $match: { userId } },

        // Unwind versions array to count quantities
        { $unwind: '$versions' },

        // Group by category
        {
          $group: {
            _id: '$categoryId',
            name: { $first: '$categoryId' }, // Will be populated
            position: { $first: '$categoryId' }, // Will be populated
            productCount: { $sum: '$versions.quantity' },
            subcategoryIds: { $addToSet: '$subcategoryId' }
          }
        },

        // Populate category info
        {
          $lookup: {
            from: 'shopcategories',
            localField: '_id',
            foreignField: '_id',
            as: 'category'
          }
        },
        { $unwind: '$category' },

        // Final projection
        {
          $project: {
            _id: '$category._id',
            name: '$category.name',
            position: '$category.position',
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

      // Get all user's orders with populated data
      const orders = await ShopOrder.find({ userId }).lean()
        .populate('categoryId', 'name position')
        .populate('subcategoryId', 'name position')
        .lean();

      logger.info(`Found ${orders.length} orders for inventory`, { userId });

      // Group by category and subcategory
      const categoryMap = new Map();

      for (const order of orders) {
        const categoryId = order.categoryId._id.toString();
        const subcategoryId = order.subcategoryId._id.toString();

        logger.info(`Processing order: category=${order.categoryId.name}, subcategory=${order.subcategoryId.name}, versions=${order.versions.length}`, {
          categoryId,
          subcategoryId,
          totalQuantity: order.versions.reduce((sum, version) => sum + version.quantity, 0)
        });

        if (!categoryMap.has(categoryId)) {
          categoryMap.set(categoryId, {
            _id: order.categoryId._id,
            name: order.categoryId.name,
            position: order.categoryId.position,
            subcategories: new Map()
          });
        }

        const category = categoryMap.get(categoryId);
        const subcategoryKey = subcategoryId;

        if (!category.subcategories.has(subcategoryKey)) {
          category.subcategories.set(subcategoryKey, {
            _id: order.subcategoryId._id,
            name: order.subcategoryId.name,
            position: order.subcategoryId.position,
            productCount: 0
          });
          logger.info(`Created new subcategory entry: ${order.subcategoryId.name}`);
        }

        // Count total products in this subcategory
        const subcategory = category.subcategories.get(subcategoryKey);
        subcategory.productCount += order.totalQuantity;
        logger.info(`Updated ${order.subcategoryId.name} count: +${order.totalQuantity} = ${subcategory.productCount}`);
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

      // Query from ShopOrder (super fast - no joins!)
      const subcategories = await ShopOrder.aggregate([
        // Match user's orders in specific category
        { $match: { userId, categoryId: new mongoose.Types.ObjectId(categoryId) } },

        // Unwind versions to count quantities
        { $unwind: '$versions' },

        // Group by subcategory
        {
          $group: {
            _id: '$subcategoryId',
            name: { $first: '$subcategoryId' }, // Will be populated
            position: { $first: '$subcategoryId' }, // Will be populated
            productCount: { $sum: '$versions.quantity' }
          }
        },

        // Populate subcategory info
        {
          $lookup: {
            from: 'shopsubcategories',
            localField: '_id',
            foreignField: '_id',
            as: 'subcategory'
          }
        },
        { $unwind: '$subcategory' },

        // Final projection
        {
          $project: {
            _id: '$subcategory._id',
            name: '$subcategory.name',
            position: '$subcategory.position',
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
  async getInventoryProducts(userId, subcategoryId, page = 1, limit = 10) {
    try {
      if (!userId || !subcategoryId) {
        throw new Error('User ID and Subcategory ID are required');
      }

      const skip = (page - 1) * limit;

      // Query from ShopOrder with pagination (much simpler!)
      console.log('DEBUG getInventoryProducts:', {
        userId,
        subcategoryId,
        subcategoryIdType: typeof subcategoryId
      });

      // Get all orders for this subcategory (both with and without versions)
      const orders = await ShopOrder.find({
        userId,
        subcategoryId: new mongoose.Types.ObjectId(subcategoryId)
      }).populate('productId').sort({ createdAt: -1 }).lean();

      console.log('DEBUG orders found for subcategory:', orders.length);

      // Process orders to create product entries
      const productMap = new Map();

      for (const order of orders) {
        const productId = order.productId._id.toString();

        if (!productMap.has(productId)) {
          productMap.set(productId, {
            _id: order.productId._id,
            name: order.productId.name,
            code: order.productId.code,
            price: order.productId.price,
            dailyIncome: order.productId.dailyIncome,
            hasVersions: order.productId.hasVersions,
            totalQuantity: 0,
            versions: []
          });
        }

        const product = productMap.get(productId);
        product.totalQuantity += order.totalQuantity;

        // Add versions from this order
        if (order.versions && order.versions.length > 0) {
          for (const version of order.versions) {
            product.versions.push({
              versionId: version.versionId,
              quantity: version.quantity
            });
          }
        } else if (order.totalQuantity > 0) {
          // For orders without versions, add a null version entry
          product.versions.push({
            versionId: null,
            quantity: order.totalQuantity
          });
        }
      }

      // Convert to array and populate version names if needed
      const productsWithVersions = Array.from(productMap.values());

      // Populate version names for products that have versions
      for (const product of productsWithVersions) {
        if (product.hasVersions && product.versions.some(v => v.versionId)) {
          const versionIds = product.versions
            .filter(v => v.versionId)
            .map(v => v.versionId);

          if (versionIds.length > 0) {
            const versionDocs = await ShopProductVersion.find({
              _id: { $in: versionIds }
            }).select('versionName').lean();

            const versionMap = new Map(
              versionDocs.map(v => [v._id.toString(), v.versionName])
            );

            // Update versions with names
            product.versions = product.versions.map(v => ({
              ...v,
              versionName: v.versionId ? versionMap.get(v.versionId.toString()) : null
            }));
          }
        }
      }

      // Apply pagination
      const totalProducts = productsWithVersions.length;
      const totalPages = Math.ceil(totalProducts / limit);
      const paginatedProducts = productsWithVersions.slice(skip, skip + limit);

      console.log('DEBUG getInventoryProducts result:', {
        foundProducts: totalProducts,
        subcategoryId,
        userId
      });

      return {
        products: paginatedProducts,
        currentPage: page,
        totalPages,
        totalProducts,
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
  async getInventoryProductsByCategory(userId, categoryId, page = 1, limit = 10) {
    try {
      if (!userId || !categoryId) {
        throw new Error('User ID and Category ID are required');
      }

      const skip = (page - 1) * limit;

      // Get all orders for this category (across all subcategories)
      const orders = await ShopOrder.find({
        userId,
        categoryId: new mongoose.Types.ObjectId(categoryId)
      }).populate('productId').sort({ createdAt: -1 }).lean();

      console.log(`DEBUG getInventoryProductsByCategory: Found ${orders.length} orders for category`);

      // Process orders to create product entries
      const productMap = new Map();

      for (const order of orders) {
        const productId = order.productId._id.toString();

        if (!productMap.has(productId)) {
          productMap.set(productId, {
            _id: order.productId._id,
            name: order.productId.name,
            code: order.productId.code,
            price: order.productId.price,
            dailyIncome: order.productId.dailyIncome,
            hasVersions: order.productId.hasVersions,
            totalQuantity: 0,
            versions: []
          });
        }

        const product = productMap.get(productId);
        product.totalQuantity += order.totalQuantity;

        // Add versions from this order
        if (order.versions && order.versions.length > 0) {
          for (const version of order.versions) {
            product.versions.push({
              versionId: version.versionId,
              quantity: version.quantity
            });
          }
        } else if (order.totalQuantity > 0) {
          // For orders without versions, add a null version entry
          product.versions.push({
            versionId: null,
            quantity: order.totalQuantity
          });
        }
      }

      // Convert to array and populate version names if needed
      const productsWithVersions = Array.from(productMap.values());

      // Populate version names for products that have versions
      for (const product of productsWithVersions) {
        if (product.hasVersions && product.versions.some(v => v.versionId)) {
          const versionIds = product.versions
            .filter(v => v.versionId)
            .map(v => v.versionId);

          if (versionIds.length > 0) {
            const versionDocs = await ShopProductVersion.find({
              _id: { $in: versionIds }
            }).select('versionName').lean();

            const versionMap = new Map(
              versionDocs.map(v => [v._id.toString(), v.versionName])
            );

            // Update versions with names
            product.versions = product.versions.map(v => ({
              ...v,
              versionName: v.versionId ? versionMap.get(v.versionId.toString()) : null
            }));
          }
        }
      }

      // Apply pagination
      const totalProducts = productsWithVersions.length;
      const totalPages = Math.ceil(totalProducts / limit);
      const paginatedProducts = productsWithVersions.slice(skip, skip + limit);

      console.log(`DEBUG getInventoryProductsByCategory result: ${totalProducts} products, page ${page}/${totalPages}`);

      return {
        products: paginatedProducts,
        currentPage: page,
        totalPages,
        totalProducts,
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
