/**
 * Baucua Constants
 * Emoji IDs and face names mapping
 */

// ============================================
// FACE EMOJI MAPPING
// ============================================

/**
 * Mapping từ tên mặt (lowercase) sang thông tin mặt
 */
export const FACES = {
  cua: {
    id: 'cua',
    name: 'Cua',
    emoji: '<:cua:1440197364320309358>'
  },
  bau: {
    id: 'bau',
    name: 'Bầu',
    emoji: '<:bau:1440197371052036206>'
  },
  tom: {
    id: 'tom',
    name: 'Tôm',
    emoji: '<:tom:1440197373165965373>'
  },
  nai: {
    id: 'nai',
    name: 'Nai',
    emoji: '<:nai:1440197362353049775>'
  },
  ca: {
    id: 'ca',
    name: 'Cá',
    emoji: '<:ca:1440197366060683364>'
  },
  ga: {
    id: 'ga',
    name: 'Gà',
    emoji: '<:ga:1440197367818358884>'
  }
};

/**
 * Danh sách tất cả các mặt hợp lệ
 */
export const VALID_FACES = Object.keys(FACES);

/**
 * Kiểm tra mặt có hợp lệ không
 * @param {string} face - Tên mặt (case-insensitive)
 * @returns {boolean}
 */
export function isValidFace(face) {
  if (!face) return false;
  return VALID_FACES.includes(face.toLowerCase());
}

/**
 * Lấy emoji của mặt
 * @param {string} face - Tên mặt (case-insensitive)
 * @returns {string|null}
 */
export function getFaceEmoji(face) {
  if (!isValidFace(face)) return null;
  return FACES[face.toLowerCase()].emoji;
}

/**
 * Lấy tên hiển thị của mặt
 * @param {string} face - Tên mặt (case-insensitive)
 * @returns {string|null}
 */
export function getFaceName(face) {
  if (!isValidFace(face)) return null;
  return FACES[face.toLowerCase()].name;
}
