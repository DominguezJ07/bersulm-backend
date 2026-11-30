import mongoose from 'mongoose';
import { AppointmentModel } from './AppointmentModel.js';
import { BlockedSlotModel } from './BlockedSlotModel.js';
import { Appointment } from '../domain/Appointment.entity.js';
import { IAppointmentRepository } from '../domain/IAppointmentRepository.js';
import { SlotNotAvailable, BirthdayDiscountAlreadyUsed } from '../domain/AppointmentErrors.js';
import { nowInTimezone } from '../../../shared/domain/timezone.js';

export class MongoAppointmentRepository extends IAppointmentRepository {
  async findById(id) {
    const doc = await AppointmentModel.findById(id).lean();
    return doc ? this._mapToEntity(doc) : null;
  }

  async findByUserId(userId, { skip = 0, limit = 20 } = {}) {
    const [docs, total] = await Promise.all([
      AppointmentModel.find({ userId })
        .sort({ date: -1, time: -1 })
        .skip(skip)
        .limit(limit)
        .populate('serviceId', 'name category durationMin')
        .lean(),
      AppointmentModel.countDocuments({ userId })
    ]);
    return {
      appointments: docs.map((doc) => this._mapToEntity(doc)),
      total
    };
  }

  async findByDate(date) {
    const docs = await AppointmentModel.find({ date }).populate('serviceId', 'durationMin').lean();
    return docs.map((doc) => this._mapToEntity(doc));
  }

  async countActiveByUser(userId, { date, time }) {
    return AppointmentModel.countDocuments({
      userId,
      status: { $in: ['pending', 'confirmed'] },
      $or: [{ date: { $gt: date } }, { date, time: { $gte: time } }]
    });
  }

  async findBlockedSlots(date) {
    const docs = await BlockedSlotModel.find({ date }).lean();
    return docs.map((doc) => doc.time);
  }

  async save(appointment) {
    const doc = new AppointmentModel({
      userId: appointment.userId,
      serviceId: appointment.serviceId,
      date: appointment.date,
      time: appointment.time,
      durationMin: appointment.durationMin,
      occupiedSlots: appointment.occupiedSlots,
      status: appointment.status,
      notes: appointment.notes,
      totalPrice: appointment.totalPrice,
      originalPrice: appointment.originalPrice,
      discountPercent: appointment.discountPercent,
      discountReason: appointment.discountReason,
      birthdayDiscountYear: appointment.birthdayDiscountYear
    });
    try {
      const saved = await doc.save();
      return this._mapToEntity(saved.toObject());
    } catch (err) {
      if (err.code === 11000) {
        if (err.keyPattern?.birthdayDiscountYear) {
          throw new BirthdayDiscountAlreadyUsed();
        }
        throw new SlotNotAvailable();
      }
      throw err;
    }
  }

  async update(appointment) {
    const updated = await AppointmentModel.findByIdAndUpdate(
      appointment._id,
      {
        status: appointment.status,
        notes: appointment.notes,
        cancelledAt: appointment.cancelledAt,
        cancelReason: appointment.cancelReason
      },
      { new: true }
    ).lean();

    return updated ? this._mapToEntity(updated) : null;
  }

  async updateStatusIfCurrent(id, expectedStatus, newStatus, additionalFields = {}) {
    const statusQuery = Array.isArray(expectedStatus) ? { $in: expectedStatus } : expectedStatus;

    const updateDoc = {
      status: newStatus,
      ...additionalFields
    };

    const updated = await AppointmentModel.findOneAndUpdate(
      { _id: id, status: statusQuery },
      { $set: updateDoc },
      { new: true }
    ).lean();

    if (!updated) return null;
    return this._mapToEntity(updated);
  }

  async cancel(id, reason) {
    const cancelled = await AppointmentModel.findByIdAndUpdate(
      id,
      {
        status: 'cancelled',
        cancelledAt: new Date(),
        cancelReason: reason
      },
      { new: true }
    ).lean();

    return cancelled ? this._mapToEntity(cancelled) : null;
  }

  async findCompletedUsersByMonth(month) {
    const docs = await AppointmentModel.distinct('userId', {
      status: 'completed',
      date: { $regex: `^${month}-` }
    });
    return docs.map((id) => id.toString());
  }

  async countAll() {
    return AppointmentModel.countDocuments();
  }

  async countBirthdayDiscountsByUserAndYear(userId, year) {
    return AppointmentModel.countDocuments({
      userId,
      birthdayDiscountYear: year,
      status: { $in: ['pending', 'confirmed', 'completed'] }
    });
  }

  async countByMonth(month) {
    return AppointmentModel.countDocuments({
      date: { $regex: `^${month}` }
    });
  }

