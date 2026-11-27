import mongoose from 'mongoose';

const leagueStandingSchema = new mongoose.Schema(
  {
    season: { type: String, required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    points: { type: Number, default: 0 },
    lastPointAt: { type: Date, default: Date.now }
  },
  {
    timestamps: true,
    collection: 'league_standings'
  }
);

leagueStandingSchema.index({ season: 1, userId: 1 }, { unique: true });
leagueStandingSchema.index({ season: 1, points: -1, lastPointAt: 1 });

export const LeagueStandingModel = mongoose.model('LeagueStanding', leagueStandingSchema);
