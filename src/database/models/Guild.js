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
    ticketConfig: {
      reportChannelId: { type: String, default: null }, // Kênh gửi ticket Báo Cáo
      reportCategoryId: { type: String, default: null }, // Danh mục chứa các kênh ticket Báo Cáo
      feedbackChannelId: { type: String, default: null }, // Kênh gửi ticket Góp Ý
      feedbackCategoryId: { type: String, default: null }, // Danh mục chứa các kênh ticket Góp Ý
    },
  },
  {
    timestamps: true,
  }
);

export const Guild = mongoose.model('Guild', guildSchema);
