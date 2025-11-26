import mongoose from 'mongoose';

const shopOrderSchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      required: true,
      index: true
    },
    // Denormalized for fast queries (avoid joins)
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
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ShopProduct',
      required: true
    },
    // Versions with quantities
    versions: [
      {
        versionId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'ShopProductVersion'
        },
        quantity: {
          type: Number,
          default: 1,
          min: 1
        }
      }
    ],
    totalQuantity: {
      type: Number,
      required: true,
      min: 1
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 0
    }
  },
  { timestamps: true }
);

// Indexes for fast queries
shopOrderSchema.index({ userId: 1, createdAt: -1 }); // User orders history
shopOrderSchema.index({ categoryId: 1, userId: 1 }); // Category inventory
shopOrderSchema.index({ subcategoryId: 1, userId: 1 }); // Subcategory inventory
shopOrderSchema.index({ productId: 1, userId: 1 }); // Product inventory
shopOrderSchema.index({ 'versions.versionId': 1 }); // Version queries

export const ShopOrder = mongoose.model('ShopOrder', shopOrderSchema);
