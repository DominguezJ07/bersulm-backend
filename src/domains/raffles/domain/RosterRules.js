/**
 * Normalizes a name for comparison and uniqueness key:
 * trims, collapses multiple spaces into a single space,
 * converts to lowercase, and strips diacritics / accents.
 *
 * Example:
 * "  José   Pérez  " → "jose perez"
 * "Ana   López"      → "ana lopez"
 *
 * @param {string} name
 * @returns {string}
 */
export function normalizeName(name) {
  if (!name || typeof name !== 'string') return '';
  return name
    .trim()
    .replace(/\s+/g, ' ')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}
