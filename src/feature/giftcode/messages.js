/**
 * Giftcode Feature Messages
 * UI messages and embed generation for giftcode operations
 */

import { MIXXCOIN_EMOJI } from '../../shared/constants/emojis.js';
import { GIFTCODE_CONFIG } from './config.js';
import { formatDate } from '../coin/utilities/messages.js';

// Import createEmbed functions
import {
  createSuccessEmbed,
  createErrorEmbed,
  createWarningEmbed,
  createInfoEmbed
} from '../../shared/utils/embed.js';

/**
 * Create giftcode usage embed
 * @param {Object} result - Usage result
 * @param {Object} user - Discord user
 * @returns {EmbedBuilder} Embed
 */
export function createGiftcodeUsageEmbed(result, user) {
  const fields = [
    {
      name: 'Lượt còn lại',
      value: result.data.isExhausted
        ? '🚫 **Hết lượt**'
        : `**${result.data.remainingUses}** lượt`,
      inline: true
    }
  ];

  if (result.data.isExhausted) {
    fields.push({
      name: 'Trạng thái',
      value: '**Giftcode đã được sử dụng hết!**',
      inline: false
    });
  }

  return createSuccessEmbed({
    title: 'Nhận giftcode thành công!',
    description: `${user.toString()} đã nhận **${result.data.coinAmount.toLocaleString()}** coin từ giftcode **${result.data.code}**!\n\n**Số dư hiện tại:** ${result.data.newBalance.toLocaleString()} coin`,
    fields
  });
}

/**
 * Create giftcode creation success embed
 * @param {Object} giftcode - Created giftcode
 * @returns {EmbedBuilder} Embed
 */
export function createGiftcodeCreationEmbed(giftcode) {
  return createSuccessEmbed({
    title: 'Tạo giftcode thành công',
    description: `Giftcode **${giftcode.code}** đã được tạo thành công!\n\n**Số lượt sử dụng tối đa:** ${giftcode.maxUses}\n**Số coin mỗi lượt:** ${giftcode.coinAmount.toLocaleString()}`,
    fields: [
      {
        name: 'Hướng dẫn sử dụng',
        value: 'Người dùng có thể nhập `.giftcode <mã>` để nhận coin.',
        inline: false
      }
    ]
  });
}

/**
 * Create giftcode pause success embed
 * @param {string} code - Giftcode code
 * @returns {EmbedBuilder} Embed
 */
export function createGiftcodePauseEmbed(code) {
  return createSuccessEmbed({
    title: 'Dừng giftcode thành công',
    description: `Giftcode **${code}** đã được dừng thành công!\n\n🔒 Người dùng sẽ không thể nhận coin từ giftcode này nữa.`
  });
}

/**
 * Create giftcode list embed
 * @param {Array} giftcodes - Giftcode list
 * @param {string} statusFilter - Status filter
 * @param {string} usageFilter - Usage filter
 * @param {number} page - Current page
 * @param {number} totalPages - Total pages
 * @param {number} total - Total count
 * @returns {EmbedBuilder} Embed
 */
export function createGiftcodeListEmbed(giftcodes, statusFilter, usageFilter, page, totalPages, total) {
  const fields = giftcodes.map(giftcode => {
    const statusEmoji = giftcode.isActive ? '[Active]' : '[Inactive]';
    const usageEmoji = giftcode.isExhausted ? '[Exhausted]' : '[Available]';
    const createdDate = formatDate(giftcode.createdAt);

    return {
      name: `${statusEmoji} ${usageEmoji} ${giftcode.code}`,
      value:
        `**Coin:** ${giftcode.coinAmount.toLocaleString()} ${MIXXCOIN_EMOJI}\n` +
        `**Đã dùng:** ${giftcode.usedCount}/${giftcode.maxUses}\n` +
        `**Còn lại:** ${giftcode.remainingUses} lượt\n` +
        `**Trạng thái:** ${giftcode.isActive ? 'Đang chạy' : 'Đã dừng'}\n` +
        `**Tạo lúc:** ${createdDate}`,
      inline: false
    };
  });

  // Add summary info
  const activeCount = giftcodes.filter(gc => gc.isActive).length;
  const exhaustedCount = giftcodes.filter(gc => gc.isExhausted).length;

  return createInfoEmbed({
    title: 'DANH SÁCH GIFTCODE',
    description:
      `**Trang ${page}/${totalPages}** | **Tổng cộng: ${total} giftcode**\n\n` +
      `**Bộ lọc trạng thái:** ${statusFilter === GIFTCODE_CONFIG.STATUS_FILTERS.ALL ? 'Tất cả' : statusFilter === GIFTCODE_CONFIG.STATUS_FILTERS.ACTIVE ? 'Đang chạy' : 'Đã dừng'}\n` +
      `**Bộ lọc lượt dùng:** ${usageFilter === GIFTCODE_CONFIG.USAGE_FILTERS.ALL ? 'Tất cả' : usageFilter === GIFTCODE_CONFIG.USAGE_FILTERS.AVAILABLE ? 'Chưa hết lượt' : 'Đã hết lượt'}\n\n` +
      `**Thống kê trang hiện tại:**\n` +
      `• Đang chạy: ${activeCount}\n` +
      `• Đã hết lượt: ${exhaustedCount}`,
    fields
  });
}

