import { EmbedBuilder } from 'discord.js';
import { EMBED_COLORS } from '../../constants/config.js';

/**
 * Tạo embed thông báo lỗi
 * @param {string} title - Tiêu đề
 * @param {string} description - Mô tả
 * @param {Object} author - Discord user object
 * @returns {EmbedBuilder}
 */
export function createErrorEmbed(title, description) {
  return new EmbedBuilder()
    .setColor(EMBED_COLORS.ERROR)
    .setTitle(title)
    .setDescription(description);
}

/**
 * Tạo embed thông báo thành công
 * @param {string} title - Tiêu đề
 * @param {string} description - Mô tả
 * @param {Object} author - Discord user object
 * @param {Object} [fields] - Fields bổ sung
 * @returns {EmbedBuilder}
 */
export function createSuccessEmbed(title, description, fields = null) {
  const embed = new EmbedBuilder()
    .setColor(EMBED_COLORS.SUCCESS)
    .setTitle(title)
    .setDescription(description);

  if (fields) {
    embed.addFields(fields);
  }

  return embed;
}

/**
 * Tạo embed thông báo warning
 * @param {string} title - Tiêu đề
 * @param {string} description - Mô tả
 * @param {Object} author - Discord user object
 * @param {Object} [fields] - Fields bổ sung
 * @returns {EmbedBuilder}
 */
export function createWarningEmbed(title, description, fields = null) {
  const embed = new EmbedBuilder()
    .setColor(EMBED_COLORS.WARNING)
    .setTitle(title)
    .setDescription(description);

  if (fields) {
    embed.addFields(fields);
  }

  return embed;
}
