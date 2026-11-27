import { jest } from '@jest/globals';
import mongoose from 'mongoose';
import { runMigration } from '../../../scripts/migrate-loyalty-version.js';
import { LoyaltyCardModel } from '../../../src/domains/loyalty/infrastructure/LoyaltyCardModel.js';

describe('scripts/migrate-loyalty-version.js', () => {
  beforeEach(() => {
    jest.restoreAllMocks();
  });

  it('actualiza tarjetas sin version usando updateMany con version: 0', async () => {
    jest.spyOn(mongoose, 'connect').mockResolvedValue(true);
    jest.spyOn(mongoose, 'disconnect').mockResolvedValue(true);

    const updateManySpy = jest.spyOn(LoyaltyCardModel, 'updateMany').mockResolvedValue({
      modifiedCount: 14
    });

    const result = await runMigration();

    expect(updateManySpy).toHaveBeenCalledWith({ version: { $exists: false } }, { $set: { version: 0 } });
    expect(result).toEqual({ updated: 14 });
  });

  it('es idempotente: si no hay tarjetas sin versión actualiza 0', async () => {
    jest.spyOn(mongoose, 'connect').mockResolvedValue(true);
    jest.spyOn(mongoose, 'disconnect').mockResolvedValue(true);

    const updateManySpy = jest.spyOn(LoyaltyCardModel, 'updateMany').mockResolvedValue({
      modifiedCount: 0
    });

    const result = await runMigration();

    expect(updateManySpy).toHaveBeenCalledWith({ version: { $exists: false } }, { $set: { version: 0 } });
    expect(result).toEqual({ updated: 0 });
  });
});
