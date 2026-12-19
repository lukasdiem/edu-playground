/** Definite articles: el, la, los, las – with the endings that tell, and the exceptions that do not. */
import { pick, shuffle, type Rng } from '../rng.ts';
import type { ArticleCategory, Group, Hint, Task, Topic } from './types.ts';

interface Noun {
  noun: string;
  article: 'el' | 'la' | 'los' | 'las';
  category: ArticleCategory;
  tier: 1 | 2 | 3;
}

const n = (noun: string, article: Noun['article'], category: ArticleCategory, tier: Noun['tier']): Noun => ({ noun, article, category, tier });

export const NOUNS: readonly Noun[] = [
  ...['libro', 'gato', 'perro', 'vaso', 'plato', 'abuelo', 'hermano', 'cuaderno', 'bolígrafo'].map((w) => n(w, 'el', 'masc-o', 1)),
  ...['casa', 'mesa', 'silla', 'ventana', 'escuela', 'abuela', 'playa', 'naranja', 'fruta'].map((w) => n(w, 'la', 'fem-a', 1)),
  ...['libros', 'perros', 'trenes', 'lápices', 'amigos', 'billetes'].map((w) => n(w, 'los', 'plural-m', 2)),
  ...['casas', 'mesas', 'naranjas', 'estaciones', 'flores', 'amigas'].map((w) => n(w, 'las', 'plural-f', 2)),
  ...['estación', 'canción', 'ciudad', 'universidad', 'verdad'].map((w) => n(w, 'la', 'fem-suffix', 2)),
  ...['problema', 'tema', 'idioma', 'clima', 'programa'].map((w) => n(w, 'el', 'masc-ma', 3)),
  ...['mano', 'foto', 'moto', 'radio'].map((w) => n(w, 'la', 'exception-fem', 3)),
  ...['día', 'mapa', 'sofá', 'planeta'].map((w) => n(w, 'el', 'exception-masc', 3)),
  n('coche', 'el', 'ending-e', 3),
  n('parque', 'el', 'ending-e', 3),
  n('noche', 'la', 'ending-e', 3),
  n('calle', 'la', 'ending-e', 3),
  n('leche', 'la', 'ending-e', 3),
];

const TIERS: Record<number, readonly number[]> = { 1: [1], 2: [1, 2], 3: [2], 4: [2, 3], 5: [3] };

function labelSets(stations: number, tiers: readonly number[]): string[][] {
  const plural = tiers.some((t) => t >= 2);
  if (stations <= 2) return plural ? [['el', 'la'], ['los', 'las']] : [['el', 'la']];
  if (stations === 3) return [['el', 'la', 'los'], ['el', 'la', 'las']];
  return [['el', 'la', 'los', 'las']];
}

export const articulos: Topic = {
  id: 'articulos',
  maxStations: 4,
  group(level, stations, rng: Rng, avoid) {
    const tiers = TIERS[level] ?? [3];
    const sets = labelSets(stations, tiers).filter((set) => NOUNS.filter((x) => set.includes(x.article) && tiers.includes(x.tier)).length >= 2);
    const labels = pick(rng, sets.length > 0 ? sets : [['el', 'la']]);
    const pool = NOUNS.filter((x) => labels.includes(x.article) && tiers.includes(x.tier));
    const fresh = pool.filter((x) => !avoid.has(`articulos:${x.noun}`));
    const chosen = shuffle(rng, fresh.length >= 2 ? fresh : pool).slice(0, 3);
    const hints = level <= 2;
    const tasks: Task[] = chosen.map((x) => {
      const hint: Hint | null = hints ? { kind: 'number', plural: x.category.startsWith('plural') } : null;
      return { key: `articulos:${x.noun}`, cue: `___ ${x.noun}`, answer: x.article, rule: { kind: 'article', category: x.category, noun: x.noun, article: x.article }, hint };
    });
    return { family: `articulos:${labels.join('|')}`, labels: shuffle(rng, labels), tasks } satisfies Group;
  },
};
