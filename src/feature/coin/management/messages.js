/**
 * Add Coin Feature Messages
 * UI messages and embed generation for coin add operations
 */

import { MIXXCOIN_EMOJI } from '../../../shared/constants/emojis.js';

export const ADD_MESSAGES = {
  // Success Messages
  SUCCESS: {
    ADD_COMPLETED: {
      title: 'Thêm coin thành công'
    },

    // Field definitions for embeds
    CONFIRM_ADMIN_FIELD: {
      name: 'Người thực hiện',
      getValue: admin => admin
    },
    CONFIRM_TARGET_FIELD: {
      name: 'Người nhận',
      getValue: target => target
    },
    CONFIRM_AMOUNT_FIELD: {
      name: 'Số coin thêm',
      getValue: (amount, emoji = MIXXCOIN_EMOJI) => `**${amount.toLocaleString()}** ${emoji}`
    },
    CONFIRM_NEW_BALANCE_FIELD: {
      name: 'Số dư sau khi thêm',
      getValue: (balance, emoji = MIXXCOIN_EMOJI) => `**${balance.toLocaleString()}** ${emoji}`
    },

    // Success embed fields
    SUCCESS_ADMIN_FIELD: {
      name: 'Người thực hiện',
      getValue: admin => admin
    },
    SUCCESS_TARGET_FIELD: {
      name: 'Người nhận',
      getValue: target => target
    },
    SUCCESS_AMOUNT_FIELD: {
      name: 'Số coin đã thêm',
      getValue: (amount, emoji = MIXXCOIN_EMOJI) => `**${amount.toLocaleString()}** ${emoji}`
    },
    SUCCESS_NEW_BALANCE_FIELD: {
      name: 'Số dư hiện tại',
      getValue: (balance, emoji = MIXXCOIN_EMOJI) => `**${balance.toLocaleString()}** ${emoji}`
    },
    SUCCESS_TRANSACTION_FIELD: {
      name: 'Mã giao dịch',
      getValue: transactionId => `\`${transactionId}\``
    }
  },

  // Info Messages
  INFO: {
    CONFIRM_ADD: {
      title: 'Xác nhận thêm coin',
      description: 'Vui lòng kiểm tra thông tin trước khi tiếp tục.'
    }
  },

  // Error Messages
  ERRORS: {
    // Permission Errors
    NO_PERMISSION: {
      title: 'Không có quyền',
      description: 'Bạn không có quyền thực hiện thao tác này.'
    },

    // Validation Errors
    INVALID_USER: {
      title: 'Người dùng không hợp lệ',
      description: 'Không thể tìm thấy người dùng này.'
    },
    INVALID_AMOUNT: {
      title: 'Số lượng không hợp lệ',
      description: 'Số lượng coin phải là số dương.'
    },
    AMOUNT_TOO_LOW: {
      title: 'Số lượng quá thấp',
      getDescription: (minAmount, emoji = MIXXCOIN_EMOJI) =>
        `Số lượng coin tối thiểu là **${minAmount.toLocaleString()}** ${emoji}.`
    },
    AMOUNT_TOO_HIGH: {
      title: 'Số lượng quá cao',
      getDescription: (maxAmount, emoji = MIXXCOIN_EMOJI) =>
        `Số lượng coin tối đa là **${maxAmount.toLocaleString()}** ${emoji}.`
    },

    // Database Errors
    DATABASE_ERROR: {
      title: 'Lỗi cơ sở dữ liệu',
      description: 'Có lỗi xảy ra khi cập nhật dữ liệu. Vui lòng thử lại.'
    },
    TRANSACTION_FAILED: {
      title: 'Giao dịch thất bại',
      description: 'Không thể hoàn thành thao tác thêm coin. Vui lòng thử lại.'
    },

    // Generic Errors
    UNKNOWN_ERROR: {
      title: 'Lỗi không xác định',
      description: 'Có lỗi không xác định xảy ra. Vui lòng liên hệ admin.'
    }
  }
};

