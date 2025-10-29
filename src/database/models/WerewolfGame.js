import mongoose from 'mongoose';

/**
 * Schema cho người chơi trong game Ma Sói
 */
const playerSchema = new mongoose.Schema({
  userId: { type: String, required: true },
  username: { type: String, required: true }, // user.username (lowercase)
  displayName: { type: String, required: true }, // Display name trong server
  role: { type: String, default: null }, // Role ID
  isAlive: { type: Boolean, default: true },
  isMuted: { type: Boolean, default: false }, // Bị sói gây mê
  isMayor: { type: Boolean, default: false },
  voteCount: { type: Number, default: 0 }, // Mayor có 2 votes
});

/**
 * Schema cho game state Ma Sói
 */
const werewolfGameSchema = new mongoose.Schema(
  {
    guildId: {
      type: String,
      required: true,
      index: true,
    },
    channelId: {
      type: String,
      required: true,
      index: true,
    },
    categoryId: {
      type: String,
      default: null, // Category chứa các kênh được tạo
    },
    hostId: {
      type: String,
      required: true, // User ID của chủ phòng
    },
    status: {
      type: String,
      enum: ['waiting', 'starting', 'night', 'day', 'voting', 'ended'],
      default: 'waiting',
    },
    phase: {
      type: String,
      default: 'lobby', // lobby, night-1, day-1, night-2, day-2, ...
    },
    dayNumber: {
      type: Number,
      default: 0,
    },
    players: [playerSchema],
    settings: {
      discussionTime: { type: Number, default: 100 }, // seconds - thảo luận ban ngày
      votingTime: { type: Number, default: 30 }, // seconds - vote treo cổ
      nightActionTime: { type: Number, default: 20 }, // seconds - vote các role ban đêm
      wolvesDiscussionTime: { type: Number, default: 60 }, // seconds - sói thảo luận
    },
    // Channels được tạo cho game này
    createdChannels: {
      discussionText: { type: String, default: null },
      discussionVoice: { type: String, default: null },
      graveyard: { type: String, default: null },
      wolfDen: { type: String, default: null },
      seer: { type: String, default: null },
      guard: { type: String, default: null },
      witch: { type: String, default: null },
      hunter: { type: String, default: null },
      sleepWolf: { type: String, default: null },
      curseWolf: { type: String, default: null },
    },
    // Game state tracking
    currentNightActions: {
      guardProtected: { type: String, default: null }, // userId
      guardLastProtected: { type: String, default: null }, // Không được bảo vệ 2 đêm liên tiếp
      guardVoted: { type: Boolean, default: false }, // Guard đã vote
      seerChecked: { type: String, default: null }, // userId
      seerVoted: { type: Boolean, default: false }, // Seer đã vote
      sleepWolfMuted: { type: String, default: null }, // userId
      sleepWolfLastMuted: { type: String, default: null }, // Không được mê 2 đêm liên tiếp
      sleepWolfVoted: { type: Boolean, default: false }, // Sleep Wolf đã vote
      wolvesTarget: { type: String, default: null }, // userId bị sói cắn
      wolvesVotes: { type: Map, of: String, default: {} }, // userId -> targetUserId
      curseWolfUsed: { type: Boolean, default: false }, // Đã dùng lượt nguyền
      curseWolfTarget: { type: String, default: null }, // userId bị nguyền
      curseWolfVoted: { type: Boolean, default: false }, // Curse Wolf đã vote
      witchSaveTarget: { type: String, default: null }, // userId được cứu đêm nay
      witchPoisonTarget: { type: String, default: null }, // userId bị độc đêm nay
      witchSaveVoted: { type: Boolean, default: false }, // Witch save đã vote
      witchPoisonVoted: { type: Boolean, default: false }, // Witch poison đã vote
      hunterShot: { type: String, default: null }, // userId bị thợ săn bắn
      hunterVoted: { type: Boolean, default: false }, // Hunter đã vote
    },
    // Witch abilities - persist cho cả game (không reset mỗi đêm)
    witchSaveUsed: { type: Boolean, default: false }, // Đã dùng bình cứu (cả game)
    witchPoisonUsed: { type: Boolean, default: false }, // Đã dùng bình độc (cả game)
    // Lưu voting cho ngày
    currentDayVotes: {
      type: Map,
      of: String, // userId -> targetUserId
      default: {},
    },
    dayAllVoted: { type: Boolean, default: false }, // Tất cả đã vote treo cổ
    // Lưu voting cho mayor
    mayorVotes: {
      type: Map,
      of: String, // userId -> targetUserId
      default: {},
    },
    mayorAllVoted: { type: Boolean, default: false }, // Tất cả đã vote thị trưởng
    mayorDecisionMade: { type: Boolean, default: false }, // Thị trưởng đã quyết định
    lobbyMessageId: {
      type: String,
      default: null, // Message ID của embed phòng chờ
    },
    startedAt: {
      type: Date,
      default: null,
    },
    endedAt: {
      type: Date,
      default: null,
    },
    winner: {
      type: String,
      enum: ['villagers', 'werewolves', null],
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Index cho performance
werewolfGameSchema.index({ guildId: 1, status: 1 });
werewolfGameSchema.index({ channelId: 1, status: 1 });

export const WerewolfGame = mongoose.model('WerewolfGame', werewolfGameSchema);
