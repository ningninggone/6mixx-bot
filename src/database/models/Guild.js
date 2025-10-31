import mongoose from 'mongoose';

const guildSchema = new mongoose.Schema(
  {
    guildId: {
      type: String,
      required: true,
      index: true,
      unique: true,
    },
    wordChainConfig: {
      playChannelId: { type: String, default: null },
    },
    werewolfConfig: {
      categoryId: { type: String, default: null }, // Category ID để tạo kênh werewolf
    },
    confessionConfig: {
      guideThreadId: { type: String, default: null }, // Thread ID chứa hướng dẫn
      approvalChannelId: { type: String, default: null }, // Channel ID để admin duyệt
      postThreadChannelId: { type: String, default: null }, // Channel ID nơi confession được đăng (parent channel của thread)
    },
  },
  {
    timestamps: true,
  }
);

export const Guild = mongoose.model('Guild', guildSchema);
