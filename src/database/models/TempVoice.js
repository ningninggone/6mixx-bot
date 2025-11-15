import mongoose from 'mongoose';

const tempVoiceSchema = new mongoose.Schema(
  {
    guildId: { type: String, required: true, index: true },
    channelId: { type: String, required: false, unique: true, sparse: true, index: true },
    ownerId: { type: String, required: true, index: true },

    name: { type: String, default: null },
    userLimit: { type: Number, default: null },
    isLocked: { type: Boolean, default: false },

    trustedUserIds: [{ type: String }],
    trustedRoleIds: [{ type: String }]
  },
  { timestamps: true }
);

// Add compound unique index for guildId + ownerId
tempVoiceSchema.index({ guildId: 1, ownerId: 1 }, { unique: true });

export const TempVoice = mongoose.model('TempVoice', tempVoiceSchema);
