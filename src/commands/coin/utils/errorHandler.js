/**
 * Error Handler Utilities
 * Standardized error messages and embed creators
 */

/**
 * Standard error messages - loại bỏ code duplication
 */
export const ERROR_MESSAGES = {
  UNKNOWN_ERROR: {
    title: 'Lỗi Không Xác Định',
    description: 'Bạn có thể thử lại hoặc liên hệ với Quản trị viên để được hỗ trợ.'
  },
  SYSTEM_ERROR: {
    title: 'Lỗi Hệ Thống',
    description: 'Có lỗi xảy ra trong hệ thống. Vui lòng thử lại sau.'
  },
  DATABASE_ERROR: {
    title: 'Lỗi Cơ Sở Dữ Liệu',
    description: 'Không thể kết nối đến cơ sở dữ liệu. Vui lòng thử lại sau.'
  },
  VALIDATION_ERROR: {
    title: 'Dữ Liệu Không Hợp Lệ',
    description: 'Thông tin cung cấp không đúng định dạng. Vui lòng kiểm tra lại.'
  }
};

/**
 * Create standard error embed
 * @param {string} type - Error type from ERROR_MESSAGES
 * @param {string} customDescription - Optional custom description
 * @returns {object} Discord embed object
 */
export const createErrorEmbed = (type = 'UNKNOWN_ERROR', customDescription = null) => {
  const errorConfig = ERROR_MESSAGES[type] || ERROR_MESSAGES.UNKNOWN_ERROR;

  return {
    title: errorConfig.title,
    description: customDescription || errorConfig.description
  };
};

/**
 * Create validation error embed with custom message
 * @param {string} message - Custom validation error message
 * @returns {object} Discord embed object
 */
export const createValidationErrorEmbed = message => ({
  title: ERROR_MESSAGES.VALIDATION_ERROR.title,
  description: message
});

/**
 * Create success embed with standard structure
 * @param {string} title - Success title
 * @param {string} description - Success description
 * @param {Array} fields - Optional fields
 * @returns {object} Discord embed object
 */
export const createSuccessEmbed = (title, description, fields = []) => ({
  title,
  description,
  fields
});

/**
 * Create info embed with standard structure
 * @param {string} title - Info title
 * @param {string} description - Info description
 * @param {Array} fields - Optional fields
 * @returns {object} Discord embed object
 */
export const createInfoEmbed = (title, description, fields = []) => ({
  title,
  description,
  fields
});

/**
 * Create warning embed with standard structure
 * @param {string} title - Warning title
 * @param {string} description - Warning description
 * @param {Array} fields - Optional fields
 * @returns {object} Discord embed object
 */
export const createWarningEmbed = (title, description, fields = []) => ({
  title,
  description,
  fields
});

/**
 * Standard logger with consistent format
 * @param {object} logger - Logger instance
 * @param {string} level - Log level (error, warn, info)
 * @param {string} message - Log message
 * @param {Error} error - Error object (optional)
 * @param {object} context - Additional context
 */
export const logWithContext = (logger, level, message, error = null, context = {}) => {
  const logData = {
    module: context.module || 'CoinSystem',
    function: context.function,
    userId: context.userId,
    ...context
  };

  switch (level) {
    case 'error':
      logger.error(message, error, logData);
      break;
    case 'warn':
      logger.warn(message, logData);
      break;
    case 'info':
      logger.info(message, logData);
      break;
    default:
      logger.info(message, logData);
  }
};
