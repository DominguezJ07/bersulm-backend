import { jest } from '@jest/globals';
import { GetClientsSummaryUseCase } from '../../src/domains/auth/application/admin/GetClientsSummaryUseCase.js';

describe('GetClientsSummaryUseCase', () => {
  const mockUserRepository = {
    countClientsSummary: jest.fn()
  };
  const mockAppointmentRepository = {
    countActiveClientsLast90Days: jest.fn()
  };

  let useCase;

  beforeEach(() => {
    jest.clearAllMocks();
    useCase = new GetClientsSummaryUseCase(mockUserRepository, mockAppointmentRepository);
  });

  it('should return aggregated summary for clients and appointments in last 90 days', async () => {
    mockUserRepository.countClientsSummary.mockResolvedValue({
      totalClients: 150,
      newThisMonth: 12,
      blocked: 3,
      missingCodes: 5
    });
    mockAppointmentRepository.countActiveClientsLast90Days.mockResolvedValue(45);

    const result = await useCase.execute();

    expect(result).toEqual({
      totalClients: 150,
      newThisMonth: 12,
      activeLast90Days: 45,
      blocked: 3,
      missingCodes: 5
    });

    expect(mockUserRepository.countClientsSummary).toHaveBeenCalledTimes(1);
    expect(mockAppointmentRepository.countActiveClientsLast90Days).toHaveBeenCalledTimes(1);
  });
});
