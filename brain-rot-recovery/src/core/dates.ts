/** Calendar helpers working on local "YYYY-MM-DD" day keys. */

const pad = (n: number) => String(n).padStart(2, '0');

export function toLocalDate(epochMs: number): string {
  const d = new Date(epochMs);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Parse a day key as a local date at noon (noon avoids DST edge cases). */
export function parseLocalDate(day: string): Date {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y, m - 1, d, 12, 0, 0, 0);
}

export function addDays(day: string, delta: number): string {
  const d = parseLocalDate(day);
  d.setDate(d.getDate() + delta);
  return toLocalDate(d.getTime());
}

/** Whole days from `a` to `b` (b - a). */
export function diffDays(a: string, b: string): number {
  return Math.round((parseLocalDate(b).getTime() - parseLocalDate(a).getTime()) / 86_400_000);
}

/** Monday of the week containing `day` (ISO weeks). */
export function startOfWeek(day: string): string {
  const d = parseLocalDate(day);
  const dow = (d.getDay() + 6) % 7; // Monday = 0
  return addDays(day, -dow);
}

export function startOfMonth(day: string): string {
  return `${day.slice(0, 7)}-01`;
}

export function addMonths(monthStart: string, delta: number): string {
  const d = parseLocalDate(monthStart);
  d.setDate(1);
  d.setMonth(d.getMonth() + delta);
  return toLocalDate(d.getTime());
}

/** Days in [from, to] inclusive. */
export function daysBetween(from: string, to: string): string[] {
  const out: string[] = [];
  for (let d = from; diffDays(d, to) >= 0; d = addDays(d, 1)) out.push(d);
  return out;
}

export function today(now: number = Date.now()): string {
  return toLocalDate(now);
}
