/**
 * Interface for Roster Participant repository.
 */
export class IRosterRepository {
  async findAll({ includeInactive: _includeInactive = true } = {}) {
    throw new Error('Method not implemented');
  }

  async findActive() {
    throw new Error('Method not implemented');
  }

  async findById(_id) {
    throw new Error('Method not implemented');
  }

  async findByUserId(_userId) {
    throw new Error('Method not implemented');
  }

  async findRosterByUserId(userId) {
    return await this.findByUserId(userId);
  }

  async findByNameKeys(_keys) {
    throw new Error('Method not implemented');
  }

  async findManualByNameKeys(_keys) {
    throw new Error('Method not implemented');
  }

  async insertMany(_entries) {
    throw new Error('Method not implemented');
  }

  async updateById(_id, _data) {
    throw new Error('Method not implemented');
  }

  async deleteById(_id) {
    throw new Error('Method not implemented');
  }

  async countActive() {
    throw new Error('Method not implemented');
  }

  async countTotal() {
    throw new Error('Method not implemented');
  }
}
