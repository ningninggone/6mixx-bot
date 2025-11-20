import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      required: true,
      index: true,
      unique: true
    },
    coins: {
      type: Number,
      default: 0,
      min: 0
    },
    coinMultiplier: {
      type: Number,
      default: 1.0,
      min: 1.0
    },
    lastCoinAwardAt: {
      type: Date,
      default: null
    },
    ownedAlbums: {
      type: [
        {
          albumId: {
            type: String,
            required: true
          },
          purchasedAt: {
            type: Date,
            default: Date.now
          }
        }
      ],
      default: []
    },
    // Tổng daily income từ tất cả sản phẩm sở hữu
    dailyIncome: {
      type: Number,
      default: 0,
      min: 0
    },
    // Thời gian claim daily cuối cùng (theo giờ Việt Nam)
    lastDailyClaimAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);

export const User = mongoose.model('User', userSchema);
