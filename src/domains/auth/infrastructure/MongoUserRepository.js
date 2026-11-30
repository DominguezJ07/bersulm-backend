import mongoose from 'mongoose';
import { UserModel } from './UserModel.js';
import { User } from '../domain/User.entity.js';
import { IUserRepository } from '../domain/IUserRepository.js';

export class MongoUserRepository extends IUserRepository {
  /**
   * @param {string} email
   * @returns {Promise<User | null>}
   */
  async findByEmail(email) {
    if (mongoose.connection.readyState !== 1) return null;
    const userDoc = await UserModel.findOne({ email: email.toLowerCase().trim() }).maxTimeMS(5000).lean();
    if (!userDoc) return null;
    return this._mapToEntity(userDoc);
  }

  /**
   * @param {string} id
   * @returns {Promise<User | null>}
   */
  async findById(userId) {
    const doc = await UserModel.findById(userId).lean();
    return doc ? this._mapToEntity(doc) : null;
  }

  /**
   * @param {User} user
   * @returns {Promise<User>}
   */
  async save(user) {
    const userDoc = new UserModel({
      name: user.name,
      email: user.email,
      phone: user.phone,
      passwordHash: user.passwordHash,
      role: user.role,
      memberCode: user.memberCode || null,
      isActive: user.isActive,
      avatar: user.avatar,
      birthday: user.birthday,
      birthdayLockedAt: user.birthday ? new Date() : undefined
    });
    const savedDoc = await userDoc.save();
    return this._mapToEntity(savedDoc.toObject());
  }

  /**
   * @param {User} user
   * @returns {Promise<User>}
   */
  async update(user) {
    const updatedDoc = await UserModel.findByIdAndUpdate(
      user._id,
      {
        name: user.name,
        phone: user.phone,
        role: user.role,
        isActive: user.isActive
      },
      { new: true }
    ).lean();
    return this._mapToEntity(updatedDoc);
  }

  async search(query, limit = 50) {
    const filter = { role: 'client' };
    if (query) {
      const q = String(query).trim();
      const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      const orConditions = [{ name: regex }, { email: regex }, { phone: regex }];

      if (q.toLowerCase().startsWith('bs')) {
        orConditions.push({ memberCode: new RegExp('^' + escaped, 'i') });
      } else {
        orConditions.push({ memberCode: regex });
      }
      filter.$or = orConditions;
    }
    const docs = await UserModel.find(filter).limit(limit).lean();
    return docs.map((doc) => this._mapToEntity(doc));
  }

  async addFcmToken(userId, fcmToken) {
    const doc = await UserModel.findByIdAndUpdate(userId, { $addToSet: { fcmTokens: fcmToken } }, { new: true }).lean();
    return doc ? this._mapToEntity(doc) : null;
  }

  async findFcmTokensByUserId(userId) {
    const doc = await UserModel.findById(userId).select('fcmTokens -_id').lean();
    return doc?.fcmTokens ?? [];
  }

  async removeFcmTokens(userId, tokens) {
    await UserModel.updateOne({ _id: userId }, { $pull: { fcmTokens: { $in: tokens } } });
  }

  async findAllWithFcmTokens() {
    const docs = await UserModel.find({
      fcmTokens: { $exists: true, $not: { $size: 0 } }
    })
      .select('fcmTokens')
      .lean();
    return docs;
  }

  _mapToEntity(doc) {
    return new User({
      _id: doc._id.toString(),
      name: doc.name,
      email: doc.email,
      phone: doc.phone,
      passwordHash: doc.passwordHash,
      role: doc.role,
      memberCode: doc.memberCode || null,
      isActive: doc.isActive,
      avatar: doc.avatar,
      birthday: doc.birthday || null,
      createdAt: doc.createdAt,
      updatedAt: doc.updatedAt
    });
  }

  async updateProfile(userId, data) {
    const allowed = {};
    if (data.name !== undefined) allowed.name = data.name;
    if (data.phone !== undefined) allowed.phone = data.phone;
    if (data.avatar !== undefined) allowed.avatar = data.avatar;

    const updated = await UserModel.findByIdAndUpdate(userId, { $set: allowed }, { new: true }).lean();
    if (!updated) throw new Error('Usuario no encontrado');
    return updated;
  }

  async updatePassword(userId, passwordHash) {
    await UserModel.findByIdAndUpdate(userId, { $set: { passwordHash } });
  }

