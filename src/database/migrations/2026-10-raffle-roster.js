import mongoose from 'mongoose';
import { config } from 'dotenv';
import { normalizeName } from '../../domains/raffles/domain/RosterRules.js';
import { RaffleModel } from '../../domains/raffles/infrastructure/RaffleModel.js';
import { RosterParticipantModel } from '../../domains/raffles/infrastructure/RosterParticipantModel.js';
import { UserModel } from '../../domains/auth/infrastructure/UserModel.js';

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

  await RosterParticipantModel.syncIndexes();

  const activeRaffles = await RaffleModel.find({ status: 'active' }).lean();

  const candidatesMap = new Map();
  for (const raffle of activeRaffles) {
    for (const p of raffle.manualParticipants || []) {
      const trimmed = (p.name || '').trim();
      if (!trimmed) continue;
      const key = normalizeName(trimmed);
      if (!key) continue;

      if (!candidatesMap.has(key)) {
        candidatesMap.set(key, {
          name: trimmed,
          nameKey: key,
          userId: p.userId || null,
          memberCode: null,
          isActive: true
        });
      }
    }
  }

  const keys = Array.from(candidatesMap.keys());
  let imported = 0;
  let skipped = 0;

  if (keys.length > 0) {
    const existingDocs = await RosterParticipantModel.find({ nameKey: { $in: keys } }).lean();
    const existingKeySet = new Set(existingDocs.map((d) => d.nameKey));

    const toInsert = [];
    for (const [key, participant] of candidatesMap.entries()) {
      if (existingKeySet.has(key)) {
        skipped++;
      } else {
        toInsert.push(participant);
        imported++;
      }
    }

    if (toInsert.length > 0) {
      await RosterParticipantModel.insertMany(toInsert);
    }
  }

  console.log(`Importados ${imported}, omitidos ${skipped}`);

  // Completar memberCode para participantes con userId y sin memberCode
  const participantsWithoutCode = await RosterParticipantModel.find({
    userId: { $type: 'objectId' },
    $or: [{ memberCode: null }, { memberCode: { $exists: false } }]
  });

  let codesUpdated = 0;
  for (const p of participantsWithoutCode) {
    const user = await UserModel.findById(p.userId).select('memberCode').lean();
    if (user?.memberCode) {
      await RosterParticipantModel.updateOne({ _id: p._id }, { $set: { memberCode: user.memberCode } });
      codesUpdated++;
    }
  }

  if (codesUpdated > 0) {
    console.log(`Actualizados ${codesUpdated} códigos de socio en el roster`);
  }

  if (!isAlreadyConnected) {
    await mongoose.disconnect();
  }

  return { imported, skipped, codesUpdated };
}

if (process.argv[1]?.replace(/\\/g, '/').endsWith('migrations/2026-10-raffle-roster.js')) {
  runMigration()
    .then(() => {
      process.exit(0);
    })
    .catch((err) => {
      console.error('Error durante la migración del roster:', err);
      process.exit(1);
    });
}
