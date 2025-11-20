import mongoose from 'mongoose';

const shopCategorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true
    }
  },
  { timestamps: true }
);

export const ShopCategory = mongoose.model('ShopCategory', shopCategorySchema);
