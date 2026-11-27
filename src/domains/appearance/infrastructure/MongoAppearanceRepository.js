import { IAppearanceRepository } from '../domain/IAppearanceRepository.js';
import { AppearanceSettingsModel } from './AppearanceSettingsModel.js';
import { ThemeScheduleModel } from './ThemeScheduleModel.js';

export class MongoAppearanceRepository extends IAppearanceRepository {
  async getManual() {
    const doc = await AppearanceSettingsModel.findOne({ singleton: 'global' }).lean();
    if (!doc || !doc.manualThemeKey) return null;
    return {
      themeKey: doc.manualThemeKey,
      until: doc.manualUntil || null
    };
  }

  async setManual({ themeKey, until = null, userId = null }) {
    const update = {
      manualThemeKey: themeKey,
      manualUntil: until || null
    };
    if (userId) {
      update.updatedBy = userId;
    }

    const doc = await AppearanceSettingsModel.findOneAndUpdate(
      { singleton: 'global' },
      { $set: update },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    ).lean();

    return {
      themeKey: doc.manualThemeKey,
      until: doc.manualUntil || null
    };
  }

  async clearManual() {
    await AppearanceSettingsModel.findOneAndUpdate(
      { singleton: 'global' },
      { $set: { manualThemeKey: null, manualUntil: null } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    ).lean();

    return {
      themeKey: null,
      until: null
    };
  }

  async listSchedules({ fromDate } = {}) {
    const filter = fromDate ? { endsAt: { $gte: fromDate } } : {};
    return ThemeScheduleModel.find(filter).sort({ startsAt: 1 }).lean();
  }

  async findActiveSchedules(now = new Date()) {
    const nowDate = now instanceof Date ? now : new Date(now);
    return ThemeScheduleModel.find({
      startsAt: { $lte: nowDate },
      endsAt: { $gt: nowDate }
    })
      .sort({ startsAt: 1 })
      .lean();
  }

  async findOverlapping(startsAt, endsAt) {
    const start = startsAt instanceof Date ? startsAt : new Date(startsAt);
    const end = endsAt instanceof Date ? endsAt : new Date(endsAt);
    return ThemeScheduleModel.find({
      startsAt: { $lt: end },
      endsAt: { $gt: start }
    }).lean();
  }

  async createSchedule(data) {
    const schedule = new ThemeScheduleModel({
      themeKey: data.themeKey,
      label: data.label || '',
      startsAt: data.startsAt,
      endsAt: data.endsAt,
      createdBy: data.userId || data.createdBy
    });
    const saved = await schedule.save();
    return saved.toObject();
  }

  async deleteSchedule(id) {
    const res = await ThemeScheduleModel.findByIdAndDelete(id);
    return !!res;
  }
}
