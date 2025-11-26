/**
 * Shop Feature Messages
 * UI messages and embed generation for shop operations
 */

import { MIXXCOIN_EMOJI } from '../../../shared/constants/emojis.js';
import { SHOP_CONFIG } from './config.js';

export const SHOP_MESSAGES = {
  // Shop Display Messages
  SHOP: {
    CATEGORIES_TITLE: `MixxShop`,
    CATEGORIES_DESCRIPTION: 'Cách sử dụng: `.shop <tên danh mục>`\nVí dụ: `.shop merch`',
    CATEGORY_TITLE: (categoryName, page, totalPages) => `${categoryName} ${page}/${totalPages}`,
    PRODUCT_TITLE: (productName) => `${productName}`,
    EMPTY_CATEGORY: 'Danh mục này chưa có sản phẩm nào.',
    SELECT_CATEGORY: 'Chọn danh mục để xem sản phẩm:',
    SELECT_PRODUCT: 'Chọn sản phẩm để xem chi tiết:'
  },

  // Buy Messages
  BUY: {
    SUCCESS_TITLE: 'Mua hàng thành công',
    SUCCESS_DESCRIPTION: (productName, quantity, totalCost, emoji = MIXXCOIN_EMOJI) =>
      `Bạn đã mua thành công ${quantity} cái **${productName}** với giá **${totalCost.toLocaleString()}** ${emoji}.`,

    CONFIRM_TITLE: 'Xác nhận mua hàng',
    CONFIRM_DESCRIPTION: (productName) =>
      `Bạn có đồng ý mua **${productName}** không?`
  },

  // Inventory/Balo Messages
  INVENTORY: {
    TITLE: (page, totalPages) => `Balo của bạn ${page}/${totalPages}`,
    EMPTY_TITLE: 'Balo trống',
    EMPTY_DESCRIPTION: () =>
      `Bạn chưa có sản phẩm nào trong balo!\n\n` +
      `Sử dụng lệnh \`.shop\` để mua sản phẩm.`,
    CATEGORY_TITLE: (categoryName, page, totalPages) => `${categoryName} ${page}/${totalPages}`,
    SELECT_CATEGORY: 'Chọn danh mục để xem sản phẩm trong balo:'
  },

  // Error Messages
  ERRORS: {
    PRODUCT_NOT_FOUND: {
      title: 'Sản phẩm không tồn tại',
      getDescription: (productCode) =>
        `Không tìm thấy sản phẩm với mã **${productCode}**!\n\nSử dụng lệnh \`.shop\` để xem danh sách sản phẩm.`
    },

    INSUFFICIENT_COINS: {
      title: 'Không đủ xu',
      getDescription: (required, current, emoji = MIXXCOIN_EMOJI) =>
        `Bạn cần **${required.toLocaleString()}** ${emoji} để mua sản phẩm này.\n\nSố dư hiện tại: **${current.toLocaleString()}** ${emoji}`
    },

    INVALID_QUANTITY: {
      title: 'Số lượng không hợp lệ',
      description: 'Vui lòng nhập số lượng hợp lệ (tối thiểu 1)!'
    },

    MISSING_PRODUCT_CODE: {
      title: 'Thiếu thông tin',
      description: 'Vui lòng cung cấp mã sản phẩm!\n\n**Cách sử dụng:** `.buy <mã sản phẩm> [số lượng]`\n**Ví dụ:** `.buy MV001` hoặc `.buy MV001 2`'
    },

    // System Errors - Consolidated
    UNKNOWN_ERROR: {
      title: 'Lỗi không xác định',
      description: 'Bạn có thể thử lại hoặc liên hệ với Quản trị viên để được hỗ trợ.'
    }
  },


  // Additional error messages for handlers
  // System Errors - All consolidated into UNKNOWN_ERROR in ERRORS object

  BUY_CANCELLED: {
    title: 'Đã hủy lệnh mua',
    description: 'Lệnh mua sản phẩm này đã bị hủy bởi bạn.'
  }
};

/**
 * Create shop category embed
 * @param {Array} categories - Category list
 * @param {number} currentPage - Current page
 * @param {number} totalPages - Total pages
 * @returns {Object} Embed data
 */
