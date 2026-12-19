import { articulos } from './articulos.ts';
import { presente } from './presente.ts';
import { satzbau } from './satzbau.ts';
import { serEstarHay } from './ser-estar-hay.ts';
import { regionOnTrip, type Region } from '../adaptive.ts';
import type { Topic, TopicId } from './types.ts';

/** Topics played by routing trains to stations. */
export const TOPICS: readonly Topic[] = [presente, serEstarHay, articulos];
/** Every topic on the start screen; "satzbau" is played by coupling wagons (see logic/coupling.ts). */
export const TOPIC_IDS: readonly TopicId[] = [...TOPICS.map((t) => t.id), satzbau.id];

export function topicById(id: TopicId): Topic {
  const t = [...TOPICS, satzbau].find((x) => x.id === id);
  if (!t) throw new Error(`unknown topic ${id}`);
  return t;
}

export function isCouplingTopic(id: TopicId): boolean {
  return id === satzbau.id;
}

export * from './types.ts';

/**
 * The region of a topic's next timetable. Each topic starts its journey somewhere else, so the
 * topics look different from the first train on, and every timetable moves on to the next region.
 */
export function regionOfTopic(topic: TopicId, lang: number, timetables: number): Region {
  return regionOnTrip(lang, timetables + Math.max(0, TOPIC_IDS.indexOf(topic)));
}
