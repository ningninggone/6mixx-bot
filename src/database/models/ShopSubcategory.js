import mongoose from 'mongoose';

const shopSubcategorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ShopCategory',
      required: true
    },
    position: {
      type: Number,
      default: 0,
      min: 0
    }
  },
  { timestamps: true }
);

// Unique constraint
shopSubcategorySchema.index({ name: 1, categoryId: 1 }, { unique: true });

// Index cho query subcategories theo category
shopSubcategorySchema.index({ categoryId: 1 });

// Compound index cho sort theo category + position (tối ưu query getSubcategories)
shopSubcategorySchema.index({ categoryId: 1, position: 1 });

export const ShopSubcategory = mongoose.model('ShopSubcategory', shopSubcategorySchema);