/**
 * Get confirm embed data for coin add operation
 * @param {Object} params - Add parameters
 * @param {string} params.admin - Admin user mention
 * @param {string} params.target - Target user mention
 * @param {number} params.amount - Amount to add
 * @param {number} params.newBalance - New balance after add
 * @returns {Object} Embed data
 */
export function getAddConfirmEmbed({ admin, target, amount, newBalance }) {
  const message = ADD_MESSAGES.SUCCESS;
  const emoji = MIXXCOIN_EMOJI;

  return {
    title: ADD_MESSAGES.INFO.CONFIRM_ADD.title,
    description: ADD_MESSAGES.INFO.CONFIRM_ADD.description,
    fields: [
      {
        name: message.CONFIRM_ADMIN_FIELD.name,
        value: message.CONFIRM_ADMIN_FIELD.getValue(admin),
        inline: false
      },
      {
        name: message.CONFIRM_TARGET_FIELD.name,
        value: message.CONFIRM_TARGET_FIELD.getValue(target),
        inline: false
      },
      {
        name: message.CONFIRM_AMOUNT_FIELD.name,
        value: message.CONFIRM_AMOUNT_FIELD.getValue(amount, emoji),
        inline: false
      },
      {
        name: message.CONFIRM_NEW_BALANCE_FIELD.name,
        value: message.CONFIRM_NEW_BALANCE_FIELD.getValue(newBalance, emoji),
        inline: false
      }
    ]
  };
}

/**
 * Get success embed data for add completion
 * @param {Object} params - Success parameters
 * @param {string} params.admin - Admin user mention
 * @param {string} params.target - Target user mention
 * @param {number} params.amount - Amount added
 * @param {number} params.newBalance - New balance after add
 * @param {string} params.transactionId - Transaction ID
 * @returns {Object} Embed data
 */
export function getAddSuccessEmbed({ admin, target, amount, newBalance, transactionId }) {
  const message = ADD_MESSAGES.SUCCESS;
  const emoji = MIXXCOIN_EMOJI;

  return {
    title: message.ADD_COMPLETED.title,
    description: 'Đã thêm coin vào tài khoản thành công.',
    fields: [
      {
        name: message.SUCCESS_ADMIN_FIELD.name,
        value: message.SUCCESS_ADMIN_FIELD.getValue(admin),
        inline: false
      },
      {
        name: message.SUCCESS_TARGET_FIELD.name,
        value: message.SUCCESS_TARGET_FIELD.getValue(target),
        inline: false
      },
      {
        name: message.SUCCESS_AMOUNT_FIELD.name,
        value: message.SUCCESS_AMOUNT_FIELD.getValue(amount, emoji),
        inline: false
      },
      {
        name: message.SUCCESS_NEW_BALANCE_FIELD.name,
        value: message.SUCCESS_NEW_BALANCE_FIELD.getValue(newBalance, emoji),
        inline: false
      },
      {
        name: message.SUCCESS_TRANSACTION_FIELD.name,
        value: message.SUCCESS_TRANSACTION_FIELD.getValue(transactionId),
        inline: false
      }
    ]
  };
}

/**
 * Get error embed data for add operations
 * @param {string} errorType - Error type key from ADD_MESSAGES.ERRORS
 * @param {Object} context - Additional context for error message
 * @returns {Object} Embed data
 */
export function getAddErrorEmbed(errorType, context = {}) {
  const errorConfig = ADD_MESSAGES.ERRORS[errorType];

  if (!errorConfig) {
    return getAddErrorEmbed('UNKNOWN_ERROR');
  }

  let description = errorConfig.description;

  // Handle dynamic descriptions
  if (typeof errorConfig.getDescription === 'function') {
    description = errorConfig.getDescription(
      context.minAmount || context.maxAmount,
      MIXXCOIN_EMOJI
    );
  }

  return {
    title: errorConfig.title,
    description: description,
    fields: context.fields || []
  };
}

