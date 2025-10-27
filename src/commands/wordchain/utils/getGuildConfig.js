import { Guild } from '../../../database/models/Guild.js';

/**
 * Lấy config của guild từ database
 * @param {string} guildId - Discord guild ID
 * @returns {Promise<Object|null>} wordChainConfig hoặc null
 */
export async function getGuildConfig(guildId) {
  const guild = await Guild.findOne({ guildId }, 'wordChainConfig').lean();
  return guild?.wordChainConfig || null;
}
