/**
 * Utility functions cho webhook operations
 */

/**
 * Validate webhook URL trước khi sử dụng
 * @param {string} webhookUrl - URL của webhook cần validate
 * @returns {Promise<{isValid: boolean, error?: string}>}
 */
export async function validateWebhookUrl(webhookUrl) {
  try {
    const response = await fetch(webhookUrl, {
      method: 'HEAD',
    });

    if (response.ok) {
      return { isValid: true };
    } else {
      let error = 'Webhook không hoạt động';
      if (response.status === 404) {
        error = 'Webhook không tồn tại hoặc đã bị xóa';
      } else if (response.status === 401 || response.status === 403) {
        error = 'Webhook không có quyền gửi tin nhắn';
      } else {
        error = `Lỗi HTTP ${response.status}: ${response.statusText}`;
      }
      return { isValid: false, error };
    }
  } catch (error) {
    console.error('[WebhookValidationError]:', error);
    return {
      isValid: false,
      error: 'Không thể kết nối đến webhook - URL có thể không đúng',
    };
  }
}

/**
 * Extract webhook info từ URL
 * @param {string} webhookUrl - Discord webhook URL
 * @returns {Object|null} - {id, token} hoặc null nếu invalid
 */
export function parseWebhookUrl(webhookUrl) {
  try {
    const url = new URL(webhookUrl);
    if (
      !url.hostname.includes('discord.com') ||
      !url.pathname.includes('/api/webhooks/')
    ) {
      return null;
    }

    const pathParts = url.pathname.split('/api/webhooks/')[1].split('/');
    if (pathParts.length !== 2) {
      return null;
    }

    const [id, token] = pathParts;
    return { id, token };
  } catch {
    return null;
  }
}

/**
 * Tạo user-friendly error message từ HTTP status
 * @param {number} status - HTTP status code
 * @returns {string} - Error message
 */
export function getWebhookErrorMessage(status) {
  switch (status) {
    case 400:
      return 'Dữ liệu gửi đi không hợp lệ';
    case 401:
      return 'Webhook không có quyền gửi tin nhắn';
    case 403:
      return 'Webhook bị cấm gửi tin nhắn';
    case 404:
      return 'Webhook không tồn tại hoặc đã bị xóa';
    case 429:
      return 'Webhook đang bị rate limit, hãy thử lại sau';
    case 500:
    case 502:
    case 503:
    case 504:
      return 'Lỗi server Discord, hãy thử lại sau';
    default:
      return `Lỗi HTTP ${status}`;
  }
}
