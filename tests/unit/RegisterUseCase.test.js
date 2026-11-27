import { jest } from '@jest/globals';
import { RegisterUseCase } from '../../src/domains/auth/application/RegisterUseCase.js';
import { UserAlreadyExists } from '../../src/domains/auth/domain/AuthErrors.js';
import { validateRegister } from '../../src/shared/middlewares/validators.js';

describe('RegisterUseCase', () => {
  const mockUserRepository = {
    findByEmail: jest.fn(),
    save: jest.fn()
  };
  const mockBcryptService = {
    hash: jest.fn()
  };
  const mockMemberCodeGenerator = {
    next: jest.fn()
  };

  let useCase;

  beforeEach(() => {
    jest.clearAllMocks();
    mockBcryptService.hash.mockResolvedValue('hashed_password');
    mockUserRepository.save.mockImplementation(async (user) => user);
    useCase = new RegisterUseCase(mockUserRepository, mockBcryptService, mockMemberCodeGenerator);
  });

  it('should automatically assign a memberCode when registering a client', async () => {
    mockUserRepository.findByEmail.mockResolvedValue(null);
    mockMemberCodeGenerator.next.mockResolvedValue('BS000');

    const result = await useCase.execute({
      name: 'Carlos Gomez',
      email: 'carlos@example.com',
      phone: '123456789',
      password: 'secretPassword'
    });

    expect(mockMemberCodeGenerator.next).toHaveBeenCalledTimes(1);
    expect(result.memberCode).toBe('BS000');
    expect(result.role).toBe('client');
    expect(mockUserRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({
        memberCode: 'BS000',
        role: 'client'
      })
    );
  });

  it('should always set role to client and assign memberCode even if role admin is passed in execute data', async () => {
    mockUserRepository.findByEmail.mockResolvedValue(null);
    mockMemberCodeGenerator.next.mockResolvedValue('BS001');

    const result = await useCase.execute({
      name: 'Admin Boss',
      email: 'admin@example.com',
      phone: '555555555',
      password: 'adminPassword',
      role: 'admin'
    });

    expect(mockMemberCodeGenerator.next).toHaveBeenCalledTimes(1);
    expect(result.memberCode).toBe('BS001');
    expect(result.role).toBe('client');
    expect(mockUserRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({
        memberCode: 'BS001',
        role: 'client'
      })
    );
  });

  it('should throw UserAlreadyExists if email is already registered', async () => {
    mockUserRepository.findByEmail.mockResolvedValue({ _id: 'existing_user' });

    await expect(
      useCase.execute({
        name: 'Carlos Duplicate',
        email: 'carlos@example.com',
        phone: '123456789',
        password: 'password'
      })
    ).rejects.toThrow(UserAlreadyExists);
  });

  it('should reject registration with status 400 and not create admin when role is passed in request', async () => {
    const req = {
      body: {
        name: 'Hacker',
        email: 'hacker@example.com',
        phone: '1234567890',
        password: 'password123',
        role: 'admin'
      }
    };
    const res = {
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
    const next = jest.fn();

    for (const middleware of validateRegister) {
      await new Promise((resolve) => {
        middleware(req, res, () => {
          next();
          resolve();
        });
        if (res.statusCode === 400) resolve();
      });
      if (res.statusCode === 400) break;
    }

    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.errors).toEqual(
      expect.arrayContaining([expect.objectContaining({ field: 'role', message: 'No permitido' })])
    );
    expect(mockUserRepository.save).not.toHaveBeenCalled();
  });
});
