/**
 * Shop Feature Messages
 * UI messages and embed generation for shop operations
 */

import { MIXXCOIN_EMOJI } from '../../../shared/constants/emojis.js';
import { SHOP_CONFIG } from './config.js';

/**
 * Helper function to create footer text for embeds
 * @param {number} currentPage - Current page
 * @param {number} totalPages - Total pages
 * @param {string} subcategoryName - Subcategory name (optional)
 * @returns {string} Footer text
 */
function createEmbedFooter(currentPage, totalPages, subcategoryName = '') {
  let footerText = '';

  // Always show page info if there are multiple pages or if we have subcategory name
  if (totalPages > 1 || currentPage > 1 || subcategoryName) {
    footerText = `Trang ${currentPage}/${totalPages}`;
  }

  if (subcategoryName) {
    footerText = footerText ? `${footerText} • ${subcategoryName}` : subcategoryName;
  }

  return footerText;
}

/**
 * Helper function to format product field value
 * @param {Object} product - Product object
 * @param {boolean} isInventory - Whether this is for inventory display
 * @returns {string} Formatted field value
 */
function formatProductFieldValue(product, isInventory = false) {
  if (isInventory) {
    return `- Mã sản phẩm: **${product.code}**\n- Số lượng: **${product.totalQuantity}**\n- Tổng giá trị: **${(product.totalQuantity * (product.price || 0)).toLocaleString()}** ${MIXXCOIN_EMOJI}\n- Tổng thu nhập hàng ngày: **${(product.totalQuantity * product.dailyIncome).toLocaleString()}** ${MIXXCOIN_EMOJI}${
      product.hasVersions && product.versions && product.versions.length > 0
        ? `\n- Các phiên bản:\n${product.versions.map(v => `★ *${v.versionName || 'Không xác định'} (x${v.quantity || 0})*`).join('\n')}`
        : ''
    }`;
  } else {
    let value = `- Mã sản phẩm: **${product.code || 'N/A'}**\n`;
    value += `- Giá sản phẩm: **${product.price?.toLocaleString() || 'N/A'}** ${MIXXCOIN_EMOJI}\n`;

    if (product.dailyIncome) {
      value += `- Thu nhập hàng ngày: **${product.dailyIncome.toLocaleString()}** ${MIXXCOIN_EMOJI}\n`;
    }

    if (product.description) {
      value += `- Mô tả: ${product.description}`;
    }

    return value;
  }
}

