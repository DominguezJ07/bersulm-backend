import mongoose from 'mongoose';

const prizeSchema = new mongoose.Schema(
  {
    position: {
      type: Number,
      required: true,
      enum: [1, 2, 3]
    },
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 60
    },
    description: {
      type: String,
      trim: true,
      maxlength: 160,
      default: ''
    }
  },
  { _id: false }
);

const winnerSchema = new mongoose.Schema(
  {
    position: { type: Number, required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true },
    memberCode: { type: String, default: null },
    points: { type: Number, required: true }
  },
  { _id: false }
);

const leagueSeasonSchema = new mongoose.Schema(
  {
    season: {
      type: String,
      required: true,
      unique: true,
      index: true
    },
    prizes: {
      type: [prizeSchema],
      default: []
    },
    status: {
      type: String,
      enum: ['open', 'closed'],
      default: 'open',
      index: true
    },
    winners: {
      type: [winnerSchema],
      default: []
    },
    closedAt: {
      type: Date,
      default: null
    },
    closedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    reopenedAt: {
      type: Date,
      default: null
    },
    reopenedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    }
  },
  {
    timestamps: true,
    collection: 'league_seasons'
  }
);

export const LeagueSeasonModel = mongoose.model('LeagueSeason', leagueSeasonSchema);
