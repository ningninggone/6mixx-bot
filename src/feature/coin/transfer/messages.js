/**
 * Transfer Feature Messages
 * All user-facing messages for the transfer system
 */

import { MIXXCOIN_EMOJI } from '../../../shared/constants/emojis.js';

export const TRANSFER_MESSAGES = {
  // Success Messages
  SUCCESS: {
    TRANSFER_COMPLETED: {
      title: 'Giao dịch hoàn tất'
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
      getValue: (amount, emoji = MIXXCOIN_EMOJI) => `**${amount.toLocaleString()}** ${emoji}`
    },
    CONFIRM_FEE_FIELD: {
      name: 'Phí giao dịch',
      getValue: (fee, emoji = MIXXCOIN_EMOJI, rate) =>
        `**${fee.toLocaleString()}** ${emoji} (${(rate * 100).toFixed(0)}%)`
    },
    CONFIRM_TOTAL_FIELD: {
      name: 'Tổng khấu trừ',
      getValue: (total, emoji = MIXXCOIN_EMOJI) => `**${total.toLocaleString()}** ${emoji}`
    },
    CONFIRM_CURRENT_BALANCE_FIELD: {
      name: 'Số dư hiện tại',
      getValue: (balance, emoji = MIXXCOIN_EMOJI) => `**${balance.toLocaleString()}** ${emoji}`
    },
    CONFIRM_NEW_BALANCE_FIELD: {
      name: 'Số dư sau giao dịch (dự kiến)',
      getValue: (balance, emoji = MIXXCOIN_EMOJI) => `**${balance.toLocaleString()}** ${emoji}`
    }
  },

  // Error Messages
  ERRORS: {
    // Validation Errors
    SELF_TRANSFER: {
      title: 'Giao dịch bị từ chối',
      description: 'Không thể thực hiện giao dịch đến chính tài khoản của bạn.'
    },
    INVALID_AMOUNT: {
      title: 'Số tiền không hợp lệ',
      description: `Giá trị ${MIXXCOIN_EMOJI} phải là số lớn hơn 0.`
    },

    // Business Logic Errors
    INSUFFICIENT_BALANCE: {
      title: 'Số dư không đủ',
      getDescription: (required, current, emoji = MIXXCOIN_EMOJI) =>
        `Bạn cần **${required.toLocaleString()}** ${emoji} nhưng chỉ có **${current.toLocaleString()}** ${emoji} trong tài khoản.`
    },
    DAILY_LIMIT_EXCEEDED: {
      title: 'Hạn mức giao dịch vượt giới hạn',
      getDescription: (limit, remaining, emoji = MIXXCOIN_EMOJI) =>
        `Giới hạn chuyển tối đa mỗi ngày là **${limit.toLocaleString()}** ${emoji}.\n\nSố coin còn lại có thể chuyển hôm nay: **${remaining.toLocaleString()}** ${emoji}.`
    },

    // System Errors
    UNKNOWN_ERROR: {
      title: 'Lỗi không xác định',
      description: 'Bạn có thể thử lại hoặc liên hệ với Quản trị viên để được hỗ trợ.'
    }
  },

  // Info Messages
  INFO: {
    CONFIRM_TRANSFER: {
      title: 'Xác nhận giao dịch'
    }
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
  const emoji = MIXXCOIN_EMOJI;

  return {
    title: TRANSFER_MESSAGES.INFO.CONFIRM_TRANSFER.title,
    description: 'Vui lòng kiểm tra thông tin giao dịch trước khi tiếp tục.',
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
    ]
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
  const emoji = MIXXCOIN_EMOJI;

  return {
    title: message.TRANSFER_COMPLETED.title,
    description: 'Giao dịch đã được xử lý thành công.',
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
