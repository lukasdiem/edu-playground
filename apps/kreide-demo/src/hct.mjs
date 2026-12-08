// Entry for vendor/hct.js: the slice of Material Color Utilities the tuner needs.
// Rebuild with `pnpm --filter kreide-demo vendor` after upgrading the library.
import { Hct, TonalPalette, argbFromHex, hexFromArgb } from '@material/material-color-utilities';

/** Tonal palette for a seed, with the chroma floor Kreide uses (see STYLE_GUIDE.md §2). */
export function tonalPalette(hex, minChroma) {
  const hct = Hct.fromInt(argbFromHex(hex));
  const p = TonalPalette.fromHueAndChroma(hct.hue, Math.max(hct.chroma, minChroma));
  const tones = {};
  for (const t of [10, 20, 30, 40, 50, 60, 70, 80, 90, 95]) tones[t] = hexFromArgb(p.tone(t));
  return tones;
}
