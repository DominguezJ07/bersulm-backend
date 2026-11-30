import mongoose from 'mongoose';

const appointmentSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    serviceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Service', required: true },
    date: { type: String, required: true }, // YYYY-MM-DD
    time: { type: String, required: true }, // HH:mm
    durationMin: { type: Number },
    occupiedSlots: { type: [String], default: undefined },
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'cancelled', 'completed'],
      default: 'pending'
    },
    notes: { type: String, default: '' },
    totalPrice: { type: Number, required: false, default: 0 },
    originalPrice: { type: Number, default: 0 },
    discountPercent: { type: Number, default: 0 },
    discountReason: { type: String, enum: ['birthday'], default: null },
    birthdayDiscountYear: { type: Number, default: null },
    cancelledAt: { type: Date },
    cancelReason: { type: String },
    leaguePointsAwarded: { type: Number, default: null },
    loyaltyVisitAdded: { type: Boolean, default: false }
  },
  {
    timestamps: true
  }
);

appointmentSchema.index(
  { date: 1, time: 1 },
  {
    unique: true,
    partialFilterExpression: { status: { $in: ['pending', 'confirmed', 'completed'] } }
  }
);

appointmentSchema.index(
  { date: 1, occupiedSlots: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: { $in: ['pending', 'confirmed', 'completed'] },
      occupiedSlots: { $type: 'string' }
    }
  }
);

appointmentSchema.index(
  { userId: 1, birthdayDiscountYear: 1 },
  {
    unique: true,
    partialFilterExpression: {
      birthdayDiscountYear: { $type: 'number' },
      status: { $in: ['pending', 'confirmed', 'completed'] }
    }
  }
);

appointmentSchema.index({ userId: 1, date: -1 });

export const AppointmentModel = mongoose.model('Appointment', appointmentSchema);
