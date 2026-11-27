/**
 * Masks a name for public display.
 * "Juan Pérez Gómez" → "Juan P."
 * "Carlos" → "Carlos"
 * "" | null | undefined → "Cliente" o fallback
 *
 * @param {string} [name]
 * @param {string} [fallback='Cliente']
 * @returns {string}
 */
export function maskName(name, fallback = 'Cliente') {
  if (!name || typeof name !== 'string' || !name.trim()) {
    return fallback;
  }
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) {
    return parts[0];
  }
  const firstName = parts[0];
  const secondInitial = parts[1][0]?.toUpperCase() || '';
  return secondInitial ? `${firstName} ${secondInitial}.` : firstName;
}

/**
 * Specifically for raffle compatibility.
 * Fallback is "Ganador".
 *
 * @param {string} [name]
 * @returns {string}
 */
export function maskWinnerName(name) {
  return maskName(name, 'Ganador');
}
