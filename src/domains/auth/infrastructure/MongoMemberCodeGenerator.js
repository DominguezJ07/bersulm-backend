import { CounterModel } from '../../../shared/infrastructure/database/CounterModel.js';
import { IMemberCodeGenerator } from '../domain/IMemberCodeGenerator.js';
import { formatMemberCode } from '../domain/MemberCode.js';

export class MongoMemberCodeGenerator extends IMemberCodeGenerator {
  /**
   * Generates the next atomic member code.
   * @returns {Promise<string>}
   */
  async next() {
    const doc = await CounterModel.findOneAndUpdate(
      { _id: 'memberCode' },
      { $inc: { seq: 1 } },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );
    return formatMemberCode(doc.seq - 1);
  }
}
