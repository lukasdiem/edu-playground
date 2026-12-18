import { defineGame } from '@edu/game-sdk';

export default defineGame({
  id: 'formel-waage',
  version: '0.1.0',
  status: 'experimental',
  title: { de: 'Formel-Waage', en: 'Formula Balance' },
  summary: {
    de: 'Forme Gleichungen und Formeln Schritt für Schritt um. Waagi prüft jeden Schritt und erklärt, warum er erlaubt ist.',
    en: 'Rearrange equations and formulas step by step. Waagi checks every step and explains why it is allowed.',
  },
  tagline: { de: 'Formeln umformen mit Waagi', en: 'Rearrange formulas with Waagi' },
  subjects: ['math'],
  purposes: ['practice', 'challenge'],
  age: { min: 12, max: 16 },
  languages: ['de', 'en'],
  topics: ['equations', 'formulas', 'fractions'],
  offline: true,
  privacy: { stores: ['progress:session', 'progress:device-opt-in', 'teacher-sets:session', 'settings:session'] },
  input: ['touch', 'mouse', 'keyboard'],
  estimatedMinutes: 10,
});
