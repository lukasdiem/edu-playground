/** ser, estar or hay: identity and traits, place and state, or that something exists. */
import { pick, shuffle, type Rng } from '../rng.ts';
import type { Group, SerEstarCategory, Task, Topic } from './types.ts';

interface Item {
  text: string;
  answer: 'es' | 'son' | 'está' | 'están' | 'hay';
  category: SerEstarCategory;
  tier: 1 | 2 | 3;
}

export const SER_ESTAR_ITEMS: readonly Item[] = [
  // Tier 1: es / está / hay
  { text: 'Madrid ___ la capital de España.', answer: 'es', category: 'identity', tier: 1 },
  { text: 'Mi amiga ___ de Sevilla.', answer: 'es', category: 'origin', tier: 1 },
  { text: 'La casa ___ muy grande.', answer: 'es', category: 'trait', tier: 1 },
  { text: 'El tren ___ rojo.', answer: 'es', category: 'trait', tier: 1 },
  { text: 'Hoy ___ lunes.', answer: 'es', category: 'time', tier: 1 },
  { text: 'Mi padre ___ médico.', answer: 'es', category: 'identity', tier: 1 },
  { text: 'La estación ___ cerca del río.', answer: 'está', category: 'location', tier: 1 },
  { text: 'El museo ___ en el centro.', answer: 'está', category: 'location', tier: 1 },
  { text: 'Sevilla ___ en Andalucía.', answer: 'está', category: 'location', tier: 1 },
  { text: 'Ana ___ cansada hoy.', answer: 'está', category: 'state', tier: 1 },
  { text: 'La sopa ___ caliente.', answer: 'está', category: 'state', tier: 1 },
  { text: 'El profesor ___ enfermo.', answer: 'está', category: 'state', tier: 1 },
  { text: 'En la plaza ___ una fuente.', answer: 'hay', category: 'existence', tier: 1 },
  { text: '___ un tren a las diez.', answer: 'hay', category: 'existence', tier: 1 },
  { text: 'En mi calle ___ un supermercado.', answer: 'hay', category: 'existence', tier: 1 },
  { text: '___ mucha gente en la estación.', answer: 'hay', category: 'existence', tier: 1 },
  // Tier 2: plural forms join
  { text: 'Mis abuelos ___ de Austria.', answer: 'son', category: 'origin', tier: 2 },
  { text: 'Los naranjos ___ muy altos.', answer: 'son', category: 'trait', tier: 2 },
  { text: 'Las tapas ___ deliciosas.', answer: 'son', category: 'trait', tier: 2 },
  { text: 'Ana y Luis ___ hermanos.', answer: 'son', category: 'identity', tier: 2 },
  { text: 'Los niños ___ en el parque.', answer: 'están', category: 'location', tier: 2 },
  { text: 'Los billetes ___ en la mesa.', answer: 'están', category: 'location', tier: 2 },
  { text: 'Las ventanas ___ abiertas.', answer: 'están', category: 'state', tier: 2 },
  { text: 'Mis amigos ___ contentos.', answer: 'están', category: 'state', tier: 2 },
  { text: 'En el bosque ___ muchos árboles.', answer: 'hay', category: 'existence', tier: 2 },
  { text: '___ dos trenes en la vía.', answer: 'hay', category: 'existence', tier: 2 },
  { text: 'La playa ___ a diez minutos.', answer: 'está', category: 'location', tier: 2 },
  { text: 'Mi hermano ___ muy alto.', answer: 'es', category: 'trait', tier: 2 },
  // Tier 3: the tricky ones
  { text: 'La fiesta ___ en mi casa.', answer: 'es', category: 'event', tier: 3 },
  { text: 'La boda ___ en Granada.', answer: 'es', category: 'event', tier: 3 },
  { text: '___ las tres de la tarde.', answer: 'son', category: 'time', tier: 3 },
  { text: 'El libro ___ aburrido.', answer: 'es', category: 'trait', tier: 3 },
  { text: 'El café ___ frío. ¡Qué pena!', answer: 'está', category: 'state', tier: 3 },
  { text: 'La puerta ___ cerrada.', answer: 'está', category: 'state', tier: 3 },
  { text: '¿Dónde ___ el baño?', answer: 'está', category: 'location', tier: 3 },
  { text: '¿Dónde ___ mis llaves?', answer: 'están', category: 'location', tier: 3 },
  { text: '¿___ un banco por aquí?', answer: 'hay', category: 'existence', tier: 3 },
  { text: 'Los conciertos ___ en el teatro.', answer: 'son', category: 'event', tier: 3 },
];

const TIERS: Record<number, readonly number[]> = { 1: [1], 2: [1, 2], 3: [2, 3], 4: [2, 3], 5: [3] };

function labelSets(stations: number, maxTier: number): string[][] {
  switch (stations) {
    case 2:
      return maxTier >= 2 ? [['es', 'está'], ['está', 'hay'], ['son', 'están'], ['es', 'hay']] : [['es', 'está'], ['está', 'hay'], ['es', 'hay']];
    case 3:
      return maxTier >= 2 ? [['es', 'está', 'hay'], ['son', 'están', 'hay']] : [['es', 'está', 'hay']];
    case 4:
      return [['es', 'son', 'está', 'están']];
    default:
      return [['es', 'son', 'está', 'están', 'hay']];
  }
}

export const serEstarHay: Topic = {
  id: 'ser-estar-hay',
  maxStations: 5,
  group(level, stations, rng: Rng, avoid) {
    const tiers = TIERS[level] ?? [3];
    const maxTier = Math.max(...tiers);
    // A sign set needs at least two fitting sentences on this level.
    const sets = labelSets(stations, maxTier).filter((set) => SER_ESTAR_ITEMS.filter((i) => set.includes(i.answer) && tiers.includes(i.tier)).length >= 2);
    const labels = pick(rng, sets.length > 0 ? sets : labelSets(stations, 3));
    const pool = SER_ESTAR_ITEMS.filter((i) => labels.includes(i.answer) && (tiers.includes(i.tier) || sets.length === 0));
    const fresh = pool.filter((i) => !avoid.has(`ser-estar-hay:${i.text}`));
    const chosen = shuffle(rng, fresh.length >= 2 ? fresh : pool).slice(0, 3);
    const tasks: Task[] = chosen.map((i) => ({
      key: `ser-estar-hay:${i.text}`,
      cue: i.text,
      answer: i.answer,
      rule: { kind: 'serEstar', category: i.category, form: i.answer },
      hint: null,
    }));
    return { family: `ser-estar-hay:${labels.join('|')}`, labels: shuffle(rng, labels), tasks } satisfies Group;
  },
};
