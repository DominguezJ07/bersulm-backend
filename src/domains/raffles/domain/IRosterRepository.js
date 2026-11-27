/**
 * Interface for Roster Participant repository.
 */
export class IRosterRepository {
  async findAll({ includeInactive = true } = {}) {
    throw new Error('Method not implemented');
  }

  async findActive() {
    throw new Error('Method not implemented');
  }

  async findById(id) {
    throw new Error('Method not implemented');
  }

  async findByUserId(userId) {
    throw new Error('Method not implemented');
  }

  async findRosterByUserId(userId) {
    return await this.findByUserId(userId);
  }

  async findByNameKeys(keys) {
    throw new Error('Method not implemented');
  }

  async findManualByNameKeys(keys) {
    throw new Error('Method not implemented');
  }

  async insertMany(entries) {
    throw new Error('Method not implemented');
  }

  async updateById(id, data) {
    throw new Error('Method not implemented');
  }

  async deleteById(id) {
    throw new Error('Method not implemented');
  }

  async countActive() {
    throw new Error('Method not implemented');
  }

  async countTotal() {
    throw new Error('Method not implemented');
  }
}
