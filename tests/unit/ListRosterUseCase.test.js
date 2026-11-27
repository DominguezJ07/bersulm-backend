import { jest } from '@jest/globals';
import { ListRosterUseCase } from '../../src/domains/raffles/application/ListRosterUseCase.js';
import { ForbiddenError } from '../../src/shared/domain/DomainError.js';

describe('ListRosterUseCase', () => {
  const adminUser = { id: 'admin1', role: 'admin' };
  const mockRosterRepository = {
    findAll: jest.fn()
  };

  let useCase;

  beforeEach(() => {
    jest.clearAllMocks();
    useCase = new ListRosterUseCase(mockRosterRepository);
  });

  it('should throw ForbiddenError if user is not admin', async () => {
    await expect(useCase.execute({ id: 'u1', role: 'user' })).rejects.toThrow(ForbiddenError);
    await expect(useCase.execute(null)).rejects.toThrow(ForbiddenError);
  });

  it('should return participants, total and activeCount from a single findAll call', async () => {
    const mockList = [
      { _id: '1', name: 'Ana López', userId: null, isActive: true, createdAt: new Date() },
      { _id: '2', name: 'Carlos Ruiz', userId: null, isActive: false, createdAt: new Date() },
      { _id: '3', name: 'Pedro Gomez', userId: 'u3', isActive: true, createdAt: new Date() }
    ];
    mockRosterRepository.findAll.mockResolvedValue(mockList);

    const result = await useCase.execute(adminUser);

    expect(mockRosterRepository.findAll).toHaveBeenCalledWith({ includeInactive: true });
    expect(mockRosterRepository.findAll).toHaveBeenCalledTimes(1);

    expect(result).toEqual({
      participants: mockList,
      total: 3,
      activeCount: 2
    });
  });

  it('should return empty list with total 0 and activeCount 0 when repo returns empty array', async () => {
    mockRosterRepository.findAll.mockResolvedValue([]);

    const result = await useCase.execute(adminUser);

    expect(result).toEqual({
      participants: [],
      total: 0,
      activeCount: 0
    });
  });
});
