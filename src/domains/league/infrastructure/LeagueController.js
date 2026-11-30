import { useCases } from '../../../shared/infrastructure/container.js';
import { ApiResponse } from '../../../shared/domain/ApiResponse.js';
import { sendError } from '../../../shared/infrastructure/http/sendError.js';

function productResponse({ image, imageUrl, hasImage, ...product }) {
  const version = new Date(product.updatedAt ?? product.createdAt ?? 0).getTime();
  return {
    ...product,
    imageUrl:
      (hasImage ?? Boolean(imageUrl || image?.url)) ? `/api/v1/league/products/${product._id}/image?v=${version}` : null
  };
}

export class LeagueController {
  constructor({
    getCurrentLeagueUseCase = null,
    getMyEntriesUseCase = null,
    addManualPointsUseCase = null,
    listLeagueProductsUseCase = null,
    getLeagueProductImageUseCase = null,
    createLeagueProductUseCase = null,
    updateLeagueProductUseCase = null,
    deleteLeagueProductUseCase = null,
    getSeasonUseCase = null,
    setSeasonPrizesUseCase = null,
    closeSeasonUseCase = null,
    reopenSeasonUseCase = null,
    revertEntryUseCase = null,
    recalculateStandingsUseCase = null,
    getAdminStandingsUseCase = null,
    listEntriesUseCase = null,
    getLastClosedSeasonUseCase = null
  } = {}) {
    this._getCurrentLeagueUseCase = getCurrentLeagueUseCase;
    this._getMyEntriesUseCase = getMyEntriesUseCase;
    this._addManualPointsUseCase = addManualPointsUseCase;
    this._listLeagueProductsUseCase = listLeagueProductsUseCase;
    this._getLeagueProductImageUseCase = getLeagueProductImageUseCase;
    this._createLeagueProductUseCase = createLeagueProductUseCase;
    this._updateLeagueProductUseCase = updateLeagueProductUseCase;
    this._deleteLeagueProductUseCase = deleteLeagueProductUseCase;
    this._getSeasonUseCase = getSeasonUseCase;
    this._setSeasonPrizesUseCase = setSeasonPrizesUseCase;
    this._closeSeasonUseCase = closeSeasonUseCase;
    this._reopenSeasonUseCase = reopenSeasonUseCase;
    this._revertEntryUseCase = revertEntryUseCase;
    this._recalculateStandingsUseCase = recalculateStandingsUseCase;
    this._getAdminStandingsUseCase = getAdminStandingsUseCase;
    this._listEntriesUseCase = listEntriesUseCase;
    this._getLastClosedSeasonUseCase = getLastClosedSeasonUseCase;
  }

  get getCurrentLeagueUseCase() {
    return this._getCurrentLeagueUseCase || useCases.league.getCurrent();
  }

  get getMyEntriesUseCase() {
    return this._getMyEntriesUseCase || useCases.league.getMyEntries();
  }

  get addManualPointsUseCase() {
    return this._addManualPointsUseCase || useCases.league.addManualPoints();
  }

  get listLeagueProductsUseCase() {
    return this._listLeagueProductsUseCase || useCases.league.listProducts();
  }

  get getLeagueProductImageUseCase() {
    return this._getLeagueProductImageUseCase || useCases.league.getProductImage();
  }

  get createLeagueProductUseCase() {
    return this._createLeagueProductUseCase || useCases.league.createProduct();
  }

  get updateLeagueProductUseCase() {
    return this._updateLeagueProductUseCase || useCases.league.updateProduct();
  }

  get deleteLeagueProductUseCase() {
    return this._deleteLeagueProductUseCase || useCases.league.deleteProduct();
  }

  get getSeasonUseCase() {
    return this._getSeasonUseCase || useCases.league.getSeason();
  }

  get setSeasonPrizesUseCase() {
    return this._setSeasonPrizesUseCase || useCases.league.setSeasonPrizes();
  }

  get closeSeasonUseCase() {
    return this._closeSeasonUseCase || useCases.league.closeSeason();
  }

  get reopenSeasonUseCase() {
    return this._reopenSeasonUseCase || useCases.league.reopenSeason();
  }

  get revertEntryUseCase() {
    return this._revertEntryUseCase || useCases.league.revertEntry();
  }

  get recalculateStandingsUseCase() {
    return this._recalculateStandingsUseCase || useCases.league.recalculateStandings();
  }