export const SHOP_MESSAGES = {
  /**
   * Thông điệp hiển thị cửa hàng - Shop Display Messages
   * Chứa các thông điệp dùng để hiển thị giao diện chính của cửa hàng MixxShop
   */
  SHOP: {
    CATEGORIES_TITLE: `MixxShop`,
    CATEGORIES_DESCRIPTION: 'Cách sử dụng: `.shop <tên danh mục>`\nVí dụ: `.shop merch`',
    CATEGORY_TITLE: (categoryName, page, totalPages) => `${categoryName} ${page}/${totalPages}`,
    PRODUCT_TITLE: (productName) => `${productName}`,
    EMPTY_CATEGORY: 'Danh mục này chưa có sản phẩm nào.'
  },

  /**
   * Thông điệp mua hàng thành công - Buy Success Messages
   * Thông điệp hiển thị khi người dùng mua sản phẩm thành công
   */
  BUY_SUCCESS: {
    TITLE: 'Mua hàng thành công',
    DESCRIPTION: (productName, quantity, totalCost, emoji = MIXXCOIN_EMOJI) =>
      `Bạn đã mua thành công ${quantity} cái **${productName}** với giá **${totalCost.toLocaleString()}** ${emoji}.`
  },

  /**
   * Thông điệp xác nhận mua hàng - Buy Confirmation Messages
   * Thông điệp yêu cầu xác nhận trước khi thực hiện giao dịch mua hàng
   */
  BUY_CONFIRM: {
    TITLE: 'Xác nhận mua hàng',
    DESCRIPTION: (productName) =>
      `Bạn có đồng ý mua **${productName}** không?`
  },

  /**
   * Thông điệp chính của balo (inventory) - Main Inventory Messages
   * Thông điệp hiển thị trang chính của balo với danh sách danh mục
   */
  INVENTORY_MAIN: {
    TITLE: (page, totalPages) => `Balo của bạn ${page}/${totalPages}`,
    SELECT_CATEGORY: 'Chọn danh mục để xem sản phẩm trong balo:'
  },

  /**
   * Thông điệp balo trống - Empty Inventory Messages
   * Thông điệp hiển thị khi người dùng chưa có sản phẩm nào trong balo
   */
  INVENTORY_EMPTY: {
    TITLE: 'Balo trống',
    DESCRIPTION: () =>
      `Bạn chưa có sản phẩm nào trong balo!\n\n` +
      `Sử dụng lệnh \`.shop\` để mua sản phẩm.`
  },

  /**
   * Thông điệp danh mục balo - Inventory Category Messages
   * Thông điệp hiển thị khi xem chi tiết sản phẩm trong một danh mục cụ thể
   */
  INVENTORY_CATEGORY: {
    TITLE: (categoryName, page, totalPages) => `${categoryName} ${page}/${totalPages}`,
    SELECT_CATEGORY: 'Chọn tiểu mục để xem sản phẩm trong balo:'
  },

  /**
   * Thông điệp lỗi - Error Messages
   * Chứa tất cả các thông điệp lỗi có thể xảy ra trong hệ thống cửa hàng
   */
  ERRORS: {
    /**
     * Lỗi không tìm thấy sản phẩm - Product Not Found Error
     * Xảy ra khi người dùng nhập mã sản phẩm không tồn tại
     */
    PRODUCT_NOT_FOUND: {
      TITLE: 'Sản phẩm không tồn tại',
      DESCRIPTION: (productCode) =>
        `Không tìm thấy sản phẩm với mã **${productCode}**!\n\nSử dụng lệnh \`.shop\` để xem danh sách sản phẩm.`
    },

    /**
     * Lỗi không đủ xu - Insufficient Coins Error
     * Xảy ra khi người dùng không có đủ xu để mua sản phẩm
     */
    INSUFFICIENT_COINS: {
      TITLE: 'Không đủ xu',
      DESCRIPTION: (required, current, emoji = MIXXCOIN_EMOJI) =>
        `Bạn cần **${required.toLocaleString()}** ${emoji} để mua sản phẩm này.\n\nSố dư hiện tại: **${current.toLocaleString()}** ${emoji}`
    },

    /**
     * Lỗi số lượng không hợp lệ - Invalid Quantity Error
     * Xảy ra khi người dùng nhập số lượng sản phẩm không hợp lệ (âm, 0, quá lớn, v.v.)
     */
    INVALID_QUANTITY: {
      TITLE: 'Số lượng không hợp lệ',
      DESCRIPTION: 'Vui lòng nhập số lượng hợp lệ (tối thiểu 1)!'
    },

    /**
     * Lỗi thiếu mã sản phẩm - Missing Product Code Error
     * Xảy ra khi người dùng không cung cấp mã sản phẩm trong lệnh mua
     */
    MISSING_PRODUCT_CODE: {
      TITLE: 'Thiếu thông tin',
      DESCRIPTION: 'Vui lòng cung cấp mã sản phẩm!\n\n**Cách sử dụng:** `.buy <mã sản phẩm> [số lượng]`\n**Ví dụ:** `.buy MV001` hoặc `.buy MV001 2`'
    },

    /**
     * Lỗi hệ thống không xác định - Unknown System Error
     * Lỗi mặc định cho các trường hợp ngoại lệ không mong muốn
     */
    UNKNOWN_ERROR: {
      TITLE: 'Lỗi không xác định',
      DESCRIPTION: 'Bạn có thể thử lại hoặc liên hệ với Quản trị viên để được hỗ trợ.'
    }
  },

  /**
   * Thông điệp hủy lệnh mua - Buy Cancellation Messages
   * Thông điệp hiển thị khi người dùng hủy giao dịch mua hàng
   */
  BUY_CANCELLED: {
    TITLE: 'Đã hủy lệnh mua',
    DESCRIPTION: 'Lệnh mua sản phẩm này đã bị hủy bởi bạn.'
  }
};



