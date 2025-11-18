/**
 * Baucua Constants
 * Emoji IDs and face names mapping
 */

// ============================================
// FACE EMOJI MAPPING
// ============================================

/**
 * Mapping từ tên mặt (lowercase) sang emoji ID
 */
export const FACE_EMOJIS = {
  cua: '<:cua:1440197364320309358>',
  bau: '<:bau:1440197371052036206>',
  tom: '<:tom:1440197373165965373>',
  nai: '<:nai:1440197362353049775>',
  ca: '<:ca:1440197366060683364>',
  ga: '<:ga:1440197367818358884>'
};

/**
 * Mapping từ tên mặt sang tên hiển thị
 */
export const FACE_NAMES = {
  cua: 'Cua',
  bau: 'Bầu',
  tom: 'Tôm',
  nai: 'Nai',
  ca: 'Cá',
  ga: 'Gà'
};

/**
 * Danh sách tất cả các mặt hợp lệ
 */
export const VALID_FACES = Object.keys(FACE_EMOJIS);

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
  return FACE_EMOJIS[face.toLowerCase()];
}

/**
 * Lấy tên hiển thị của mặt
 * @param {string} face - Tên mặt (case-insensitive)
 * @returns {string|null}
 */
export function getFaceName(face) {
  if (!isValidFace(face)) return null;
  return FACE_NAMES[face.toLowerCase()];
}
