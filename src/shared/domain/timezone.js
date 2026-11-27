/**
 * Returns the current date and time in the specified timezone using Intl.
 * @param {string} [tz='America/Bogota']
 * @returns {{ date: string, time: string }} date as 'YYYY-MM-DD', time as 'HH:mm'
 */
export function nowInTimezone(tz = 'America/Bogota') {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: tz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  });

  const parts = formatter.formatToParts(new Date());
  const get = (type) => parts.find((p) => p.type === type)?.value;

  const year = get('year');
  const month = get('month');
  const day = get('day');
  let hour = get('hour') || '00';
  if (hour === '24') hour = '00';
  const minute = get('minute') || '00';

  return {
    date: `${year}-${month}-${day}`,
    time: `${hour.padStart(2, '0')}:${minute.padStart(2, '0')}`
  };
}
