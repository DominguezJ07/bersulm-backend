import { randomInt } from 'node:crypto';
import { ForbiddenError } from '../../../shared/domain/DomainError.js';
import {
  RaffleNotFound,
  RaffleAlreadyCompleted,
  RaffleNotActive,
  RaffleNotYetFinished,
  RaffleNoParticipants
} from '../domain/RaffleErrors.js';

export class SpinRaffleUseCase {
  /**
   * @param {import('../domain/IRaffleRepository').IRaffleRepository} raffleRepository
   * @param {import('../domain/IRosterRepository').IRosterRepository} rosterRepository
   */
  constructor(raffleRepository, rosterRepository) {
    this.raffleRepository = raffleRepository;
    this.rosterRepository = rosterRepository;
  }

  async execute(id, adminUser) {
    if (!adminUser || adminUser.role !== 'admin') {
      throw new ForbiddenError('Admin privileges required');
    }

    const raffle = await this.raffleRepository.findById(id);
    if (!raffle) {
      throw new RaffleNotFound();
    }

    if (raffle.status === 'completed') {
      throw new RaffleAlreadyCompleted();
    }

    if (raffle.status === 'cancelled') {
      throw new RaffleNotActive('El sorteo está cancelado');
    }

    if (raffle.status !== 'active') {
      throw new RaffleNotActive();
    }

    const now = Date.now();
    const raffleTime = new Date(raffle.raffleDate).getTime();
    if (raffleTime > now) {
      throw new RaffleNotYetFinished();
    }

    const activeParticipants = await this.rosterRepository.findActive();
    if (!activeParticipants || activeParticipants.length === 0) {
      throw new RaffleNoParticipants('Agrega al menos un participante activo a la lista');
    }

    const pool = activeParticipants.map((p) => ({
      participantId: p._id.toString(),
      name: p.name,
      userId: p.userId ? p.userId.toString() : null,
      memberCode: p.memberCode || null
    }));

    const winnerIndex = randomInt(pool.length);
    const winner = pool[winnerIndex];

    const draw = {
      spunAt: new Date(now),
      spunBy: adminUser.id || adminUser._id,
      winnerIndex,
      poolSnapshot: pool.map(({ participantId, name, memberCode }) => ({
        participantId,
        name,
        memberCode: memberCode || null
      }))
    };

    const winnerData = {
      participantId: winner.participantId,
      name: winner.name,
      userId: winner.userId || null,
      memberCode: winner.memberCode || null
    };

    const updated = await this.raffleRepository.completeDraw(id, {
      winner: winnerData,
      winnerId: winner.userId || null,
      draw
    });

    if (!updated) {
      throw new RaffleAlreadyCompleted();
    }

    return { raffle: updated, winnerIndex, pool };
  }
}
