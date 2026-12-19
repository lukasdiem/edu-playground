/** Present tense: regular -ar/-er/-ir verbs, then stem changes and irregular verbs. */
import { pick, shuffle, type Rng } from '../rng.ts';
import { PERSONS, type Group, type Hint, type Person, type Rule, type Task, type Topic } from './types.ts';

type Forms = Record<Person, string>;

const ENDINGS: Record<'ar' | 'er' | 'ir', Forms> = {
  ar: { yo: 'o', tu: 'as', el: 'a', nosotros: 'amos', vosotros: 'áis', ellos: 'an' },
  er: { yo: 'o', tu: 'es', el: 'e', nosotros: 'emos', vosotros: 'éis', ellos: 'en' },
  ir: { yo: 'o', tu: 'es', el: 'e', nosotros: 'imos', vosotros: 'ís', ellos: 'en' },
};

export function conjugateRegular(infinitive: string): Forms {
  const cls = infinitive.slice(-2) as 'ar' | 'er' | 'ir';
  const stem = infinitive.slice(0, -2);
  const e = ENDINGS[cls];
  return { yo: stem + e.yo, tu: stem + e.tu, el: stem + e.el, nosotros: stem + e.nosotros, vosotros: stem + e.vosotros, ellos: stem + e.ellos };
}

interface Verb {
  infinitive: string;
  /** Rest of a sentence after the verb, fitting every subject. */
  rest: string;
  /** Only for verbs that are not regular. */
  forms?: Forms;
  /** Stem change, e.g. `e → ie`; persons with the change are all but nosotros/vosotros. */
  change?: string;
}

export const REGULAR: readonly Verb[] = [
  { infinitive: 'hablar', rest: 'español en clase.' },
  { infinitive: 'cantar', rest: 'en el coro.' },
  { infinitive: 'bailar', rest: 'flamenco en la fiesta.' },
  { infinitive: 'estudiar', rest: 'para el examen.' },
  { infinitive: 'trabajar', rest: 'en un restaurante.' },
  { infinitive: 'escuchar', rest: 'música por la tarde.' },
  { infinitive: 'comer', rest: 'paella los domingos.' },
  { infinitive: 'beber', rest: 'zumo de naranja.' },
  { infinitive: 'leer', rest: 'un libro en el tren.' },
  { infinitive: 'aprender', rest: 'español en Sevilla.' },
  { infinitive: 'vivir', rest: 'cerca de la estación.' },
  { infinitive: 'escribir', rest: 'una postal a la abuela.' },
  { infinitive: 'abrir', rest: 'la ventana.' },
];

export const IRREGULAR: readonly Verb[] = [
  { infinitive: 'tener', rest: 'un perro.', forms: { yo: 'tengo', tu: 'tienes', el: 'tiene', nosotros: 'tenemos', vosotros: 'tenéis', ellos: 'tienen' }, change: 'e → ie' },
  { infinitive: 'querer', rest: 'un helado.', forms: { yo: 'quiero', tu: 'quieres', el: 'quiere', nosotros: 'queremos', vosotros: 'queréis', ellos: 'quieren' }, change: 'e → ie' },
  { infinitive: 'empezar', rest: 'a las ocho.', forms: { yo: 'empiezo', tu: 'empiezas', el: 'empieza', nosotros: 'empezamos', vosotros: 'empezáis', ellos: 'empiezan' }, change: 'e → ie' },
  { infinitive: 'poder', rest: 'venir mañana.', forms: { yo: 'puedo', tu: 'puedes', el: 'puede', nosotros: 'podemos', vosotros: 'podéis', ellos: 'pueden' }, change: 'o → ue' },
  { infinitive: 'dormir', rest: 'en el tren.', forms: { yo: 'duermo', tu: 'duermes', el: 'duerme', nosotros: 'dormimos', vosotros: 'dormís', ellos: 'duermen' }, change: 'o → ue' },
  { infinitive: 'jugar', rest: 'al fútbol.', forms: { yo: 'juego', tu: 'juegas', el: 'juega', nosotros: 'jugamos', vosotros: 'jugáis', ellos: 'juegan' }, change: 'u → ue' },
  { infinitive: 'pedir', rest: 'una pizza.', forms: { yo: 'pido', tu: 'pides', el: 'pide', nosotros: 'pedimos', vosotros: 'pedís', ellos: 'piden' }, change: 'e → i' },
  { infinitive: 'hacer', rest: 'los deberes.', forms: { yo: 'hago', tu: 'haces', el: 'hace', nosotros: 'hacemos', vosotros: 'hacéis', ellos: 'hacen' } },
  { infinitive: 'salir', rest: 'de casa a las siete.', forms: { yo: 'salgo', tu: 'sales', el: 'sale', nosotros: 'salimos', vosotros: 'salís', ellos: 'salen' } },
  { infinitive: 'ir', rest: 'a la playa.', forms: { yo: 'voy', tu: 'vas', el: 'va', nosotros: 'vamos', vosotros: 'vais', ellos: 'van' } },
  { infinitive: 'ser', rest: 'de Viena.', forms: { yo: 'soy', tu: 'eres', el: 'es', nosotros: 'somos', vosotros: 'sois', ellos: 'son' } },
];

