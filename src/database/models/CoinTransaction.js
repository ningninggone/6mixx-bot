import mongoose from 'mongoose';

const coinTransactionSchema = new mongoose.Schema(
  {
    transactionId: {
      type: String,
      required: true,
      index: true,
      unique: true
    },
    guildId: {
      type: String,
      required: true,
      index: true
    },
    fromUserId: {
      type: String,
      index: true
    },
    toUserId: {
      type: String,
      required: true,
      index: true
    },
    amount: {
      type: Number,
      required: true,
      min: 0
    },
    fee: {
      type: Number,
      default: 0,
      min: 0
    },
    type: {
      type: String,
      required: true,
      enum: [
        'transfer',
        'award',
        'admin_add',
        'admin_remove',
        'wordchain',
        'confession_approve',
        'special_channel_bonus'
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
coinTransactionSchema.index({ guildId: 1, toUserId: 1, createdAt: -1 });
coinTransactionSchema.index({ guildId: 1, fromUserId: 1, createdAt: -1 });

export const CoinTransaction = mongoose.model('CoinTransaction', coinTransactionSchema);
