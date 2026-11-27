export class GetAllAppointmentsUseCase {
  constructor(appointmentRepository, userRepository) {
    this.appointmentRepository = appointmentRepository;
    this.userRepository = userRepository;
  }

  async execute({ page = 1, limit = 20, status = null, date = null, q = null, sort = 'recent' } = {}) {
    let userIds = null;

    if (q) {
      const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const users = await this.userRepository.search(escaped, 50);
      const ids = users.map((u) => u._id);
      if (!ids.length) {
        return { appointments: [], total: 0 };
      }
      userIds = ids;
    }

    const skip = (page - 1) * limit;
    const { appointments, total } = await this.appointmentRepository.findAll({
      skip,
      limit,
      status,
      date,
      userIds,
      sort
    });

    return { appointments, total };
  }
}
