import mongoose from 'mongoose';

const coinTransactionSchema = new mongoose.Schema(
  {
    fromUserId: {
      type: String,
      index: true
    },
    toUserId: {
      type: String,
      required: function () {
        // Chỉ require toUserId cho transfer
        return this.type === 'transfer';
      },
      index: true
    },
    amount: {
      type: Number,
      required: true,
      min: 0
    },
    type: {
      type: String,
      required: true,
      enum: [
        'transfer',
        'admin_add',
        'admin_remove',
        'wordchain',
        'confession_approve',
        'shop_purchase',
        'shop_purchase_album',
        'shop_purchase_upgrade',
        'giftcode',
        'baucua',
        'blackjack',
        'coinflip'
      ],
      index: true
    },
    description: {
      type: String,
      default: ''
    },
    // Optional references
    messageId: {
      type: String,
      index: true
    },
    channelId: {
      type: String,
      index: true
    }
  },
  {
    timestamps: true
  }
);

// Index compound để query nhanh
coinTransactionSchema.index({ toUserId: 1, createdAt: -1 });
coinTransactionSchema.index({ fromUserId: 1, createdAt: -1 });

export const CoinTransaction = mongoose.model('CoinTransaction', coinTransactionSchema);