export function createShopCategoryEmbed(categories, currentPage, totalPages) {
  return {
    title: SHOP_MESSAGES.SHOP.CATEGORIES_TITLE(currentPage, totalPages),
    description: SHOP_MESSAGES.SHOP.SELECT_CATEGORY,
    fields: categories.map(category => ({
      name: category.name,
      value: `ID: ${category._id}`,
      inline: true
    })),
    color: SHOP_CONFIG.COLORS.SUCCESS
  };
}

/**
 * Create shop categories overview embed
 * @param {Array} categories - Categories array
 * @returns {Object} Embed data
 */
export function createShopCategoriesEmbed(categories) {
  const fields = categories.map(category => ({
    name: category.name,
    value: category.name,
    inline: true
  }));

  return {
    title: SHOP_MESSAGES.SHOP.CATEGORIES_TITLE,
    description: SHOP_MESSAGES.SHOP.CATEGORIES_DESCRIPTION,
    fields: fields,
    color: SHOP_CONFIG.COLORS.PRIMARY,
    timestamp: new Date()
  };
}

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
    description: subcategories.length > 0 ? SHOP_MESSAGES.SHOP.SELECT_PRODUCT : SHOP_MESSAGES.SHOP.EMPTY_CATEGORY,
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

    let value = `- Mã sản phẩm: **${product.code || 'N/A'}**\n`;
    value += `- Giá sản phẩm: **${product.price?.toLocaleString() || 'N/A'}** ${MIXXCOIN_EMOJI}\n`;

    // Add daily income if available (placeholder for now)
    value += `- Thu nhập hàng ngày: **${(product.dailyIncome || 0).toLocaleString()}** ${MIXXCOIN_EMOJI}`;

    // Add versions if available
    if (product.hasVersions && product.versions && product.versions.length > 0) {
      value += '\n- Các phiên bản (nhận ngẫu nhiên):';
      product.versions.forEach(version => {
        value += `\n★ *${version}*`;
      });
    }

    return {
      name: `${productNumber}. ${product.name}`,
      value: value,
      inline: false
    };
  });

    return {
      title: `Cửa hàng MixxShop - ${categoryName}`,
      fields: fields,
      footer: {
        text: `Trang ${currentPage}/${totalPages}`
      },
      color: SHOP_CONFIG.COLORS.PRIMARY,
      timestamp: new Date()
    };
}

/**
 * Create shop product embed
 * @param {Object} product - Product data
 * @param {Array} versions - Product versions
 * @returns {Object} Embed data
 */
export function createShopProductEmbed(product, versions = []) {
    const fields = [
      {
        name: 'Giá',
        value: `**${product.price?.toLocaleString() || 'N/A'}** ${MIXXCOIN_EMOJI}`,
        inline: true
      }
    ];

    if (versions.length > 0) {
      fields.push({
        name: 'Phiên bản',
        value: versions.map(v => v.name).join(', '),
        inline: false
      });
    }

  return {
    title: SHOP_MESSAGES.SHOP.PRODUCT_TITLE(product.name),
    description: product.description || 'Không có mô tả.',
    fields,
    color: SHOP_CONFIG.COLORS.SUCCESS,
    image: product.imageUrl ? { url: product.imageUrl } : undefined
  };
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
    title: SHOP_MESSAGES.BUY.CONFIRM_TITLE,
    description: SHOP_MESSAGES.BUY.CONFIRM_DESCRIPTION(product.name),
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

  let description = SHOP_MESSAGES.BUY.SUCCESS_DESCRIPTION(product.name, quantity, totalCost, emoji);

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
    title: SHOP_MESSAGES.BUY.SUCCESS_TITLE,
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
    title: SHOP_MESSAGES.INVENTORY.TITLE(currentPage, totalPages),
    description: items.length > 0 ? 'Danh sách sản phẩm trong balo:' : 'Balo trống',
    fields: items.map(item => ({
      name: `${item.productName} x${item.quantity}`,
      value: `Mua lúc: ${new Date(item.purchaseDate).toLocaleString('vi-VN')}`,
      inline: false
    })),
    color: SHOP_CONFIG.COLORS.INFO
  };
}

/**
 * Create empty inventory embed
 * @returns {Object} Embed data
 */
export function createEmptyInventoryEmbed() {
  return {
    title: SHOP_MESSAGES.INVENTORY.EMPTY_TITLE,
    description: SHOP_MESSAGES.INVENTORY.EMPTY_DESCRIPTION(),
    color: SHOP_CONFIG.COLORS.WARNING
  };
}

