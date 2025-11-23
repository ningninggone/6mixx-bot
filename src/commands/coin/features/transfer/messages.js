/**
 * Transfer Feature Messages
 * All user-facing messages for the transfer system
 */

import { COIN_CONFIG } from '../../utils/config.js';

export const TRANSFER_MESSAGES = {
  // Success Messages
  SUCCESS: {
    TRANSFER_COMPLETED: {
      title: 'Giao dịch thành công'
    },
    // Confirmation fields
    CONFIRM_SENDER_FIELD: {
      name: 'Người chuyển',
      getValue: sender => sender
    },
    CONFIRM_RECEIVER_FIELD: {
      name: 'Người nhận',
      getValue: receiver => receiver
    },
    CONFIRM_AMOUNT_FIELD: {
      name: 'Số tiền',
      getValue: (amount, emoji = COIN_CONFIG.EMOJI_MIXX_COIN) =>
        `**${amount.toLocaleString()}** ${emoji}`
    },
    CONFIRM_FEE_FIELD: {
      name: 'Phí giao dịch',
      getValue: (fee, emoji = COIN_CONFIG.EMOJI_MIXX_COIN, rate) =>
        `**${fee.toLocaleString()}** ${emoji} (${(rate * 100).toFixed(0)}%)`
    },
    CONFIRM_TOTAL_FIELD: {
      name: 'Tổng khấu trừ',
      getValue: (total, emoji = COIN_CONFIG.EMOJI_MIXX_COIN) =>
        `**${total.toLocaleString()}** ${emoji}`
    },
    CONFIRM_CURRENT_BALANCE_FIELD: {
      name: 'Số dư hiện tại',
      getValue: (balance, emoji = COIN_CONFIG.EMOJI_MIXX_COIN) =>
        `**${balance.toLocaleString()}** ${emoji}`
    },
    CONFIRM_NEW_BALANCE_FIELD: {
      name: 'Số dư sau giao dịch (dự kiến)',
      getValue: (balance, emoji = COIN_CONFIG.EMOJI_MIXX_COIN) =>
        `**${balance.toLocaleString()}** ${emoji}`
    }
  },

  // Error Messages
  ERRORS: {
    // Validation Errors
    SELF_TRANSFER: {
      title: 'Không thể tự chuyển cho mình',
      description: 'Bạn không thể chuyển coin cho chính mình.'
    },
    INVALID_AMOUNT: {
      title: 'Số lượng không hợp lệ',
      description: 'Số coin phải là số dương.'
    },
    MINIMUM_AMOUNT: {
      title: 'Số lượng quá ít',
      getDescription: (minAmount, emoji = COIN_CONFIG.EMOJI_MIXX_COIN) =>
        `Số coin chuyển tối thiểu là **${minAmount.toLocaleString()}** ${emoji}`
    },

    // Business Logic Errors
    INSUFFICIENT_BALANCE: {
      title: 'Không đủ coin',
      getDescription: (required, current, emoji = COIN_CONFIG.EMOJI_MIXX_COIN) =>
        `Bạn cần **${required.toLocaleString()}** ${emoji} nhưng chỉ có **${current.toLocaleString()}** ${emoji}`
    },
    DAILY_LIMIT_EXCEEDED: {
      title: 'Vượt hạn mức chuyển tiền',
      getDescription: (limit, remaining, emoji = COIN_CONFIG.EMOJI_MIXX_COIN) =>
        `Bạn chỉ có thể chuyển tối đa **${limit.toLocaleString()}** ${emoji} mỗi ngày.\n\nCòn lại: **${remaining.toLocaleString()}** ${emoji}`
    },

    // System Errors
    USER_NOT_FOUND: {
      title: 'Người nhận không tồn tại',
      description: 'Người dùng này chưa có tài khoản coin.'
    },
    DATABASE_ERROR: {
      title: 'Lỗi cơ sở dữ liệu',
      description: 'Có lỗi khi xử lý dữ liệu. Vui lòng thử lại sau.'
    },
    UNKNOWN_ERROR: {
      title: 'Lỗi Không Xác Định',
      description: 'Bạn có thể thử lại hoặc liên hệ với Quản trị viên để được hỗ trợ.'
    }
  },

  // Info Messages
  INFO: {
    CONFIRM_TRANSFER: {
      title: 'Xác nhận giao dịch'
    },
    COMMAND_USAGE: {
      title: 'Cách sử dụng lệnh chuyển coin',
      description:
        '**Cú pháp:** `.cointransfer` (aliases: `ck`, `chuyenkhoan`, `gui`) `@user <số_coin>`\n\n**Ví dụ:** `.cointransfer @user 100` hoặc `.gui @user 100`'
    }
  },

  // Button Labels (if needed in future)
  BUTTONS: {
    CONFIRM_TRANSFER: 'Xác nhận chuyển',
    CANCEL_TRANSFER: 'Hủy'
  }
};

/**
 * Get confirmation embed data for transfer
 * @param {Object} params - Confirmation parameters
 * @param {string} params.sender - Sender mention
 * @param {string} params.receiver - Receiver mention
 * @param {number} params.amount - Transfer amount
 * @param {number} params.fee - Transfer fee
 * @param {number} params.feeRate - Transfer fee rate
 * @param {number} params.total - Total amount (transfer + fee)
 * @param {number} params.currentBalance - Current balance
 * @param {number} params.newBalance - Balance after transfer
 * @returns {Object} Embed data
 */
