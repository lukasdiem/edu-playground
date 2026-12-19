import { defineGame } from '@edu/game-sdk';

export default defineGame({
  id: 'weichen-express',
  version: '0.1.0',
  status: 'experimental',
  title: { de: 'Weichen-Express', en: 'Switch Express' },
  summary: {
    de: 'Stell die Weichen, damit jeder Zug zum Bahnhof mit der richtigen spanischen Form fährt: Verben, ser/estar/hay und Artikel.',
    en: 'Set the switches so every train reaches the station with the right Spanish form: verbs, ser/estar/hay and articles.',
  },
  tagline: { de: 'Spanische Formen per Weiche zustellen', en: 'Route trains to the right Spanish form' },
  subjects: ['language'],
  purposes: ['practice'],
  age: { min: 11, max: 18 },
  languages: ['de', 'en'],
  contentLanguage: 'es',
  topics: ['spanish', 'present-tense', 'ser-estar', 'articles'],
  offline: true,
  privacy: { stores: ['progress:session', 'settings:session'] },
  input: ['touch', 'mouse', 'keyboard'],
  estimatedMinutes: 6,
});
