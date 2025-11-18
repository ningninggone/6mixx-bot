/**
 * CacheRepository - In-memory lock management for anti-spam
 * Singleton pattern
 *
 * Responsibilities:
 * - Lock mechanism để tránh spam đồng thời
 * - Không lưu DB, chỉ lock trong memory
 */
class CacheRepository {
  #locks = new Map(); // userId -> Promise

  /**
   * Kiểm tra user có đang bị lock không
   * @param {string} userId - User ID
   * @returns {boolean}
   */
  isLocked(userId) {
    return this.#locks.has(userId);
  }

  /**
   * Execute function với lock để tránh spam đồng thời
   * @param {string} userId - User ID
   * @param {Function} fn - Function cần execute trong lock
   * @returns {Promise<any>} Result từ function
   */
  async withLock(userId, fn) {
    // Lấy lock hiện tại hoặc tạo mới
    let lock = this.#locks.get(userId);
    if (!lock) {
      lock = Promise.resolve();
      this.#locks.set(userId, lock);
    }

    // Tạo promise mới chờ lock hiện tại xong
    const newLock = lock.then(async () => {
      try {
        return await fn();
      } finally {
        // Xóa lock nếu không còn pending operations
        const currentLock = this.#locks.get(userId);
        if (currentLock === newLock) {
          this.#locks.delete(userId);
        }
      }
    });

    // Update lock
    this.#locks.set(userId, newLock);

    return newLock;
  }

  /**
   * Xóa lock của user (force unlock)
   * @param {string} userId - User ID
   */
  unlock(userId) {
    this.#locks.delete(userId);
  }

  /**
   * Xóa tất cả locks
   */
  clear() {
    this.#locks.clear();
  }

  /**
   * Lấy số lượng locks hiện tại
   * @returns {number}
   */
  getLockCount() {
    return this.#locks.size;
  }
}

export const cacheRepository = new CacheRepository();
