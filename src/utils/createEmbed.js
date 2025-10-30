import { EmbedBuilder } from 'discord.js';
import { EMBED_COLORS } from '../commands/constants/config.js';

/**
 * @param {string} title - Tiêu đề
 * @param {string} [description] - Mô tả (tùy chọn)
 * @param {Object[]} [fields] - Các field bổ sung (tùy chọn)
 * @param {Object} [footer] - Footer custom (tùy chọn)
 * @param {boolean} [hasTimestamp] - Thêm timestamp nếu true (tùy chọn)
 * @param {string} [thumbnail] - Link ảnh thumbnail (tùy chọn)
 * @returns {EmbedBuilder}
 */
export const createSuccessEmbed = (
  title,
  description,
  fields,
  footer,
  hasTimestamp,
  thumbnail
) =>
  createEmbed(
    'SUCCESS',
    title,
    description,
    fields,
    footer,
    hasTimestamp,
    thumbnail
  );

/**
 * @param {string} title - Tiêu đề
 * @param {string} [description] - Mô tả (tùy chọn)
 * @param {Object[]} [fields] - Các field bổ sung (tùy chọn)
 * @param {Object} [footer] - Footer custom (tùy chọn)
 * @param {boolean} [hasTimestamp] - Thêm timestamp nếu true (tùy chọn)
 * @param {string} [thumbnail] - Link ảnh thumbnail (tùy chọn)
 * @returns {EmbedBuilder}
 */
export const createErrorEmbed = (
  title,
  description,
  fields,
  footer,
  hasTimestamp,
  thumbnail
) =>
  createEmbed(
    'ERROR',
    title,
    description,
    fields,
    footer,
    hasTimestamp,
    thumbnail
  );

/**
 * @param {string} title - Tiêu đề
 * @param {string} [description] - Mô tả (tùy chọn)
 * @param {Object[]} [fields] - Các field bổ sung (tùy chọn)
 * @param {Object} [footer] - Footer custom (tùy chọn)
 * @param {boolean} [hasTimestamp] - Thêm timestamp nếu true (tùy chọn)
 * @param {string} [thumbnail] - Link ảnh thumbnail (tùy chọn)
 * @returns {EmbedBuilder}
 */
export const createWarningEmbed = (
  title,
  description,
  fields,
  footer,
  hasTimestamp,
  thumbnail
) =>
  createEmbed(
    'WARNING',
    title,
    description,
    fields,
    footer,
    hasTimestamp,
    thumbnail
  );

/**
 * @param {string} title - Tiêu đề
 * @param {string} [description] - Mô tả (tùy chọn)
 * @param {Object[]} [fields] - Các field bổ sung (tùy chọn)
 * @param {Object} [footer] - Footer custom (tùy chọn)
 * @param {boolean} [hasTimestamp] - Thêm timestamp nếu true (tùy chọn)
 * @param {string} [thumbnail] - Link ảnh thumbnail (tùy chọn)
 * @returns {EmbedBuilder}
 */
export const createInfoEmbed = (
  title,
  description,
  fields,
  footer,
  hasTimestamp,
  thumbnail
) =>
  createEmbed(
    'INFO',
    title,
    description,
    fields,
    footer,
    hasTimestamp,
    thumbnail
  );

/**
 * Tạo embed với các tuỳ chọn cơ bản và thumbnail nếu cần
 * @param {string} type - Loại embed (SUCCESS, ERROR, WARNING, INFO)
 * @param {string} title - Tiêu đề
 * @param {string} [description] - Mô tả (tùy chọn)
 * @param {Object[]} [fields] - Các field bổ sung (tùy chọn)
 * @param {Object} [footer] - Footer custom (tùy chọn)
 * @param {boolean} [hasTimestamp] - Thêm timestamp nếu true (tùy chọn)
 * @param {string} [thumbnail] - Link ảnh thumbnail (tùy chọn)
 * @returns {EmbedBuilder}
 */
export function createEmbed(
  type,
  title,
  description = '',
  fields = null,
  footer = null,
  hasTimestamp = false,
  thumbnail = null
) {
  const color = EMBED_COLORS[type] || EMBED_COLORS.INFO;
  const embed = new EmbedBuilder()
    .setColor(color)
    .setTitle(title)
    .setDescription(description);

  if (thumbnail) embed.setThumbnail(thumbnail);
  if (fields) embed.addFields(fields);
  if (footer) embed.setFooter(footer);
  if (hasTimestamp) embed.setTimestamp();

  return embed;
}
