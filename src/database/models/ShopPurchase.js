import mongoose from 'mongoose';

const shopPurchaseSchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      required: true,
      index: true
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 0
    }
  },
  { timestamps: true }
);

// Index cho query nhanh
shopPurchaseSchema.index({ userId: 1, createdAt: -1 });

export const ShopPurchase = mongoose.model('ShopPurchase', shopPurchaseSchema);
