import { useCases, repos } from '../../../shared/infrastructure/container.js';
import { ApiResponse } from '../../../shared/domain/ApiResponse.js';
import { sendError } from '../../../shared/infrastructure/http/sendError.js';

export class ServiceController {
  constructor({ updateServiceLeaguePointsUseCase = null } = {}) {
    this.getServicesUseCase = useCases.services.getAll();
    this.createServiceUseCase = useCases.services.create();
    this.updateServiceUseCase = useCases.services.update();
    this.serviceRepository = repos.service();
    this._updateServiceLeaguePointsUseCase = updateServiceLeaguePointsUseCase;
  }

  get updateServiceLeaguePointsUseCase() {
    return this._updateServiceLeaguePointsUseCase || useCases.services.updateLeaguePoints();
  }

  async getAll(req, res) {
    try {
      const includeInactive =
        req.query.all === 'true' ||
        req.query.includeInactive === 'true' ||
        req.query.activeOnly === 'false' ||
        (req.user?.role === 'admin' && req.query.activeOnly !== 'true');
      const services = await this.getServicesUseCase.execute({ includeInactive });
      const { statusCode, body } = ApiResponse.success(services);
      res.status(statusCode).json(body);
    } catch (error) {
      return sendError(res, req, error);
    }
  }

  async getById(req, res) {
    try {
      const { id } = req.params;
      const service = await this.serviceRepository.findById(id);
      if (!service) {
        return res.status(404).json({ success: false, message: 'Service not found' });
      }
      const { statusCode, body } = ApiResponse.success(service);
      res.status(statusCode).json(body);
    } catch (error) {
      return sendError(res, req, error);
    }
  }

  async create(req, res) {
    try {
      const service = await this.createServiceUseCase.execute(req.body);
      const { statusCode, body } = ApiResponse.created(service);
      res.status(statusCode).json(body);
    } catch (error) {
      return sendError(res, req, error);
    }
  }

  async update(req, res) {
    try {
      const { id } = req.params;
      const service = await this.updateServiceUseCase.execute(id, req.body);
      const { statusCode, body } = ApiResponse.success(service);
      res.status(statusCode).json(body);
    } catch (error) {
      return sendError(res, req, error);
    }
  }

  async updateLeaguePoints(req, res) {
    try {
      const { id } = req.params;
      const { leaguePoints } = req.body;
      const service = await this.updateServiceLeaguePointsUseCase.execute({
        serviceId: id,
        leaguePoints
      });
      const message =
        leaguePoints > 0 ? `Puntos de Liga actualizados: +${leaguePoints} pts` : 'Puntos de Liga eliminados';
      const { statusCode, body } = ApiResponse.success(service, 200, message);
      res.status(statusCode).json(body);
    } catch (error) {
      return sendError(res, req, error);
    }
  }

  async delete(req, res) {
    try {
      const { id } = req.params;
      await this.serviceRepository.delete(id);
      res.status(204).send();
    } catch (error) {
      return sendError(res, req, error);
    }
  }
}