// Alias for backward compatibility
export const createEmptyBaloEmbed = createEmptyInventoryEmbed;

/**
 * Create error embed
 * @param {string} title - Error title
 * @param {string} description - Error description
 * @returns {Object} Embed data
 */
export function createErrorEmbed(title, description) {
  return {
    title: title || SHOP_MESSAGES.ERRORS.UNKNOWN_ERROR.title,
    description: description || 'Có lỗi xảy ra.',
    color: SHOP_CONFIG.COLORS.ERROR
  };
}

/**
 * Create generic error embed for loading products
 * @returns {Object} Embed data
 */
export function createProductLoadErrorEmbed() {
  const message = SHOP_MESSAGES.ERRORS.UNKNOWN_ERROR;
  return {
    title: message.title,
    description: message.description,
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
    title: message.title,
    description: message.description,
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
    title: message.title,
    description: message.description,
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
    title: message.title,
    description: message.description,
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
    title: message.title,
    description: message.description,
    color: SHOP_CONFIG.COLORS.WARNING
  };
}

/**
 * Create balo coming soon embed
 * @returns {Object} Embed data
 */
export function createBaloComingSoonEmbed() {
  return {
    title: 'Balo',
    description: 'Inventory navigation feature coming soon!',
    color: SHOP_CONFIG.COLORS.INFO
  };
}

/**
 * Create balo category selection embed
 * @param {string} selectedCategory - Selected category name
 * @returns {Object} Embed data
 */
export function createBaloCategoryEmbed(selectedCategory) {
  return {
    title: 'Balo',
    description: `Selected category: ${selectedCategory}`,
    color: SHOP_CONFIG.COLORS.INFO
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

  let description = errorConfig.description;
  if (typeof errorConfig.getDescription === 'function') {
    description = errorConfig.getDescription(...Object.values(context));
  }

  return {
    title: errorConfig.title,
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
    title: SHOP_MESSAGES.INVENTORY.TITLE(currentPage, totalPages),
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
    title: SHOP_MESSAGES.INVENTORY.CATEGORY_TITLE(categoryName, currentPage, totalPages),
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
export function createInventoryProductEmbed(categoryName, products, currentPage, totalPages, subcategoryName = '') {
  // Calculate totals
  let totalValue = 0;
  let totalIncome = 0;
  let totalProducts = 0;

  products.forEach(product => {
    totalValue += product.totalQuantity * (product.price || 0);
    totalIncome += product.totalQuantity * (product.dailyIncome || 0);
    totalProducts += product.totalQuantity;
  });

  // Create description with totals
  const description = `- Tổng sản phẩm: **${totalProducts}**\n- Tổng giá trị: **${totalValue.toLocaleString()}** ${MIXXCOIN_EMOJI}\n- Tổng thu nhập hàng ngày: **${totalIncome.toLocaleString()}** ${MIXXCOIN_EMOJI}`;

  const fields = products.map((product, index) => {
    return [
      {
        name: `${index + 1}. ${product.name}`,
        value: `- Mã sản phẩm: **${product.code}**\n- Số lượng: **${product.totalQuantity}**\n- Tổng giá trị: **${(product.totalQuantity * (product.price || 0)).toLocaleString()}** ${MIXXCOIN_EMOJI}\n- Tổng thu nhập hàng ngày: **${(product.totalQuantity * product.dailyIncome).toLocaleString()}** ${MIXXCOIN_EMOJI}${
          product.hasVersions && product.versions && product.versions.length > 0
            ? `\n- Các phiên bản:\n${product.versions.map(v => `★ *${v.versionName || 'Không xác định'} (x${v.quantity || 0})*`).join('\n')}`
            : ''
        }`,
        inline: false
      }
    ];
  }).flat();

  const embed = {
    title: `Balo của bạn - ${categoryName}`,
    description: description,
    fields: fields,
    color: SHOP_CONFIG.COLORS.INFO
  };

  // Add footer with page info, subcategory name and time
  let footerText = '';
  if (totalPages > 1 || currentPage > 1) {
    footerText = `Trang ${currentPage}/${totalPages}`;
  }

  if (subcategoryName) {
    footerText = footerText ? `${footerText} • ${subcategoryName}` : subcategoryName;
  }

  if (footerText) {
    embed.footer = { text: footerText };
  }

  return embed;
}
