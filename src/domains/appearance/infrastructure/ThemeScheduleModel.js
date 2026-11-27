import mongoose from 'mongoose';

const themeScheduleSchema = new mongoose.Schema(
  {
    themeKey: {
      type: String,
      required: true
    },
    label: {
      type: String,
      default: ''
    },
    startsAt: {
      type: Date,
      required: true
    },
    endsAt: {
      type: Date,
      required: true
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  },
  {
    timestamps: true,
    collection: 'theme_schedules'
  }
);

themeScheduleSchema.index({ startsAt: 1, endsAt: 1 });

export const ThemeScheduleModel = mongoose.model('ThemeSchedule', themeScheduleSchema);