  async countByStatus() {
    const result = await AppointmentModel.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]);
    return result.reduce(
      (acc, item) => {
        acc[item._id] = item.count;
        return acc;
      },
      { pending: 0, confirmed: 0, completed: 0, cancelled: 0 }
    );
  }

  async countByDate(date) {
    return AppointmentModel.countDocuments({ date, status: { $ne: 'cancelled' } });
  }

  async findAll({ skip = 0, limit = 20, status = null, date = null, userIds = null, sort = 'recent' } = {}) {
    const filter = {};
    if (status) filter.status = status;
    if (date) filter.date = date;
    if (Array.isArray(userIds)) filter.userId = { $in: userIds };

    let sortOption = { createdAt: -1 };
    if (sort === 'time_asc') {
      sortOption = { date: 1, time: 1 };
    } else if (sort === 'date_desc') {
      sortOption = { date: -1, time: -1 };
    }

    const [docs, total] = await Promise.all([
      AppointmentModel.find(filter)
        .sort(sortOption)
        .skip(skip)
        .limit(limit)
        .populate('userId', 'name email phone')
        .populate('serviceId', 'name price durationMin category')
        .lean(),
      AppointmentModel.countDocuments(filter)
    ]);
    return { appointments: docs, total };
  }

  _mapToEntity(doc) {
    const svc = doc.serviceId;
    const isPopulated = svc && typeof svc === 'object' && ('name' in svc || 'durationMin' in svc);

    return new Appointment({
      _id: doc._id.toString(),
      userId: doc.userId.toString(),
      serviceId: isPopulated ? svc._id.toString() : svc ? svc.toString() : null,
      service: isPopulated
        ? { _id: svc._id.toString(), name: svc.name, category: svc.category, durationMin: svc.durationMin }
        : null,
      date: doc.date,
      time: doc.time,
      durationMin: doc.durationMin,
      occupiedSlots: doc.occupiedSlots,
      status: doc.status,
      notes: doc.notes,
      totalPrice: doc.totalPrice,
      originalPrice: doc.originalPrice,
      discountPercent: doc.discountPercent || 0,
      discountReason: doc.discountReason || null,
      birthdayDiscountYear: doc.birthdayDiscountYear || null,
      createdAt: doc.createdAt,
      cancelledAt: doc.cancelledAt,
      cancelReason: doc.cancelReason,
      leaguePointsAwarded: doc.leaguePointsAwarded !== undefined ? doc.leaguePointsAwarded : null,
      loyaltyVisitAdded: doc.loyaltyVisitAdded !== undefined ? Boolean(doc.loyaltyVisitAdded) : false
    });
  }

  async setLoyaltyVisitAdded(id, value) {
    const doc = await AppointmentModel.findByIdAndUpdate(
      id,
      { $set: { loyaltyVisitAdded: Boolean(value) } },
      { new: true }
    )
      .populate('serviceId', 'name category durationMin price leaguePoints')
      .lean();
    return doc ? this._mapToEntity(doc) : null;
  }

  async setLeaguePointsAwarded(id, points) {
    const doc = await AppointmentModel.findByIdAndUpdate(id, { $set: { leaguePointsAwarded: points } }, { new: true })
      .populate('serviceId', 'name category durationMin price leaguePoints')
      .lean();
    return doc ? this._mapToEntity(doc) : null;
  }

  async statsByUserIds(userIds = [], refDate = null, refTime = null) {
    const resultMap = new Map();
    if (!userIds || userIds.length === 0) return resultMap;

    for (const id of userIds) {
      resultMap.set(String(id), {
        appointmentsTotal: 0,
        completed: 0,
        lastVisitDate: null,
        nextAppointment: null
      });
    }

    const ids = userIds
      .map((id) => {
        try {
          return new mongoose.Types.ObjectId(String(id));
        } catch {
          return null;
        }
      })
      .filter(Boolean);

    if (ids.length === 0) return resultMap;

    const timeZone = process.env.APP_TIMEZONE || 'America/Bogota';
    const { date: defaultDate, time: defaultTime } = nowInTimezone(timeZone);
    const today = refDate || defaultDate;
    const nowTime = refTime || defaultTime;

    const isUpcoming = {
      $and: [
        { $in: ['$status', ['pending', 'confirmed']] },
        {
          $or: [
            { $gt: ['$date', today] },
            {
              $and: [{ $eq: ['$date', today] }, { $gte: ['$time', nowTime] }]
            }
          ]
        }
      ]
    };

    const pipeline = [
      {
        $match: {
          userId: { $in: ids }
        }
      },
      {
        $group: {
          _id: '$userId',
          appointmentsTotal: { $sum: 1 },
          completed: {
            $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] }
          },
          lastVisitDate: {
            $max: {
              $cond: [{ $eq: ['$status', 'completed'] }, '$date', null]
            }
          },
          minUpcoming: {
            $min: {
              $cond: [isUpcoming, { $concat: ['$date', 'T', '$time'] }, null]
            }
          }
        }
      },
      {
        $project: {
          appointmentsTotal: 1,
          completed: 1,
          lastVisitDate: 1,
          nextAppointment: {
            $cond: [
              { $ifNull: ['$minUpcoming', false] },
              {
                date: { $arrayElemAt: [{ $split: ['$minUpcoming', 'T'] }, 0] },
                time: { $arrayElemAt: [{ $split: ['$minUpcoming', 'T'] }, 1] }
              },
              null
            ]
          }
        }
      }
    ];

    const rows = await AppointmentModel.aggregate(pipeline);

    for (const row of rows) {
      const rowId = String(row._id);
      let nextAppt = null;
      if (row.nextAppointment && row.nextAppointment.date && row.nextAppointment.time) {
        nextAppt = {
          date: row.nextAppointment.date,
          time: row.nextAppointment.time
        };
      } else if (typeof row.minUpcoming === 'string' && row.minUpcoming.includes('T')) {
        const [d, t] = row.minUpcoming.split('T');
        nextAppt = { date: d, time: t };
      }

      resultMap.set(rowId, {
        appointmentsTotal: row.appointmentsTotal || 0,
        completed: row.completed || 0,
        lastVisitDate: row.lastVisitDate || null,
        nextAppointment: nextAppt
      });
    }

    return resultMap;
  }

  async statsForUser(userId, refDate = null, refTime = null) {
    let objId;
    try {
      objId = new mongoose.Types.ObjectId(String(userId));
    } catch {
      return {
        appointmentsTotal: 0,
        completed: 0,
        cancelled: 0,
        pending: 0,
        totalSpent: 0,
        lastVisitDate: null,
        nextAppointment: null
      };
    }

    const timeZone = process.env.APP_TIMEZONE || 'America/Bogota';
    const { date: defaultDate, time: defaultTime } = nowInTimezone(timeZone);
    const today = refDate || defaultDate;
    const nowTime = refTime || defaultTime;

    const isUpcoming = {
      $and: [
        { $in: ['$status', ['pending', 'confirmed']] },
        {
          $or: [
            { $gt: ['$date', today] },
            {
              $and: [{ $eq: ['$date', today] }, { $gte: ['$time', nowTime] }]
            }
          ]
        }
      ]
    };

    const pipeline = [
      {
        $match: {
          userId: objId
        }
      },
      {
        $group: {
          _id: '$userId',
          appointmentsTotal: { $sum: 1 },
          completed: {
            $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] }
          },
          cancelled: {
            $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] }
          },
          pending: {
            $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] }
          },
          totalSpent: {
            $sum: {
              $cond: [{ $eq: ['$status', 'completed'] }, { $ifNull: ['$totalPrice', 0] }, 0]
            }
          },
          lastVisitDate: {
            $max: {
              $cond: [{ $eq: ['$status', 'completed'] }, '$date', null]
            }
          },
          minUpcoming: {
            $min: {
              $cond: [isUpcoming, { $concat: ['$date', 'T', '$time'] }, null]
            }
          }
        }
      },
      {
        $project: {
          appointmentsTotal: 1,
          completed: 1,
          cancelled: 1,
          pending: 1,
          totalSpent: 1,
          lastVisitDate: 1,
          nextAppointment: {
            $cond: [
              { $ifNull: ['$minUpcoming', false] },
              {
                date: { $arrayElemAt: [{ $split: ['$minUpcoming', 'T'] }, 0] },
                time: { $arrayElemAt: [{ $split: ['$minUpcoming', 'T'] }, 1] }
              },
              null
            ]
          }
        }
      }
    ];

    const [row] = await AppointmentModel.aggregate(pipeline);

    if (!row) {
      return {
        appointmentsTotal: 0,
        completed: 0,
        cancelled: 0,
        pending: 0,
        totalSpent: 0,
        lastVisitDate: null,
        nextAppointment: null
      };
    }

    let nextAppt = null;
    if (row.nextAppointment && row.nextAppointment.date && row.nextAppointment.time) {
      nextAppt = {
        date: row.nextAppointment.date,
        time: row.nextAppointment.time
      };
    } else if (typeof row.minUpcoming === 'string' && row.minUpcoming.includes('T')) {
      const [d, t] = row.minUpcoming.split('T');
      nextAppt = { date: d, time: t };
    }

    return {
      appointmentsTotal: row.appointmentsTotal || 0,
      completed: row.completed || 0,
      cancelled: row.cancelled || 0,
      pending: row.pending || 0,
      totalSpent: row.totalSpent || 0,
      lastVisitDate: row.lastVisitDate || null,
      nextAppointment: nextAppt
    };
  }

  async findRecentByUser(userId, limit = 20) {
    const docs = await AppointmentModel.find({ userId })
      .sort({ date: -1, time: -1 })
      .limit(limit)
      .populate('serviceId', 'name')
      .lean();

    return docs.map((doc) => ({
      _id: doc._id.toString(),
      date: doc.date,
      time: doc.time,
      status: doc.status,
      serviceName: doc.serviceId?.name || 'Servicio',
      totalPrice: doc.totalPrice || 0,
      discountReason: doc.discountReason || null
    }));
  }

  async countActiveClientsLast90Days(sinceIso) {
    const userIds = await AppointmentModel.distinct('userId', {
      status: 'completed',
      date: { $gte: sinceIso }
    });
    return userIds.length;
  }
}
