import { Confession } from '../../../database/models/Confession.js';

/**
 * Lấy confessionId tiếp theo (max + 1)
 * @param {string} guildId - Discord guild ID
 * @returns {Promise<number>} Confession ID tiếp theo (bắt đầu từ 1)
 */
export async function getNextConfessionId(guildId) {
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

