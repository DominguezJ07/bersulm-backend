import { jest } from '@jest/globals';
import { SetBirthdayUseCase } from '../../../src/domains/auth/application/SetBirthdayUseCase.js';
import { MongoUserRepository } from '../../../src/domains/auth/infrastructure/MongoUserRepository.js';
import { UserModel } from '../../../src/domains/auth/infrastructure/UserModel.js';

describe('Registro de cumpleaños', () => {
  const userId = '507f1f77bcf86cd799439011';
  const birthday = { month: 11, day: 27 };
  let useCase;
  let findOneAndUpdate;

  beforeEach(() => {
    useCase = new SetBirthdayUseCase(new MongoUserRepository());
    findOneAndUpdate = jest.spyOn(UserModel, 'findOneAndUpdate');
  });

  afterEach(() => jest.restoreAllMocks());

  it('guarda cumpleaños y bloqueo en la misma actualización, incluso para un perfil antiguo', async () => {
    findOneAndUpdate.mockReturnValue({ lean: jest.fn().mockResolvedValue({ _id: userId, birthday }) });

    await expect(useCase.execute(userId, birthday)).resolves.toEqual({ birthday });
    expect(findOneAndUpdate).toHaveBeenCalledWith(
      { _id: userId, birthdayLockedAt: null },
      [{ $set: { birthday, birthdayLockedAt: { $ifNull: ['$birthdayLockedAt', '$$NOW'] } } }],
      { returnDocument: 'after', updatePipeline: true }
    );
  });

  it('devuelve 409 si el cliente intenta editar un cumpleaños bloqueado', async () => {
    findOneAndUpdate.mockReturnValue({ lean: jest.fn().mockResolvedValue(null) });
    jest.spyOn(UserModel, 'findById').mockReturnValue({ lean: jest.fn().mockResolvedValue({ _id: userId, birthday }) });

    await expect(useCase.execute(userId, { month: 11, day: 28 })).rejects.toMatchObject({
      statusCode: 409,
      message: 'Tu cumpleaños ya fue registrado. Si necesitas corregirlo, pídelo en la barbería.'
    });
  });

  it('permite al administrador corregir un cumpleaños bloqueado', async () => {
    const corrected = { month: 11, day: 28 };
    findOneAndUpdate.mockReturnValue({ lean: jest.fn().mockResolvedValue({ _id: userId, birthday: corrected }) });

    await expect(useCase.execute(userId, corrected, { isAdmin: true })).resolves.toEqual({ birthday: corrected });
    expect(findOneAndUpdate).toHaveBeenCalledWith({ _id: userId }, expect.any(Array), expect.any(Object));
  });
});