/**
 * Create shop subcategory embed
 * @param {string} categoryName - Category name
 * @param {Array} subcategories - Subcategory list
 * @param {number} currentPage - Current page
 * @param {number} totalPages - Total pages
 * @returns {Object} Embed data
 */
export function createShopSubcategoryEmbed(categoryName, subcategories, currentPage, totalPages) {
  return {
    title: SHOP_MESSAGES.SHOP.CATEGORY_TITLE(categoryName, currentPage, totalPages),
    fields: subcategories.map(sub => ({
      name: sub.name,
      value: `ID: ${sub._id}`,
      inline: true
    })),
    color: SHOP_CONFIG.COLORS.SUCCESS
  };
}

/**
 * Create shop embed with product list (matching old format)
 * @param {Array} products - Product list
 * @param {string} categoryName - Category name
 * @param {string} subcategoryName - Subcategory name
 * @param {number} currentPage - Current page
 * @param {number} totalPages - Total pages
 * @returns {Object} Embed data
 */
export function createShopEmbed(products, categoryName, subcategoryName, currentPage, totalPages) {
  const fields = products.map((product, index) => {
    // Calculate product number based on current page and position
    const itemsPerPage = SHOP_CONFIG.PRODUCTS_PER_PAGE;
    const productNumber = (currentPage - 1) * itemsPerPage + index + 1;

    return {
      name: `${productNumber}. ${product.name}`,
      value: formatProductFieldValue(product, false),
      inline: false
    };
  });

  const embed = {
    title: `Cửa hàng MixxShop - ${categoryName}`,
    fields: fields,
    color: SHOP_CONFIG.COLORS.PRIMARY
  };

  // Add footer with page info and subcategory name
  const footerText = createEmbedFooter(currentPage, totalPages, subcategoryName);
  if (footerText) {
    embed.footer = { text: footerText };
  }

  return embed;
}


/**
 * Create buy confirmation embed (matching old format)
 * @param {Object} product - Product data
 * @param {number} quantity - Purchase quantity
 * @param {number} totalCost - Total cost
 * @param {number} currentBalance - User's current balance
 * @param {number} newBalance - Balance after purchase
 * @returns {Object} Embed data
 */
export function createBuyConfirmEmbed(product, quantity, totalCost, currentBalance, newBalance, dailyIncomeIncrease = 0) {
  const emoji = MIXXCOIN_EMOJI;

  return {
    title: SHOP_MESSAGES.BUY_CONFIRM.TITLE,
    description: SHOP_MESSAGES.BUY_CONFIRM.DESCRIPTION(product.name),
    fields: [
      {
        name: 'Số lượng',
        value: `**${quantity}**`,
        inline: false
      },
      {
        name: 'Thành tiền',
        value: `**${totalCost.toLocaleString()}** ${emoji}`,
        inline: false
      },
      {
        name: 'Thu nhập sẽ tăng thêm',
        value: `**+${dailyIncomeIncrease.toLocaleString()}** ${emoji}`,
        inline: false
      },
      {
        name: 'Số dư hiện tại',
        value: `**${currentBalance.toLocaleString()}** ${emoji}`,
        inline: false
      },
      {
        name: 'Số dư sau thanh toán',
        value: `**${newBalance.toLocaleString()}** ${emoji}`,
        inline: false
      }
    ],
    footer: {
      text: 'Nhấn "Thanh toán" để xác nhận mua hoặc "Hủy" để hủy giao dịch'
    },
    color: SHOP_CONFIG.COLORS.SUCCESS // Matching old buy embed color
  };
}

/**
 * Create buy success embed
 * @param {Object} product - Product data
 * @param {number} quantity - Purchase quantity
 * @param {number} totalCost - Total cost
 * @param {number} newBalance - Balance after purchase
 * @returns {Object} Embed data
 */
