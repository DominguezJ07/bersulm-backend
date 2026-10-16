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
    fcmTokens: [{ type: String }]
  },
  {
    timestamps: true
  }
);

export const UserModel = mongoose.model('User', userSchema);
