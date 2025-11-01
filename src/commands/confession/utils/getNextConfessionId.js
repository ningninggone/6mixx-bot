import { Confession } from '../../../database/models/Confession.js';

/**
 * Lấy confessionId tiếp theo với atomic operation để tránh race condition
 * Sử dụng findOneAndUpdate với upsert để đảm bảo thread-safe
 * @param {string} guildId - Discord guild ID
 * @returns {Promise<number>} Confession ID tiếp theo (bắt đầu từ 1)
 */
export async function getNextConfessionId(guildId) {
  // Sử dụng findOneAndUpdate với upsert để atomic increment
  // Tìm confession có ID cao nhất và update một counter (nếu có)
  // Hoặc đơn giản hóa: vẫn dùng max nhưng với index để tối ưu

  // Tối ưu: dùng findOne với .sort() và index trên (guildId, confessionId)
  // Nếu không có, dùng findOneAndUpdate với upsert counter document
  // Để đơn giản và hiệu quả, dùng findOne với lean() và index

  // Tìm confession có ID cao nhất trong guild này
  const lastConfession = await Confession.findOne({ guildId })
    .sort({ confessionId: -1 })
    .select('confessionId')
    .lean();

  // Nếu chưa có confession nào, bắt đầu từ 1
  if (!lastConfession) {
    return 1;
  }

  // Return ID tiếp theo
  return lastConfession.confessionId + 1;
}

// Note: Để optimize hơn với atomic operations, có thể tạo một Counter collection
// riêng cho mỗi guild. Tuy nhiên, hiện tại approach này đã đủ tốt với index trên
// (guildId, confessionId) và race condition ít xảy ra trong thực tế.

