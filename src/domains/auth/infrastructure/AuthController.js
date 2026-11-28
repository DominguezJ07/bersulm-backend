import { useCases, repos } from '../../../shared/infrastructure/container.js';
import BcryptService from '../../../shared/infrastructure/bcrypt/BcryptService.js';
import JwtService from '../../../shared/infrastructure/jwt/JwtService.js';
import { ApiResponse } from '../../../shared/domain/ApiResponse.js';
import { UpdateProfileUseCase } from '../application/UpdateProfileUseCase.js';
import { ChangePasswordUseCase } from '../application/ChangePasswordUseCase.js';
import { UpdateAvatarUseCase } from '../application/UpdateAvatarUseCase.js';
import { sendError } from '../../../shared/infrastructure/http/sendError.js';

const userRepository = repos.user();
const updateProfileUseCase = new UpdateProfileUseCase(userRepository);
const changePasswordUseCase = new ChangePasswordUseCase(userRepository, BcryptService);
const updateAvatarUseCase = new UpdateAvatarUseCase(userRepository);

export class AuthController {
  constructor() {
    this.registerUseCase = useCases.auth.register();
    this.loginUseCase = useCases.auth.login();
    this.searchUsersUseCase = useCases.auth.searchUsers();
    this.setBirthdayUseCase = useCases.auth.setBirthday();
    this.getCurrentUserUseCase = useCases.auth.getCurrentUser();
    this.listClientsUseCase = useCases.auth.listClients();
    this.getClientsSummaryUseCase = useCases.auth.getClientsSummary();
    this.getClientDetailUseCase = useCases.auth.getClientDetail();
    this.setClientStatusUseCase = useCases.auth.setClientStatus();
    this.backfillMemberCodesUseCase = useCases.auth.backfillMemberCodes();
    this.userRepository = repos.user();
  }

  async register(req, res) {
    try {
      const { name, email, phone, password, birthday } = req.body;
      const user = await this.registerUseCase.execute({ name, email, phone, password, birthday });

      const { passwordHash, fcmTokens, ...userResponse } = user;

      const { statusCode, body } = ApiResponse.created(userResponse);
      res.status(statusCode).json(body);
    } catch (error) {
      return sendError(res, req, error);
    }
  }

  async login(req, res) {
    try {
      const { email, password } = req.body;
      const { user, token, refreshToken } = await this.loginUseCase.execute({ email, password });

      const { passwordHash, fcmTokens, ...userResponse } = user;

      const { statusCode, body } = ApiResponse.success({ user: userResponse, token, refreshToken });
      res.status(statusCode).json(body);
    } catch (error) {
      return sendError(res, req, error);
    }
  }

  async getMe(req, res) {
    try {
      const user = await this.getCurrentUserUseCase.execute(req.user.id);
      const { statusCode, body } = ApiResponse.success(user);
      res.status(statusCode).json(body);
    } catch (error) {
      return sendError(res, req, error);
    }
  }

