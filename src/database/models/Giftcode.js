import mongoose from 'mongoose';

const giftcodeSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      index: true
    },
    maxUses: {
      type: Number,
      required: true,
      min: 1
    },
    coinAmount: {
      type: Number,
      required: true,
      min: 1
    },
    usedBy: [
      {
        userId: {
          type: String,
          required: true
        },
        usedAt: {
          type: Date,
          default: Date.now
        }
      }
    ],
    createdBy: {
      type: String,
      required: true,
      index: true
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true
    }
  },
  {
    timestamps: true
  }
);

// Compound indexes
giftcodeSchema.index({ code: 1, isActive: 1 });
giftcodeSchema.index({ createdBy: 1, createdAt: -1 });

export const Giftcode = mongoose.model('Giftcode', giftcodeSchema);
