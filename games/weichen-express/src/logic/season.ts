/**
 * The picture follows the calendar: snow in winter (not in Andalucía), blossom in spring, dry fields in
 * summer, coloured leaves in autumn, lights for Navidad and marigolds and papel picado for the Día de
 * Muertos. Only the picture changes; tasks and difficulty stay the same.
 */

export const SEASONS = ['winter', 'spring', 'summer', 'autumn'] as const;
export type SeasonName = (typeof SEASONS)[number];
export const FESTIVALS = ['navidad', 'muertos'] as const;
export type Festival = (typeof FESTIVALS)[number];

export interface Season {
  name: SeasonName;
  festival: Festival | null;
}

/** Meteorological seasons of the northern hemisphere, plus two festivals. */
export function seasonOf(date: Date): Season {
  const m = date.getMonth() + 1;
  const d = date.getDate();
  const name: SeasonName = m === 12 || m <= 2 ? 'winter' : m <= 5 ? 'spring' : m <= 8 ? 'summer' : 'autumn';
  // Navidad: from 8 December (Inmaculada) to 6 January (Reyes). Día de Muertos: 28 October to 2 November.
  const festival: Festival | null = (m === 12 && d >= 8) || (m === 1 && d <= 6) ? 'navidad' : (m === 10 && d >= 28) || (m === 11 && d <= 2) ? 'muertos' : null;
  return { name, festival };
}

/** For a preview link such as `?season=spring` or `?season=muertos`; anything else is ignored. */
export function parseSeason(value: string | null): Season | null {
  if (!value) return null;
  if ((SEASONS as readonly string[]).includes(value)) return { name: value as SeasonName, festival: null };
  if (value === 'navidad') return { name: 'winter', festival: 'navidad' };
  if (value === 'muertos') return { name: 'autumn', festival: 'muertos' };
  return null;
}
