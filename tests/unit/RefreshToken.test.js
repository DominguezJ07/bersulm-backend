import { jest } from '@jest/globals';
import { AuthController } from '../../src/domains/auth/infrastructure/AuthController.js';
import JwtService from '../../src/shared/infrastructure/jwt/JwtService.js';

describe('AuthController - refreshToken', () => {
  let controller;
  let mockUserRepo;
  let mockReq;
  let mockRes;

  beforeEach(() => {
    jest.clearAllMocks();
    controller = new AuthController();
    mockUserRepo = {
      findById: jest.fn(),
      findByEmail: jest.fn()
    };
    controller.userRepository = mockUserRepo;

    mockReq = {
      body: {}
    };
    mockRes = {
      statusCode: 200,
      body: null,
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(data) {
        this.body = data;
        return this;
      }
    };
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('should return 400 when refreshToken is missing', async () => {
    await controller.refreshToken(mockReq, mockRes);

    expect(mockRes.statusCode).toBe(400);
    expect(mockRes.body.success).toBe(false);
    expect(mockRes.body.message).toBe('Refresh token is required');
  });

  it('should return 401 when refreshToken is invalid or expired', async () => {
    mockReq.body.refreshToken = 'bad-token';
    jest.spyOn(JwtService, 'verifyRefreshToken').mockImplementation(() => {
      throw new Error('invalid token');
    });

    await controller.refreshToken(mockReq, mockRes);

    expect(mockRes.statusCode).toBe(401);
    expect(mockRes.body.success).toBe(false);
    expect(mockRes.body.message).toBe('Invalid or expired refresh token');
  });

  it('should find user by decoded.id and return 401 if user not found', async () => {
    mockReq.body.refreshToken = 'valid-refresh-token';
    jest.spyOn(JwtService, 'verifyRefreshToken').mockReturnValue({
      id: 'user-456',
      email: 'user@example.com'
    });
    mockUserRepo.findById.mockResolvedValue(null);

    await controller.refreshToken(mockReq, mockRes);

    expect(mockUserRepo.findById).toHaveBeenCalledWith('user-456');
    expect(mockUserRepo.findByEmail).not.toHaveBeenCalled();
    expect(mockRes.statusCode).toBe(401);
    expect(mockRes.body.message).toBe('User not found');
  });

  it('should return 403 with code ACCOUNT_BLOCKED when user isActive is false', async () => {
    mockReq.body.refreshToken = 'valid-refresh-token';
    jest.spyOn(JwtService, 'verifyRefreshToken').mockReturnValue({
      id: 'blocked-id',
      email: 'blocked@example.com'
    });
    mockUserRepo.findById.mockResolvedValue({
      _id: 'blocked-id',
      email: 'blocked@example.com',
      isActive: false
    });

    await controller.refreshToken(mockReq, mockRes);

    expect(mockRes.statusCode).toBe(403);
    expect(mockRes.body).toEqual({
      success: false,
      code: 'ACCOUNT_BLOCKED',
      message: 'Tu cuenta está bloqueada. Contacta a la barbería.'
    });
  });

  it('should generate new access and refresh tokens including name in payload', async () => {
    mockReq.body.refreshToken = 'valid-refresh-token';
    jest.spyOn(JwtService, 'verifyRefreshToken').mockReturnValue({
      id: 'user-789',
      email: 'juan@example.com'
    });
    mockUserRepo.findById.mockResolvedValue({
      _id: { toString: () => 'user-789' },
      email: 'juan@example.com',
      role: 'client',
      name: 'Juan Perez',
      isActive: true
    });

    const accessSpy = jest.spyOn(JwtService, 'generateAccessToken').mockReturnValue('new-acc-tok');
    const refreshSpy = jest.spyOn(JwtService, 'generateRefreshToken').mockReturnValue('new-ref-tok');

    await controller.refreshToken(mockReq, mockRes);

    expect(mockRes.statusCode).toBe(200);
    expect(mockRes.body.success).toBe(true);
    expect(mockRes.body.data).toEqual({
      token: 'new-acc-tok',
      refreshToken: 'new-ref-tok'
    });

    expect(accessSpy).toHaveBeenCalledWith({
      id: 'user-789',
      email: 'juan@example.com',
      role: 'client',
      name: 'Juan Perez'
    });
    expect(refreshSpy).toHaveBeenCalledWith({
      id: 'user-789',
      email: 'juan@example.com',
      role: 'client',
      name: 'Juan Perez'
    });
  });

  it('should return 503 when database fails during user lookup', async () => {
    mockReq.body.refreshToken = 'valid-refresh-token';
    jest.spyOn(JwtService, 'verifyRefreshToken').mockReturnValue({
      id: 'user-789',
      email: 'juan@example.com'
    });
    mockUserRepo.findById.mockRejectedValue(new Error('MongoNetworkError: connection failed'));

    await controller.refreshToken(mockReq, mockRes);

    expect(mockRes.statusCode).toBe(503);
    expect(mockRes.body).toEqual({
      success: false,
      message: 'Servicio no disponible, intenta de nuevo'
    });
  });
});