export const PRONOUN: Record<Person, string> = { yo: 'yo', tu: 'tú', el: 'él / ella', nosotros: 'nosotros', vosotros: 'vosotros', ellos: 'ellos / ellas' };

/** Sentence subjects that are not pronouns, so the person has to be worked out. */
export const SUBJECTS: Record<Person, readonly string[]> = {
  yo: ['Yo'],
  tu: ['Tú'],
  el: ['Ana', 'Mi hermano', 'El profesor'],
  nosotros: ['Pablo y yo', 'Mi amiga y yo'],
  vosotros: ['Tú y Marta', 'Vosotras'],
  ellos: ['Mis padres', 'Los niños', 'Ana y Luis'],
};

export function formsOf(verb: Verb): Forms {
  return verb.forms ?? conjugateRegular(verb.infinitive);
}

function ruleFor(verb: Verb, person: Person): Rule {
  const form = formsOf(verb)[person];
  if (!verb.forms) return { kind: 'ending', person, infinitive: verb.infinitive, ending: `-${ENDINGS[verb.infinitive.slice(-2) as 'ar' | 'er' | 'ir'][person]}`, form };
  if (verb.change) return { kind: 'stem', person, infinitive: verb.infinitive, change: verb.change, form };
  return { kind: 'irregular', person, infinitive: verb.infinitive, form };
}

interface LevelPlan {
  verbs: readonly Verb[];
  persons: readonly Person[];
  /** Share of trains that carry a sentence instead of "person · verb". */
  sentences: number;
  hint: boolean;
}

function plan(level: number): LevelPlan {
  const noVos = PERSONS.filter((p) => p !== 'vosotros');
  switch (level) {
    case 1:
      return { verbs: REGULAR, persons: noVos, sentences: 0, hint: true };
    case 2:
      return { verbs: REGULAR, persons: PERSONS, sentences: 0, hint: true };
    case 3:
      return { verbs: REGULAR, persons: PERSONS, sentences: 0.6, hint: false };
    case 4:
      return { verbs: [...REGULAR, ...IRREGULAR], persons: PERSONS, sentences: 0.6, hint: false };
    default:
      return { verbs: IRREGULAR, persons: PERSONS, sentences: 0.8, hint: false };
  }
}

function cueFor(rng: Rng, verb: Verb, person: Person, sentence: boolean): string {
  if (!sentence) return `${PRONOUN[person]} · ${verb.infinitive}`;
  return `${pick(rng, SUBJECTS[person])} ___ ${verb.rest} (${verb.infinitive})`;
}

export const presente: Topic = {
  id: 'presente',
  maxStations: 5,
  group(level, stations, rng, avoid) {
    const p = plan(level);
    const fresh = p.verbs.filter((v) => !avoid.has(`presente:${v.infinitive}`));
    const verb = pick(rng, fresh.length > 0 ? fresh : p.verbs);
    const forms = formsOf(verb);
    // The signs show forms of one verb, so the person decides, not the verb.
    const persons = shuffle(rng, p.persons).slice(0, Math.min(stations, p.persons.length));
    const trains = shuffle(rng, persons).slice(0, Math.min(3, Math.max(2, persons.length - 1)));
    const tasks: Task[] = trains.map((person) => {
      const hint: Hint | null = p.hint ? { kind: 'person', person } : null;
      return {
        key: `presente:${verb.infinitive}:${person}`,
        cue: cueFor(rng, verb, person, rng() < p.sentences),
        answer: forms[person],
        rule: ruleFor(verb, person),
        hint,
      };
    });
    const labels = shuffle(rng, persons.map((x) => forms[x]));
    return { family: `presente:${verb.infinitive}`, labels, tasks } satisfies Group;
  },
};
