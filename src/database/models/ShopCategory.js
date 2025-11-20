import mongoose from 'mongoose';

const shopCategorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true
    },
    position: {
      type: Number,
      default: 0,
      min: 0
    }
  },
  { timestamps: true }
);

export const ShopCategory = mongoose.model('ShopCategory', shopCategorySchema);
