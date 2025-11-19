/**
 * Repository quản lý trạng thái game và cơ chế lock
 */
import { BLACKJACK_CONFIG } from '../utils/config.js';

class CacheRepository {
  #games = new Map(); // userId -> gameState
  #locks = new Map(); // userId -> Promise
  #lockTimestamps = new Map(); // userId -> timestamp (để phát hiện timeout)
  #LOCK_TIMEOUT = BLACKJACK_CONFIG.LOCK_TIMEOUT;

  /**
   * Lấy trạng thái game của user
   */
  getGame(userId) {
    return this.#games.get(userId) || null;
  }

  /**
   * Lưu trạng thái game của user
   */
  setGame(userId, gameState) {
    this.#games.set(userId, gameState);
  }

  /**
   * Xóa trạng thái game của user
   */
  deleteGame(userId) {
    this.#games.delete(userId);
  }

  /**
   * Kiểm tra user có game đang chơi không
   */
  hasGame(userId) {
    return this.#games.has(userId);
  }

  /**
   * Kiểm tra user có đang bị lock không (có thao tác đang chờ)
   */
  isLocked(userId) {
    return this.#locks.has(userId);
  }

  /**
   * Thực thi function với lock để tránh thao tác đồng thời
   */
  async withLock(userId, fn) {
    // Kiểm tra và cleanup lock cũ nếu cần
    this.#checkAndCleanupStaleLock(userId);

    // Lấy lock hiện tại hoặc tạo mới
    let lock = this.#locks.get(userId);
    if (!lock) {
      lock = Promise.resolve();
      this.#locks.set(userId, lock);
      this.#lockTimestamps.set(userId, Date.now());
    }

    // Tạo promise mới chờ lock hiện tại
    const newLock = lock.then(async () => {
      try {
        // Cập nhật timestamp khi bắt đầu thao tác
        this.#lockTimestamps.set(userId, Date.now());
        return await fn();
      } catch (error) {
        // Đảm bảo lock được giải phóng ngay cả khi có lỗi
        const currentLock = this.#locks.get(userId);
        if (currentLock === newLock) {
          this.#locks.delete(userId);
          this.#lockTimestamps.delete(userId);
        }
        throw error;
      } finally {
        // Xóa lock nếu không còn thao tác nào đang chờ
        const currentLock = this.#locks.get(userId);
        if (currentLock === newLock) {
          this.#locks.delete(userId);
          this.#lockTimestamps.delete(userId);
        }
      }
    });

    // Cập nhật lock
    this.#locks.set(userId, newLock);
    this.#lockTimestamps.set(userId, Date.now());

    return newLock;
  }

  /**
   * Kiểm tra và cleanup lock cũ (lock quá thời gian timeout)
   * @private
   */
  #checkAndCleanupStaleLock(userId) {
    const timestamp = this.#lockTimestamps.get(userId);
    if (timestamp) {
      const age = Date.now() - timestamp;
      if (age > this.#LOCK_TIMEOUT) {
        // Lock đã cũ, xóa nó
        this.#locks.delete(userId);
        this.#lockTimestamps.delete(userId);
      }
    }
  }

  /**
   * Buộc unlock user (xóa lock)
   */
  unlock(userId) {
    this.#locks.delete(userId);
    this.#lockTimestamps.delete(userId);
  }

  /**
   * Xóa tất cả games và locks
   */
  clear() {
    this.#games.clear();
    this.#locks.clear();
    this.#lockTimestamps.clear();
  }

  /**
   * Cleanup tất cả lock cũ (lock quá thời gian timeout)
   * Nên được gọi định kỳ
   */
  cleanupStaleLocks() {
    const now = Date.now();
    let cleanedCount = 0;

    for (const [userId, timestamp] of this.#lockTimestamps.entries()) {
      const age = now - timestamp;
      if (age > this.#LOCK_TIMEOUT) {
        // Lock đã cũ, xóa nó
        this.#locks.delete(userId);
        this.#lockTimestamps.delete(userId);
        cleanedCount++;
      }
    }

    return cleanedCount;
  }

  /**
   * Lấy số lượng game đang chơi
   */
  getGameCount() {
    return this.#games.size;
  }

  /**
   * Lấy số lượng lock đang hoạt động
   */
  getLockCount() {
    return this.#locks.size;
  }
}

export const cacheRepository = new CacheRepository();