// Export error embed creation functions
export { createSuccessEmbed, createErrorEmbed, createWarningEmbed, createInfoEmbed };

// Giftcode Messages Constants
export const GIFTCODE_MESSAGES = {
  USAGE: {
    TITLE: 'Sử dụng giftcode',
    DESCRIPTION: '**Cách dùng:** `.giftcode <mã_giftcode>`\n\n**Ví dụ:** `.giftcode WELCOME2024`'
  },

  CREATE: {
    TITLE: 'Tạo giftcode',
    DESCRIPTION: '**Cách dùng:** `.giftcodeadd <mã> <số_lượt> <số_coin>`\n\n**Ví dụ:** `.giftcodeadd WELCOME 50 1000`\n\n**Giải thích:**\n• **<mã>:** Mã giftcode (tối đa 20 ký tự)\n• **<số_lượt>:** Số người có thể sử dụng (1-10000)\n• **<số_coin>:** Số coin mỗi người nhận (1-1000000)'
  },

  PAUSE: {
    TITLE: 'Dừng giftcode',
    DESCRIPTION: '**Cách dùng:** `.giftcodepause <mã_giftcode>`\n\n**Ví dụ:** `.giftcodepause WELCOME2024`\n\n**Lưu ý:** Chỉ người tạo hoặc Admin mới có thể dừng giftcode.'
  },

  ERRORS: {
    INVALID_CODE: {
      TITLE: 'Mã giftcode không hợp lệ',
      DESCRIPTION: 'Mã giftcode phải là chuỗi ký tự hợp lệ. Vui lòng kiểm tra lại.'
    },

    CODE_TOO_LONG: {
      TITLE: 'Mã giftcode quá dài',
      DESCRIPTION: 'Mã giftcode không được vượt quá 20 ký tự.'
    },

    NOT_FOUND: {
      TITLE: 'Giftcode không tồn tại',
      DESCRIPTION: 'Mã giftcode này không tồn tại hoặc đã bị vô hiệu hóa.'
    },

    EXHAUSTED: {
      TITLE: 'Giftcode đã hết lượt sử dụng',
      DESCRIPTION: 'Giftcode này đã được sử dụng hết số lượt cho phép.'
    },

    ALREADY_USED: {
      TITLE: 'Đã sử dụng giftcode này',
      DESCRIPTION: 'Bạn đã sử dụng giftcode này trước đó. Mỗi giftcode chỉ được sử dụng một lần.'
    },

    CODE_EXISTS: {
      TITLE: 'Mã giftcode đã tồn tại',
      DESCRIPTION: 'Mã giftcode này đã tồn tại. Vui lòng chọn mã khác.'
    },

    INVALID_USES: {
      TITLE: 'Số lượt không hợp lệ',
      DESCRIPTION: 'Số lượt sử dụng phải từ 1 đến 10,000.'
    },

    INVALID_AMOUNT: {
      TITLE: 'Số coin không hợp lệ',
      DESCRIPTION: 'Số coin phải từ 1 đến 1,000,000.'
    },

    NO_PERMISSION: {
      TITLE: 'Không có quyền',
      DESCRIPTION: 'Bạn không có quyền Quản trị viên để sử dụng lệnh này. Vui lòng thử lại hoặc liên hệ Quản Trị Viên.'
    },

    NOT_AUTHORIZED: {
      TITLE: 'Không có quyền',
      DESCRIPTION: 'Chỉ người tạo giftcode hoặc Quản trị viên mới có thể dừng giftcode này.'
    },

    UNKNOWN_ERROR: {
      TITLE: 'Lỗi Không Xác Định',
      DESCRIPTION: 'Bạn có thể thử lại hoặc liên hệ với Quản trị viên để được hỗ trợ.'
    }
  }
};
