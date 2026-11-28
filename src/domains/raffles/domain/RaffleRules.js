import { maskWinnerName } from '../../../shared/domain/maskName.js';

export { maskWinnerName };

/**
 * @param {{ name?: string, memberCode?: string|null }} [winner]
 * @returns {{ winnerDisplayName: string, memberCode: string|null }}
 */
export function mapPublicRaffleWinner(winner) {
  const memberCode = winner?.memberCode || null;
  const winnerDisplayName = maskWinnerName(winner?.name) + (memberCode ? ` · ${memberCode}` : '');
  return { winnerDisplayName, memberCode };
}

/**
 * Computes the lifecycle phase of a raffle:
 * 'cancelled' | 'completed' | 'scheduled' | 'ready'
 *
 * @param {object} raffle
 * @param {Date|string|number} [now=new Date()]
 * @returns {'cancelled' | 'completed' | 'scheduled' | 'ready'}
 */
export function computePhase(raffle, now = new Date()) {
  if (!raffle) return 'scheduled';
  if (raffle.status === 'cancelled') return 'cancelled';
  if (raffle.status === 'completed') return 'completed';

  const end = new Date(raffle.raffleDate).getTime();
  const current = now instanceof Date ? now.getTime() : new Date(now).getTime();

  return end > current ? 'scheduled' : 'ready';
}

/**
 * Determines whether participants can be edited in a raffle:
 * Participantes editables ⇔ raffle.status === 'active' (no 'completed' ni 'cancelled').
 *
 * @param {object} raffle
 * @returns {boolean}
 */
export function canEditParticipants(raffle) {
  return Boolean(raffle && raffle.status === 'active');
}
