import { articulos } from './articulos.ts';
import { presente } from './presente.ts';
import { serEstarHay } from './ser-estar-hay.ts';
import type { Topic, TopicId } from './types.ts';

export const TOPICS: readonly Topic[] = [presente, serEstarHay, articulos];
export const TOPIC_IDS: readonly TopicId[] = TOPICS.map((t) => t.id);

export function topicById(id: TopicId): Topic {
  const t = TOPICS.find((x) => x.id === id);
  if (!t) throw new Error(`unknown topic ${id}`);
  return t;
}

export * from './types.ts';
