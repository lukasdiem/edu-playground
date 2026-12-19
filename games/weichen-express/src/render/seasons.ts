/**
 * What the time of year changes in the picture (see logic/season.ts). Art colours like palette.ts,
 * under the pixel-art exception of decision 17.
 */
import type { Region } from '../logic/adaptive.ts';
import type { Season } from '../logic/season.ts';
import type { Palette } from './palette.ts';

export interface Look {
  palette(p: Palette): Palette;
  /** 0 = no snow; otherwise the share of ground under snow (noise threshold). */
  snow: number;
  /** Factor for flowers on the ground. */
  flowers: number;
  /** Fallen leaves on the ground. */
  leaves: string[];
  /** Furrow and two crop shades of the fields. */
  field: [string, string, string];
  /** Blossom dots in the tree crowns. */
  blossom: string[];
  /** Crown colours of deciduous trees (oaks) in autumn. */
  autumn: string[] | null;
  /** Deciduous trees without leaves. */
  bare: boolean;
  lights: boolean;
  papelPicado: boolean;
  marigolds: boolean;
  /** What drifts through the air (snowflakes, petals, leaves); empty for nothing. */
  fall: string[];
}

export function mixHex(a: string, b: string, t: number): string {
  const pa = Number.parseInt(a.slice(1), 16);
  const pb = Number.parseInt(b.slice(1), 16);
  const ch = (s: number): number => Math.round(((pa >> s) & 0xff) * (1 - t) + ((pb >> s) & 0xff) * t);
  return `#${((ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).padStart(6, '0')}`;
}

const tint = (p: Palette, to: string, t: number): Palette => ({
  ...p,
  ground: p.ground.map((c) => mixHex(c, to, t)) as Palette['ground'],
  dirt: p.dirt.map((c) => mixHex(c, to, t)) as Palette['dirt'],
});

const WHEAT: [string, string, string] = ['#b8923a', '#e3c25e', '#d4ae48'];
const SPROUTS: [string, string, string] = ['#7a6040', '#8fbf4a', '#7aa83e'];
const PLOUGHED: [string, string, string] = ['#6e5236', '#8a6a44', '#7d5f3d'];
const AUTUMN_OAK = ['#5a2e12', '#8a3f12', '#b65a1a', '#d9822b', '#f0b04a'];

export function lookFor(season: Season, region: Region): Look {
  const base: Look = {
    palette: (p) => p,
    snow: 0,
    flowers: 1,
    leaves: [],
    field: WHEAT,
    blossom: [],
    autumn: null,
    bare: false,
    lights: season.festival === 'navidad',
    papelPicado: season.festival === 'muertos',
    marigolds: season.festival === 'muertos',
    fall: [],
  };
  switch (season.name) {
    case 'winter': {
      // Snow on the meseta and in Galicia's hills; Andalucía stays green with ripe oranges.
      const snowy = region === 'castilla' || region === 'galicia' || region === 'pirineos';
      return {
        ...base,
        palette: (p) => tint(p, snowy ? '#9aa39a' : '#6f9a4a', snowy ? 0.35 : 0.15),
        snow: region === 'pirineos' ? 0.7 : region === 'castilla' ? 0.5 : region === 'galicia' ? 0.38 : 0,
        flowers: 0.3,
        field: snowy ? PLOUGHED : SPROUTS,
        bare: region === 'galicia',
        fall: snowy ? ['#ffffff', '#e8eef6'] : [],
      };
    }
    case 'spring':
      return {
        ...base,
        palette: (p) => tint(p, '#7fb04a', 0.2),
        flowers: 3,
        field: SPROUTS,
        blossom: ['#f7c6d9', '#ffffff', '#fbe3ec'],
        fall: ['#f7c6d9', '#ffffff'],
      };
    case 'summer':
      return { ...base, palette: (p) => tint(p, '#d8c47a', region === 'galicia' || region === 'pirineos' ? 0.12 : 0.3), flowers: 0.6 };
    case 'autumn':
      return {
        ...base,
        palette: (p) => tint(p, '#a88a4a', 0.18),
        leaves: ['#d9822b', '#b65a1a', '#f0b04a'],
        field: PLOUGHED,
        autumn: AUTUMN_OAK,
        fall: ['#d9822b', '#f0b04a', '#b65a1a'],
      };
  }
}