export function createBuySuccessEmbed(product, quantity, totalCost, newBalance, selectedVersion = null, revealedVersions = [], isRevealing = false, dailyIncomeIncrease = 0, newDailyIncome = 0) {
  const emoji = MIXXCOIN_EMOJI;

  let description = SHOP_MESSAGES.BUY_SUCCESS.DESCRIPTION(product.name, quantity, totalCost, emoji);

  const fields = [];

  // Add version field first if product has versions
  if (selectedVersion) {
    // Legacy single version display (for backward compatibility) - show quantity
    fields.push({
      name: 'Phiên bản nhận được',
      value: `${selectedVersion.versionName} (x${quantity})`,
      inline: false
    });
  } else if (revealedVersions && revealedVersions.length > 0) {
    // New sequential reveal display (like old buy system)
    const fieldName = isRevealing ? 'Đang bóc túi mù...' : 'Các phiên bản nhận được';
    const versionValue = revealedVersions.join('\n');

    fields.push({
      name: fieldName,
      value: versionValue,
      inline: false
    });
  }

  // Add other fields
    // Add common fields
    fields.push(
      {
        name: 'Phí mua hàng',
        value: `**${totalCost.toLocaleString()}** ${emoji}`,
        inline: false
      },
      {
        name: 'Số dư hiện tại',
        value: `**${newBalance.toLocaleString()}** ${emoji}`,
        inline: false
      },
      {
        name: 'Thu nhập tăng thêm',
        value: `**+${dailyIncomeIncrease.toLocaleString()}** ${emoji}`,
        inline: false
      },
      {
        name: 'Thu nhập hiện tại',
        value: `**${newDailyIncome.toLocaleString()}** ${emoji}`,
        inline: false
      }
    );

  return {
    title: SHOP_MESSAGES.BUY_SUCCESS.TITLE,
    description: description,
    fields: fields,
    color: SHOP_CONFIG.COLORS.SUCCESS
  };
}

/**
 * Create inventory embed
 * @param {Array} items - Inventory items
 * @param {number} currentPage - Current page
 * @param {number} totalPages - Total pages
 * @returns {Object} Embed data
 */
export function createInventoryEmbed(items, currentPage, totalPages) {
  return {
    title: SHOP_MESSAGES.INVENTORY_MAIN.TITLE(currentPage, totalPages),
    description: items.length > 0 ? 'Danh sách sản phẩm trong balo:' : 'Balo trống',
    fields: items.map(item => ({
      name: `${item.productName} x${item.quantity}`,
      value: `Mua lúc: ${new Date(item.purchaseDate).toLocaleString('vi-VN')}`,
      inline: false
    })),
    color: SHOP_CONFIG.COLORS.INFO
  };
}

// Alias for backward compatibility - redefines createEmptyBaloEmbed to maintain compatibility
export const createEmptyBaloEmbed = () => ({
  title: SHOP_MESSAGES.INVENTORY_EMPTY.TITLE,
  description: SHOP_MESSAGES.INVENTORY_EMPTY.DESCRIPTION(),
  color: SHOP_CONFIG.COLORS.WARNING
});


/**
 * Create generic error embed for loading products
 * @returns {Object} Embed data
 */
export function createProductLoadErrorEmbed() {
  const message = SHOP_MESSAGES.ERRORS.UNKNOWN_ERROR;
  return {
    title: message.TITLE,
    description: message.DESCRIPTION,
    color: SHOP_CONFIG.COLORS.ERROR
  };
}

/**
 * Create generic error embed for loading categories
 * @returns {Object} Embed data
 */
export function createCategoryLoadErrorEmbed() {
  const message = SHOP_MESSAGES.ERRORS.UNKNOWN_ERROR;
  return {
    title: message.TITLE,
    description: message.DESCRIPTION,
    color: SHOP_CONFIG.COLORS.ERROR
  };
}

/**
 * Create generic error embed for loading subcategories
 * @returns {Object} Embed data
 */
export function createSubcategoryLoadErrorEmbed() {
  const message = SHOP_MESSAGES.ERRORS.UNKNOWN_ERROR;
  return {
    title: message.TITLE,
    description: message.DESCRIPTION,
    color: SHOP_CONFIG.COLORS.ERROR
  };
}

/**
 * Create error embed for category not found
 * @returns {Object} Embed data
 */
export function createCategoryNotFoundErrorEmbed() {
  const message = SHOP_MESSAGES.ERRORS.UNKNOWN_ERROR;
  return {
    title: message.TITLE,
    description: message.DESCRIPTION,
    color: SHOP_CONFIG.COLORS.ERROR
  };
}

