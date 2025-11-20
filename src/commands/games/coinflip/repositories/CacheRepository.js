/**
 * Quản lý lock trong memory để tránh spam đồng thời
 *
 * Cơ chế hoạt động:
 * - Mỗi userId có một Promise chain
 * - Các request mới sẽ chờ request trước hoàn thành
 * - Tự động cleanup khi không còn pending requests
 */
class CacheRepository {
  // Map userId -> Promise (lock chain)
  #locks = new Map();

  /**
   * Kiểm tra user có đang bị lock không
   * Dùng để check nhanh trước khi vào withLock
   */
  isLocked(userId) {
    return this.#locks.has(userId);
  }

  /**
   * Thực thi function với lock để tránh spam đồng thời
   *
   * Cơ chế queue:
   * - Request đầu tiên: tạo Promise.resolve() làm lock đầu
   * - Request sau: chain vào lock hiện tại bằng .then()
   * - Tự động cleanup: chỉ xóa lock nếu không còn request nào đang chờ
   */
  async withLock(userId, fn) {
    // Lấy lock hiện tại hoặc tạo mới
    let lock = this.#locks.get(userId);
    if (!lock) {
      // Chưa có lock, tạo lock đầu tiên
      lock = Promise.resolve();
      this.#locks.set(userId, lock);
    }

    // Tạo lock mới chain vào lock cũ (queue mechanism)
    const newLock = lock.then(async () => {
      try {
        return await fn();
      } finally {
        // Cleanup: chỉ xóa nếu không còn request nào đang chờ
        // (kiểm tra xem lock hiện tại có phải là lock này không)
        const currentLock = this.#locks.get(userId);
        if (currentLock === newLock) {
          // Không còn request nào đang chờ, xóa lock
          this.#locks.delete(userId);
        }
      }
    });

    // Update lock mới vào Map
    this.#locks.set(userId, newLock);
    return newLock;
  }

  /**
   * Xóa lock của user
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
   */
  getLockCount() {
    return this.#locks.size;
  }
}

export const cacheRepository = new CacheRepository();

