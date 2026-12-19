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
  valencia: {
    ground: ['#7f9a4c', '#8ca856', '#99b460', '#a9bd6c', '#bcc67e'],
    dirt: ['#d9bf86', '#cdb27a'],
    flowers: ['#f4e04d', '#ffffff', '#f08a3c', '#e2475a'],
    wall: '#f7f3ea',
    wallShade: '#ddd5c6',
    trim: '#3f8f9c',
    roofLight: ['#d9b66a', '#cfa95c'],
    roofDark: ['#b38c45', '#a67f3c'],
    roofLine: '#7d5f2a',
    rock: ['#a99f8c', '#cbc2b0', '#857c6a'],
    water: ['#3f8fb8', '#93d1e6', '#55a0c4'],
  },
  pirineos: {
    ground: ['#3f7a3c', '#4a8645', '#56924f', '#649d5a', '#74a866'],
    dirt: ['#7d7462', '#6d6554'],
    flowers: ['#ffffff', '#f4e04d', '#7f8fe0', '#e27ab0'],
    wall: '#a8a294',
    wallShade: '#8c8678',
    trim: '#6e4a2a',
    roofLight: ['#4f5860', '#47505a'],
    roofDark: ['#384048', '#323940'],
    roofLine: '#252b31',
    rock: ['#8a8f94', '#b7bcc0', '#686d72'],
    water: ['#3a77a8', '#8fc6e4', '#4a86b4'],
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
