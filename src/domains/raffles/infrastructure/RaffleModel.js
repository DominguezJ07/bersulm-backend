import mongoose from 'mongoose';

const manualParticipantSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    order: { type: Number, default: 0 }
  },
  { _id: true, timestamps: false }
);

const prizeSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    description: { type: String, default: '' },
    images: {
      type: [String],
      default: [],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length <= 3,
        message: 'El premio puede tener entre 0 y 3 imágenes'
      }
    }
  },
  { _id: false }
);

const winnerSchema = new mongoose.Schema(
  {
    participantId: { type: mongoose.Schema.Types.ObjectId, default: null },
    name: { type: String, default: null },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    memberCode: { type: String, default: null }
  },
  { _id: false }
);

const poolSnapshotItemSchema = new mongoose.Schema(
  {
    participantId: { type: mongoose.Schema.Types.ObjectId },
    name: { type: String },
    memberCode: { type: String, default: null }
  },
  { _id: false }
);

const drawSchema = new mongoose.Schema(
  {
    spunAt: { type: Date },
    spunBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    winnerIndex: { type: Number },
    poolSnapshot: { type: [poolSnapshotItemSchema], default: [] }
  },
  { _id: false }
);

const raffleSchema = new mongoose.Schema(
  {
    month: { type: String, required: true, unique: true },
    status: { type: String, enum: ['active', 'completed', 'cancelled'], default: 'active' },
    isTest: { type: Boolean, default: false },
    raffleDate: { type: Date, required: true },
    winnerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    winner: { type: winnerSchema, default: null },
    draw: { type: drawSchema, default: null },
    cancelledAt: { type: Date, default: null },
    cancelReason: { type: String, default: null },
    prize: { type: prizeSchema, required: true },
    participants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    manualParticipants: { type: [manualParticipantSchema], default: [] }
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

raffleSchema.index({ status: 1, isTest: 1, raffleDate: 1 });

export const RaffleModel = mongoose.model('Raffle', raffleSchema);