  async refreshToken(req, res) {
    try {
      const { refreshToken } = req.body;
      if (!refreshToken) {
        return res.status(400).json({ success: false, message: 'Refresh token is required' });
      }

      let decoded;
      try {
        decoded = JwtService.verifyRefreshToken(refreshToken);
      } catch {
        return res.status(401).json({ success: false, message: 'Invalid or expired refresh token' });
      }

      const user = await this.userRepository.findById(decoded.id);
      if (!user) {
        return res.status(401).json({ success: false, message: 'User not found' });
      }

      if (user.isActive === false) {
        return res.status(403).json({
          success: false,
          code: 'ACCOUNT_BLOCKED',
          message: 'Tu cuenta está bloqueada. Contacta a la barbería.'
        });
      }

      const newAccessToken = JwtService.generateAccessToken({
        id: user._id.toString(),
        email: user.email,
        role: user.role,
        name: user.name
      });

      const newRefreshToken = JwtService.generateRefreshToken({
        id: user._id.toString(),
        email: user.email,
        role: user.role,
        name: user.name
      });

      const { statusCode, body } = ApiResponse.success({ token: newAccessToken, refreshToken: newRefreshToken });
      return res.status(statusCode).json(body);
    } catch (error) {
      if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError' || error.name === 'NotBeforeError') {
        return res.status(401).json({ success: false, message: 'Invalid or expired refresh token' });
      }

      if (req.log?.error) {
        req.log.error({ err: error }, 'Refresh token error');
      } else {
        console.error('Refresh token error:', error);
      }

      return res.status(503).json({
        success: false,
        message: 'Servicio no disponible, intenta de nuevo'
      });
    }
  }

  async searchUsers(req, res) {
    try {
      const q = req.query.q || '';
      const users = await this.searchUsersUseCase.execute(q.trim());
      const { statusCode, body } = ApiResponse.success(users);
      res.status(statusCode).json(body);
    } catch (error) {
      return sendError(res, req, error);
    }
  }

  async registerFcmToken(req, res) {
    try {
      const { fcmToken } = req.body;
      const userId = req.user.id;

      if (!fcmToken) {
        return res.status(400).json({ success: false, message: 'fcmToken is required' });
      }

      const user = await this.userRepository.addFcmToken(userId, fcmToken);
      if (!user) {
        return res.status(404).json({ success: false, message: 'User not found' });
      }

      const { statusCode, body } = ApiResponse.success({ message: 'FCM token registered' });
      res.status(statusCode).json(body);
    } catch (error) {
      return sendError(res, req, error);
    }
  }

  async setBirthday(req, res) {
    try {
      const userId = req.user.id;
      const { birthday } = req.body;
      const result = await this.setBirthdayUseCase.execute(userId, birthday);
      const { statusCode, body } = ApiResponse.success(result);
      res.status(statusCode).json(body);
    } catch (error) {
      return sendError(res, req, error);
    }
  }

  async setBirthdayAsAdmin(req, res) {
    try {
      const { id } = req.params;
      const { birthday } = req.body;
      const result = await this.setBirthdayUseCase.execute(id, birthday, { isAdmin: true });
      const { statusCode, body } = ApiResponse.success(result, 200);
      return res.status(statusCode).json(body);
    } catch (error) {
      return sendError(res, req, error);
    }
  }

  async updateProfile(req, res) {
    try {
      const userId = req.user.id;
      const { name, phone } = req.body;
      const user = await updateProfileUseCase.execute({
        userId,
        name,
        phone
      });
      const { statusCode, body } = ApiResponse.success(user);
      res.status(statusCode).json(body);
    } catch (error) {
      return sendError(res, req, error);
    }
  }

  async changePassword(req, res) {
    try {
      const userId = req.user.id;
      const { currentPassword, newPassword } = req.body;
      const result = await changePasswordUseCase.execute({
        userId,
        currentPassword,
        newPassword
      });
      const { statusCode, body } = ApiResponse.success(result);
      res.status(statusCode).json(body);
    } catch (error) {
      return sendError(res, req, error);
    }
  }

  async updateAvatar(req, res) {
    try {
      const userId = req.user.id;
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: 'No se recibió ninguna imagen'
        });
      }
      const user = await updateAvatarUseCase.execute({
        userId,
        buffer: req.file.buffer,
        mimetype: req.file.mimetype
      });
      const { statusCode, body } = ApiResponse.success(user);
      res.status(statusCode).json(body);
    } catch (error) {
      return sendError(res, req, error);
    }
  }

  async listClients(req, res) {
    try {
      const response = await this.listClientsUseCase.execute(req.query);
      res.status(response.statusCode).json(response.body);
    } catch (error) {
      return sendError(res, req, error);
    }
  }

  async getClientsSummary(req, res) {
    try {
      const result = await this.getClientsSummaryUseCase.execute();
      const { statusCode, body } = ApiResponse.success(result);
      res.status(statusCode).json(body);
    } catch (error) {
      return sendError(res, req, error);
    }
  }

  async getClientDetail(req, res) {
    try {
      const result = await this.getClientDetailUseCase.execute(req.params.userId);
      const { statusCode, body } = ApiResponse.success(result);
      res.status(statusCode).json(body);
    } catch (error) {
      return sendError(res, req, error);
    }
  }

  async setClientStatus(req, res) {
    try {
      const result = await this.setClientStatusUseCase.execute(req.params.userId, req.body);
      const { statusCode, body } = ApiResponse.success(result);
      res.status(statusCode).json(body);
    } catch (error) {
      return sendError(res, req, error);
    }
  }

  async backfillMemberCodes(req, res) {
    try {
      const result = await this.backfillMemberCodesUseCase.execute();
      const { statusCode, body } = ApiResponse.success(result);
      res.status(statusCode).json(body);
    } catch (error) {
      return sendError(res, req, error);
    }
  }
}
