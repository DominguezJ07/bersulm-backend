import mongoose from 'mongoose';

const leagueEntrySchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    season: { type: String, required: true, index: true },
    points: { type: Number, required: true },
    source: { type: String, enum: ['appointment', 'manual', 'product'], required: true },
    appointmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Appointment', default: null },
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'LeagueProduct', default: null, index: true },
    label: { type: String, default: null },
    reason: { type: String, default: null },
    adminId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    revertedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'LeagueEntry', default: null },
    revertedAt: { type: Date, default: null }
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    collection: 'league_entries'
  }
);

// R3: Nunca otorgar dos veces la misma cita: índice único parcial en { source: 1, appointmentId: 1 } con source: 'appointment'
leagueEntrySchema.index(
  { source: 1, appointmentId: 1 },
  { unique: true, partialFilterExpression: { source: 'appointment' } }
);

leagueEntrySchema.index({ season: 1, userId: 1, createdAt: -1 });

export const LeagueEntryModel = mongoose.model('LeagueEntry', leagueEntrySchema);
