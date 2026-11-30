/**
 * Generates time slots from 09:00 to 18:30 in 30-min intervals
 * @returns {string[]} Array of 'HH:mm' strings
 */
export function generateSlots() {
  const slots = [];
  let hour = 9;
  let min = 0;

  while (hour < 18 || (hour === 18 && min <= 30)) {
    const hStr = hour.toString().padStart(2, '0');
    const mStr = min.toString().padStart(2, '0');
    slots.push(`${hStr}:${mStr}`);

    min += 30;
    if (min === 60) {
      hour++;
      min = 0;
    }
  }
  return slots;
}

/**
 * @param {string} time
 * @param {number} [durationMin]
 * @returns {string[]}
 */
export function slotsForDuration(time, durationMin) {
  const [hour, minute] = time.split(':').map(Number);
  const startsAt = hour * 60 + minute;
  const endsAt = startsAt + (Number.isFinite(durationMin) && durationMin > 0 ? durationMin : 30);
  return generateSlots().filter((slot) => {
    const [slotHour, slotMinute] = slot.split(':').map(Number);
    const slotStart = slotHour * 60 + slotMinute;
    return slotStart < endsAt && slotStart + 30 > startsAt;
  });
}

/**
 * @param {{ time: string, occupiedSlots?: string[], durationMin?: number, service?: { durationMin?: number }|null }} appointment
 * @returns {string[]}
 */
export function getOccupiedSlots(appointment) {
  return appointment.occupiedSlots?.length
    ? appointment.occupiedSlots
    : slotsForDuration(appointment.time, appointment.durationMin ?? appointment.service?.durationMin);
}