  get getAdminStandingsUseCase() {
    return this._getAdminStandingsUseCase || useCases.league.getAdminStandings();
  }

  get listEntriesUseCase() {
    return this._listEntriesUseCase || useCases.league.listEntries();
  }

  get getLastClosedSeasonUseCase() {
    return this._getLastClosedSeasonUseCase || useCases.league.getLastClosedSeason();
  }

  // --- RUTAS PÚBLICAS ---

  async getCurrent(req, res) {
    try {
      const userId = req.user?.id || null;
      const data = await this.getCurrentLeagueUseCase.execute({ userId });
      const { statusCode, body } = ApiResponse.success(data);
      res.status(statusCode).json(body);
    } catch (error) {
      return sendError(res, req, error);
    }
  }

  async getMyEntries(req, res) {
    try {
      const userId = req.user.id;
      const { season, page, limit } = req.query;
      const data = await this.getMyEntriesUseCase.execute({
        userId,
        season,
        page,
        limit
      });
      const { statusCode, body } = ApiResponse.success(data);
      res.status(statusCode).json(body);
    } catch (error) {
      return sendError(res, req, error);
    }
  }

  async listProducts(req, res) {
    try {
      const products = await this.listLeagueProductsUseCase.execute({ activeOnly: true });
      const { statusCode, body } = ApiResponse.success(products.map(productResponse), 200);
      res.status(statusCode).json(body);
    } catch (error) {
      return sendError(res, req, error);
    }
  }

  async getProductImage(req, res) {
    try {
      const image = await this.getLeagueProductImageUseCase.execute(req.params.id);
      res.set('Cache-Control', 'public, max-age=86400');
      if (image.location) return res.redirect(302, image.location);

      return res.set({ 'Content-Type': image.contentType, ETag: image.etag }).send(image.buffer);
    } catch (error) {
      return sendError(res, req, error);
    }
  }

  async getLastClosedSeason(req, res) {
    try {
      const result = await this.getLastClosedSeasonUseCase.execute();
      const { statusCode, body } = ApiResponse.success(result);
      res.status(statusCode).json(body);
    } catch (error) {
      return sendError(res, req, error);
    }
  }

  // --- RUTAS ADMIN ---

  async addPoints(req, res) {
    try {
      const adminId = req.user.id;
      const { userId, points, source, productId, reason } = req.body;
      const result = await this.addManualPointsUseCase.execute({
        userId,
        points,
        source: source || 'manual',
        productId,
        reason,
        label: reason,
        adminId
      });
      const { statusCode, body } = ApiResponse.success(result, 200, 'Puntos actualizados correctamente');
      res.status(statusCode).json(body);
    } catch (error) {
      return sendError(res, req, error);
    }
  }

