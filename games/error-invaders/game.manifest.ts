import { defineGame } from '@edu/game-sdk';

export default defineGame({
  id: 'error-invaders',
  version: '0.1.0',
  status: 'experimental',
  title: { de: 'Error Invaders', en: 'Error Invaders' },
  summary: {
    de: 'Spanische Sätze fallen herunter. Triff das falsche Wort und lerne die Regel dazu.',
    en: 'Spanish sentences fall from the sky. Hit the wrong word and learn the rule behind it.',
  },
  tagline: { de: 'Fehler in spanischen Sätzen abschießen', en: 'Shoot down errors in Spanish sentences' },
  subjects: ['language'],
  purposes: ['practice', 'challenge'],
  age: { min: 11, max: 18 },
  languages: ['de', 'en'],
  contentLanguage: 'es',
  topics: ['spanish', 'ser-estar', 'gender', 'gustar', 'por-para', 'false-friends', 'accents'],
  offline: true,
  privacy: { stores: ['progress:session', 'teacher-sets:session', 'settings:session'] },
  input: ['touch', 'mouse', 'keyboard'],
  estimatedMinutes: 5,
});
