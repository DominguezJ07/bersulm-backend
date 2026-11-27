import mongoose from 'mongoose';

const loyaltyCardSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    visits: { type: Number, default: 0 },
    totalVisits: { type: Number, default: 0 },
    status: { type: String, enum: ['active', 'reward_pending', 'reward_claimed'], default: 'active' },
    currentCycle: { type: Number, default: 1 },
    rewardId: { type: mongoose.Schema.Types.ObjectId, ref: 'Reward' },
    rewardWon: { type: String },
    claimedAt: { type: Date },
    claimedRewards: [
      {
        rewardId: { type: mongoose.Schema.Types.ObjectId, ref: 'Reward' },
        rewardName: { type: String },
        claimedAt: { type: Date },
        usedAt: { type: Date, default: null }
      }
    ],
    minigameCards: [
      {
        position: { type: Number, required: true },
        rewardId: { type: mongoose.Schema.Types.ObjectId, ref: 'Reward', default: null },
        rewardName: { type: String, default: null },
        isWinner: { type: Boolean, default: false },
        revealed: { type: Boolean, default: false }
      }
    ],
    version: { type: Number, default: 0 }
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    collection: 'loyalty_cards'
  }
);

export const LoyaltyCardModel = mongoose.model('LoyaltyCard', loyaltyCardSchema);