export function getTransferConfirmEmbed({
  sender,
  receiver,
  amount,
  fee,
  feeRate,
  total,
  currentBalance,
  newBalance
}) {
  const message = TRANSFER_MESSAGES.SUCCESS;
  const emoji = COIN_CONFIG.EMOJI_MIXX_COIN;

  return {
    title: TRANSFER_MESSAGES.INFO.CONFIRM_TRANSFER.title,
    description: '', // Remove description as requested
    fields: [
      {
        name: message.CONFIRM_SENDER_FIELD.name,
        value: message.CONFIRM_SENDER_FIELD.getValue(sender),
        inline: false
      },
      {
        name: message.CONFIRM_RECEIVER_FIELD.name,
        value: message.CONFIRM_RECEIVER_FIELD.getValue(receiver),
        inline: false
      },
      {
        name: message.CONFIRM_AMOUNT_FIELD.name,
        value: message.CONFIRM_AMOUNT_FIELD.getValue(amount, emoji),
        inline: false
      },
      {
        name: message.CONFIRM_FEE_FIELD.name,
        value: message.CONFIRM_FEE_FIELD.getValue(fee, emoji, feeRate),
        inline: false
      },
      {
        name: message.CONFIRM_TOTAL_FIELD.name,
        value: message.CONFIRM_TOTAL_FIELD.getValue(total, emoji),
        inline: false
      },
      {
        name: message.CONFIRM_CURRENT_BALANCE_FIELD.name,
        value: message.CONFIRM_CURRENT_BALANCE_FIELD.getValue(currentBalance, emoji),
        inline: false
      },
      {
        name: message.CONFIRM_NEW_BALANCE_FIELD.name,
        value: message.CONFIRM_NEW_BALANCE_FIELD.getValue(newBalance, emoji),
        inline: false
      }
    ],
    footer: {
      text: 'Vui lòng kiểm tra lại thông tin trước khi tiếp tục.'
    }
  };
}

/**
 * Get success embed data for transfer completion
 * @param {Object} params - Transfer parameters
 * @param {string} params.sender - Sender mention
 * @param {string} params.receiver - Receiver mention
 * @param {number} params.amount - Transfer amount
 * @param {number} params.fee - Transfer fee
 * @param {number} params.feeRate - Transfer fee rate
 * @param {number} params.total - Total amount (transfer + fee)
 * @param {number} params.currentBalance - Current balance
 * @returns {Object} Embed data
 */
export function getTransferSuccessEmbed({
  sender,
  receiver,
  amount,
  fee,
  feeRate,
  total,
  currentBalance
}) {
  const message = TRANSFER_MESSAGES.SUCCESS;
  const emoji = COIN_CONFIG.EMOJI_MIXX_COIN;

  return {
    title: message.TRANSFER_COMPLETED.title,
    description: '', // Remove description as requested
    fields: [
      {
        name: message.CONFIRM_SENDER_FIELD.name,
        value: message.CONFIRM_SENDER_FIELD.getValue(sender),
        inline: false
      },
      {
        name: message.CONFIRM_RECEIVER_FIELD.name,
        value: message.CONFIRM_RECEIVER_FIELD.getValue(receiver),
        inline: false
      },
      {
        name: message.CONFIRM_AMOUNT_FIELD.name,
        value: message.CONFIRM_AMOUNT_FIELD.getValue(amount, emoji),
        inline: false
      },
      {
        name: message.CONFIRM_FEE_FIELD.name,
        value: message.CONFIRM_FEE_FIELD.getValue(fee, emoji, feeRate),
        inline: false
      },
      {
        name: message.CONFIRM_TOTAL_FIELD.name,
        value: message.CONFIRM_TOTAL_FIELD.getValue(total, emoji),
        inline: false
      },
      {
        name: message.CONFIRM_CURRENT_BALANCE_FIELD.name,
        value: message.CONFIRM_CURRENT_BALANCE_FIELD.getValue(currentBalance, emoji),
        inline: false
      }
    ]
  };
}

/**
 * Get error embed data by error type
 * @param {string} errorType - Error type key
 * @param {Object} context - Additional context data
 * @returns {Object} Embed data
 */
export function getTransferErrorEmbed(errorType, context = {}) {
  const errorMessage = TRANSFER_MESSAGES.ERRORS[errorType];

  if (!errorMessage) {
    return {
      title: TRANSFER_MESSAGES.ERRORS.UNKNOWN_ERROR.title,
      description: TRANSFER_MESSAGES.ERRORS.UNKNOWN_ERROR.description
    };
  }

  let description;
  if (typeof errorMessage.getDescription === 'function') {
    switch (errorType) {
      case 'MINIMUM_AMOUNT':
        description = errorMessage.getDescription(context.minAmount);
        break;
      case 'INSUFFICIENT_BALANCE':
        description = errorMessage.getDescription(context.required, context.current);
        break;
      case 'DAILY_LIMIT_EXCEEDED':
        description = errorMessage.getDescription(context.limit, context.remaining);
        break;
      default:
        description = errorMessage.getDescription(context);
        break;
    }
  } else {
    description = errorMessage.description;
  }

  return {
    title: errorMessage.title,
    description: description
  };
}
