import mongoose from 'mongoose';

const shopProductVersionSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ShopProduct',
      required: true
    },
    versionName: {
      type: String,
      required: true,
      trim: true
    }
  },
  { timestamps: true }
);

// Unique constraint
shopProductVersionSchema.index({ productId: 1, versionName: 1 }, { unique: true });

// Index cho query versions của 1 product
shopProductVersionSchema.index({ productId: 1 });

export const ShopProductVersion = mongoose.model('ShopProductVersion', shopProductVersionSchema);
