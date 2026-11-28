import mongoose from 'mongoose';
import { config } from 'dotenv';
import { LoyaltyCardModel } from '../src/domains/loyalty/infrastructure/LoyaltyCardModel.js';

config({ quiet: true });

const MONGODB_URI = process.env.MONGODB_URI;

export async function runMigration() {
  if (!MONGODB_URI) {
    throw new Error('MONGODB_URI no definida en variables de entorno');
  }

  const isAlreadyConnected = mongoose.connection.readyState === 1;
  if (!isAlreadyConnected) {
    await mongoose.connect(MONGODB_URI);
  }

  console.log('--- Migración: Agregar campo version a tarjetas de fidelidad antiguas ---');

  const result = await LoyaltyCardModel.updateMany({ version: { $exists: false } }, { $set: { version: 0 } });

  const count = result.modifiedCount ?? result.nModified ?? 0;
  console.log(`Tarjetas actualizadas: ${count}`);

  if (!isAlreadyConnected) {
    await mongoose.disconnect();
  }

  return { updated: count };
}

// Ejecutar directamente si se llama desde CLI
const isDirectRun =
  process.argv[1] && process.argv[1].replace(/\\/g, '/').endsWith('scripts/migrate-loyalty-version.js');
if (isDirectRun) {
  runMigration()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Error en migración:', err);
      process.exit(1);
    });
}
