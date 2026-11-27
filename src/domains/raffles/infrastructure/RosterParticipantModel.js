import mongoose from 'mongoose';

const rosterParticipantSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 60
    },
    nameKey: {
      type: String,
      required: true
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    memberCode: {
      type: String,
      default: null
    },
    isActive: {
      type: Boolean,
      default: true
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    }
  },
  {
    timestamps: true,
    collection: 'raffle_participants'
  }
);

rosterParticipantSchema.index(
  { userId: 1 },
  { unique: true, partialFilterExpression: { userId: { $type: 'objectId' } } }
);

rosterParticipantSchema.index({ nameKey: 1 }, { unique: true, partialFilterExpression: { userId: { $type: 'null' } } });

rosterParticipantSchema.index({ isActive: 1, nameKey: 1 });

export const RosterParticipantModel =
  mongoose.models.RosterParticipant || mongoose.model('RosterParticipant', rosterParticipantSchema);
