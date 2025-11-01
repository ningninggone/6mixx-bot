import { EmbedBuilder } from 'discord.js';
import { EMBED_COLORS } from '../../constants/config.js';

/**
 * Map status sang text hiển thị
 * @param {string} status - Status của confession
 * @returns {string} Text hiển thị
 */
function getStatusText(status) {
  const statusMap = {
    pending: 'Đang chờ duyệt',
    approved: 'Đã duyệt',
    rejected: 'Không được duyệt',
    deleted: 'Đã xóa',
  };
  return statusMap[status] || status;
}

/**
 * Tạo embed cho confession (dùng trong approval channel hoặc cfsinfo)
 * @param {Object} confession - Confession object từ DB
 * @param {string} confession.confessionId - Confession ID
 * @param {string} confession.content - Nội dung confession
 * @param {string} confession.title - Tiêu đề confession (khoảng 15 từ)
 * @param {string} confession.authorName - Tên tác giả
 * @param {boolean} confession.isAnonymous - Có phải ẩn danh không
 * @param {string} confession.status - Trạng thái confession
 * @param {boolean} showStatus - Có hiển thị status field không (default: true)
 * @returns {EmbedBuilder} Discord embed
 */
export function createConfessionEmbed(confession, showStatus = true) {
  const { confessionId, content, title, authorName, isAnonymous, status } =
    confession;

  // Tạo title cho embed: Confession #X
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
    });

  // Thêm status field nếu showStatus = true
  if (showStatus) {
    embed.addFields({
      name: 'Trạng thái',
      value: getStatusText(status || 'pending'),
      inline: true,
    });
  }

  embed.setTimestamp();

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
