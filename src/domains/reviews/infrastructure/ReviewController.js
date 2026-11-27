import { useCases, repos } from '../../../shared/infrastructure/container.js';
import { ApiResponse } from '../../../shared/domain/ApiResponse.js';
import { sendError } from '../../../shared/infrastructure/http/sendError.js';

export class ReviewController {
  constructor({
    createUseCase = null,
    getApprovedUseCase = null,
    getPendingUseCase = null,
    approveUseCase = null,
    deleteUseCase = null,
    userRepository = null
  } = {}) {
    this._createUseCase = createUseCase;
    this._getApprovedUseCase = getApprovedUseCase;
    this._getPendingUseCase = getPendingUseCase;
    this._approveUseCase = approveUseCase;
    this._deleteUseCase = deleteUseCase;
    this._userRepository = userRepository;
  }

  get createUseCase() {
    return this._createUseCase || useCases.reviews.create();
  }

  get getApprovedUseCase() {
    return this._getApprovedUseCase || useCases.reviews.getApproved();
  }

  get getPendingUseCase() {
    return this._getPendingUseCase || useCases.reviews.getPending();
  }

  get approveUseCase() {
    return this._approveUseCase || useCases.reviews.approve();
  }

  get deleteUseCase() {
    return this._deleteUseCase || useCases.reviews.delete();
  }

  get userRepository() {
    return this._userRepository || repos.user();
  }

  async getApproved(req, res) {
    try {
      const limit = parseInt(req.query.limit, 10) || 10;
      const skip = parseInt(req.query.skip, 10) || 0;
      const result = await this.getApprovedUseCase.execute({ limit, skip });
      const { statusCode, body } = ApiResponse.success(result);
      res.status(statusCode).json(body);
    } catch (error) {
      return sendError(res, req, error);
    }
  }

  async getPending(req, res) {
    try {
      const page = parseInt(req.query.page, 10) || 1;
      const limit = parseInt(req.query.limit, 10) || 20;
      const result = await this.getPendingUseCase.execute({ page, limit });
      const { statusCode, body } = ApiResponse.success(result);
      res.status(statusCode).json(body);
    } catch (error) {
      return sendError(res, req, error);
    }
  }

  async create(req, res) {
    try {
      const userId = req.user.id;
      const { appointmentId, rating, comment } = req.body;

      let authorName = req.user.name;
      let rawAvatar = req.user.avatar;

      if (!authorName) {
        const user = await this.userRepository.findById(userId);
        authorName = user?.name || 'Cliente';
        if (!rawAvatar && user?.avatar) {
          rawAvatar = user.avatar;
        }
      }

      // Quitar authorAvatar base64 (guardar null o la URL si existe)
      let authorAvatar = null;
      if (typeof rawAvatar === 'string' && (rawAvatar.startsWith('http://') || rawAvatar.startsWith('https://'))) {
        authorAvatar = rawAvatar;
      }

      const review = await this.createUseCase.execute({
        userId,
        appointmentId,
        rating: Number(rating),
        comment,
        authorName,
        authorAvatar
      });

      const { statusCode, body } = ApiResponse.created(review);
      res.status(statusCode).json(body);
    } catch (error) {
      return sendError(res, req, error);
    }
  }

  async approve(req, res) {
    try {
      const { id } = req.params;
      const { action } = req.body;
      const review = await this.approveUseCase.execute({ reviewId: id, action });
      const { statusCode, body } = ApiResponse.success(review);
      res.status(statusCode).json(body);
    } catch (error) {
      return sendError(res, req, error);
    }
  }

  async delete(req, res) {
    try {
      const { id } = req.params;
      await this.deleteUseCase.execute(id);
      const { statusCode, body } = ApiResponse.success({
        message: 'Reseña eliminada'
      });
      res.status(statusCode).json(body);
    } catch (error) {
      return sendError(res, req, error);
    }
  }
}
