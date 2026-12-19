/** Game manifest: the metadata the portal reads at build time. See docs/ARCHITECTURE.md. */

export const SUBJECTS = ['math', 'language', 'science', 'society', 'arts', 'logic'] as const;
export type Subject = (typeof SUBJECTS)[number];

export const PURPOSES = ['practice', 'discover', 'challenge', 'create'] as const;
export type Purpose = (typeof PURPOSES)[number];

export const INPUTS = ['touch', 'mouse', 'keyboard'] as const;
export type Input = (typeof INPUTS)[number];

export type UiLocale = 'de' | 'en';
export type LocalizedText = Record<UiLocale, string>;

/** `<what>:<where>`, e.g. `progress:session`. See StorageDeclaration for the places. */
/**
 * `<kind>:session`: kept in this tab only. `<kind>:device-opt-in`: also kept on the device, but only
 * after the student turned it on with a switch (decision 15).
 */
export type StorageDeclaration = `${string}:session` | `${string}:device-opt-in`;

export interface GameManifest {
  id: string;
  version: string;
  status: 'experimental' | 'beta' | 'stable';
  title: LocalizedText;
  summary: LocalizedText;
  /** A few words for the link preview card, e.g. "Formeln umformen mit Waagi" (at most 40 characters). */
  tagline?: LocalizedText;
  subjects: Subject[];
  purposes: Purpose[];
  age: { min: number; max: number };
  /** UI languages. */
  languages: UiLocale[];
  /** Language of the learning content, if it differs from the UI (BCP 47, e.g. `es`). */
  contentLanguage?: string;
  topics: string[];
  offline: boolean;
  privacy: { stores: StorageDeclaration[] };
  input: Input[];
  estimatedMinutes: number;
}

export type SchoolLevel = 'volksschule' | 'sek1' | 'sek2';

const LEVELS: { level: SchoolLevel; min: number; max: number }[] = [
  { level: 'volksschule', min: 6, max: 10 },
  { level: 'sek1', min: 10, max: 14 },
  { level: 'sek2', min: 14, max: 19 },
];

/** Austrian school levels an age range overlaps (boundaries count for the older level). */
export function schoolLevels(age: { min: number; max: number }): SchoolLevel[] {
  return LEVELS.filter((l) => age.min < l.max && age.max >= l.min).map((l) => l.level);
}

export const TAGLINE_MAX = 40;

const ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const SEMVER = /^\d+\.\d+\.\d+$/;

function checkText(errors: string[], field: string, text: LocalizedText | undefined): void {
  for (const lng of ['de', 'en'] as const) {
    if (!text || typeof text[lng] !== 'string' || text[lng].trim() === '') errors.push(`${field}.${lng} is missing`);
  }
}

/** Returns a list of problems; empty means valid. */
export function validateManifest(m: GameManifest): string[] {
  const errors: string[] = [];
  if (!ID.test(m.id)) errors.push('id must be kebab-case');
  if (!SEMVER.test(m.version)) errors.push('version must be x.y.z');
  checkText(errors, 'title', m.title);
  checkText(errors, 'summary', m.summary);
  if (m.tagline) {
    checkText(errors, 'tagline', m.tagline);
    for (const lng of ['de', 'en'] as const) if ((m.tagline[lng] ?? '').length > TAGLINE_MAX) errors.push(`tagline.${lng} must be at most ${TAGLINE_MAX} characters`);
  }
  if (m.subjects.length === 0) errors.push('subjects must not be empty');
  for (const s of m.subjects) if (!SUBJECTS.includes(s)) errors.push(`unknown subject: ${s}`);
  if (m.purposes.length === 0) errors.push('purposes must not be empty');
  for (const p of m.purposes) if (!PURPOSES.includes(p)) errors.push(`unknown purpose: ${p}`);
  for (const i of m.input) if (!INPUTS.includes(i)) errors.push(`unknown input: ${i}`);
  if (!m.input.includes('keyboard')) errors.push('every game must be playable with a keyboard');
  const { min, max } = m.age;
  if (!Number.isInteger(min) || !Number.isInteger(max) || min < 5 || max > 19 || min > max) {
    errors.push('age must be whole years between 5 and 19, min ≤ max');
  }
  if (!m.languages.includes('de') || !m.languages.includes('en')) errors.push('languages must include de and en');
  for (const s of m.privacy.stores) if (!/^[a-z-]+:(session|device-opt-in)$/.test(s)) errors.push(`invalid storage declaration: ${s}`);
  if (!(m.estimatedMinutes > 0)) errors.push('estimatedMinutes must be positive');
  return errors;
}

/** Identity function that validates the manifest; an invalid manifest fails the build. */
export function defineGame<const M extends GameManifest>(manifest: M): M {
  const errors = validateManifest(manifest);
  if (errors.length > 0) throw new Error(`Invalid manifest "${manifest.id}":\n- ${errors.join('\n- ')}`);
  return manifest;
}