export const REMOVE_MESSAGES = {
  // Success Messages
  SUCCESS: {
    REMOVE_COMPLETED: {
      title: 'Bớt coin thành công'
    },

    // Field definitions for embeds
    CONFIRM_ADMIN_FIELD: {
      name: 'Người thực hiện',
      getValue: admin => admin
    },
    CONFIRM_TARGET_FIELD: {
      name: 'Người bị bớt',
      getValue: target => target
    },
    CONFIRM_AMOUNT_FIELD: {
      name: 'Số coin bớt',
      getValue: (amount, emoji = MIXXCOIN_EMOJI) => `**${amount.toLocaleString()}** ${emoji}`
    },
    CONFIRM_NEW_BALANCE_FIELD: {
      name: 'Số dư sau khi bớt',
      getValue: (balance, emoji = MIXXCOIN_EMOJI) => `**${balance.toLocaleString()}** ${emoji}`
    },

    // Success embed fields
    SUCCESS_ADMIN_FIELD: {
      name: 'Người thực hiện',
      getValue: admin => admin
    },
    SUCCESS_TARGET_FIELD: {
      name: 'Người bị bớt',
      getValue: target => target
    },
    SUCCESS_AMOUNT_FIELD: {
      name: 'Số coin đã bớt',
      getValue: (amount, emoji = MIXXCOIN_EMOJI) => `**${amount.toLocaleString()}** ${emoji}`
    },
    SUCCESS_NEW_BALANCE_FIELD: {
      name: 'Số dư hiện tại',
      getValue: (balance, emoji = MIXXCOIN_EMOJI) => `**${balance.toLocaleString()}** ${emoji}`
    },
    SUCCESS_TRANSACTION_FIELD: {
      name: 'Mã giao dịch',
      getValue: transactionId => `\`${transactionId}\``
    }
  },

  // Info Messages
  INFO: {
    CONFIRM_REMOVE: {
      title: 'Xác nhận bớt coin',
      description: 'Vui lòng kiểm tra thông tin trước khi tiếp tục.'
    }
  },

  // Error Messages
  ERRORS: {
    NO_PERMISSION: {
      title: 'Không có quyền',
      description: 'Bạn cần quyền Administrator để sử dụng lệnh này.'
    },
    INVALID_USER: {
      title: 'Người dùng không hợp lệ',
      description: 'Không thể tìm thấy người dùng được chỉ định.'
    },
    INVALID_AMOUNT: {
      title: 'Số lượng không hợp lệ',
      description: 'Số lượng coin phải là một số dương hợp lệ.'
    },
    AMOUNT_TOO_LOW: {
      title: 'Số lượng quá nhỏ',
      getDescription: (minAmount, emoji) => `Số lượng coin tối thiểu là ${minAmount.toLocaleString()} ${emoji}.`
    },
    AMOUNT_TOO_HIGH: {
      title: 'Số lượng quá lớn',
      getDescription: (maxAmount, emoji) => `Số lượng coin tối đa là ${maxAmount.toLocaleString()} ${emoji}.`
    },
    INSUFFICIENT_BALANCE: {
      title: 'Không đủ coin',
      description: 'Người dùng không đủ coin để bớt số lượng này.'
    },
    UNKNOWN_ERROR: {
      title: 'Lỗi không xác định',
      description: 'Đã xảy ra lỗi không xác định. Vui lòng thử lại sau.'
    }
  }
};

/**
 * Get remove confirm embed data
 * @param {Object} params - Parameters
 * @param {string} params.admin - Admin mention
 * @param {string} params.target - Target user mention
 * @param {number} params.amount - Amount to remove
 * @param {number} params.newBalance - New balance after removal
 * @returns {Object} Embed data
 */
