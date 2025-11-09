import mongoose from 'mongoose';

const guildSchema = new mongoose.Schema(
  {
    guildId: {
      type: String,
      required: true,
      index: true,
      unique: true
    },
    wordChainConfig: {
      playChannelId: { type: String, default: null }
    },
    werewolfConfig: {
      categoryId: { type: String, default: null } // Category ID để tạo kênh werewolf
    },
    confessionConfig: {
      guideThreadId: { type: String, default: null }, // Thread ID chứa hướng dẫn
      approvalChannelId: { type: String, default: null }, // Channel ID để admin duyệt
      postThreadChannelId: { type: String, default: null } // Channel ID nơi confession được đăng (parent channel của thread)
    },
    ticketConfig: {
      reportChannelId: { type: String, default: null }, // Kênh gửi ticket Báo Cáo
      reportCategoryId: { type: String, default: null }, // Danh mục chứa các kênh ticket Báo Cáo
      feedbackChannelId: { type: String, default: null }, // Kênh gửi ticket Góp Ý
      feedbackCategoryId: { type: String, default: null } // Danh mục chứa các kênh ticket Góp Ý
    },
    statConfig: {
      categoryId: { type: String, default: null }, // Category ID chứa các stat channels
      memberStatChannelId: { type: String, default: null }, // Voice channel ID cho member stat
      roleStats: [
        {
          roleId: { type: String, required: true }, // Role ID đang được theo dõi
          channelId: { type: String, required: true } // Voice channel ID cho role stat
        }
      ] // Array các role stats (có thể có nhiều role)
    },
    onlyMediaConfig: {
      channelIds: [{ type: String }] // Array channel IDs chỉ được nhắn text kèm media
    },
    pinConfig: {
      channels: [
        {
          channelId: { type: String, required: true },
          content: { type: String, required: true },
          isActive: { type: Boolean, default: true },
          lastMessageId: { type: String, default: null },
          lastUpdatedAt: { type: Date, default: null }
        }
      ]
    },
    logConfig: {
      message: {
        channelId: { type: String, default: null },
        sourceChannelIds: [{ type: String }]
      },
      moderation: {
        channelId: { type: String, default: null },
        sourceChannelIds: [{ type: String }]
      }
    },
    greetConfig: {
      helloChannelId: { type: String, default: null },
      goodbyeChannelId: { type: String, default: null },
      helloMessage: { type: String, default: null },
      goodbyeMessage: { type: String, default: null }
    },
    tempVoiceConfig: {
      lobbyChannelId: { type: String, default: null },
      categoryId: { type: String, default: null }
    },
    coinConfig: {
      excludedChannelIds: [{ type: String }], // Array channel IDs không tính coin
      excludedRoleIds: [{ type: String }], // Array role IDs không nhận coin
      specialChannelIds: [{ type: String }] // Array channel IDs nhận bonus 1000 coin
    }
  },
  {
    timestamps: true
  }
);

export const Guild = mongoose.model('Guild', guildSchema);
