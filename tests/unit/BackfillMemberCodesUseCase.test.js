import { jest } from '@jest/globals';
import { BackfillMemberCodesUseCase } from '../../src/domains/auth/application/admin/BackfillMemberCodesUseCase.js';

describe('BackfillMemberCodesUseCase', () => {
  const mockUserRepository = {
    findClientsWithoutCode: jest.fn(),
    assignMemberCodeIfMissing: jest.fn()
  };

  const mockGenerator = {
    next: jest.fn()
  };

  let useCase;

  beforeEach(() => {
    jest.clearAllMocks();
    useCase = new BackfillMemberCodesUseCase(mockUserRepository, mockGenerator);
  });

  it('should assign sequential member codes to clients missing codes and return range', async () => {
    mockUserRepository.findClientsWithoutCode.mockResolvedValue([
      { _id: 'client_1', name: 'Primer Cliente', createdAt: new Date('2026-01-01') },
      { _id: 'client_2', name: 'Segundo Cliente', createdAt: new Date('2026-01-02') },
      { _id: 'client_3', name: 'Tercer Cliente', createdAt: new Date('2026-01-03') }
    ]);

    mockGenerator.next.mockResolvedValueOnce('BS056').mockResolvedValueOnce('BS057').mockResolvedValueOnce('BS058');

    mockUserRepository.assignMemberCodeIfMissing.mockImplementation(async (_userId, memberCode) => ({ memberCode }));

    const result = await useCase.execute();

    expect(result).toEqual({
      assigned: 3,
      from: 'BS056',
      to: 'BS058',
      failed: 0
    });

    expect(mockGenerator.next).toHaveBeenCalledTimes(3);
    expect(mockUserRepository.assignMemberCodeIfMissing).toHaveBeenNthCalledWith(1, 'client_1', 'BS056');
    expect(mockUserRepository.assignMemberCodeIfMissing).toHaveBeenNthCalledWith(2, 'client_2', 'BS057');
    expect(mockUserRepository.assignMemberCodeIfMissing).toHaveBeenNthCalledWith(3, 'client_3', 'BS058');
  });

  it('cuenta solo los códigos guardados y excluye los fallidos del rango', async () => {
    mockUserRepository.findClientsWithoutCode.mockResolvedValue([
      { _id: 'client_1' },
      { _id: 'client_2' },
      { _id: 'client_3' },
      { _id: 'client_4' }
    ]);
    mockGenerator.next
      .mockResolvedValueOnce('BS059')
      .mockResolvedValueOnce('BS060')
      .mockResolvedValueOnce('BS061')
      .mockResolvedValueOnce('BS062');
    mockUserRepository.assignMemberCodeIfMissing
      .mockResolvedValueOnce({ memberCode: null })
      .mockResolvedValueOnce({ memberCode: 'BS060' })
      .mockResolvedValueOnce({ memberCode: 'BS050' })
      .mockResolvedValueOnce(null);

    await expect(useCase.execute()).resolves.toEqual({ assigned: 1, from: 'BS060', to: 'BS060', failed: 3 });
  });

  it('should be idempotent and return assigned 0 when all clients already have codes', async () => {
    mockUserRepository.findClientsWithoutCode.mockResolvedValue([]);

    const result = await useCase.execute();

    expect(result).toEqual({
      assigned: 0,
      from: null,
      to: null,
      failed: 0
    });

    expect(mockGenerator.next).not.toHaveBeenCalled();
    expect(mockUserRepository.assignMemberCodeIfMissing).not.toHaveBeenCalled();
  });
});
