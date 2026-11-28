import mongoose from 'mongoose';
import { config } from 'dotenv';
import { UserModel } from '../../domains/auth/infrastructure/UserModel.js';
import { MongoMemberCodeGenerator } from '../../domains/auth/infrastructure/MongoMemberCodeGenerator.js';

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

  console.log('--- Migración: Códigos de Miembro para Clientes ---');

  // Crear o sincronizar índices (incluyendo el índice único parcial de memberCode)
  await UserModel.syncIndexes();

  const generator = new MongoMemberCodeGenerator();

  // Buscar clientes sin memberCode ordenados por createdAt ascendente
  const clientsWithoutCode = await UserModel.find({
    role: 'client',
    $or: [{ memberCode: null }, { memberCode: { $exists: false } }]
  })
    .sort({ createdAt: 1 })
    .lean();

  if (clientsWithoutCode.length === 0) {
    console.log('Asignados 0 códigos');
    if (!isAlreadyConnected) {
      await mongoose.disconnect();
    }
    return { assigned: 0 };
  }

  let firstCode = null;
  let lastCode = null;
  let count = 0;

  for (const client of clientsWithoutCode) {
    const code = await generator.next();
    const result = await UserModel.updateOne(
      { _id: client._id, memberCode: null },
      { $set: { memberCode: code } },
      { overwriteImmutable: true }
    );
    if (result.modifiedCount !== 1) continue;

    if (!firstCode) firstCode = code;
    lastCode = code;
    count++;
  }

  console.log(`Asignados ${count} códigos (desde ${firstCode} hasta ${lastCode})`);

  if (!isAlreadyConnected) {
    await mongoose.disconnect();
  }

  return { assigned: count, from: firstCode, to: lastCode };
}

if (process.argv[1]?.replace(/\\/g, '/').endsWith('migrations/2026-10-member-codes.js')) {
  runMigration()
    .then(() => {
      process.exit(0);
    })
    .catch((err) => {
      console.error('Error durante la migración de códigos de miembro:', err);
      process.exit(1);
    });
}
