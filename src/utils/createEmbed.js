import { EmbedBuilder } from 'discord.js';
import { EMBED_COLORS } from '../commands/constants/config.js';

/**
 * @param {Object} options
 * @param {string} options.title - Tiêu đề
 * @param {string} [options.description] - Mô tả (tùy chọn)
 * @param {Object[]} [options.fields] - Các field bổ sung (tùy chọn)
 * @param {Object} [options.footer] - Footer custom (tùy chọn)
 * @param {boolean} [options.hasTimestamp] - Thêm timestamp nếu true (tùy chọn)
 * @param {string} [options.thumbnail] - Link ảnh thumbnail (tùy chọn)
 * @param {number|string} [options.color] - Mã màu custom (tùy chọn)
 * @returns {EmbedBuilder}
 */
export const createSuccessEmbed = (options) =>
  createEmbed({
    ...options,
    type: 'SUCCESS',
    // Không ghi đè color nếu user đã truyền vào (ưu tiên color custom)
    color: options.color !== undefined ? options.color : EMBED_COLORS.SUCCESS,
  });

/**
 * @param {Object} options
 * @param {string} options.title - Tiêu đề
 * @param {string} [options.description] - Mô tả (tùy chọn)
 * @param {Object[]} [options.fields] - Các field bổ sung (tùy chọn)
 * @param {Object} [options.footer] - Footer custom (tùy chọn)
 * @param {boolean} [options.hasTimestamp] - Thêm timestamp nếu true (tùy chọn)
 * @param {string} [options.thumbnail] - Link ảnh thumbnail (tùy chọn)
 * @param {number|string} [options.color] - Mã màu custom (tùy chọn)
 * @returns {EmbedBuilder}
 */
export const createErrorEmbed = (options) =>
  createEmbed({
    ...options,
    type: 'ERROR',
    color: options.color !== undefined ? options.color : EMBED_COLORS.ERROR,
  });

/**
 * @param {Object} options
 * @param {string} options.title - Tiêu đề
 * @param {string} [options.description] - Mô tả (tùy chọn)
 * @param {Object[]} [options.fields] - Các field bổ sung (tùy chọn)
 * @param {Object} [options.footer] - Footer custom (tùy chọn)
 * @param {boolean} [options.hasTimestamp] - Thêm timestamp nếu true (tùy chọn)
 * @param {string} [options.thumbnail] - Link ảnh thumbnail (tùy chọn)
 * @param {number|string} [options.color] - Mã màu custom (tùy chọn)
 * @returns {EmbedBuilder}
 */
export const createWarningEmbed = (options) =>
  createEmbed({
    ...options,
    type: 'WARNING',
    color: options.color !== undefined ? options.color : EMBED_COLORS.WARNING,
  });

/**
 * @param {Object} options
 * @param {string} options.title - Tiêu đề
 * @param {string} [options.description] - Mô tả (tùy chọn)
 * @param {Object[]} [options.fields] - Các field bổ sung (tùy chọn)
 * @param {Object} [options.footer] - Footer custom (tùy chọn)
 * @param {boolean} [options.hasTimestamp] - Thêm timestamp nếu true (tùy chọn)
 * @param {string} [options.thumbnail] - Link ảnh thumbnail (tùy chọn)
 * @param {number|string} [options.color] - Mã màu custom (tùy chọn)
 * @returns {EmbedBuilder}
 */
export const createInfoEmbed = (options) =>
  createEmbed({
    ...options,
    type: 'INFO',
    color: options.color !== undefined ? options.color : EMBED_COLORS.INFO,
  });

/**
 * Tạo embed với các tuỳ chọn cơ bản và thumbnail nếu cần
 * @param {Object} options
 * @param {'SUCCESS'|'ERROR'|'WARNING'|'INFO'} [options.type] - Loại embed
 * @param {string} options.title - Tiêu đề
 * @param {string} [options.description] - Mô tả (tùy chọn)
 * @param {Object[]} [options.fields] - Các field bổ sung (tùy chọn)
 * @param {Object} [options.footer] - Footer custom (tùy chọn)
 * @param {boolean} [options.hasTimestamp] - Thêm timestamp nếu true (tùy chọn)
 * @param {string} [options.thumbnail] - Link ảnh thumbnail (tùy chọn)
 * @param {number|string} [options.color] - Mã màu custom (tùy chọn)
 * @returns {EmbedBuilder}
 */
export function createEmbed(options) {
  const {
    type = 'INFO',
    title,
    description,
    fields = null,
    footer = null,
    hasTimestamp = false,
    thumbnail = null,
    color,
  } = options;

  // Ưu tiên màu custom nếu có. Nếu không có thì mới lấy màu theo type
  const embedColor =
    color !== undefined ? color : EMBED_COLORS[type] || EMBED_COLORS.INFO;

  const embed = new EmbedBuilder().setColor(embedColor);

  // Set title nếu có
  if (title && typeof title === 'string' && title.trim().length > 0) {
    embed.setTitle(title);
  }

  // Set description nếu có
  if (
    description &&
    typeof description === 'string' &&
    description.trim().length > 0
  ) {
    embed.setDescription(description);
  }

  // Validate: phải có ít nhất title hoặc description để embed hợp lệ
  const embedData = embed.toJSON();
  if (!embedData.title && !embedData.description) {
    throw new Error(
      'Embed must have at least a title or description. Received: ' +
        JSON.stringify({ title, description })
    );
  }

  if (thumbnail) embed.setThumbnail(thumbnail);
  if (fields && fields.length > 0) embed.addFields(fields);
  if (footer) embed.setFooter(footer);
  if (hasTimestamp) embed.setTimestamp();

  return embed;
}
