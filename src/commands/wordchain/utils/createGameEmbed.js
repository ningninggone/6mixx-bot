import { EmbedBuilder } from 'discord.js';

/**
 * Tạo embed thông báo lỗi
 * @param {string} title - Tiêu đề
 * @param {string} description - Mô tả
 * @param {Object} author - Discord user object
 * @returns {EmbedBuilder}
 */
export function createErrorEmbed(title, description, author) {
  return new EmbedBuilder()
    .setColor('#FF0000')
    .setTitle(title)
    .setDescription(description)
    .setFooter({
      text: `Yêu cầu bởi ${author.tag}`,
      iconURL: author.displayAvatarURL(),
    })
    .setTimestamp();
}

/**
 * Tạo embed thông báo thành công
 * @param {string} title - Tiêu đề
 * @param {string} description - Mô tả
 * @param {Object} author - Discord user object
 * @param {Object} [fields] - Fields bổ sung
 * @returns {EmbedBuilder}
 */
export function createSuccessEmbed(title, description, author, fields = null) {
  const embed = new EmbedBuilder()
    .setColor('#00FF99')
    .setTitle(title)
    .setDescription(description)
    .setFooter({
      text: `Yêu cầu bởi ${author.tag}`,
      iconURL: author.displayAvatarURL(),
    })
    .setTimestamp();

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
export function createWarningEmbed(title, description, author, fields = null) {
  const embed = new EmbedBuilder()
    .setColor('#FFA500')
    .setTitle(title)
    .setDescription(description)
    .setFooter({
      text: `Yêu cầu bởi ${author.tag}`,
      iconURL: author.displayAvatarURL(),
    })
    .setTimestamp();

  if (fields) {
    embed.addFields(fields);
  }

  return embed;
}
