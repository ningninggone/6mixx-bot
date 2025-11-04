import mongoose from 'mongoose';

const webhookSchema = new mongoose.Schema(
  {
    webhookId: {
      type: String,
      required: true,
      index: true,
    },
    webhookUrl: {
      type: String,
      required: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    avatarUrl: {
      type: String,
      required: true,
    },
    guildId: {
      type: String,
      required: true,
      index: true,
    },
    createdBy: {
      type: String,
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

// Compound index để đảm bảo webhookId unique trong mỗi guild
webhookSchema.index({ webhookId: 1, guildId: 1 }, { unique: true });

export const Webhook = mongoose.model('Webhook', webhookSchema);
