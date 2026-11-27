import { useCases } from '../../../shared/infrastructure/container.js';
import { ApiResponse } from '../../../shared/domain/ApiResponse.js';
import { notifyAppearanceUpdated } from '../../../shared/infrastructure/socket/SocketManager.js';
import { sendError } from '../../../shared/infrastructure/http/sendError.js';

export class AppearanceController {
  constructor() {
    this.listThemesUseCase = useCases.appearance.listThemes();
    this.setManualThemeUseCase = useCases.appearance.setManualTheme();
    this.clearManualThemeUseCase = useCases.appearance.clearManualTheme();
    this.listSchedulesUseCase = useCases.appearance.listSchedules();
    this.createScheduleUseCase = useCases.appearance.createSchedule();
    this.deleteScheduleUseCase = useCases.appearance.deleteSchedule();
    this.createSuggestedSchedulesUseCase = useCases.appearance.createSuggestedSchedules();
  }

  async getActive(req, res) {
    try {
      const active = await useCases.appearance.getActive().execute();
      res.set('Cache-Control', 'no-cache');
      const { statusCode, body } = ApiResponse.success(active);
      return res.status(statusCode).json(body);
    } catch (error) {
      return sendError(res, req, error);
    }
  }

  async getThemes(req, res) {
    try {
      const themes = this.listThemesUseCase.execute();
      const { statusCode, body } = ApiResponse.success(themes);
      return res.status(statusCode).json(body);
    } catch (error) {
      return sendError(res, req, error);
    }
  }

  async setManual(req, res) {
    try {
      const { themeKey, until } = req.body;
      const userId = req.user?.id;
      await this.setManualThemeUseCase.execute({ themeKey, until, userId });
      const active = await useCases.appearance.getActive().execute();
      notifyAppearanceUpdated({ key: active.key });
      const { statusCode, body } = ApiResponse.success(active);
      return res.status(statusCode).json(body);
    } catch (error) {
      return sendError(res, req, error);
    }
  }

  async clearManual(req, res) {
    try {
      await this.clearManualThemeUseCase.execute();
      const active = await useCases.appearance.getActive().execute();
      notifyAppearanceUpdated({ key: active.key });
      const { statusCode, body } = ApiResponse.success(active);
      return res.status(statusCode).json(body);
    } catch (error) {
      return sendError(res, req, error);
    }
  }

  async listSchedules(req, res) {
    try {
      const schedules = await this.listSchedulesUseCase.execute();
      const { statusCode, body } = ApiResponse.success(schedules);
      return res.status(statusCode).json(body);
    } catch (error) {
      return sendError(res, req, error);
    }
  }

  async createSchedule(req, res) {
    try {
      const { themeKey, label, startDate, endDate } = req.body;
      const userId = req.user?.id;
      const schedule = await this.createScheduleUseCase.execute({
        themeKey,
        label,
        startDate,
        endDate,
        userId
      });
      const active = await useCases.appearance.getActive().execute();
      notifyAppearanceUpdated({ key: active.key });
      const { statusCode, body } = ApiResponse.created(schedule);
      return res.status(statusCode).json(body);
    } catch (error) {
      return sendError(res, req, error);
    }
  }

  async createSuggested(req, res) {
    try {
      const { year } = req.body;
      const userId = req.user?.id;
      const result = await this.createSuggestedSchedulesUseCase.execute({ year, userId });
      const active = await useCases.appearance.getActive().execute();
      notifyAppearanceUpdated({ key: active.key });
      const { statusCode, body } = ApiResponse.success(result);
      return res.status(statusCode).json(body);
    } catch (error) {
      return sendError(res, req, error);
    }
  }

  async deleteSchedule(req, res) {
    try {
      const { id } = req.params;
      await this.deleteScheduleUseCase.execute(id);
      const active = await useCases.appearance.getActive().execute();
      notifyAppearanceUpdated({ key: active.key });
      const { statusCode, body } = ApiResponse.success({ deleted: true });
      return res.status(statusCode).json(body);
    } catch (error) {
      return sendError(res, req, error);
    }
  }
}