  /**
   * @param {string} userId
   * @param {{ month: number, day: number } | null} birthday
   * @param {{ isAdmin?: boolean }} [options]
   * @returns {Promise<import('../domain/User.entity').User|null>}
   */
  async setBirthday(userId, birthday, { isAdmin = false } = {}) {
    const filter = isAdmin ? { _id: userId } : { _id: userId, birthdayLockedAt: null };
    const firstLock = birthday
      ? '$$NOW'
      : { $cond: [{ $ne: [{ $ifNull: ['$birthday', null] }, null] }, '$$NOW', '$$REMOVE'] };
    const update = [
      {
        $set: {
          birthday: birthday ?? '$$REMOVE',
          birthdayLockedAt: { $ifNull: ['$birthdayLockedAt', firstLock] }
        }
      }
    ];
    const doc = await UserModel.findOneAndUpdate(filter, update, {
      returnDocument: 'after',
      updatePipeline: true
    }).lean();
    return doc ? this._mapToEntity(doc) : null;
  }

  /**
   * @param {string} userId
   * @param {string} memberCode
   * @returns {Promise<import('../domain/User.entity').User>}
   */
  async assignMemberCodeIfMissing(userId, memberCode) {
    const updated = await UserModel.findOneAndUpdate(
      {
        _id: userId,
        $or: [{ memberCode: null }, { memberCode: { $exists: false } }]
      },
      { $set: { memberCode } },
      { returnDocument: 'after', overwriteImmutable: true }
    ).lean();

    if (!updated) {
      return await this.findById(userId);
    }
    return this._mapToEntity(updated);
  }

  /**
   * @param {object} params
   * @returns {Promise<{ users: import('../domain/User.entity').User[], total: number }>}
   */
  async findClientsPaginated({ q, status = 'all', sort = 'recent', skip = 0, limit = 20 } = {}) {
    const filter = { role: 'client' };

    if (status === 'active') {
      filter.isActive = true;
    } else if (status === 'blocked') {
      filter.isActive = false;
    }

    if (q) {
      const escaped = String(q)
        .trim()
        .replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      filter.$or = [{ name: regex }, { email: regex }, { phone: regex }, { memberCode: regex }];
    }

    let sortObj = { createdAt: -1 };
    if (sort === 'name') {
      sortObj = { name: 1 };
    } else if (sort === 'code') {
      sortObj = { memberCode: 1 };
    }

    if (sort === 'visits') {
      // Ordenamiento por visitas mediante $lookup global con loyalty_cards
      const pipeline = [
        { $match: filter },
        {
          $lookup: {
            from: 'loyalty_cards',
            localField: '_id',
            foreignField: 'userId',
            as: 'loyalty'
          }
        },
        {
          $unwind: {
            path: '$loyalty',
            preserveNullAndEmptyArrays: true
          }
        },
        {
          $sort: {
            'loyalty.totalVisits': -1,
            createdAt: -1
          }
        },
        { $skip: skip },
        { $limit: limit }
      ];

      const [docs, total] = await Promise.all([UserModel.aggregate(pipeline), UserModel.countDocuments(filter)]);

      return {
        users: docs.map((doc) => this._mapToEntity(doc)),
        total
      };
    }

    const [docs, total] = await Promise.all([
      UserModel.find(filter).sort(sortObj).skip(skip).limit(limit).lean(),
      UserModel.countDocuments(filter)
    ]);

    return {
      users: docs.map((doc) => this._mapToEntity(doc)),
      total
    };
  }

  /**
   * @param {Date} [startOfMonth]
   * @returns {Promise<{ totalClients: number, newThisMonth: number, blocked: number, missingCodes: number }>}
   */
  async countClientsSummary(startOfMonth = new Date()) {
    const [totalClients, newThisMonth, blocked, missingCodes] = await Promise.all([
      UserModel.countDocuments({ role: 'client' }),
      UserModel.countDocuments({ role: 'client', createdAt: { $gte: startOfMonth } }),
      UserModel.countDocuments({ role: 'client', isActive: false }),
      UserModel.countDocuments({
        role: 'client',
        $or: [{ memberCode: null }, { memberCode: { $exists: false } }]
      })
    ]);

    return {
      totalClients,
      newThisMonth,
      blocked,
      missingCodes
    };
  }

  /**
   * @param {string} id
   * @param {boolean} isActive
   * @returns {Promise<import('../domain/User.entity').User | null>}
   */
  async setActive(id, isActive) {
    const updated = await UserModel.findByIdAndUpdate(
      id,
      { $set: { isActive: Boolean(isActive) } },
      { returnDocument: 'after' }
    ).lean();

    return updated ? this._mapToEntity(updated) : null;
  }

  /**
   * @returns {Promise<import('../domain/User.entity').User[]>}
   */
  async findClientsWithoutCode() {
    const docs = await UserModel.find({
      role: 'client',
      $or: [{ memberCode: null }, { memberCode: { $exists: false } }]
    })
      .sort({ createdAt: 1 })
      .lean();

    return docs.map((doc) => this._mapToEntity(doc));
  }
}
