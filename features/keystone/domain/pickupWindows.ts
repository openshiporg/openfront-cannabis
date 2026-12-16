/**
 * Pickup windows for online orders: half-hour slots inside the rule pack's operating hours, in the
 * premises' own time zone. The server regenerates the list when an order is placed, so a window the
 * shopper submits is only accepted if it is one the store would have offered.
 */
export const SLOT_MINUTES = 30;
export const LEAD_MINUTES = 45;
const DAYS_AHEAD = 2;
// Enough for every window of today and the next two days, so a later day can always be chosen.
const MAX_SLOTS = 144;

function zoneClock(timeZone: string) {
  return new Intl.DateTimeFormat('en-US', { timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

function offsetMs(instant: number, clock: Intl.DateTimeFormat) {
  const parts = clock.formatToParts(new Date(instant));
  const get = (type: string) => Number(parts.find(part => part.type === type)?.value);
  return Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'), get('second')) - Math.floor(instant / 1000) * 1000;
}

/** The instant at which the wall clock in `timeZone` reads `year-month-day` plus `minute` minutes after midnight. */
export function localInstant(year: number, month: number, day: number, minute: number, timeZone: string) {
  const wall = Date.UTC(year, month - 1, day, 0, minute);
  const clock = zoneClock(timeZone);
  let instant = wall - offsetMs(wall, clock);
  instant = wall - offsetMs(instant, clock);
  return new Date(instant);
}

function localDate(instant: number, timeZone: string) {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(instant));
  const get = (type: string) => Number(parts.find(part => part.type === type)?.value);
  return { year: get('year'), month: get('month'), day: get('day') };
}

export type PickupSlot = { start: string; end: string };

/** Slots that start at least LEAD_MINUTES from now and end by closing time (closing may be after midnight). */
export function pickupSlots(opensMinute: number, closesMinute: number, timeZone: string, now = new Date()): PickupSlot[] {
  const slots: PickupSlot[] = [];
  if (opensMinute === closesMinute || ![opensMinute, closesMinute].every(value => Number.isInteger(value) && value >= 0 && value < 1440)) return slots;
  const today = localDate(now.getTime(), timeZone);
  const clock = zoneClock(timeZone);
  const earliest = now.getTime() + LEAD_MINUTES * 60_000;
  const overnight = closesMinute < opensMinute;
  const closeAbs = overnight ? closesMinute + 1440 : closesMinute;
  // Overnight hours may still be running from yesterday. Keep the original slot cadence.
  for (let offset = overnight ? -1 : 0; offset <= DAYS_AHEAD && slots.length < MAX_SLOTS; offset += 1) {
    const base = Date.UTC(today.year, today.month - 1, today.day + offset);
    // Try both offsets around a clock change, earliest real instant first.
    // Round-trip each candidate to reject skipped times and repeated labels.
    const offsets = [...new Set([offsetMs(base - 86400000, clock), offsetMs(base + 3 * 86400000, clock)])].sort((a, b) => b - a);
    for (let minute = opensMinute; minute + SLOT_MINUTES <= closeAbs && slots.length < MAX_SLOTS; minute += SLOT_MINUTES) {
      const wall = base + minute * 60_000;
      for (const adjustment of offsets) {
        const start = wall - adjustment;
        if (start < earliest || offsetMs(start, clock) !== adjustment) continue;
        const end = start + SLOT_MINUTES * 60_000;
        const endWall = end + offsetMs(end, clock);
        if (endWall <= wall || endWall > base + closeAbs * 60_000) continue;
        slots.push({ start: new Date(start).toISOString(), end: new Date(end).toISOString() });
        break;
      }
    }
  }
  return slots;
}

/** Whole years between a calendar date of birth (YYYY-MM-DD) and `now`, or null when it is not a real past date. */
export function ageOnDate(dateOfBirth: string, now = new Date()): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateOfBirth);
  if (!match) return null;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const check = new Date(Date.UTC(year, month - 1, day));
  if (check.getUTCFullYear() !== year || check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day || check.getTime() > now.getTime()) return null;
  let age = now.getUTCFullYear() - year;
  if (now.getUTCMonth() + 1 < month || (now.getUTCMonth() + 1 === month && now.getUTCDate() < day)) age -= 1;
  return age;
}
