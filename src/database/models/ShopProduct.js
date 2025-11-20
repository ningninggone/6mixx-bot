import mongoose from 'mongoose';

const shopProductSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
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
    },
    // Coin sinh mỗi ngày từ sản phẩm này
    dailyIncome: {
      type: Number,
      default: 0,
      min: 0
    }
  },
  { timestamps: true }
);

// Unique constraint
shopProductSchema.index({ name: 1, subcategoryId: 1 }, { unique: true });

// Index cho query products theo subcategory
shopProductSchema.index({ subcategoryId: 1 });

export const ShopProduct = mongoose.model('ShopProduct', shopProductSchema);
