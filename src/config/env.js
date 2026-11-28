import dotenv from 'dotenv';

dotenv.config({ quiet: true });

const NODE_ENV = process.env.NODE_ENV || 'development';
const PORT = parseInt(process.env.PORT || '3000', 10);
const APP_TIMEZONE = process.env.APP_TIMEZONE || 'America/Bogota';
const configuredBookingLimit = Number(process.env.MAX_ACTIVE_APPOINTMENTS);
const MAX_ACTIVE_APPOINTMENTS =
  Number.isInteger(configuredBookingLimit) && configuredBookingLimit >= 1 && configuredBookingLimit <= 10
    ? configuredBookingLimit
    : 2;
const configuredCancelMinutes = Number(process.env.CANCEL_MIN_MINUTES || NaN);
const CANCEL_MIN_MINUTES =
  Number.isSafeInteger(configuredCancelMinutes) && configuredCancelMinutes >= 0 ? configuredCancelMinutes : 120;

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/bersulm';
const JWT_SECRET = process.env.JWT_SECRET;
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET;
const ALLOWED_ORIGINS = process.env.ALLOWED_ORIGINS || 'http://localhost:5173,http://localhost:3000';
const LOG_LEVEL = process.env.LOG_LEVEL || (NODE_ENV === 'production' ? 'info' : 'debug');
const TRUST_PROXY =
  process.env.TRUST_PROXY !== undefined && !isNaN(parseInt(process.env.TRUST_PROXY, 10))
    ? parseInt(process.env.TRUST_PROXY, 10)
    : NODE_ENV === 'production'
      ? 2
      : 0;
const CLOUDINARY_CLOUD_NAME = process.env.CLOUDINARY_CLOUD_NAME;
const CLOUDINARY_API_KEY = process.env.CLOUDINARY_API_KEY;
const CLOUDINARY_API_SECRET = process.env.CLOUDINARY_API_SECRET;
let IMAGE_STORAGE = (process.env.IMAGE_STORAGE || 'inline').toLowerCase();
if (IMAGE_STORAGE !== 'inline' && IMAGE_STORAGE !== 'cloudinary') {
  console.warn(`IMAGE_STORAGE value '${IMAGE_STORAGE}' is not supported. Using 'inline'.`);
  IMAGE_STORAGE = 'inline';
}
const FIREBASE_PROJECT_ID = process.env.FIREBASE_PROJECT_ID;
const FIREBASE_CLIENT_EMAIL = process.env.FIREBASE_CLIENT_EMAIL;
const FIREBASE_PRIVATE_KEY = process.env.FIREBASE_PRIVATE_KEY;

if (NODE_ENV === 'production') {
  const required = ['MONGODB_URI', 'JWT_SECRET', 'JWT_REFRESH_SECRET'];
  for (const key of required) {
    if (!process.env[key]) {
      throw new Error(`Missing required env var ${key}`);
    }
  }
} else if (NODE_ENV !== 'test') {
  if (!process.env.MONGODB_URI) {
    console.warn('MONGODB_URI not set, using default mongodb://localhost:27017/bersulm');
  }
  if (!JWT_SECRET) {
    console.warn('JWT_SECRET not set — using insecure default for development');
  }
  if (!JWT_REFRESH_SECRET) {
    console.warn('JWT_REFRESH_SECRET not set — using insecure default for development');
  }
}

export default {
  PORT,
  APP_TIMEZONE,
  MAX_ACTIVE_APPOINTMENTS,
  CANCEL_MIN_MINUTES,
  MONGODB_URI,
  JWT_SECRET: JWT_SECRET || 'dev_jwt_secret',
  JWT_REFRESH_SECRET: JWT_REFRESH_SECRET || 'dev_refresh_secret',
  ALLOWED_ORIGINS,
  LOG_LEVEL,
  CLOUDINARY_CLOUD_NAME,
  CLOUDINARY_API_KEY,
  CLOUDINARY_API_SECRET,
  IMAGE_STORAGE,
  FIREBASE_PROJECT_ID,
  FIREBASE_CLIENT_EMAIL,
  FIREBASE_PRIVATE_KEY,
  NODE_ENV,
  TRUST_PROXY,
  TEST_MODE: process.env.TEST_MODE || 'false'
};