export function getRemoveConfirmEmbed({ admin, target, amount, newBalance }) {
  const message = REMOVE_MESSAGES.SUCCESS;
  const emoji = MIXXCOIN_EMOJI;

  return {
    title: REMOVE_MESSAGES.INFO.CONFIRM_REMOVE.title,
    description: REMOVE_MESSAGES.INFO.CONFIRM_REMOVE.description,
    fields: [
      {
        name: message.CONFIRM_ADMIN_FIELD.name,
        value: message.CONFIRM_ADMIN_FIELD.getValue(admin),
        inline: false
      },
      {
        name: message.CONFIRM_TARGET_FIELD.name,
        value: message.CONFIRM_TARGET_FIELD.getValue(target),
        inline: false
      },
      {
        name: message.CONFIRM_AMOUNT_FIELD.name,
        value: message.CONFIRM_AMOUNT_FIELD.getValue(amount, emoji),
        inline: false
      },
      {
        name: message.CONFIRM_NEW_BALANCE_FIELD.name,
        value: message.CONFIRM_NEW_BALANCE_FIELD.getValue(newBalance, emoji),
        inline: false
      }
    ]
  };
}

/**
 * Get remove success embed data
 * @param {Object} params - Parameters
 * @param {string} params.admin - Admin mention
 * @param {string} params.target - Target user mention
 * @param {number} params.amount - Amount removed
 * @param {number} params.newBalance - New balance after removal
 * @param {string} params.transactionId - Transaction ID
 * @returns {Object} Embed data
 */
export function getRemoveSuccessEmbed({ admin, target, amount, newBalance, transactionId }) {
  const message = REMOVE_MESSAGES.SUCCESS;
  const emoji = MIXXCOIN_EMOJI;

  return {
    title: message.REMOVE_COMPLETED.title,
    description: 'Đã bớt coin từ tài khoản thành công.',
    fields: [
      {
        name: message.SUCCESS_ADMIN_FIELD.name,
        value: message.SUCCESS_ADMIN_FIELD.getValue(admin),
        inline: false
      },
      {
        name: message.SUCCESS_TARGET_FIELD.name,
        value: message.SUCCESS_TARGET_FIELD.getValue(target),
        inline: false
      },
      {
        name: message.SUCCESS_AMOUNT_FIELD.name,
        value: message.SUCCESS_AMOUNT_FIELD.getValue(amount, emoji),
        inline: false
      },
      {
        name: message.SUCCESS_NEW_BALANCE_FIELD.name,
        value: message.SUCCESS_NEW_BALANCE_FIELD.getValue(newBalance, emoji),
        inline: false
      },
      {
        name: message.SUCCESS_TRANSACTION_FIELD.name,
        value: message.SUCCESS_TRANSACTION_FIELD.getValue(transactionId),
        inline: false
      }
    ]
  };
}

/**
 * Get remove error embed data
 * @param {string} errorType - Error type key from REMOVE_MESSAGES.ERRORS
 * @param {Object} context - Additional context for error message
 * @returns {Object} Embed data
 */
export function getRemoveErrorEmbed(errorType, context = {}) {
  const errorConfig = REMOVE_MESSAGES.ERRORS[errorType];

  if (!errorConfig) {
    return getRemoveErrorEmbed('UNKNOWN_ERROR');
  }

  let description = errorConfig.description;

  // Handle dynamic descriptions
  if (typeof errorConfig.getDescription === 'function') {
    description = errorConfig.getDescription(
      context.minAmount || context.maxAmount,
      MIXXCOIN_EMOJI
    );
  }

  return {
    title: errorConfig.title,
    description: description,
    fields: context.fields || []
  };
}

// ============================================
// UNIFIED MESSAGE FUNCTIONS
// ============================================

/**
 * Get unified confirm embed data for both ADD and REMOVE operations
 * @param {string} operation - 'ADD' or 'REMOVE'
 * @param {Object} params - Parameters
 * @param {string} params.admin - Admin mention
 * @param {string} params.target - Target user mention
 * @param {number} params.amount - Amount
 * @param {number} params.newBalance - New balance after operation
 * @returns {Object} Embed data
 */