  async getAdminStandings(req, res) {
    try {
      const { season, q, page, limit } = req.query;
      const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 20));
      const pageNum = Math.max(1, parseInt(page, 10) || 1);
      const result = await this.getAdminStandingsUseCase.execute({
        season,
        q,
        page: pageNum,
        limit: limitNum
      });
      const { statusCode, body } = ApiResponse.paginated(result.standings, result.page, limitNum, result.total);
      res.status(statusCode).json(body);
    } catch (error) {
      return sendError(res, req, error);
    }
  }

  async getAdminEntries(req, res) {
    try {
      const { season, userId, page, limit } = req.query;
      const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 20));
      const pageNum = Math.max(1, parseInt(page, 10) || 1);
      const result = await this.listEntriesUseCase.execute({
        season,
        userId,
        page: pageNum,
        limit: limitNum
      });
      const { statusCode, body } = ApiResponse.paginated(result.entries, result.page, limitNum, result.total);
      res.status(statusCode).json(body);
    } catch (error) {
      return sendError(res, req, error);
    }
  }

  async revertEntry(req, res) {
    try {
      const { id } = req.params;
      const adminId = req.user.id;
      const result = await this.revertEntryUseCase.execute({ entryId: id, adminId });
      const { statusCode, body } = ApiResponse.success(result, 200, 'Movimiento revertido correctamente');
      res.status(statusCode).json(body);
    } catch (error) {
      return sendError(res, req, error);
    }
  }

  async getAdminProducts(req, res) {
    try {
      const products = await this.listLeagueProductsUseCase.execute({ activeOnly: false });
      const { statusCode, body } = ApiResponse.success(products.map(productResponse), 200);
      res.status(statusCode).json(body);
    } catch (error) {
      return sendError(res, req, error);
    }
  }

  async createProduct(req, res) {
    try {
      const { name, description, price, points, isActive, order } = req.body;
      const buffer = req.file?.buffer || null;
      const mimetype = req.file?.mimetype;
      const product = await this.createLeagueProductUseCase.execute({
        name,
        description,
        price,
        points,
        buffer,
        file: req.file,
        mimetype,
        isActive,
        order
      });
      const { statusCode, body } = ApiResponse.created(productResponse(product));
      res.status(statusCode).json(body);
    } catch (error) {
      if (req.log?.error) {
        req.log.error({ err: error }, 'League product image upload failed');
      } else {
        console.error('League product image upload failed:', error);
      }
      return sendError(res, req, error);
    }
  }

  async updateProduct(req, res) {
    try {
      const { id } = req.params;
      const { name, description, price, points, removeImage, isActive, order } = req.body;
      const buffer = req.file?.buffer || null;
      const mimetype = req.file?.mimetype;
      const product = await this.updateLeagueProductUseCase.execute({
        id,
        name,
        description,
        price,
        points,
        buffer,
        file: req.file,
        mimetype,
        removeImage,
        isActive,
        order
      });
      const { statusCode, body } = ApiResponse.success(
        productResponse(product),
        200,
        'Producto actualizado correctamente'
      );
      res.status(statusCode).json(body);
    } catch (error) {
      if (req.log?.error) {
        req.log.error({ err: error }, 'League product image upload failed');
      } else {
        console.error('League product image upload failed:', error);
      }
      return sendError(res, req, error);
    }
  }

  async setProductActive(req, res) {
    try {
      const { id } = req.params;
      const { isActive } = req.body;
      const product = await this.updateLeagueProductUseCase.setActive(id, isActive);
      const { statusCode, body } = ApiResponse.success(productResponse(product), 200);
      res.status(statusCode).json(body);
    } catch (error) {
      return sendError(res, req, error);
    }
  }

  async deleteProduct(req, res) {
    try {
      const { id } = req.params;
      const result = await this.deleteLeagueProductUseCase.execute(id);
      const { statusCode, body } = ApiResponse.success(result);
      res.status(statusCode).json(body);
    } catch (error) {
      return sendError(res, req, error);
    }
  }

  async getSeason(req, res) {
    try {
      const { season } = req.params;
      const seasonDoc = await this.getSeasonUseCase.execute({ season });
      const { statusCode, body } = ApiResponse.success(seasonDoc);
      res.status(statusCode).json(body);
    } catch (error) {
      return sendError(res, req, error);
    }
  }

  async setSeasonPrizes(req, res) {
    try {
      const { season } = req.params;
      const { prizes } = req.body;
      const updated = await this.setSeasonPrizesUseCase.execute({ season, prizes });
      const { statusCode, body } = ApiResponse.success(updated, 200, 'Premios actualizados correctamente');
      res.status(statusCode).json(body);
    } catch (error) {
      return sendError(res, req, error);
    }
  }

  async closeSeason(req, res) {
    try {
      const { season } = req.params;
      const { force } = req.body ?? {};
      const adminId = req.user.id;
      const closed = await this.closeSeasonUseCase.execute({ season, force, adminId });
      const { statusCode, body } = ApiResponse.success(closed, 200, 'Temporada cerrada con éxito');
      res.status(statusCode).json(body);
    } catch (error) {
      return sendError(res, req, error);
    }
  }

  async recalculateSeason(req, res) {
    try {
      const { season } = req.params;
      const result = await this.recalculateStandingsUseCase.execute({ season });
      const { statusCode, body } = ApiResponse.success(result, 200, 'Temporada recalculada con éxito');
      res.status(statusCode).json(body);
    } catch (error) {
      return sendError(res, req, error);
    }
  }

  async reopenSeason(req, res) {
    try {
      const { season } = req.params;
      const reopened = await this.reopenSeasonUseCase.execute({ season, adminId: req.user.id });
      const { statusCode, body } = ApiResponse.success(reopened, 200, 'Liga reabierta');
      return res.status(statusCode).json(body);
    } catch (error) {
      return sendError(res, req, error);
    }
  }
}
