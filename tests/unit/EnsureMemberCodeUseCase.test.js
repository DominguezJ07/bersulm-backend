import { jest } from '@jest/globals';
import { EnsureMemberCodeUseCase } from '../../src/domains/auth/application/EnsureMemberCodeUseCase.js';

describe('EnsureMemberCodeUseCase', () => {
  const mockUserRepository = {
    assignMemberCodeIfMissing: jest.fn(),
    findById: jest.fn()
  };

  const mockGenerator = {
    next: jest.fn()
  };

  let useCase;

  beforeEach(() => {
    jest.clearAllMocks();
    useCase = new EnsureMemberCodeUseCase(mockUserRepository, mockGenerator);
  });

  it('should assign a member code to a client who does not have one', async () => {
    const clientUser = {
      _id: 'client_1',
      name: 'Juan Perez',
      role: 'client',
      memberCode: null
    };

    mockGenerator.next.mockResolvedValue('BS042');
    mockUserRepository.assignMemberCodeIfMissing.mockResolvedValue({
      ...clientUser,
      memberCode: 'BS042'
    });

    const result = await useCase.execute(clientUser);

    expect(mockGenerator.next).toHaveBeenCalledTimes(1);
    expect(mockUserRepository.assignMemberCodeIfMissing).toHaveBeenCalledWith('client_1', 'BS042');
    expect(result.memberCode).toBe('BS042');
  });

  it('should not assign code if client already has memberCode', async () => {
    const clientUser = {
      _id: 'client_1',
      name: 'Juan Perez',
      role: 'client',
      memberCode: 'BS005'
    };

    const result = await useCase.execute(clientUser);

    expect(mockGenerator.next).not.toHaveBeenCalled();
    expect(mockUserRepository.assignMemberCodeIfMissing).not.toHaveBeenCalled();
    expect(result.memberCode).toBe('BS005');
  });

  it('should not assign code if user role is admin', async () => {
    const adminUser = {
      _id: 'admin_1',
      name: 'Admin',
      role: 'admin',
      memberCode: null
    };

    const result = await useCase.execute(adminUser);

    expect(mockGenerator.next).not.toHaveBeenCalled();
    expect(mockUserRepository.assignMemberCodeIfMissing).not.toHaveBeenCalled();
    expect(result.memberCode).toBeNull();
  });

  it('should return null or undefined if user is null or undefined', async () => {
    expect(await useCase.execute(null)).toBeNull();
    expect(await useCase.execute(undefined)).toBeUndefined();
  });
});
