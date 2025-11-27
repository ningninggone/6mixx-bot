/**
 * Giftcode Feature Messages
 * UI messages and embed generation for giftcode operations
 */

import { MIXXCOIN_EMOJI } from '../../shared/constants/emojis.js';
import { GIFTCODE_CONFIG } from './config.js';

/**
 * Giftcode Messages Constants
 * Thông điệp hiển thị cho các chức năng giftcode
 */
export const GIFTCODE_MESSAGES = {
  /**
   * Thông điệp hướng dẫn sử dụng - Usage Messages
   * Thông điệp hiển thị khi người dùng không cung cấp mã giftcode
   */
  USAGE: {
    TITLE: 'Sử dụng giftcode',
    DESCRIPTION: '**Cách dùng:** `.giftcode <mã_giftcode>`\n\n**Ví dụ:** `.giftcode WELCOME2024`'
  },

  /**
   * Thông điệp hướng dẫn tạo giftcode - Create Messages
   * Thông điệp hiển thị khi hướng dẫn tạo giftcode
   */
  CREATE: {
    TITLE: 'Tạo giftcode',
    DESCRIPTION: '**Cách dùng:** `.giftcodeadd <mã> <số_lượt> <số_coin>`\n\n**Ví dụ:** `.giftcodeadd WELCOME 50 1000`\n\n**Giải thích:**\n• **<mã>:** Mã giftcode (tối đa 20 ký tự)\n• **<số_lượt>:** Số người có thể sử dụng (1-10000)\n• **<số_coin>:** Số coin mỗi người nhận (tối thiểu 1 coin)'
  },

  /**
   * Thông điệp hướng dẫn dừng giftcode - Pause Messages
   * Thông điệp hiển thị khi hướng dẫn dừng giftcode
   */
  PAUSE: {
    TITLE: 'Dừng giftcode',
    DESCRIPTION: '**Cách dùng:** `.giftcodepause <mã_giftcode>`\n\n**Ví dụ:** `.giftcodepause WELCOME2024`\n\n**Lưu ý:** Chỉ người tạo hoặc Admin mới có thể dừng giftcode.'
  },

  /**
   * Thông điệp lỗi - Error Messages
   * Chứa tất cả các thông điệp lỗi có thể xảy ra trong hệ thống giftcode
   */
  ERRORS: {
    /**
     * Lỗi mã giftcode không hợp lệ - Invalid Code Error
     * Xảy ra khi mã giftcode có định dạng không hợp lệ
     */
    INVALID_CODE: {
      TITLE: 'Mã giftcode không hợp lệ',
      DESCRIPTION: 'Mã giftcode phải là chuỗi ký tự hợp lệ. Vui lòng kiểm tra lại.'
    },

    /**
     * Lỗi mã giftcode quá dài - Code Too Long Error
     * Xảy ra khi mã giftcode vượt quá độ dài cho phép
     */
    CODE_TOO_LONG: {
      TITLE: 'Mã giftcode quá dài',
      DESCRIPTION: 'Mã giftcode không được vượt quá 20 ký tự.'
    },

    /**
     * Lỗi giftcode không tồn tại - Not Found Error
     * Xảy ra khi mã giftcode không tồn tại trong hệ thống
     */
    NOT_FOUND: {
      TITLE: 'Giftcode không tồn tại',
      DESCRIPTION: 'Mã giftcode này không tồn tại hoặc đã bị vô hiệu hóa.'
    },

    /**
     * Lỗi giftcode đã hết lượt - Exhausted Error
     * Xảy ra khi giftcode đã được sử dụng hết số lượt cho phép
     */
    EXHAUSTED: {
      TITLE: 'Giftcode đã hết lượt sử dụng',
      DESCRIPTION: 'Giftcode này đã được sử dụng hết số lượt cho phép.'
    },

    /**
     * Lỗi đã sử dụng giftcode - Already Used Error
     * Xảy ra khi người dùng đã sử dụng giftcode này trước đó
     */
    ALREADY_USED: {
      TITLE: 'Đã sử dụng giftcode này',
      DESCRIPTION: 'Bạn đã sử dụng giftcode này trước đó. Mỗi giftcode chỉ được sử dụng một lần.'
    },

    /**
     * Lỗi mã giftcode đã tồn tại - Code Exists Error
     * Xảy ra khi cố gắng tạo giftcode với mã đã tồn tại
     */
    CODE_EXISTS: {
      TITLE: 'Mã giftcode đã tồn tại',
      DESCRIPTION: 'Mã giftcode này đã tồn tại. Vui lòng chọn mã khác.'
    },

    /**
     * Lỗi số lượt không hợp lệ - Invalid Uses Error
     * Xảy ra khi số lượt sử dụng không nằm trong khoảng cho phép
     */
    INVALID_USES: {
      TITLE: 'Số lượt không hợp lệ',
      DESCRIPTION: 'Số lượt sử dụng phải từ 1 đến 10,000.'
    },

    /**
     * Lỗi số coin không hợp lệ - Invalid Amount Error
     * Xảy ra khi số coin không nằm trong khoảng cho phép
     */
    INVALID_AMOUNT: {
      TITLE: 'Số coin không hợp lệ',
      DESCRIPTION: 'Số coin phải ít nhất 1 coin.'
    },

    /**
     * Lỗi không có quyền - No Permission Error
     * Xảy ra khi người dùng không có quyền Quản trị viên
     */
    NO_PERMISSION: {
      TITLE: 'Không có quyền',
      DESCRIPTION: 'Bạn không có quyền Quản trị viên để sử dụng lệnh này. Vui lòng thử lại hoặc liên hệ Quản Trị Viên.'
    },

    /**
     * Lỗi không được ủy quyền - Not Authorized Error
     * Xảy ra khi người dùng không phải người tạo giftcode
     */
    NOT_AUTHORIZED: {
      TITLE: 'Không có quyền',
      DESCRIPTION: 'Chỉ người tạo giftcode hoặc Quản trị viên mới có thể dừng giftcode này.'
    },

    /**
     * Lỗi hệ thống không xác định - Unknown System Error
     * Lỗi mặc định cho các trường hợp ngoại lệ không mong muốn
     */
    UNKNOWN_ERROR: {
      TITLE: 'Lỗi Không Xác Định',
      DESCRIPTION: 'Bạn có thể thử lại hoặc liên hệ với Quản trị viên để được hỗ trợ.'
    }
  }
};

