import { jest } from '@jest/globals';
import { MongoUserRepository } from '../../../src/domains/auth/infrastructure/MongoUserRepository.js';
import { UserModel } from '../../../src/domains/auth/infrastructure/UserModel.js';

describe('MongoUserRepository.assignMemberCodeIfMissing', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('guarda el código únicamente cuando falta y habilita overwriteImmutable para esa consulta', async () => {
    const userId = '507f1f77bcf86cd799439099';
    const memberCode = 'BS042';
    const findOneAndUpdate = jest.spyOn(UserModel, 'findOneAndUpdate').mockReturnValue({
      lean: jest.fn().mockResolvedValue({ _id: userId, role: 'client', memberCode })
    });

    const user = await new MongoUserRepository().assignMemberCodeIfMissing(userId, memberCode);

    expect(findOneAndUpdate).toHaveBeenCalledWith(
      { _id: userId, $or: [{ memberCode: null }, { memberCode: { $exists: false } }] },
      { $set: { memberCode } },
      { returnDocument: 'after', overwriteImmutable: true }
    );
    expect(user.memberCode).toBe(memberCode);
  });
});
