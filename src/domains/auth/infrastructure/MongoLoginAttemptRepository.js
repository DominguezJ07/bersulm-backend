import { ILoginAttemptRepository } from '../domain/ILoginAttemptRepository.js';
import { LoginAttemptModel, LOGIN_ATTEMPT_TTL_SECONDS } from './LoginAttemptModel.js';

const MAX_FAILURES = 5;
const LOCKOUT_MS = 15 * 60 * 1000;

export class MongoLoginAttemptRepository extends ILoginAttemptRepository {
  async getStatus(key) {
    return LoginAttemptModel.findOne({ key }).select('count lockedUntil').lean();
  }

  async registerFailure(key) {
    const isLocked = { $gt: ['$lockedUntil', '$$NOW'] };
    const canIncrementCount = {
      $and: [
        { $eq: [{ $ifNull: ['$lockedUntil', null] }, null] },
        { $gt: ['$updatedAt', { $subtract: ['$$NOW', LOGIN_ATTEMPT_TTL_SECONDS * 1000] }] }
      ]
    };

    const update = [
      {
        $set: {
          count: { $cond: [isLocked, '$count', { $cond: [canIncrementCount, { $add: ['$count', 1] }, 1] }] }
        }
      },
      {
        $set: {
          lockedUntil: {
            $cond: [
              isLocked,
              '$lockedUntil',
              { $cond: [{ $gte: ['$count', MAX_FAILURES] }, { $add: ['$$NOW', LOCKOUT_MS] }, null] }
            ]
          },
          updatedAt: { $cond: [isLocked, '$updatedAt', '$$NOW'] }
        }
      }
    ];

    const options = { upsert: true, updatePipeline: true };
    try {
      await LoginAttemptModel.updateOne({ key }, update, options);
    } catch (error) {
      if (error.code !== 11000) throw error;
      await LoginAttemptModel.updateOne({ key }, update, options);
    }
  }

  async reset(key) {
    await LoginAttemptModel.deleteOne({
      key,
      $or: [{ lockedUntil: null }, { lockedUntil: { $lte: new Date() } }]
    });
  }
}
