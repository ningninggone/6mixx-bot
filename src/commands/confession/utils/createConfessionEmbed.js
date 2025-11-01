import { EmbedBuilder } from 'discord.js';
import { EMBED_COLORS } from '../../constants/config.js';

/**
 * Tạo embed cho confession (dùng trong approval channel)
 * @param {Object} confession - Confession object từ DB
 * @param {string} confession.confessionId - Confession ID
 * @param {string} confession.content - Nội dung confession
 * @param {string} confession.title - Tiêu đề confession (khoảng 15 từ)
 * @param {string} confession.authorName - Tên tác giả
 * @param {boolean} confession.isAnonymous - Có phải ẩn danh không
 * @returns {EmbedBuilder} Discord embed
 */
export function createConfessionEmbed(confession) {
  const { confessionId, content, title, authorName, isAnonymous } = confession;

  // Tạo title cho embed: Confession #X - {Title}
  const embedTitle = `Confession #${confessionId}`;

  // Format description: hiển thị title nếu có, sau đó là content
  const description = title
    ? `**📋 Tiêu đề:** ${title}\n\n**📄 Nội dung:**\n${content}`
    : content;

  const embed = new EmbedBuilder()
    .setColor(EMBED_COLORS.INFO)
    .setTitle(embedTitle)
    .setDescription(description)
    .addFields({
      name: 'Tác giả',
      value: isAnonymous ? 'Ẩn danh' : authorName,
      inline: true,
    })
    .addFields({
      name: 'Trạng thái',
      value: 'Đang chờ duyệt',
      inline: true,
    })
    .setTimestamp();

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
  const { content, authorName, isAnonymous } = confession;

  const embed = new EmbedBuilder()
    .setColor(EMBED_COLORS.INFO)
    .setDescription(content)
    .setFooter({
      text: `Tác giả: ${isAnonymous ? 'Ẩn danh' : authorName}`,
    })
    .setTimestamp();

  return embed;
}