export function getUnifiedConfirmEmbed(operation, { admin, target, amount, newBalance }) {
  const messages = operation === 'ADD' ? ADD_MESSAGES : REMOVE_MESSAGES;
  const emoji = MIXXCOIN_EMOJI;

  return {
    title: messages.INFO.CONFIRM_ADD.title, // Same title for both
    description: messages.INFO.CONFIRM_ADD.description,
    fields: [
      {
        name: messages.SUCCESS.CONFIRM_ADMIN_FIELD.name,
        value: messages.SUCCESS.CONFIRM_ADMIN_FIELD.getValue(admin),
        inline: false
      },
      {
        name: messages.SUCCESS.CONFIRM_TARGET_FIELD.name,
        value: messages.SUCCESS.CONFIRM_TARGET_FIELD.getValue(target),
        inline: false
      },
      {
        name: messages.SUCCESS.CONFIRM_AMOUNT_FIELD.name,
        value: messages.SUCCESS.CONFIRM_AMOUNT_FIELD.getValue(amount, emoji),
        inline: false
      },
      {
        name: messages.SUCCESS.CONFIRM_NEW_BALANCE_FIELD.name,
        value: messages.SUCCESS.CONFIRM_NEW_BALANCE_FIELD.getValue(newBalance, emoji),
        inline: false
      }
    ]
  };
}

/**
 * Get unified success embed data for both ADD and REMOVE operations
 * @param {string} operation - 'ADD' or 'REMOVE'
 * @param {Object} params - Parameters
 * @param {string} params.admin - Admin mention
 * @param {string} params.target - Target user mention
 * @param {number} params.amount - Amount
 * @param {number} params.newBalance - New balance after operation
 * @param {string} params.transactionId - Transaction ID
 * @returns {Object} Embed data
 */
export function getUnifiedSuccessEmbed(operation, { admin, target, amount, newBalance, transactionId }) {
  const messages = operation === 'ADD' ? ADD_MESSAGES : REMOVE_MESSAGES;
  const emoji = MIXXCOIN_EMOJI;

  return {
    title: messages.SUCCESS.ADD_COMPLETED.title, // Same title structure
    description: operation === 'ADD'
      ? 'Đã thêm coin vào tài khoản thành công.'
      : 'Đã bớt coin từ tài khoản thành công.',
    fields: [
      {
        name: messages.SUCCESS.SUCCESS_ADMIN_FIELD.name,
        value: messages.SUCCESS.SUCCESS_ADMIN_FIELD.getValue(admin),
        inline: false
      },
      {
        name: messages.SUCCESS.SUCCESS_TARGET_FIELD.name,
        value: messages.SUCCESS.SUCCESS_TARGET_FIELD.getValue(target),
        inline: false
      },
      {
        name: messages.SUCCESS.SUCCESS_AMOUNT_FIELD.name,
        value: messages.SUCCESS.SUCCESS_AMOUNT_FIELD.getValue(amount, emoji),
        inline: false
      },
      {
        name: messages.SUCCESS.SUCCESS_NEW_BALANCE_FIELD.name,
        value: messages.SUCCESS.SUCCESS_NEW_BALANCE_FIELD.getValue(newBalance, emoji),
        inline: false
      },
      {
        name: messages.SUCCESS.SUCCESS_TRANSACTION_FIELD.name,
        value: messages.SUCCESS.SUCCESS_TRANSACTION_FIELD.getValue(transactionId),
        inline: false
      }
    ]
  };
}

/**
 * Get unified error embed data for both ADD and REMOVE operations
 * @param {string} operation - 'ADD' or 'REMOVE'
 * @param {string} errorType - Error type key
 * @param {Object} context - Additional context
 * @returns {Object} Embed data
 */
export function getUnifiedErrorEmbed(operation, errorType, context = {}) {
  const messages = operation === 'ADD' ? ADD_MESSAGES : REMOVE_MESSAGES;
  const errorConfig = messages.ERRORS[errorType];

  if (!errorConfig) {
    return getUnifiedErrorEmbed(operation, 'UNKNOWN_ERROR');
  }

  let description = errorConfig.description;

  // Handle dynamic descriptions
  if (typeof errorConfig.getDescription === 'function') {
    description = errorConfig.getDescription(
      context.minAmount || context.maxAmount,
      MIXXCOIN_EMOJI
    );
  }

  return {
    title: errorConfig.title,
    description: description,
    fields: context.fields || []
  };
}
