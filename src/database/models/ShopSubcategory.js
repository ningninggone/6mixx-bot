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
    }
  },
  { timestamps: true }
);

// Unique constraint
shopSubcategorySchema.index({ name: 1, categoryId: 1 }, { unique: true });

export const ShopSubcategory = mongoose.model('ShopSubcategory', shopSubcategorySchema);
