import { ValidationError, ForbiddenError, NotFoundError } from '../../../shared/domain/DomainError.js';
import { normalizeName } from '../domain/RosterRules.js';

export class AddRosterParticipantsUseCase {
  /**
   * @param {import('../domain/IRosterRepository').IRosterRepository} rosterRepository
   * @param {import('../../auth/domain/IUserRepository').IUserRepository} [userRepository]
   */
  constructor(rosterRepository, userRepository = null) {
    this.rosterRepository = rosterRepository;
    this.userRepository = userRepository;
  }

  async execute({ names, userId } = {}, user) {
    if (!user || user.role !== 'admin') {
      throw new ForbiddenError('Admin privileges required');
    }

    const skipped = [];
    const validEntries = [];

    // 1. Manejo con userId (cliente vinculado)
    if (userId) {
      if (!this.userRepository) {
        throw new Error('UserRepository is required to resolve userId');
      }
      const userFound = await this.userRepository.findById(userId);
      if (!userFound) {
        throw new NotFoundError('Usuario no encontrado');
      }

      const existingByUserId = await this.rosterRepository.findByUserId(userFound._id?.toString() || userId);
      if (existingByUserId) {
        skipped.push({ name: userFound.name, reason: 'ya está en la lista' });
      } else {
        const userName = (userFound.name || '').trim();
        const normKey = normalizeName(userName);
        if (!userName || userName.length > 60 || !normKey) {
          skipped.push({ name: userName || '(sin nombre)', reason: 'inválido' });
        } else {
          validEntries.push({
            name: userName,
            nameKey: normKey,
            userId: userFound._id?.toString() || userId,
            memberCode: userFound.memberCode || null,
            isActive: true,
            createdBy: user.id || user._id || null
          });
        }
      }
    }

    // 2. Manejo con names (escrito a mano / texto libre)
    if (names) {
      const namesList = Array.isArray(names) ? names : [names];
      if (namesList.length > 200) {
        throw new ValidationError('Máximo 200 participantes por petición');
      }

      const manualBatchKeys = new Set();
      const manualCandidates = [];

      for (const raw of namesList) {
        const trimmed = typeof raw === 'string' ? raw.trim().replace(/\s+/g, ' ') : '';
        const normKey = normalizeName(trimmed);

        if (!trimmed || trimmed.length > 60 || !normKey) {
          skipped.push({ name: raw, reason: 'inválido' });
          continue;
        }

        if (manualBatchKeys.has(normKey)) {
          skipped.push({ name: trimmed, reason: 'duplicado' });
        } else {
          manualBatchKeys.add(normKey);
          manualCandidates.push({
            name: trimmed,
            nameKey: normKey
          });
        }
      }

      if (manualCandidates.length > 0) {
        // Solo valida contra duplicados que NO tengan userId (escritos a mano)
        const existingManual = await this.rosterRepository.findManualByNameKeys(Array.from(manualBatchKeys));
        const dbManualKeySet = new Set(existingManual.map((p) => p.nameKey));

        for (const cand of manualCandidates) {
          if (dbManualKeySet.has(cand.nameKey)) {
            skipped.push({ name: cand.name, reason: 'duplicado' });
          } else {
            validEntries.push({
              name: cand.name,
              nameKey: cand.nameKey,
              userId: null,
              memberCode: null,
              isActive: true,
              createdBy: user.id || user._id || null
            });
          }
        }
      }
    }

    let added = [];
    if (validEntries.length > 0) {
      const inserted = await this.rosterRepository.insertMany(validEntries);
      added = inserted.map((doc) => ({
        _id: doc._id,
        name: doc.name,
        memberCode: doc.memberCode || null
      }));
    }

    return { added, skipped };
  }
}
