import { jest } from '@jest/globals';
import {
  authMiddleware,
  userStatusCache,
  invalidateUserStatusCache,
  setUserStatusCache
} from '../../src/shared/middlewares/auth.middleware.js';
import JwtService from '../../src/shared/infrastructure/jwt/JwtService.js';
import { repos } from '../../src/shared/infrastructure/container.js';

describe('authMiddleware', () => {
  let mockReq;
  let mockRes;
  let next;
  let mockUserRepo;

  beforeEach(() => {
    jest.clearAllMocks();
    mockReq = {
      headers: {}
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
    next = jest.fn();

    mockUserRepo = {
      findById: jest.fn()
    };
    jest.spyOn(repos, 'user').mockReturnValue(mockUserRepo);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('should return 401 when authorization header is missing', async () => {
    await authMiddleware(mockReq, mockRes, next);

    expect(mockRes.statusCode).toBe(401);
    expect(mockRes.body).toEqual({ success: false, message: 'Authorization token required' });
    expect(next).not.toHaveBeenCalled();
  });

  it('should return 401 when token is invalid or verification fails', async () => {
    mockReq.headers.authorization = 'Bearer invalid-token';
    jest.spyOn(JwtService, 'verifyAccessToken').mockImplementation(() => {
      throw new Error('jwt expired');
    });

    await authMiddleware(mockReq, mockRes, next);

    expect(mockRes.statusCode).toBe(401);
    expect(mockRes.body).toEqual({ success: false, message: 'Invalid or expired token' });
    expect(next).not.toHaveBeenCalled();
  });

  it('should return 503 when database throws error finding user', async () => {
    mockReq.headers.authorization = 'Bearer valid-token';
    invalidateUserStatusCache('user-123');
    jest.spyOn(JwtService, 'verifyAccessToken').mockReturnValue({
      id: 'user-123',
      email: 'test@example.com',
      role: 'client',
      name: 'Test User'
    });
    mockUserRepo.findById.mockRejectedValue(new Error('Mongo connection timed out'));

    await authMiddleware(mockReq, mockRes, next);

    expect(mockRes.statusCode).toBe(503);
    expect(mockRes.body).toEqual({
      success: false,
      message: 'Servicio no disponible, intenta de nuevo'
    });
    expect(next).not.toHaveBeenCalled();
  });

  it('should return 401 when user is not found in database', async () => {
    mockReq.headers.authorization = 'Bearer valid-token';
    invalidateUserStatusCache('user-missing');
    jest.spyOn(JwtService, 'verifyAccessToken').mockReturnValue({
      id: 'user-missing',
      email: 'missing@example.com',
      role: 'client',
      name: 'Missing'
    });
    mockUserRepo.findById.mockResolvedValue(null);

    await authMiddleware(mockReq, mockRes, next);

    expect(mockRes.statusCode).toBe(401);
    expect(mockRes.body).toEqual({ success: false, message: 'User not found' });
    expect(next).not.toHaveBeenCalled();
  });

  it('should return 403 with code ACCOUNT_BLOCKED when user isActive is false', async () => {
    mockReq.headers.authorization = 'Bearer valid-token';
    invalidateUserStatusCache('user-blocked');
    jest.spyOn(JwtService, 'verifyAccessToken').mockReturnValue({
      id: 'user-blocked',
      email: 'blocked@example.com',
      role: 'client',
      name: 'Blocked User'
    });
    mockUserRepo.findById.mockResolvedValue({
      _id: 'user-blocked',
      isActive: false
    });

    await authMiddleware(mockReq, mockRes, next);

    expect(mockRes.statusCode).toBe(403);
    expect(mockRes.body).toEqual({
      success: false,
      code: 'ACCOUNT_BLOCKED',
      message: 'Tu cuenta está bloqueada. Contacta a la barbería.'
    });
    expect(next).not.toHaveBeenCalled();
  });

  it('should set req.user with id, email, role, and name on success', async () => {
    mockReq.headers.authorization = 'Bearer valid-token';
    invalidateUserStatusCache('user-ok');
    jest.spyOn(JwtService, 'verifyAccessToken').mockReturnValue({
      id: 'user-ok',
      email: 'ok@example.com',
      role: 'client',
      name: 'Juan Perez'
    });
    mockUserRepo.findById.mockResolvedValue({
      _id: 'user-ok',
      isActive: true
    });

    await authMiddleware(mockReq, mockRes, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(mockReq.user).toEqual({
      id: 'user-ok',
      email: 'ok@example.com',
      role: 'client',
      name: 'Juan Perez'
    });
  });

  it('should evict the oldest cache entry when cache exceeds limit of 5000', () => {
    userStatusCache.clear();
    for (let i = 0; i <= 5000; i++) {
      setUserStatusCache(`user-${i}`, true);
    }
    expect(userStatusCache.size).toBe(5000);
    expect(userStatusCache.has('user-0')).toBe(false);
    expect(userStatusCache.has('user-5000')).toBe(true);
  });
});
