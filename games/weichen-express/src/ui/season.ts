import { parseSeason, seasonOf, type Season } from '../logic/season.ts';

/** The season of today, or the one named in the address (`?season=winter`, e.g. for a preview). */
export function currentSeason(): Season {
  return parseSeason(new URLSearchParams(window.location.search).get('season')) ?? seasonOf(new Date());
}
