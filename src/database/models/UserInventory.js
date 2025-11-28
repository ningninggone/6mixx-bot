import mongoose from 'mongoose';

/**
 * User Inventory Model
 * Tracks current inventory for each user (separate from purchase history)
 * Used for accurate inventory tracking when selling back items
 *
 * Design: One record per user-product, with versions as array
 */
const userInventorySchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      required: true
    },
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ShopProduct',
      required: true
    },
    // Denormalized category/subcategory for fast balo queries
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ShopCategory',
      required: true
    },
    subcategoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ShopSubcategory',
      required: true
    },
    // Versions with their quantities
    versions: [
      {
        versionId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'ShopProductVersion'
        },
        quantity: {
          type: Number,
          required: true,
          min: 0,
          default: 0
        }
      }
    ],
    // Cached total quantity for fast queries
    totalQuantity: {
      type: Number,
      required: true,
      min: 0,
      default: 0
    }
  },
  { timestamps: true }
);

// Compound indexes for fast queries
userInventorySchema.index({ userId: 1 }); // Get user's full inventory
userInventorySchema.index({ userId: 1, productId: 1 }, { unique: true }); // One record per user-product
userInventorySchema.index({ userId: 1, categoryId: 1 }); // Group by category for balo
userInventorySchema.index({ userId: 1, subcategoryId: 1 }); // Group by subcategory for balo
userInventorySchema.index({ userId: 1, categoryId: 1, subcategoryId: 1 }); // Nested grouping
userInventorySchema.index({ totalQuantity: 1 }); // Cleanup empty inventories
userInventorySchema.index({ userId: 1, totalQuantity: -1 }); // Sort inventory by quantity

export const UserInventory = mongoose.model('UserInventory', userInventorySchema);
