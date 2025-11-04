import { Webhook } from '../../../database/models/Webhook.js';
import { VALIDATION, DISCORD_API } from '../../../config/webhook.js';

// Cache cho autocomplete (guildId -> { webhooks: [], lastLoadedAt: number })
const webhookAutocompleteCache = new Map();
const CACHE_TTL = 5 * 60 * 1000; // 5 phút TTL

/**
 * Tách tên từ viết hoa thành từ có khoảng trắng
 * @param {string} name - Tên cần tách (VD: "CảnhSátTrưởng")
 * @returns {string} Tên đã tách (VD: "Cảnh Sát Trưởng")
 */
export function parseName(name) {
  if (!name || typeof name !== 'string') return name;

  // Tách từ viết hoa thành từ có khoảng trắng
  return name.replace(/([a-z])([A-Z])/g, '$1 $2');
}

/**
 * Validate webhook ID format
 * @param {string} webhookId - Webhook ID to validate
 * @returns {boolean} True if valid
 */
export function validateWebhookId(webhookId) {
  if (!webhookId || typeof webhookId !== 'string') return false;

  return (
    webhookId.length > 0 &&
    webhookId.length <= VALIDATION.MAX_WEBHOOK_ID_LENGTH &&
    VALIDATION.WEBHOOK_ID_REGEX.test(webhookId)
  );
}

/**
 * Validate avatar URL format
 * @param {string} avatarUrl - Avatar URL to validate
 * @returns {boolean} True if valid URL format
 */
