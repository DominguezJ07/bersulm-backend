import mongoose from 'mongoose';

const appearanceSettingsSchema = new mongoose.Schema(
  {
    singleton: {
      type: String,
      default: 'global',
      unique: true
    },
    manualThemeKey: {
      type: String,
      default: null
    },
    manualUntil: {
      type: Date,
      default: null
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  },
  {
    timestamps: true,
    collection: 'appearance_settings'
  }
);

export const AppearanceSettingsModel = mongoose.model('AppearanceSettings', appearanceSettingsSchema);
