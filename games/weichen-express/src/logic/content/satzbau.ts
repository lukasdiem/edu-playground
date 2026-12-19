/**
 * Word order ("Satzbau"): each sentence is a train of wagons, one word or short phrase per wagon. The
 * student couples them in the right order behind the engine. Spanish word order is often free, so a
 * sentence can have more than one right order (a time phrase at the start or at the end).
 *
 * Wagons are written as they stand in the middle of a sentence (lower case except names); the UI adds
 * the capital letter and the punctuation for the finished sentence. The German and English meaning of
 * each sentence is in the i18n resources under `satzbau.<id>`.
 */
import { pick, type Rng } from '../rng.ts';
import type { Group, OrderCategory, Task, Topic } from './types.ts';

export interface Sentence {
  id: string;
  level: 1 | 2 | 3 | 4 | 5;
  category: OrderCategory;
  /** The wagons in the main right order. */
  words: readonly string[];
  /** Other right orders, as indexes into `words`. */
  also?: readonly (readonly number[])[];
  question?: boolean;
  /** A wagon that does not belong (higher levels): a typical wrong form. */
  decoy?: string;
}

const s = (id: string, level: Sentence['level'], category: OrderCategory, words: string[], extra: Partial<Pick<Sentence, 'also' | 'question' | 'decoy'>> = {}): Sentence => ({ id, level, category, words, ...extra });

export const SENTENCES: readonly Sentence[] = [
  // Level 1: who – does – what; adjectives after the noun.
  s('ana-manzana', 1, 'svo', ['Ana', 'come', 'una manzana']),
  s('hermano-perro', 1, 'svo', ['mi hermano', 'tiene', 'un perro']),
  s('ella-libro', 1, 'svo', ['ella', 'lee', 'un libro']),
  s('vivimos-madrid', 1, 'svo', ['nosotros', 'vivimos', 'en Madrid']),
  s('casa-blanca', 1, 'adjective', ['tengo', 'una casa', 'blanca']),
  s('coche-rojo', 1, 'adjective', ['es', 'un coche', 'rojo']),
  s('gato-negro', 1, 'adjective', ['Luis', 'tiene', 'un gato', 'negro']),
  // Level 2: no before the verb, questions, ir a + infinitive.
  s('no-frances', 2, 'negation', ['yo', 'no', 'hablo', 'francés']),
  s('no-carne', 2, 'negation', ['Pablo', 'no', 'come', 'carne']),
  s('no-tele', 2, 'negation', ['mis padres', 'no', 'ven', 'la tele']),
  s('donde-vives', 2, 'question', ['dónde', 'vives', 'tú'], { question: true }),
  s('que-haces', 2, 'question', ['qué', 'haces', 'hoy'], { question: true }),
  s('cuando-empieza', 2, 'question', ['cuándo', 'empieza', 'la clase'], { question: true }),
  s('voy-comer', 2, 'irA', ['voy', 'a', 'comer', 'pizza']),
  s('vamos-pelicula', 2, 'irA', ['vamos', 'a', 'ver', 'una película']),
  // Level 3: time phrases at the start or the end; gustar.
  s('manana-madrid', 3, 'time', ['mañana', 'voy', 'a Madrid'], { also: [[1, 2, 0]] }),
  s('sabados-futbol', 3, 'time', ['los sábados', 'juego', 'al fútbol'], { also: [[1, 2, 0]] }),
  s('verano-playa', 3, 'time', ['en verano', 'vamos', 'a la playa'], { also: [[1, 2, 0]] }),
  s('gusta-chocolate', 3, 'gustar', ['me', 'gusta', 'el chocolate']),
  s('gustan-flores', 3, 'gustar', ['a mi madre', 'le', 'gustan', 'las flores']),
  s('gustan-perros', 3, 'gustar', ['nos', 'gustan', 'los perros']),
  s('no-gusta-cafe', 3, 'gustar', ['no', 'me', 'gusta', 'el café']),
  // Level 4: object and reflexive pronouns before the conjugated verb.
  s('lo-compro', 4, 'pronoun', ['lo', 'compro', 'mañana'], { also: [[2, 0, 1]], decoy: 'le' }),
  s('la-veo', 4, 'pronoun', ['la', 'veo', 'en el colegio'], { decoy: 'le' }),
  s('no-lo-se', 4, 'pronoun', ['no', 'lo', 'sé'], { decoy: 'sabe' }),
  s('te-llamo', 4, 'pronoun', ['te', 'llamo', 'esta tarde'], { also: [[2, 0, 1]] }),
  s('me-levanto', 4, 'reflexive', ['me', 'levanto', 'a las siete'], { also: [[2, 0, 1]], decoy: 'se' }),
  s('se-ducha', 4, 'reflexive', ['mi hermana', 'se', 'ducha', 'por la noche'], { also: [[3, 0, 1, 2]], decoy: 'me' }),
  s('como-te-llamas', 4, 'reflexive', ['cómo', 'te', 'llamas'], { question: true }),
  // Level 5: two pronouns, longer sentences, a wagon that does not belong.
  s('se-lo-doy', 5, 'double', ['se', 'lo', 'doy', 'a Marta'], { also: [[3, 0, 1, 2]], decoy: 'le' }),
  s('no-se-lo-digo', 5, 'double', ['no', 'se', 'lo', 'digo', 'a nadie'], { decoy: 'le' }),
  s('me-lo-prestas', 5, 'double', ['me', 'lo', 'prestas', 'mañana'], { question: true, also: [[3, 0, 1, 2]], decoy: 'te' }),
  s('abuela-explica', 5, 'double', ['mi abuela', 'siempre', 'me', 'lo', 'explica'], { also: [[0, 2, 3, 4, 1]], decoy: 'le' }),
  s('ayer-no-la-vi', 5, 'pronoun', ['ayer', 'no', 'la', 'vi', 'en clase'], { also: [[1, 2, 3, 4, 0]], decoy: 'veo' }),
  s('nos-lo-cuenta', 5, 'double', ['el profesor', 'nos', 'lo', 'cuenta', 'otra vez'], { decoy: 'les' }),
];

