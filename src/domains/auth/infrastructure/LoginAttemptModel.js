import mongoose from 'mongoose';

export const LOGIN_ATTEMPT_TTL_SECONDS = 60 * 60;

const loginAttemptSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true },
    count: { type: Number, required: true },
    lockedUntil: { type: Date, default: null },
    updatedAt: { type: Date, required: true }
  },
  { collection: 'login_attempts' }
);

loginAttemptSchema.index({ updatedAt: 1 }, { expireAfterSeconds: LOGIN_ATTEMPT_TTL_SECONDS });

export const LoginAttemptModel = mongoose.model('LoginAttempt', loginAttemptSchema);
