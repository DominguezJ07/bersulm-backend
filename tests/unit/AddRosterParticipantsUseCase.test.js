import { jest } from '@jest/globals';
import { AddRosterParticipantsUseCase } from '../../src/domains/raffles/application/AddRosterParticipantsUseCase.js';
import { NotFoundError, ValidationError } from '../../src/shared/domain/DomainError.js';

describe('AddRosterParticipantsUseCase', () => {
  const adminUser = { id: 'admin1', role: 'admin' };
  const mockRosterRepository = {
    findByUserId: jest.fn(),
    findManualByNameKeys: jest.fn(),
    insertMany: jest.fn()
  };
  const mockUserRepository = {
    findById: jest.fn()
  };

  let useCase;

  beforeEach(() => {
    jest.clearAllMocks();
    useCase = new AddRosterParticipantsUseCase(mockRosterRepository, mockUserRepository);
  });

  it('should detect duplicate manual names ignoring case, diacritics and extra spaces in batch and DB', async () => {
    // DB ya tiene "ana lopez" manual
    mockRosterRepository.findManualByNameKeys.mockResolvedValue([
      { _id: 'r1', name: 'Ana López', nameKey: 'ana lopez' }
    ]);
    mockRosterRepository.insertMany.mockImplementation(async (entries) =>
      entries.map((e, idx) => ({ ...e, _id: `new_${idx}` }))
    );

    const result = await useCase.execute(
      {
        names: ['  José   Pérez  ', 'jose perez', 'ana lopez', 'Carlos Gómez']
      },
      adminUser
    );

    expect(result.added).toHaveLength(2);
    expect(result.added.map((p) => p.name)).toEqual(['José Pérez', 'Carlos Gómez']);

    expect(result.skipped).toEqual([
      { name: 'jose perez', reason: 'duplicado' }, // duplicado en lote con "José Pérez"
      { name: 'ana lopez', reason: 'duplicado' } // duplicado contra la BD manual
    ]);
    expect(mockRosterRepository.insertMany).toHaveBeenCalledTimes(1);
  });

  it('should allow two registered clients with the same name but different userId and memberCode', async () => {
    mockUserRepository.findById.mockResolvedValueOnce({
      _id: 'user_1',
      name: 'Juan Pérez',
      memberCode: 'BS001'
    });
    mockRosterRepository.findByUserId.mockResolvedValueOnce(null);
    mockRosterRepository.insertMany.mockImplementation(async (entries) =>
      entries.map((e, idx) => ({ ...e, _id: `new_${idx}` }))
    );

    const res1 = await useCase.execute({ userId: 'user_1' }, adminUser);
    expect(res1.added).toEqual([{ _id: 'new_0', name: 'Juan Pérez', memberCode: 'BS001' }]);

    mockUserRepository.findById.mockResolvedValueOnce({
      _id: 'user_2',
      name: 'Juan Pérez',
      memberCode: 'BS002'
    });
    mockRosterRepository.findByUserId.mockResolvedValueOnce(null);
    const res2 = await useCase.execute({ userId: 'user_2' }, adminUser);
    expect(res2.added).toEqual([{ _id: 'new_0', name: 'Juan Pérez', memberCode: 'BS002' }]);
  });

  it('should skip registered client if already exists in roster by userId', async () => {
    mockUserRepository.findById.mockResolvedValue({
      _id: 'user_1',
      name: 'Juan Pérez',
      memberCode: 'BS001'
    });
    mockRosterRepository.findByUserId.mockResolvedValue({
      _id: 'r_existing',
      userId: 'user_1',
      name: 'Juan Pérez'
    });

    const result = await useCase.execute({ userId: 'user_1' }, adminUser);
    expect(result.added).toEqual([]);
    expect(result.skipped).toEqual([{ name: 'Juan Pérez', reason: 'ya está en la lista' }]);
    expect(mockRosterRepository.insertMany).not.toHaveBeenCalled();
  });

  it('should skip empty or invalid names in batch as invalido', async () => {
    mockRosterRepository.findManualByNameKeys.mockResolvedValue([]);
    mockRosterRepository.insertMany.mockImplementation(async (entries) =>
      entries.map((e, idx) => ({ ...e, _id: `new_${idx}` }))
    );

    const result = await useCase.execute(
      {
        names: ['', '   ', 'Pedro Almodóvar']
      },
      adminUser
    );

    expect(result.added).toEqual([{ _id: 'new_0', name: 'Pedro Almodóvar', memberCode: null }]);
    expect(result.skipped).toEqual([
      { name: '', reason: 'inválido' },
      { name: '   ', reason: 'inválido' }
    ]);
  });

  it('should throw NotFoundError when userId does not exist', async () => {
    mockUserRepository.findById.mockResolvedValue(null);

    await expect(useCase.execute({ userId: 'user_unknown' }, adminUser)).rejects.toThrow(NotFoundError);
    await expect(useCase.execute({ userId: 'user_unknown' }, adminUser)).rejects.toThrow('Usuario no encontrado');
  });

  it('should successfully add user by userId when found and store memberCode', async () => {
    mockUserRepository.findById.mockResolvedValue({
      _id: 'user_123',
      name: 'María Fernández',
      memberCode: 'BS015'
    });
    mockRosterRepository.findByUserId.mockResolvedValue(null);
    mockRosterRepository.insertMany.mockImplementation(async (entries) =>
      entries.map((e, idx) => ({ ...e, _id: `new_${idx}` }))
    );

    const result = await useCase.execute({ userId: 'user_123' }, adminUser);

    expect(result.added).toEqual([{ _id: 'new_0', name: 'María Fernández', memberCode: 'BS015' }]);
    expect(result.skipped).toEqual([]);
    expect(mockRosterRepository.insertMany).toHaveBeenCalledWith(
      expect.arrayContaining([
        expect.objectContaining({
          name: 'María Fernández',
          nameKey: 'maria fernandez',
          userId: 'user_123',
          memberCode: 'BS015',
          isActive: true
        })
      ])
    );
  });

  it('should throw ValidationError if names batch exceeds 200 items', async () => {
    const hugeList = Array.from({ length: 201 }, (_, i) => `Persona ${i}`);

    await expect(useCase.execute({ names: hugeList }, adminUser)).rejects.toThrow(ValidationError);
  });
});
