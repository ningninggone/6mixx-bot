/**
 * Database Models Index
 * Central export for all database models
 */

// Shop Models
export { ShopCategory } from './ShopCategory.js';
export { ShopSubcategory } from './ShopSubcategory.js';
export { ShopProduct } from './ShopProduct.js';
export { ShopProductVersion } from './ShopProductVersion.js';
// export { ShopOrder } from './ShopOrder.js'; // Deprecated - using UserInventory now
export { UserInventory } from './UserInventory.js';

// Coin System Models
export { CoinTransaction } from './CoinTransaction.js';
export { User } from './User.js';
export { Guild } from './Guild.js';
export { Giftcode } from './Giftcode.js';

// Other Models
export { Confession } from './Confession.js';
export { Ticket } from './Ticket.js';
export { TempVoice } from './TempVoice.js';
export { Webhook } from './Webhook.js';
export { WerewolfGame } from './WerewolfGame.js';
export { WordChainGame } from './WordChainGame.js';
