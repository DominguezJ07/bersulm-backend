import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    phone: { type: String, required: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['client', 'admin'], default: 'client' },
    isActive: { type: Boolean, default: true },
    avatar: { type: String, default: null },
    birthday: {
      month: { type: Number, min: 1, max: 12 },
      day: { type: Number, min: 1, max: 31 },
      _id: false
    },
    birthdayLockedAt: { type: Date, select: false },
    memberCode: { type: String, default: null, immutable: true },
    fcmTokens: [{ type: String }]
  },
  {
    timestamps: true
  }
);

userSchema.index({ memberCode: 1 }, { unique: true, partialFilterExpression: { memberCode: { $type: 'string' } } });

userSchema.index({ role: 1, createdAt: -1 });
userSchema.index({ role: 1, name: 1 });

export const UserModel = mongoose.model('User', userSchema);
