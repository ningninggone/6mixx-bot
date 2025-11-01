import mongoose from 'mongoose';

const ticketSchema = new mongoose.Schema(
  {
    ticketId: {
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
    type: {
      type: String,
      enum: ['report', 'feedback'],
      required: true,
      index: true,
    },
    channelId: {
      type: String,
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ['open', 'closed'],
      default: 'open',
      index: true,
    },
    note: {
      type: String,
      default: null,
      trim: true,
    },
    closedAt: {
      type: Date,
      default: null,
    },
    closedBy: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Compound indexes để query nhanh
ticketSchema.index({ guildId: 1, ticketId: 1 });
ticketSchema.index({ guildId: 1, type: 1, status: 1 });

export const Ticket = mongoose.model('Ticket', ticketSchema);
