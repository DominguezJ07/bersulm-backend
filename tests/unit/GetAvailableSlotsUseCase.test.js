import { jest } from '@jest/globals';
import { GetAvailableSlotsUseCase } from '../../src/domains/appointments/application/GetAvailableSlotsUseCase.js';

const mockRepository = {
  findByDate: jest.fn(),
  findBlockedSlots: jest.fn()
};

describe('GetAvailableSlotsUseCase', () => {
  let useCase;

  beforeEach(() => {
    jest.clearAllMocks();
    useCase = new GetAvailableSlotsUseCase(mockRepository);
  });

  it('should return all slots when none are booked or blocked', async () => {
    mockRepository.findByDate.mockResolvedValue([]);
    mockRepository.findBlockedSlots.mockResolvedValue([]);

    const slots = await useCase.execute('2026-06-15');
    expect(slots).toContain('09:00');
    expect(slots).toContain('18:30');
    expect(slots.length).toBe(20);
  });

  it('should exclude booked slots', async () => {
    mockRepository.findByDate.mockResolvedValue([
      { time: '10:00', status: 'confirmed' },
      { time: '10:30', status: 'confirmed' }
    ]);
    mockRepository.findBlockedSlots.mockResolvedValue([]);

    const slots = await useCase.execute('2026-06-15');
    expect(slots).not.toContain('10:00');
    expect(slots).not.toContain('10:30');
    expect(slots).toContain('09:00');
  });

  it.each([{ occupiedSlots: ['13:00', '13:30'] }, { durationMin: 60 }, { service: { durationMin: 60 } }])(
    'excluye las dos franjas de una cita de 60 minutos a las 13:00 (%j)',
    async (fields) => {
      mockRepository.findByDate.mockResolvedValue([{ time: '13:00', status: 'confirmed', ...fields }]);
      mockRepository.findBlockedSlots.mockResolvedValue([]);

      const slots = await useCase.execute('2026-06-15');

      expect(slots).not.toContain('13:00');
      expect(slots).not.toContain('13:30');
      expect(slots).toContain('14:00');
    }
  );

  it('should exclude cancelled slots from booking', async () => {
    mockRepository.findByDate.mockResolvedValue([{ time: '11:00', status: 'cancelled' }]);
    mockRepository.findBlockedSlots.mockResolvedValue([]);

    const slots = await useCase.execute('2026-06-15');
    expect(slots).toContain('11:00');
  });

  it('should exclude blocked slots', async () => {
    mockRepository.findByDate.mockResolvedValue([]);
    mockRepository.findBlockedSlots.mockResolvedValue(['12:00', '12:30']);

    const slots = await useCase.execute('2026-06-15');
    expect(slots).not.toContain('12:00');
    expect(slots).not.toContain('12:30');
  });

  it('should reject invalid date string or impossible date', async () => {
    await expect(useCase.execute('invalid-date')).rejects.toThrow('Fecha inválida');
    await expect(useCase.execute('2026-02-30')).rejects.toThrow('Fecha inválida');
  });

  it('should exclude past slots (+15 min) when date is today in America/Bogota', async () => {
    const { nowInTimezone } = await import('../../src/shared/domain/timezone.js');
    const { date: todayDate, time: nowTime } = nowInTimezone('America/Bogota');
    mockRepository.findByDate.mockResolvedValue([]);
    mockRepository.findBlockedSlots.mockResolvedValue([]);

    const slots = await useCase.execute(todayDate);
    const [h, m] = nowTime.split(':').map(Number);
    const minMinutes = h * 60 + m + 15;

    for (const slot of slots) {
      const [sh, sm] = slot.split(':').map(Number);
      expect(sh * 60 + sm).toBeGreaterThan(minMinutes);
    }
  });
});
