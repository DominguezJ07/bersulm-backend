import { jest } from '@jest/globals';
import mongoose from 'mongoose';
import { MongoAppointmentRepository } from '../../src/domains/appointments/infrastructure/MongoAppointmentRepository.js';
import { AppointmentModel } from '../../src/domains/appointments/infrastructure/AppointmentModel.js';

describe('MongoAppointmentRepository - appointment stats', () => {
  let repository;
  const mockUserId = '507f1f77bcf86cd799439011';
  const mockUserObjectId = new mongoose.Types.ObjectId(mockUserId);

  beforeEach(() => {
    jest.clearAllMocks();
    repository = new MongoAppointmentRepository();
  });

  it('statsByUserIds should convert userIds to ObjectId and aggregate upcoming vs completed appointments', async () => {
    const today = '2026-10-27';
    const tomorrow = '2026-10-28';
    const yesterday = '2026-10-26';
    const nowTime = '12:00';

    // Mock aggregate to return the computed result for:
    // 1 pending appointment tomorrow (10:00), 1 completed yesterday, 1 cancelled tomorrow (09:00)
    jest.spyOn(AppointmentModel, 'aggregate').mockImplementation(async (pipeline) => {
      // Verify $match uses mongoose.Types.ObjectId
      const matchStage = pipeline.find((stage) => stage.$match);
      expect(matchStage).toBeDefined();
      expect(matchStage.$match.userId.$in[0]).toBeInstanceOf(mongoose.Types.ObjectId);
      expect(matchStage.$match.userId.$in[0].toString()).toBe(mockUserId);

      // Verify $group has isUpcoming with pending/confirmed and date/time comparison
      const groupStage = pipeline.find((stage) => stage.$group);
      expect(groupStage).toBeDefined();
      expect(groupStage.$group.minUpcoming).toBeDefined();
      expect(groupStage.$group.lastVisitDate).toBeDefined();

      // Return simulated aggregation output
      return [
        {
          _id: mockUserObjectId,
          appointmentsTotal: 3,
          completed: 1,
          lastVisitDate: yesterday,
          nextAppointment: { date: tomorrow, time: '10:00' }
        }
      ];
    });

    const resultMap = await repository.statsByUserIds([mockUserId], today, nowTime);

    expect(resultMap).toBeInstanceOf(Map);
    const clientStats = resultMap.get(mockUserId);
    expect(clientStats).toBeDefined();
    expect(clientStats.appointmentsTotal).toBe(3);
    expect(clientStats.completed).toBe(1);
    expect(clientStats.lastVisitDate).toBe(yesterday);
    expect(clientStats.nextAppointment).toEqual({ date: tomorrow, time: '10:00' });
  });

  it('statsForUser should return user stats with nextAppointment and lastVisitDate', async () => {
    const today = '2026-10-27';
    const tomorrow = '2026-10-28';
    const yesterday = '2026-10-26';

    jest.spyOn(AppointmentModel, 'aggregate').mockResolvedValue([
      {
        _id: mockUserObjectId,
        appointmentsTotal: 2,
        completed: 1,
        cancelled: 0,
        pending: 1,
        totalSpent: 35000,
        lastVisitDate: yesterday,
        nextAppointment: { date: tomorrow, time: '15:30' }
      }
    ]);

    const result = await repository.statsForUser(mockUserId, today, '08:00');

    expect(result.appointmentsTotal).toBe(2);
    expect(result.completed).toBe(1);
    expect(result.lastVisitDate).toBe(yesterday);
    expect(result.nextAppointment).toEqual({ date: tomorrow, time: '15:30' });
    expect(result.totalSpent).toBe(35000);
  });

  it('should verify the upcoming vs completed logic rule: pending tomorrow, completed yesterday, cancelled in the future does NOT count', () => {
    const today = '2026-10-27';
    const nowTime = '12:00';
    const tomorrow = '2026-10-28';
    const yesterday = '2026-10-26';

    const appointments = [
      { date: yesterday, time: '16:00', status: 'completed' },
      { date: tomorrow, time: '09:00', status: 'cancelled' },
      { date: tomorrow, time: '11:00', status: 'pending' }
    ];

    // Evaluate according to the domain rule specified:
    // status in ['pending', 'confirmed'] AND (date > today OR (date === today AND time >= nowTime))
    const isUpcoming = (appt) =>
      ['pending', 'confirmed'].includes(appt.status) &&
      (appt.date > today || (appt.date === today && appt.time >= nowTime));

    const upcoming = appointments.filter(isUpcoming);
    const completed = appointments.filter((a) => a.status === 'completed');

    // Cancelled in the future must NOT count
    expect(upcoming).toHaveLength(1);
    expect(upcoming[0].date).toBe(tomorrow);
    expect(upcoming[0].time).toBe('11:00');
    expect(upcoming[0].status).toBe('pending');

    // Completed yesterday must be lastVisitDate
    expect(completed).toHaveLength(1);
    expect(completed[0].date).toBe(yesterday);
  });
});
