import mongoose from 'mongoose';

const confessionSchema = new mongoose.Schema(
  {
    confessionId: {
      type: Number,
      required: true,
      index: true,
    },
    guildId: {
      type: String,
      required: true,
      index: true,
    },
    authorId: {
      type: String,
      required: true,
      index: true,
    },
    authorName: {
      type: String,
      required: true,
    },
    isAnonymous: {
      type: Boolean,
      required: true,
      default: false,
    },
    content: {
      type: String,
      required: true,
      maxlength: 4000,
      trim: true,
    },
    summary: {
      type: String,
      default: null,
      trim: true,
    },
    title: {
      type: String,
      default: null,
      trim: true,
      maxlength: 200,
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected', 'deleted'],
      default: 'pending',
      index: true,
    },
    threadId: {
      type: String,
      default: null,
      index: true,
    },
    threadMessageId: {
      type: String,
      default: null,
    },
    approvalChannelId: {
      type: String,
      required: true,
    },
    approvalMessageId: {
      type: String,
      default: null,
    },
    approvedBy: {
      type: String,
      default: null,
    },
    approvedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Compound index để query nhanh theo guild và status
confessionSchema.index({ guildId: 1, status: 1 });
confessionSchema.index({ guildId: 1, confessionId: 1 });

export const Confession = mongoose.model('Confession', confessionSchema);