/**
 * Create giftcode usage embed (matching old format)
 * @param {Object} result - Usage result
 * @param {Object} user - Discord user
 * @returns {Object} Embed data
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

  return {
    title: 'Nhận giftcode thành công!',
    description: `${user.toString()} đã nhận **${result.data.coinAmount.toLocaleString()}** coin từ giftcode **${result.data.code}**!\n\n**Số dư hiện tại:** ${result.data.newBalance.toLocaleString()} coin`,
    fields,
    color: GIFTCODE_CONFIG.COLORS.SUCCESS
  };
}

/**
 * Create giftcode creation success embed
 * @param {Object} giftcode - Created giftcode
 * @returns {Object} Embed data
 */
export function createGiftcodeCreationEmbed(giftcode) {
  return {
    title: 'Tạo giftcode thành công',
    description: `Giftcode **${giftcode.code}** đã được tạo thành công!\n\n**Số lượt sử dụng tối đa:** ${giftcode.maxUses}\n**Số coin mỗi lượt:** ${giftcode.coinAmount.toLocaleString()}`,
    fields: [
      {
        name: 'Hướng dẫn sử dụng',
        value: 'Người dùng có thể nhập `.giftcode <mã>` để nhận coin.',
        inline: false
      }
    ],
    color: GIFTCODE_CONFIG.COLORS.SUCCESS
  };
}

/**
 * Create giftcode pause success embed
 * @param {string} code - Giftcode code
 * @returns {Object} Embed data
 */
