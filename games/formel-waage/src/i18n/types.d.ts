import 'i18next';
import type de from './de.json';

// German is the source of truth for keys: a wrong key is a type error.
declare module 'i18next' {
  interface CustomTypeOptions {
    resources: { translation: typeof de };
  }
}
