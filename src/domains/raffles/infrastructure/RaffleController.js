import { useCases, repos } from '../../../shared/infrastructure/container.js';
import { ApiResponse } from '../../../shared/domain/ApiResponse.js';
import { notifyRaffleUpdate, notifyRaffleWinner } from '../../../shared/infrastructure/socket/SocketManager.js';
import CloudinaryService from '../../../shared/infrastructure/cloudinary/CloudinaryService.js';
import { sendError } from '../../../shared/infrastructure/http/sendError.js';

async function processUploadedImages(files) {
  if (!files || !files.length) return [];
  const imageUrls = [];
  for (const file of files) {
    let url = `data:${file.mimetype};base64,${file.buffer.toString('base64')}`;
    try {
      const random = Math.random().toString(36).slice(2, 7);
      const generatedPublicId = `raffles/${Date.now()}-${random}`;
      const uploadRes = await CloudinaryService.uploadBuffer(file.buffer, 'raffles', generatedPublicId);
      if (uploadRes && uploadRes.secure_url) {
        url = uploadRes.secure_url;
      }
    } catch {
      // Fallback to data URL
    }
    imageUrls.push(url);
  }
  return imageUrls;
}

export class RaffleController {
  constructor() {
    this.getCurrentRaffleUseCase = useCases.raffles.getCurrent();
    this.getNextRaffleUseCase = useCases.raffles.getNext();
    this.getRaffleHistoryUseCase = useCases.raffles.getHistory();
    this.createRaffleUseCase = useCases.raffles.create();
    this.updateRaffleUseCase = useCases.raffles.update();
    this.extendRaffleUseCase = useCases.raffles.extend();
    this.cancelRaffleUseCase = useCases.raffles.cancel();
    this.listRosterUseCase = useCases.raffles.listRoster();
    this.addRosterParticipantsUseCase = useCases.raffles.addRosterParticipants();
    this.updateRosterParticipantUseCase = useCases.raffles.updateRosterParticipant();
    this.deleteRosterParticipantUseCase = useCases.raffles.deleteRosterParticipant();
    this.spinRaffleUseCase = useCases.raffles.spin();
    this.getAdminRafflesUseCase = useCases.raffles.getAdminRaffles();
    this.getAdminRaffleUseCase = useCases.raffles.getAdminRaffle();
    this.raffleRepository = repos.raffle();
  }

  // PÚBLICAS

  async getNext(req, res) {
    try {
      res.set('Cache-Control', 'no-cache');
      const result = await this.getNextRaffleUseCase.execute();
      const { statusCode, body } = ApiResponse.success(result);
      res.status(statusCode).json(body);
    } catch (error) {
      return sendError(res, req, error);
    }
  }

  async getCurrent(req, res) {
    try {
      const result = await this.getCurrentRaffleUseCase.execute();
      const { statusCode, body } = ApiResponse.success(result);
      res.status(statusCode).json(body);
    } catch (error) {
      return sendError(res, req, error);
    }
  }

  async getHistory(req, res) {
    try {
      const page = parseInt(req.query.page, 10) || 1;
      const limit = parseInt(req.query.limit, 10) || 10;
      const result = await this.getRaffleHistoryUseCase.execute({ page, limit });
      const { statusCode, body } = ApiResponse.success(result);
      res.status(statusCode).json(body);
    } catch (error) {
      return sendError(res, req, error);
    }
  }

  // ADMIN

  async getAdminRaffles(req, res) {
    try {
      const { status, isTest, page, limit } = req.query;
      const result = await this.getAdminRafflesUseCase.execute({ status, isTest, page, limit }, req.user);
      const { statusCode, body } = ApiResponse.success(result);
      res.status(statusCode).json(body);
    } catch (error) {
      return sendError(res, req, error);
    }
  }

  async getAdminRaffle(req, res) {
    try {
      const { raffleId } = req.params;
      const result = await this.getAdminRaffleUseCase.execute(raffleId, req.user);
      const { statusCode, body } = ApiResponse.success(result);
      res.status(statusCode).json(body);
    } catch (error) {
      return sendError(res, req, error);
    }
  }

  async createRaffle(req, res) {
    try {
      const { name, description, raffleDate, durationMinutes, isTest } = req.body;
      const uploadedImages = await processUploadedImages(req.files);
      const images = uploadedImages.length > 0 ? uploadedImages : req.body.images;

      const raffle = await this.createRaffleUseCase.execute(
        {
          name,
          description,
          raffleDate,
          durationMinutes,
          isTest,
          images
        },
        req.user
      );

      notifyRaffleUpdate(raffle);
      const { statusCode, body } = ApiResponse.created(raffle);
      res.status(statusCode).json(body);
    } catch (error) {
      return sendError(res, req, error);
    }
  }

