export class IReviewRepository {
  /** @returns {Promise<Review>} */
  async create(_reviewData) {
    throw new Error('Not implemented');
  }

  /** @returns {Promise<Review[]>} */
  async findApproved({ limit: _limit, skip: _skip }) {
    throw new Error('Not implemented');
  }

  /** @returns {Promise<{ reviews: Review[], total: number }>} */
  async findPending({ skip: _skip, limit: _limit }) {
    throw new Error('Not implemented');
  }

  /** @returns {Promise<Review|null>} */
  async findById(_id) {
    throw new Error('Not implemented');
  }

  /** @returns {Promise<Review>} */
  async updateStatus(_id, _status) {
    throw new Error('Not implemented');
  }

  /** @returns {Promise<void>} */
  async delete(_id) {
    throw new Error('Not implemented');
  }

  /** @returns {Promise<Review|null>} */
  async findByUserAndAppointment(_userId, _appointmentId) {
    throw new Error('Not implemented');
  }

  /** @returns {Promise<number>} */
  async getAverageRating() {
    throw new Error('Not implemented');
  }

  /**
   * @param {string} _userId
   * @returns {Promise<Array<{ _id: string, rating: number, comment: string, status: string, createdAt: Date }>>}
   */
  async findByUser(_userId) {
    throw new Error('Not implemented');
  }
}
