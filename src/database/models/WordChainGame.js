import mongoose from 'mongoose';

const wordChainGameSchema = new mongoose.Schema(
  {
    channelId: {
      type: String,
      required: true,
      index: true,
    },
    startedBy: {
      userId: { type: String, required: true },
      username: { type: String, required: true },
    },
    startWord: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    currentWord: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    lastPlayer: {
      userId: { type: String, required: true },
      username: { type: String, required: true },
    },
    usedWords: [
      {
        type: String,
        lowercase: true,
        trim: true,
      },
    ],
    players: [
      {
        userId: { type: String, required: true },
        username: { type: String, required: true },
        wordsCount: { type: Number, default: 0 },
      },
    ],
    winner: {
      userId: { type: String, default: null },
      username: { type: String, default: null },
      finalWord: { type: String, default: null },
    },
    startedAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
    endedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);
