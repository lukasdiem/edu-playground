import { defineGame } from '@edu/game-sdk';

export default defineGame({
  id: 'weichen-express',
  version: '0.1.0',
  status: 'experimental',
  title: { de: 'Weichen-Express', en: 'Switch Express' },
  summary: {
    de: 'Tipp den Bahnhof mit der richtigen spanischen Form an, damit jeder Zug dort ankommt: Verben, ser/estar/hay und Artikel. Im Rangierbahnhof koppelst du Wörter zu Sätzen.',
    en: 'Tap the station with the right Spanish form so every train gets there: verbs, ser/estar/hay and articles. In the shunting yard you couple words into sentences.',
  },
  tagline: { de: 'Spanische Formen per Weiche zustellen', en: 'Route trains to the right Spanish form' },
  subjects: ['language'],
  purposes: ['practice'],
  age: { min: 11, max: 18 },
  languages: ['de', 'en'],
  contentLanguage: 'es',
  topics: ['spanish', 'present-tense', 'ser-estar', 'articles', 'word-order'],
  offline: true,
  privacy: { stores: ['progress:session', 'settings:session'] },
  input: ['touch', 'mouse', 'keyboard'],
  estimatedMinutes: 6,
});
