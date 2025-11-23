import { EmbedBuilder } from 'discord.js';
import { EMBED_COLORS } from '../../config/embeds.js';

// Constants for embed types
const EMBED_TYPES = {
  SUCCESS: 'SUCCESS',
  ERROR: 'ERROR',
  WARNING: 'WARNING',
  INFO: 'INFO'
};

/**
 * @typedef {Object} EmbedOptions
 * @property {string} title - Tiêu đề embed
 * @property {string} [description] - Mô tả embed (tùy chọn)
 * @property {Object[]} [fields] - Các field bổ sung (tùy chọn)
 * @property {Object} [footer] - Footer custom (tùy chọn)
 * @property {boolean} [hasTimestamp] - Thêm timestamp nếu true (tùy chọn)
 * @property {string} [thumbnail] - Link ảnh thumbnail (tùy chọn)
 * @property {number|string} [color] - Mã màu custom (tùy chọn)
 */

/**
 * Factory function để tạo embed với type và options
 * @param {string} type - Loại embed (SUCCESS|ERROR|WARNING|INFO)
 * @param {Object} options - Các tùy chọn embed
 * @returns {EmbedBuilder}
 */
const createTypedEmbed = (type, options) => {
  if (!options || typeof options !== 'object') {
    throw new Error(`Embed options must be an object. Received: ${typeof options}`);
  }

  return createEmbed({
    ...options,
    type,
    // Ưu tiên custom color, fallback to type color
    color: options.color !== undefined ? options.color : EMBED_COLORS[type]
  });
};

/**
 * Tạo success embed
 * @param {EmbedOptions} options - Các tùy chọn embed
 * @returns {EmbedBuilder}
 */
export const createSuccessEmbed = options => createTypedEmbed(EMBED_TYPES.SUCCESS, options);

/**
 * Tạo error embed
 * @param {EmbedOptions} options - Các tùy chọn embed
 * @returns {EmbedBuilder}
 */
export const createErrorEmbed = options => createTypedEmbed(EMBED_TYPES.ERROR, options);

/**
 * Tạo warning embed
 * @param {EmbedOptions} options - Các tùy chọn embed
 * @returns {EmbedBuilder}
 */
export const createWarningEmbed = options => createTypedEmbed(EMBED_TYPES.WARNING, options);

/**
 * Tạo info embed
 * @param {EmbedOptions} options - Các tùy chọn embed
 * @returns {EmbedBuilder}
 */
export const createInfoEmbed = options => createTypedEmbed(EMBED_TYPES.INFO, options);

/**
 * Tạo embed với validation và error handling tốt hơn
 * @param {Object} options - Các tùy chọn embed
 * @param {string} [options.type='INFO'] - Loại embed (SUCCESS|ERROR|WARNING|INFO)
 * @param {string} [options.title] - Tiêu đề
 * @param {string} [options.description] - Mô tả
 * @param {Object[]} [options.fields] - Các fields
 * @param {Object} [options.footer] - Footer
 * @param {boolean} [options.hasTimestamp] - Có timestamp không
 * @param {string} [options.thumbnail] - Thumbnail URL
 * @param {number|string} [options.color] - Màu custom
 * @returns {EmbedBuilder}
 * @throws {Error} Nếu validation fail
 */
export function createEmbed(options) {
  // Input validation
  if (!options || typeof options !== 'object') {
    throw new Error(`Options must be an object. Received: ${typeof options}`);
  }

  const {
    type = EMBED_TYPES.INFO,
    title,
    description,
    fields,
    footer,
    hasTimestamp = false,
    thumbnail,
    color
  } = options;

  // Validate embed type
  if (!Object.values(EMBED_TYPES).includes(type)) {
    throw new Error(
      `Invalid embed type: ${type}. Must be one of: ${Object.values(EMBED_TYPES).join(', ')}`
    );
  }

  // Validate and clean inputs
  const cleanTitle = validateString(title, 'title');
  const cleanDescription = validateString(description, 'description');
  const cleanThumbnail = validateUrl(thumbnail, 'thumbnail');
  const cleanFields = validateFields(fields);
  const cleanFooter = validateFooter(footer);

  // Validate required content
  if (!cleanTitle && !cleanDescription) {
    throw new Error(
      `Embed must have at least a title or description. Received: ${JSON.stringify({ title, description })}`
    );
  }

  // Determine color with priority: custom > type default > INFO fallback
  const embedColor = color !== undefined ? color : EMBED_COLORS[type] || EMBED_COLORS.INFO;

  // Create embed with fluent API for better readability
  const embed = new EmbedBuilder().setColor(embedColor);

  // Set title if valid
  if (cleanTitle) {
    embed.setTitle(cleanTitle);
  }

  // Set description if valid
  if (cleanDescription) {
    embed.setDescription(cleanDescription);
  }

  // Add optional properties
  if (cleanThumbnail) embed.setThumbnail(cleanThumbnail);
  if (cleanFields && cleanFields.length > 0) embed.addFields(cleanFields);
  if (cleanFooter) embed.setFooter(cleanFooter);
  if (hasTimestamp) embed.setTimestamp();

  return embed;
}

/**
 * Validate và clean string input
 * @param {any} value - Giá trị cần validate
 * @param {string} fieldName - Tên field để error message
 * @returns {string|null} String đã clean hoặc null
 */
function validateString(value, fieldName) {
  if (value === null || value === undefined) return null;
  if (typeof value !== 'string') {
    throw new Error(`${fieldName} must be a string. Received: ${typeof value}`);
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

/**
 * Validate URL string
 * @param {any} value - Giá trị cần validate
 * @param {string} fieldName - Tên field để error message
 * @returns {string|null} URL đã validate hoặc null
 */
function validateUrl(value, fieldName) {
  const cleanValue = validateString(value, fieldName);
  if (!cleanValue) return null;

  // Basic URL validation
  try {
    new URL(cleanValue);
    return cleanValue;
  } catch {
    throw new Error(`${fieldName} must be a valid URL. Received: ${cleanValue}`);
  }
}

/**
 * Validate fields array
 * @param {any} fields - Fields cần validate
 * @returns {Object[]|null} Fields đã validate hoặc null
 */
function validateFields(fields) {
  if (!fields) return null;
  if (!Array.isArray(fields)) {
    throw new Error(`fields must be an array. Received: ${typeof fields}`);
  }
  if (fields.length === 0) return null;

  // Validate each field has required properties
  for (const [index, field] of fields.entries()) {
    if (!field || typeof field !== 'object') {
      throw new Error(`Field at index ${index} must be an object`);
    }
    if (!field.name || !field.value) {
      throw new Error(`Field at index ${index} must have 'name' and 'value' properties`);
    }
  }

  return fields;
}

/**
 * Validate footer object
 * @param {any} footer - Footer cần validate
 * @returns {Object|null} Footer đã validate hoặc null
 */
function validateFooter(footer) {
  if (!footer) return null;
  if (typeof footer !== 'object') {
    throw new Error(`footer must be an object. Received: ${typeof footer}`);
  }
  return footer;
}