export function createGiftcodePauseEmbed(code) {
  return {
    title: 'Dừng giftcode thành công',
    description: `Giftcode **${code}** đã được dừng thành công!\n\n🔒 Người dùng sẽ không thể nhận coin từ giftcode này nữa.`,
    color: GIFTCODE_CONFIG.COLORS.SUCCESS
  };
}

/**
 * Create giftcode list embed
 * @param {Array} giftcodes - Giftcode list
 * @param {string} statusFilter - Status filter
 * @param {string} usageFilter - Usage filter
 * @param {number} page - Current page
 * @param {number} totalPages - Total pages
 * @param {number} total - Total count
 * @returns {Object} Embed data
 */
export function createGiftcodeListEmbed(giftcodes, statusFilter, usageFilter, page, totalPages, total) {
  const fields = giftcodes.map(giftcode => {
    const statusEmoji = giftcode.isActive ? '[Active]' : '[Inactive]';
    const usageEmoji = giftcode.isExhausted ? '[Exhausted]' : '[Available]';
    const createdDate = new Date(giftcode.createdAt).toLocaleString('vi-VN');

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

  return {
    title: 'DANH SÁCH GIFTCODE',
    description:
      `**Trang ${page}/${totalPages}** | **Tổng cộng: ${total} giftcode**\n\n` +
      `**Bộ lọc trạng thái:** ${statusFilter === GIFTCODE_CONFIG.STATUS_FILTERS.ALL ? 'Tất cả' : statusFilter === GIFTCODE_CONFIG.STATUS_FILTERS.ACTIVE ? 'Đang chạy' : 'Đã dừng'}\n` +
      `**Bộ lọc lượt dùng:** ${usageFilter === GIFTCODE_CONFIG.USAGE_FILTERS.ALL ? 'Tất cả' : usageFilter === GIFTCODE_CONFIG.USAGE_FILTERS.AVAILABLE ? 'Chưa hết lượt' : 'Đã hết lượt'}\n\n` +
      `**Thống kê trang hiện tại:**\n` +
      `• Đang chạy: ${activeCount}\n` +
      `• Đã hết lượt: ${exhaustedCount}`,
    fields,
    color: GIFTCODE_CONFIG.COLORS.INFO
  };
}

/**
 * Get embed data by message type from GIFTCODE_MESSAGES
 * @param {string|Object} messageKey - Message key or message object
 * @param {Object} context - Additional context data
 * @param {string} colorType - Color type (SUCCESS, ERROR, WARNING, INFO)
 * @returns {Object} Embed data
 */
export function getGiftcodeEmbed(messageKey, context = {}, colorType = 'INFO') {
  let messageConfig;

  if (typeof messageKey === 'string') {
    // If messageKey is string, get from GIFTCODE_MESSAGES
    messageConfig = GIFTCODE_MESSAGES[messageKey];
  } else {
    // If messageKey is object, use it directly
    messageConfig = messageKey;
  }

  if (!messageConfig) {
    return getGiftcodeErrorEmbed('UNKNOWN_ERROR');
  }

  let description = messageConfig.DESCRIPTION;
  if (typeof messageConfig.DESCRIPTION === 'function') {
    description = messageConfig.DESCRIPTION(...Object.values(context));
  }

  const colorKey = colorType.toUpperCase();
  const color = GIFTCODE_CONFIG.COLORS[colorKey] || GIFTCODE_CONFIG.COLORS.INFO;

  return {
    title: messageConfig.TITLE,
    description: description,
    color: color
  };
}

/**
 * Get error embed data by error type
 * @param {string} errorType - Error type key from GIFTCODE_MESSAGES.ERRORS
 * @param {Object} context - Additional context data
 * @returns {Object} Embed data
 */
export function getGiftcodeErrorEmbed(errorType, context = {}) {
  const errorConfig = GIFTCODE_MESSAGES.ERRORS[errorType];

  if (!errorConfig) {
    return getGiftcodeErrorEmbed('UNKNOWN_ERROR');
  }

  return getGiftcodeEmbed(errorConfig, context, 'ERROR');
}