export function validateAvatarUrl(avatarUrl) {
  if (!avatarUrl || typeof avatarUrl !== 'string') return false;

  try {
    const url = new URL(avatarUrl);
    // Only allow http/https protocols
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Get webhook by ID and guild ID
 * @param {string} webhookId - Webhook ID
 * @param {string} guildId - Guild ID
 * @returns {Promise<Object|null>} Webhook document or null
 */
export async function getWebhookById(webhookId, guildId) {
  try {
    return await Webhook.findOne({
      webhookId: webhookId.trim(),
      guildId,
    }).lean();
  } catch (error) {
    console.error('❌ Lỗi khi query webhook:', error);
    return null;
  }
}

/**
 * Get all webhooks for a guild
 * @param {string} guildId - Guild ID
 * @param {Object} options - Query options (sort, limit, etc.)
 * @returns {Promise<Array>} Array of webhook documents
 */
export async function getGuildWebhooks(guildId, options = {}) {
  try {
    const query = Webhook.find({ guildId });

    if (options.sort) {
      query.sort(options.sort);
    }

    if (options.limit) {
      query.limit(options.limit);
    }

    return await query.lean();
  } catch (error) {
    console.error('❌ Lỗi khi query webhooks của guild:', error);
    return [];
  }
}

/**
 * Delete webhook from Discord API
 * @param {string} webhookUrl - Full webhook URL
 * @returns {Promise<boolean>} True if successfully deleted
 */
export async function deleteDiscordWebhook(webhookUrl) {
  try {
    if (!webhookUrl || typeof webhookUrl !== 'string') {
      return false;
    }

    // Extract webhook ID and token from URL
    const match = webhookUrl.match(DISCORD_API.WEBHOOK_URL_REGEX);
    if (!match) {
      console.error('❌ Webhook URL format không hợp lệ:', webhookUrl);
      return false;
    }

    const [, webhookId, webhookToken] = match;
    const deleteUrl = `${DISCORD_API.WEBHOOK_DELETE_ENDPOINT}/${webhookId}/${webhookToken}`;

    const response = await fetch(deleteUrl, {
      method: 'DELETE',
    });

    // Discord returns 204 on success, 404 if webhook doesn't exist
    // Both are acceptable outcomes
    if (response.status === 204 || response.status === 404) {
      return true;
    }

    // Log other error codes but don't throw
    if (!response.ok) {
      console.warn(
        `⚠️ Không thể xóa webhook từ Discord API: HTTP ${response.status}`
      );
    }

    return false;
  } catch (error) {
    console.error('❌ Lỗi khi xóa webhook từ Discord:', error);
    return false;
  }
}

/**
 * Send message via webhook
 * @param {Object} webhookData - Webhook document from DB
 * @param {Object} payload - Message payload (content, username, avatar_url, etc.)
 * @returns {Promise<boolean>} True if successfully sent
 */
export async function sendWebhookMessage(webhookData, payload) {
  try {
    if (!webhookData?.webhookUrl || !payload) {
      return false;
    }

    const response = await fetch(webhookData.webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      console.error(
        `❌ Webhook send failed: HTTP ${response.status}: ${response.statusText}`
      );
      return false;
    }

    return true;
  } catch (error) {
    console.error('❌ Lỗi khi gửi webhook message:', error);
    return false;
  }
}

/**
 * Format webhook list for display
 * @param {Array} webhooks - Array of webhook documents
 * @returns {Array} Array of formatted strings for embed fields
 */
export function formatWebhookList(webhooks) {
  if (!Array.isArray(webhooks) || webhooks.length === 0) {
    return ['Không có webhook nào.'];
  }

  const lines = webhooks.map(
    (webhook) => `\`${webhook.webhookId}\` - ${webhook.name}`
  );

  // Split into chunks if too many (Discord embed field limit is 1024 chars)
  const chunks = [];
  let currentChunk = '';

  for (const line of lines) {
    if (currentChunk.length + line.length + 1 > 1000) {
      // Leave some buffer
      if (currentChunk) {
        chunks.push(currentChunk.trim());
        currentChunk = line;
      } else {
        chunks.push(line); // Single long line
      }
    } else {
      currentChunk += (currentChunk ? '\n' : '') + line;
    }
  }

  if (currentChunk) {
    chunks.push(currentChunk.trim());
  }

  return chunks;
}

/**
 * Lấy webhooks cho autocomplete với cache
 * @param {string} guildId - Guild ID
 * @returns {Promise<Array>} Array of webhook objects for autocomplete
 */
export async function getCachedWebhooksForAutocomplete(guildId) {
  const cached = webhookAutocompleteCache.get(guildId);
  const now = Date.now();

  // Check cache validity (TTL 5 phút)
  if (cached && now - cached.lastLoadedAt < CACHE_TTL) {
    return cached.webhooks;
  }

  // Cache miss hoặc expired - query DB
  try {
    const webhooks = await Webhook.find({ guildId })
      .select('webhookId name') // Chỉ lấy fields cần thiết cho autocomplete
      .sort({ webhookId: 1 })
      .lean();

    // Update cache
    webhookAutocompleteCache.set(guildId, {
      webhooks,
      lastLoadedAt: now,
    });

    return webhooks;
  } catch (error) {
    console.error('❌ Lỗi query webhooks cho autocomplete:', error);
    return [];
  }
}

/**
 * Invalidate webhook autocomplete cache khi webhook được tạo/xóa
 * @param {string} guildId - Guild ID
 */
export function invalidateWebhookAutocompleteCache(guildId) {
  webhookAutocompleteCache.delete(guildId);
}

/**
 * Clear toàn bộ webhook autocomplete cache
 */
export function clearWebhookAutocompleteCache() {
  webhookAutocompleteCache.clear();
}

/**
 * Get cache stats cho monitoring
 * @returns {Object} Cache statistics
 */
export function getWebhookCacheStats() {
  return {
    entries: webhookAutocompleteCache.size,
    cache: Array.from(webhookAutocompleteCache.entries()).map(
      ([guildId, data]) => ({
        guildId,
        webhookCount: data.webhooks.length,
        lastLoadedAt: new Date(data.lastLoadedAt).toISOString(),
        age: Math.floor((Date.now() - data.lastLoadedAt) / 1000 / 60), // Tuổi cache (phút)
      })
    ),
  };
}
