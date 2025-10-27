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
      isPlaying: { type: Boolean, default: false },
    },
  },
  {
    timestamps: true,
  }
);

export const Guild = mongoose.model('Guild', guildSchema);
