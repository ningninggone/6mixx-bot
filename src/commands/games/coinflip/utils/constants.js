/**
 * Mapping từ tên mặt (lowercase) sang thông tin mặt
 */
export const FACES = {
  matngua: {
    id: 'matngua',
    name: 'Mặt Ngửa',
    emoji: '<a:mixxcoin_matngua:1440939638712963164>'
  },
  matsap: {
    id: 'matsap',
    name: 'Mặt Sấp',
    emoji: '<a:mixxcoin_matsap:1440939561390837881>'
  }
};

/**
 * Mapping từ alias về face chính
 */
export const FACE_ALIASES = {
  ngua: 'matngua',
  matngua: 'matngua',
  sap: 'matsap',
  matsap: 'matsap'
};

/**
 * Danh sách tất cả các mặt hợp lệ
 */
export const VALID_FACES = Object.keys(FACES);

/**
 * Normalize alias về face chính
 * @param {string} face - Tên mặt hoặc alias (case-insensitive)
 * @returns {string|null} Face chính hoặc null nếu không hợp lệ
 */
export function normalizeFace(face) {
  if (!face) return null;
  const normalized = face.toLowerCase().trim();
  return FACE_ALIASES[normalized] || null;
}

/**
 * Kiểm tra mặt có hợp lệ không
 * @param {string} face - Tên mặt (case-insensitive)
 * @returns {boolean}
 */
export function isValidFace(face) {
  return normalizeFace(face) !== null;
}

/**
 * Lấy emoji của mặt
 * @param {string} face - Tên mặt (case-insensitive)
 * @returns {string|null}
 */
export function getFaceEmoji(face) {
  const normalized = normalizeFace(face);
  if (!normalized) return null;
  return FACES[normalized].emoji;
}

/**
 * Lấy tên hiển thị của mặt
 * @param {string} face - Tên mặt (case-insensitive)
 * @returns {string|null}
 */
export function getFaceName(face) {
  const normalized = normalizeFace(face);
  if (!normalized) return null;
  return FACES[normalized].name;
}
