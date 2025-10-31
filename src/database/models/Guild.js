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
  },
  {
    timestamps: true,
  }
);

export const Guild = mongoose.model('Guild', guildSchema);
