/**
 * Balo Inventory Service
 * Handles inventory data fetching and processing
 */

import { shopService } from '../../services/index.js';
import { shopCache } from '../../../../utils/shopCache.js';
import { logger } from '../../../../utils/logger.js';

// Inventory cache key
const INVENTORY_CACHE_KEY = userId => `inventory_${userId}`;

/**
 * Get user's inventory categories with caching
 * @param {string} userId - User ID
 * @returns {Promise<Array>} Array of inventory categories
 */
export async function getInventoryCategories(userId) {
  try {
    const cacheKey = INVENTORY_CACHE_KEY(userId);
    let categories = shopCache.get(cacheKey);

    if (!categories) {
      logger.info('Getting inventory categories from service', { userId });
      const result = await shopService.getUserPurchases(userId);
      if (!result.success) {
        logger.error('Failed to get user purchases', { userId, error: result.error });
        return [];
      }

      logger.info(`Processing ${result.purchases.length} purchases for categories`, { userId });

      // Group purchases by category
      const categoryMap = new Map();

      result.purchases.forEach(purchase => {
        if (!categoryMap.has(purchase.category)) {
          categoryMap.set(purchase.category, {
            name: purchase.category,
            position: purchase.categoryPosition,
            subcategories: new Map()
          });
        }

        const category = categoryMap.get(purchase.category);
        if (!category.subcategories.has(purchase.subcategory)) {
          category.subcategories.set(purchase.subcategory, {
            name: purchase.subcategory,
            position: purchase.subcategoryPosition,
            products: []
          });
        }

        category.subcategories.get(purchase.subcategory).products.push(purchase);
      });

      // Group products by productId and version within each subcategory
      categories = Array.from(categoryMap.values())
        .sort((a, b) => a.position - b.position)
        .map(category => ({
          ...category,
          subcategories: Array.from(category.subcategories.values())
            .sort((a, b) => a.position - b.position)
            .map(subcategory => ({
              ...subcategory,
              products: groupProductsByType(subcategory.products)
            }))
        }));

      logger.info(`Created ${categories.length} categories`, { userId });
      shopCache.set(cacheKey, categories);
    } else {
      logger.info('Using cached inventory categories', { userId });
    }

    return categories;
  } catch (error) {
    logger.error('Error getting inventory categories', error, {
      module: 'BaloInventoryService',
      function: 'getInventoryCategories',
      userId
    });
    return [];
  }
}

/**
 * Group products by productId and version
 * @param {Array} products - Array of products
 * @returns {Array} Grouped products
 */
function groupProductsByType(products) {
  // Use reduce for better performance and less memory allocation
  const productGroups = products.reduce((groups, product) => {
    // Group by productId only - combine all versions of the same product
    const key = product.productId;

    if (!groups.has(key)) {
      groups.set(key, {
        productId: product.productId,
        productCode: product.productCode || 'N/A',
        productName: product.productName || 'Unknown Product',
        category: product.category,
        subcategory: product.subcategory,
        price: product.price || 0,
        dailyIncome: product.dailyIncome || 0,
        totalQuantity: 0,
        totalPrice: 0,
        totalDailyIncome: 0,
        versions: new Map(), // Track quantity per version
        purchasedAt: product.purchasedAt // Keep the latest purchase date
      });
    }

    const group = groups.get(key);
    group.totalQuantity += product.quantity;
    group.totalPrice += (product.price || 0) * product.quantity;
    group.totalDailyIncome += (product.dailyIncome || 0) * product.quantity;

    // Track versions - only if versionName exists
    if (product.versionName) {
      group.versions.set(
        product.versionName,
        (group.versions.get(product.versionName) || 0) + product.quantity
      );
    }

    // Keep the latest purchase date
    if (new Date(product.purchasedAt) > new Date(group.purchasedAt)) {
      group.purchasedAt = product.purchasedAt;
    }

    return groups;
  }, new Map());

  // Convert to array and sort by product name
  return Array.from(productGroups.values())
    .sort((a, b) => a.productName.localeCompare(b.productName))
    .map(group => ({
      ...group,
      versions: Array.from(group.versions.entries()).sort(([a], [b]) => a.localeCompare(b))
    }));
}

/**
 * Get inventory products by subcategory name with pagination
 * @param {string} userId - User ID
 * @param {string} subcategoryName - Subcategory name
 * @param {number} page - Page number
 * @param {number} limit - Items per page
 * @returns {Promise<Object>} Paginated products result
 */
export async function getInventoryProducts(userId, subcategoryName, page = 1, limit = 10) {
  const cacheKey = `inventory_products_${userId}_${subcategoryName}_${page}_${limit}`;
  let result = shopCache.get(cacheKey);

  if (!result) {
    // Get user's grouped inventory and find the subcategory
    const categories = await getInventoryCategories(userId);

    let targetSubcategory = null;
    for (const category of categories) {
      for (const subcategory of category.subcategories) {
        if (subcategory.name.toLowerCase() === subcategoryName.toLowerCase()) {
          targetSubcategory = subcategory;
          break;
        }
      }
      if (targetSubcategory) break;
    }

    if (!targetSubcategory) {
      return { products: [], totalPages: 0, total: 0 };
    }

    const products = targetSubcategory.products || [];
    const skip = (page - 1) * limit;
    const paginatedProducts = products.slice(skip, skip + limit);

    const total = products.length;
    const totalPages = Math.ceil(total / limit);

    result = { products: paginatedProducts, totalPages, total };
    shopCache.set(cacheKey, result);
  }

  return result;
}
