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
    lastCoinAwardAt: {
      type: Date,
      default: null
    },
    // Tổng daily income từ tất cả sản phẩm sở hữu - DEPRECATED: calculated real-time from UserInventory
    // dailyIncome: {
    //   type: Number,
    //   default: 0,
    //   min: 0
    // },
    // Thời gian claim daily cuối cùng (theo giờ Việt Nam)
    lastDailyClaimAt: {
      type: Date,
      default: null
    },
    vipLevel: {
      type: Number,
      default: 0, // Default VIP level 0 when user is created
      min: 0,
      max: 30
    },
    // Số tiền đã chuyển trong ngày (theo giờ Việt Nam)
    dailyTransferAmount: {
      type: Number,
      default: 0,
      min: 0
    },
    // Ngày cuối cùng chuyển tiền (theo giờ Việt Nam)
    lastTransferDate: {
      type: String, // YYYY-MM-DD format
      default: null
    }
  },
  {
    timestamps: true
  }
);

export const User = mongoose.model('User', userSchema);
