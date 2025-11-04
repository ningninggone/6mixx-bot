import { EmbedBuilder } from 'discord.js';
import { EMBED_COLORS } from '../../../config/embeds.js';
import { getStatusText } from '../../../config/confession.js';

// Re-export để maintain backward compatibility
export { getStatusText };

/**
 * Tạo embed cho confession (dùng trong approval channel hoặc cfsinfo)
 * @param {Object} confession - Confession object từ DB
 * @param {string} confession.confessionId - Confession ID
 * @param {string} confession.content - Nội dung confession
 * @param {string} confession.authorName - Tên tác giả
 * @param {boolean} confession.isAnonymous - Có phải ẩn danh không
 * @param {string} confession.status - Trạng thái confession
 * @param {boolean} showStatus - Có hiển thị status field không (default: true)
 * @returns {EmbedBuilder} Discord embed
 */
export function createConfessionEmbed(confession, showStatus = true) {
  const { confessionId, content, authorName, isAnonymous, status } = confession;

  // Tạo title cho embed: Confession #X
  const embedTitle = `Confession #${confessionId}`;

  // Description chỉ là content
  const description = content;

  const embed = new EmbedBuilder()
    .setColor(EMBED_COLORS.INFO)
    .setTitle(embedTitle)
    .setDescription(description)
    .addFields({
      name: 'Tác giả',
      value: isAnonymous ? 'Ẩn danh' : authorName,
      inline: true,
    });

  // Thêm status field nếu showStatus = true
  if (showStatus) {
    embed.addFields({
      name: 'Trạng thái',
      value: getStatusText(status || 'pending'),
      inline: true,
    });
  }

  // Set timestamp từ thời gian confession được gửi (createdAt)
  if (confession.createdAt) {
    embed.setTimestamp(confession.createdAt);
  } else {
    embed.setTimestamp();
  }

  return embed;
}

/**
 * Tạo embed khi đăng confession vào thread
 * @param {Object} confession - Confession object từ DB
 * @param {string} confession.confessionId - Confession ID
 * @param {string} confession.content - Nội dung confession
 * @param {string} confession.authorName - Tên tác giả
 * @param {boolean} confession.isAnonymous - Có phải ẩn danh không
 * @returns {EmbedBuilder} Discord embed
 */
export function createPublishedConfessionEmbed(confession) {
  const { content, authorName, isAnonymous, createdAt } = confession;

  const embed = new EmbedBuilder()
    .setColor(EMBED_COLORS.INFO)
    .setDescription(content)
    .setFooter({
      text: `Tác giả: ${isAnonymous ? 'Ẩn danh' : authorName}`,
    });

  // Set timestamp từ thời gian confession được gửi (createdAt)
  if (createdAt) {
    embed.setTimestamp(createdAt);
  } else {
    embed.setTimestamp();
  }

  return embed;
}

/**
 * Tạo embed credit chỉ có footer và timestamp (dùng cho posting layout mới)
 * @param {Object} confession - Confession object từ DB
 * @param {string} confession.authorName - Tên tác giả
 * @param {boolean} confession.isAnonymous - Có phải ẩn danh không
 * @param {Date} confession.createdAt - Thời gian tạo confession
 * @returns {EmbedBuilder} Discord embed với chỉ footer và timestamp
 */
export function createCreditEmbed(confession) {
  const { authorName, isAnonymous, createdAt } = confession;

  const embed = new EmbedBuilder().setColor(EMBED_COLORS.INFO).setFooter({
    text: `Tác giả: ${isAnonymous ? 'Ẩn danh' : authorName}`,
  });

  // Set timestamp từ thời gian confession được gửi (createdAt)
  if (createdAt) {
    embed.setTimestamp(createdAt);
  } else {
    embed.setTimestamp();
  }

  return embed;
}
