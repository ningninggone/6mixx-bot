import mongoose from 'mongoose';

const shopPurchaseItemSchema = new mongoose.Schema(
  {
    purchaseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ShopPurchase',
      required: true
    },
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ShopProduct',
      required: true
    },
    // Version cụ thể nhận được (null nếu không có version)
    productVersionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ShopProductVersion',
      default: null
    },
    quantity: {
      type: Number,
      default: 1,
      min: 1
    }
  },
  { timestamps: true }
);

// Indexes
shopPurchaseItemSchema.index({ purchaseId: 1 });
shopPurchaseItemSchema.index({ productId: 1, createdAt: -1 }); // Query lịch sử mua sản phẩm
shopPurchaseItemSchema.index({ productVersionId: 1, createdAt: -1 }); // Query lịch sử mua version

export const ShopPurchaseItem = mongoose.model('ShopPurchaseItem', shopPurchaseItemSchema);
