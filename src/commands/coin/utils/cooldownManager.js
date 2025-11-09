import { COIN_CONFIG } from '../../../config/coin.js';

// Cache TTL: 24 hours (users inactive sẽ bị cleanup)
const CACHE_TTL = 24 * 60 * 60 * 1000; // 24 hours in milliseconds

// In-memory cache with TTL: userId -> { timestamp: number, expiresAt: number }
const cooldownCache = new Map();

// Load cooldown từ DB khi khởi tạo (không đồng bộ)
let isInitialized = false;
const pendingLoads = new Map(); // userId -> Promise

/**
 * Khởi tạo cooldown cache từ database
 * @param {string} userId - Discord user ID
 */
async function loadCooldownFromDb(userId) {
  try {
    const { User } = await import('../../../database/models/User.js');
    const user = await User.findOne({ userId }, 'lastCoinAwardAt').lean();
    if (user?.lastCoinAwardAt) {
      const timestamp = user.lastCoinAwardAt.getTime();
      cooldownCache.set(userId, {
        timestamp,
        expiresAt: timestamp + CACHE_TTL
      });
    }
  } catch (error) {
    console.error(`❌ Lỗi khi load cooldown từ DB cho user ${userId}:`, error);
  }
}

/**
 * Kiểm tra xem có thể award coin cho user này không
 * @param {string} userId - Discord user ID
 * @returns {Promise<boolean>} True nếu có thể award coin
 */
export async function canAwardCoin(userId) {
  // Khởi tạo nếu chưa
  if (!isInitialized) {
    if (pendingLoads.has(userId)) {
      await pendingLoads.get(userId);
    } else {
      const loadPromise = loadCooldownFromDb(userId);
      pendingLoads.set(userId, loadPromise);
      await loadPromise;
      pendingLoads.delete(userId);
    }
  }

  const cacheEntry = cooldownCache.get(userId);
  if (!cacheEntry) return true; // Chưa có cooldown

  // Check if cache entry đã expire
  const now = Date.now();
  if (cacheEntry.expiresAt < now) {
    cooldownCache.delete(userId); // Cleanup expired entry
    return true; // Không có cooldown
  }

  const cooldownEnd = cacheEntry.timestamp + COIN_CONFIG.COOLDOWN_MS;
  return now >= cooldownEnd;
}

/**
 * Cập nhật cooldown sau khi award coin thành công
 * @param {string} userId - Discord user ID
 */
export async function updateCooldown(userId) {
  const now = Date.now();
  cooldownCache.set(userId, {
    timestamp: now,
    expiresAt: now + CACHE_TTL
  });

  // Lưu vào DB (async, không chờ)
  try {
    const { User } = await import('../../../database/models/User.js');
    await User.findOneAndUpdate(
      { userId },
      { $set: { lastCoinAwardAt: new Date(now) } },
      { upsert: true, new: true }
    );
  } catch (error) {
    console.error(`❌ Lỗi khi save cooldown vào DB cho user ${userId}:`, error);
  }
}

/**
 * Lấy thời gian còn lại của cooldown (ms)
 * @param {string} userId - Discord user ID
 * @returns {Promise<number>} Thời gian còn lại (0 nếu hết cooldown)
 */
export async function getRemainingCooldown(userId) {
  const canAward = await canAwardCoin(userId);
  if (canAward) return 0;

  const cacheEntry = cooldownCache.get(userId);
  if (!cacheEntry) return 0;

  const now = Date.now();
  const cooldownEnd = cacheEntry.timestamp + COIN_CONFIG.COOLDOWN_MS;
  const remaining = cooldownEnd - now;

  return Math.max(0, remaining);
}

/**
 * Cleanup expired cache entries
 */
function cleanupExpiredCache() {
  const now = Date.now();
  let cleanedCount = 0;

  for (const [userId, entry] of cooldownCache.entries()) {
    if (entry.expiresAt < now) {
      cooldownCache.delete(userId);
      cleanedCount++;
    }
  }

  if (cleanedCount > 0) {
    console.log(`🧹 Cleaned ${cleanedCount} expired cooldown cache entries`);
  }
}

// Cleanup mỗi giờ (60 phút)
setInterval(cleanupExpiredCache, 60 * 60 * 1000);

/**
 * Clear cache (cho testing hoặc maintenance)
 * @param {string} [userId] - User cụ thể hoặc tất cả
 */
export function clearCooldownCache(userId) {
  if (userId) {
    cooldownCache.delete(userId);
  } else {
    cooldownCache.clear();
  }
}

/**
 * Lấy stats cache (for monitoring)
 * @returns {Object} Cache statistics
 */
export function getCooldownCacheStats() {
  return {
    cachedUsers: cooldownCache.size,
    cacheTTL: CACHE_TTL,
    isInitialized
  };
}