export function sentenceById(id: string): Sentence {
  const found = SENTENCES.find((x) => x.id === id);
  if (!found) throw new Error(`unknown sentence ${id}`);
  return found;
}

/** Every right order of a sentence, as lists of wagon texts. */
export function rightOrders(x: Sentence): string[][] {
  return [[...x.words], ...(x.also ?? []).map((order) => order.map((i) => x.words[i] ?? ''))];
}

/** The finished sentence as it is written: capital letter and punctuation added. */
export function written(words: readonly string[], question = false): string {
  const text = words.join(' ');
  const capital = text.charAt(0).toUpperCase() + text.slice(1);
  return question ? `¿${capital}?` : `${capital}.`;
}

/** Sentences for a level: the level itself, with a few from the level below for variety. */
function poolFor(level: number): Sentence[] {
  const exact = SENTENCES.filter((x) => x.level === level);
  return exact.length > 0 ? [...exact, ...SENTENCES.filter((x) => x.level === level - 1)] : SENTENCES.filter((x) => x.level <= level);
}

export const satzbau: Topic = {
  id: 'satzbau',
  maxStations: 1,
  group(level, _stations, rng: Rng, avoid) {
    const pool = poolFor(level);
    const fresh = pool.filter((x) => !avoid.has(`satzbau:${x.id}`));
    const x = pick(rng, fresh.length > 0 ? fresh : pool);
    const task: Task = {
      key: `satzbau:${x.id}`,
      cue: x.words.join(' · '),
      answer: written(x.words, x.question),
      rule: { kind: 'order', category: x.category, sentence: written(x.words, x.question) },
      hint: null,
    };
    return { family: `satzbau:${x.category}`, labels: [], tasks: [task] } satisfies Group;
  },
};