/**
 * Create buy cancellation embed
 * @returns {Object} Embed data
 */
export function createBuyCancellationEmbed() {
  const message = SHOP_MESSAGES.BUY_CANCELLED;
  return {
    title: message.TITLE,
    description: message.DESCRIPTION,
    color: SHOP_CONFIG.COLORS.WARNING
  };
}



/**
 * Get error embed data by error type
 * @param {string} errorType - Error type key from SHOP_MESSAGES.ERRORS
 * @param {Object} context - Additional context data
 * @returns {Object} Embed data
 */
export function getShopErrorEmbed(errorType, context = {}) {
  const errorConfig = SHOP_MESSAGES.ERRORS[errorType];

  if (!errorConfig) {
    return getShopErrorEmbed('UNKNOWN_ERROR');
  }

  let description = errorConfig.DESCRIPTION;
  if (typeof errorConfig.DESCRIPTION === 'function') {
    description = errorConfig.DESCRIPTION(...Object.values(context));
  }

  return {
    title: errorConfig.TITLE,
    description: description,
    color: SHOP_CONFIG.COLORS.ERROR
  };
}

/**
 * Create inventory categories overview embed
 * @param {Array} categories - Categories with product counts
 * @param {number} currentPage - Current page
 * @param {number} totalPages - Total pages
 * @returns {Object} Embed data
 */
export function createInventoryCategoriesEmbed(categories, currentPage, totalPages) {
  const description = categories.length > 0
    ? `Bạn có sản phẩm trong ${categories.length} danh mục. Chọn danh mục để xem chi tiết:`
    : 'Bạn chưa có sản phẩm nào trong balo!';

  const fields = categories.map(category => ({
    name: category.name,
    value: `${category.productCount} sản phẩm trong ${category.subcategoryCount} tiểu mục`,
    inline: true
  }));

  return {
    title: SHOP_MESSAGES.INVENTORY_MAIN.TITLE(currentPage, totalPages),
    description: description,
    fields: fields,
    color: SHOP_CONFIG.COLORS.INFO
  };
}

/**
 * Create inventory subcategory embed
 * @param {string} categoryName - Category name
 * @param {Array} subcategories - Subcategories with product counts
 * @param {number} currentPage - Current page
 * @param {number} totalPages - Total pages
 * @returns {Object} Embed data
 */
export function createInventorySubcategoryEmbed(categoryName, subcategories, currentPage, totalPages) {
  const description = subcategories.length > 0
    ? `Chọn tiểu mục để xem sản phẩm trong balo:`
    : 'Không có sản phẩm nào trong danh mục này.';

  const fields = subcategories.map(subcategory => ({
    name: subcategory.name,
    value: `${subcategory.productCount} sản phẩm`,
    inline: true
  }));

  return {
    title: SHOP_MESSAGES.INVENTORY_CATEGORY.TITLE(categoryName, currentPage, totalPages),
    description: description,
    fields: fields,
    color: SHOP_CONFIG.COLORS.INFO
  };
}

/**
 * Create inventory product embed
 * @param {string} categoryName - Category name
 * @param {Array} products - Products with versions and quantities
 * @param {number} currentPage - Current page
 * @param {number} totalPages - Total pages
 * @param {string} subcategoryName - Subcategory name for footer
 * @returns {Object} Embed data
 */
// eslint-disable-next-line no-unused-vars
export function createInventoryProductEmbed(categoryName, products, currentPage, totalPages, subcategoryName = '', totalValue = 0, totalIncome = 0, totalProducts = 0, startIndex = 0) {
  const fields = products.map((product, index) => {
    return [
      {
        name: `${startIndex + index + 1}. ${product.name}`,
        value: formatProductFieldValue(product, true),
        inline: false
      }
    ];
  }).flat();

  const embed = {
    title: `Balo của bạn - ${categoryName}`,
    fields: fields,
    color: SHOP_CONFIG.COLORS.INFO
  };

  // Add footer with page info and subcategory name
  const footerText = createEmbedFooter(currentPage, totalPages, subcategoryName);
  if (footerText) {
    embed.footer = { text: footerText };
  }

  return embed;
}