  async updateRaffle(req, res) {
    try {
      const { raffleId } = req.params;
      const { name, description, raffleDate, isTest } = req.body;
      let images;
      if (req.files && req.files.length > 0) {
        images = await processUploadedImages(req.files);
      } else if (req.body.images !== undefined) {
        images = req.body.images;
      }

      const raffle = await this.updateRaffleUseCase.execute(
        raffleId,
        { name, description, raffleDate, isTest, images },
        req.user
      );

      notifyRaffleUpdate(raffle);
      const { statusCode, body } = ApiResponse.success(raffle);
      res.status(statusCode).json(body);
    } catch (error) {
      return sendError(res, req, error);
    }
  }

  async extendRaffle(req, res) {
    try {
      const raffleId = req.params.raffleId;
      const minutes = req.body.minutes ?? req.body.durationMinutes;
      const raffle = await this.extendRaffleUseCase.execute(raffleId, { minutes }, req.user);

      notifyRaffleUpdate(raffle);
      const { statusCode, body } = ApiResponse.success(raffle);
      res.status(statusCode).json(body);
    } catch (error) {
      return sendError(res, req, error);
    }
  }

  async cancelRaffle(req, res) {
    try {
      const { raffleId } = req.params;
      const { reason } = req.body;
      const raffle = await this.cancelRaffleUseCase.execute(raffleId, { reason }, req.user);

      notifyRaffleUpdate(raffle);
      const { statusCode, body } = ApiResponse.success(raffle);
      res.status(statusCode).json(body);
    } catch (error) {
      return sendError(res, req, error);
    }
  }

  async deleteRaffle(req, res) {
    try {
      const { raffleId } = req.params;
      await this.deleteRaffleUseCase.execute(raffleId, req.user);
      notifyRaffleUpdate({ _id: raffleId });
      res.status(204).send();
    } catch (error) {
      return sendError(res, req, error);
    }
  }

  async getRoster(req, res) {
    try {
      const result = await this.listRosterUseCase.execute(req.user);
      const { statusCode, body } = ApiResponse.success(result);
      res.status(statusCode).json(body);
    } catch (error) {
      return sendError(res, req, error);
    }
  }

  async addRosterParticipants(req, res) {
    try {
      let names = req.body.names;
      if (typeof names === 'string') {
        try {
          const parsed = JSON.parse(names);
          if (Array.isArray(parsed)) names = parsed;
          else names = [names];
        } catch {
          names = names.includes(',') ? names.split(',') : [names];
        }
      }

      const result = await this.addRosterParticipantsUseCase.execute({ names, userId: req.body.userId }, req.user);

      const { statusCode, body } = ApiResponse.success(result);
      res.status(statusCode).json(body);
    } catch (error) {
      return sendError(res, req, error);
    }
  }

  async updateRosterParticipant(req, res) {
    try {
      const { participantId } = req.params;
      const { name, isActive } = req.body;
      const result = await this.updateRosterParticipantUseCase.execute(participantId, { name, isActive }, req.user);

      const { statusCode, body } = ApiResponse.success(result);
      res.status(statusCode).json(body);
    } catch (error) {
      return sendError(res, req, error);
    }
  }

  async deleteRosterParticipant(req, res) {
    try {
      const { participantId } = req.params;
      await this.deleteRosterParticipantUseCase.execute(participantId, req.user);
      res.status(204).send();
    } catch (error) {
      return sendError(res, req, error);
    }
  }

  async spin(req, res) {
    try {
      const raffleId = req.params.raffleId || req.body.raffleId;
      const result = await this.spinRaffleUseCase.execute(raffleId, req.user);

      notifyRaffleWinner(result.raffle);
      const { statusCode, body } = ApiResponse.success(result);
      res.status(statusCode).json(body);
    } catch (error) {
      return sendError(res, req, error);
    }
  }

  async getParticipants(req, res) {
    try {
      const { raffleId } = req.params;
      const participants = await this.raffleRepository.getParticipantPool(raffleId);
      const { statusCode, body } = ApiResponse.success(participants);
      res.status(statusCode).json(body);
    } catch (error) {
      return sendError(res, req, error);
    }
  }
}
