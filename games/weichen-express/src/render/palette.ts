/**
 * Colours of the pixel world. The game world is an illustration in its own style (decision 17 in
 * docs/ARCHITECTURE.md), so these are art colours, not UI tokens; the UI around it uses tokens only.
 */
import type { Region } from '../logic/adaptive.ts';

export interface Palette {
  ground: [string, string, string, string, string];
  dirt: [string, string];
  flowers: string[];
  wall: string;
  wallShade: string;
  trim: string;
  roofLight: [string, string];
  roofDark: [string, string];
  roofLine: string;
  rock: [string, string, string];
  water: [string, string, string];
}

export const PALETTES: Record<Region, Palette> = {
  andalucia: {
    ground: ['#8a9a4a', '#97a752', '#a4b25c', '#b3bb68', '#c2c27a'],
    dirt: ['#c9a66b', '#bfa064'],
    flowers: ['#f4e04d', '#ffffff', '#b07cc6', '#e2475a'],
    wall: '#f4efe6',
    wallShade: '#d9d0c0',
    trim: '#2d5fb3',
    roofLight: ['#d06a3a', '#c45e30'],
    roofDark: ['#a84b24', '#9a431f'],
    roofLine: '#7a3418',
    rock: ['#8d8577', '#b5ad9f', '#6e675b'],
    water: ['#4f86b0', '#8cc3df', '#5e8fb0'],
  },
  castilla: {
    ground: ['#a89a52', '#b3a45c', '#bfae66', '#c9b870', '#d4c27c'],
    dirt: ['#c79c62', '#b98d55'],
    flowers: ['#e2475a', '#ffffff', '#f4e04d'],
    wall: '#efe2c4',
    wallShade: '#d6c49e',
    trim: '#8a5a3b',
    roofLight: ['#c4583a', '#b84f33'],
    roofDark: ['#9a3f26', '#8c3822'],
    roofLine: '#6e2a17',
    rock: ['#a0927a', '#c4b79c', '#7d705c'],
    water: ['#4f86b0', '#8cc3df', '#5e8fb0'],
  },
  galicia: {
    ground: ['#4c8a3c', '#579646', '#62a14f', '#70ac59', '#7eb765'],
    dirt: ['#8f7d55', '#7f6e4a'],
    flowers: ['#ffffff', '#f4e04d', '#c9a0dc'],
    wall: '#c9c6bd',
    wallShade: '#a9a59a',
    trim: '#5b6b75',
    roofLight: ['#56616b', '#4d5862'],
    roofDark: ['#3e4850', '#373f47'],
    roofLine: '#2a3137',
    rock: ['#8e9296', '#b4b8bb', '#6c7074'],
    water: ['#3f7aa6', '#86bcdc', '#4f86b0'],
  },
};

export const RAIL = { ballast: ['#8d8068', '#a19379', '#b3a58c'], ballastEdge: '#8f8169', sleeper: '#8a5a34', sleeperDark: '#5c3a1f', rail: '#5d636b', railLight: '#d9dde2' } as const;
export const AZULEJO = { blue: '#2d5fb3', white: '#f3efe6', ochre: '#e2a23a' } as const;
