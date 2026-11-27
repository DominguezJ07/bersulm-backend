import { jest } from '@jest/globals';
import { UpdateRosterParticipantUseCase } from '../../src/domains/raffles/application/UpdateRosterParticipantUseCase.js';
import { RosterNameTaken, RosterParticipantNotFound } from '../../src/domains/raffles/domain/RaffleErrors.js';
import { ValidationError } from '../../src/shared/domain/DomainError.js';

describe('UpdateRosterParticipantUseCase', () => {
  const adminUser = { id: 'admin1', role: 'admin' };
  const mockRosterRepository = {
    findById: jest.fn(),
    findManualByNameKeys: jest.fn(),
    updateById: jest.fn()
  };

  let useCase;

  beforeEach(() => {
    jest.clearAllMocks();
    useCase = new UpdateRosterParticipantUseCase(mockRosterRepository);
  });

  it('should throw RosterParticipantNotFound when participant does not exist', async () => {
    mockRosterRepository.findById.mockResolvedValue(null);

    await expect(useCase.execute('participant_1', { name: 'Nuevo Nombre' }, adminUser)).rejects.toThrow(
      RosterParticipantNotFound
    );
  });

  it('should throw ValidationError (400) when attempting to change name of participant linked to a client', async () => {
    mockRosterRepository.findById.mockResolvedValue({
      _id: 'p1',
      name: 'Carlos Ruiz',
      nameKey: 'carlos ruiz',
      userId: 'user_123',
      isActive: true
    });

    await expect(useCase.execute('p1', { name: 'Otro Nombre' }, adminUser)).rejects.toThrow(ValidationError);
    await expect(useCase.execute('p1', { name: 'Otro Nombre' }, adminUser)).rejects.toThrow(
      'El nombre viene de la cuenta del cliente'
    );
  });

  it('should allow toggling isActive on participant linked to a client without changing name', async () => {
    mockRosterRepository.findById.mockResolvedValue({
      _id: 'p1',
      name: 'Carlos Ruiz',
      nameKey: 'carlos ruiz',
      userId: 'user_123',
      isActive: true
    });
    mockRosterRepository.updateById.mockResolvedValue({
      _id: 'p1',
      name: 'Carlos Ruiz',
      nameKey: 'carlos ruiz',
      userId: 'user_123',
      isActive: false
    });

    const result = await useCase.execute('p1', { isActive: false }, adminUser);
    expect(result.isActive).toBe(false);
    expect(mockRosterRepository.updateById).toHaveBeenCalledWith('p1', { isActive: false });
  });

  it('should throw RosterNameTaken (409) when renaming a manual participant to a name that already belongs to another manual participant', async () => {
    const currentParticipant = {
      _id: 'p1',
      name: 'Carlos Ruiz',
      nameKey: 'carlos ruiz',
      userId: null,
      isActive: true
    };
    mockRosterRepository.findById.mockResolvedValue(currentParticipant);

    // Otro participante manual ya tiene "ana lopez"
    mockRosterRepository.findManualByNameKeys.mockResolvedValue([
      { _id: 'p2', name: 'Ana López', nameKey: 'ana lopez', userId: null }
    ]);

    await expect(useCase.execute('p1', { name: '  Ana   López ' }, adminUser)).rejects.toThrow(RosterNameTaken);

    await expect(useCase.execute('p1', { name: '  Ana   López ' }, adminUser)).rejects.toThrow(
      'Ya existe un participante con ese nombre'
    );
  });

  it('should successfully update name and isActive when valid for manual participant', async () => {
    const currentParticipant = {
      _id: 'p1',
      name: 'Carlos Ruiz',
      nameKey: 'carlos ruiz',
      userId: null,
      isActive: true
    };
    mockRosterRepository.findById.mockResolvedValue(currentParticipant);
    mockRosterRepository.findManualByNameKeys.mockResolvedValue([]);
    mockRosterRepository.updateById.mockResolvedValue({
      _id: 'p1',
      name: 'Carlos Roberto Ruiz',
      nameKey: 'carlos roberto ruiz',
      isActive: false
    });

    const result = await useCase.execute('p1', { name: 'Carlos Roberto Ruiz', isActive: false }, adminUser);

    expect(result.isActive).toBe(false);
    expect(mockRosterRepository.updateById).toHaveBeenCalledWith('p1', {
      name: 'Carlos Roberto Ruiz',
      nameKey: 'carlos roberto ruiz',
      isActive: false
    });
  });

  it('should throw ValidationError if name is shorter than 2 characters', async () => {
    mockRosterRepository.findById.mockResolvedValue({
      _id: 'p1',
      name: 'Carlos',
      nameKey: 'carlos',
      userId: null
    });

    await expect(useCase.execute('p1', { name: 'A' }, adminUser)).rejects.toThrow(ValidationError);
  });
});
