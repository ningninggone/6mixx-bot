import mongoose from 'mongoose';

const shopProductSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },
    subcategoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ShopSubcategory',
      required: true
    },
    price: {
      type: Number,
      required: true,
      min: 0
    },
    // Nếu có versions thì random khi mua
    hasVersions: {
      type: Boolean,
      default: false
    }
  },
  { timestamps: true }
);

// Unique constraint
shopProductSchema.index({ name: 1, subcategoryId: 1 }, { unique: true });

// Index cho query products theo subcategory
shopProductSchema.index({ subcategoryId: 1 });

export const ShopProduct = mongoose.model('ShopProduct', shopProductSchema);
