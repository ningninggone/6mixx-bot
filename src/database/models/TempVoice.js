import mongoose from 'mongoose';

const tempVoiceSchema = new mongoose.Schema(
  {
    guildId: { type: String, required: true, index: true },
    channelId: { type: String, required: false }, // Index defined below as partial unique
    ownerId: { type: String, required: true, index: true },

    isDeleted: { type: Boolean, default: false, index: true },

    name: { type: String, default: null },
    userLimit: { type: Number, default: null },
    isLocked: { type: Boolean, default: false },

    trustedUserIds: [{ type: String }],
    trustedRoleIds: [{ type: String }]
  },
  { timestamps: true }
);

// Compound unique index for guildId + ownerId
tempVoiceSchema.index({ guildId: 1, ownerId: 1 }, { unique: true });

// Partial unique index: channelId is unique only when isDeleted = false
// This allows multiple deleted channels to have the same channelId (old value)
tempVoiceSchema.index(
  { channelId: 1 },
  {
    unique: true,
    partialFilterExpression: { isDeleted: false }
  }
);

export const TempVoice = mongoose.model('TempVoice', tempVoiceSchema);
