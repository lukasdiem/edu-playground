/**
 * QR codes for share links, drawn as one SVG path. Encoding uses `qrcode-generator` (MIT, bundled,
 * no runtime requests). Error correction M survives a photo of a projector; very long links fall
 * back to L. A link that does not fit any QR code returns null.
 */
import qrcode from 'qrcode-generator';

export interface QrCode {
  /** Modules per side, without the quiet zone. */
  size: number;
  /** SVG path data for the dark modules, in module units (viewBox `-4 -4 size+8 size+8`). */
  path: string;
  /** More than about 80 modules per side: hard to photograph from the back of a classroom. */
  dense: boolean;
}

/** QR version 15 has 77 modules per side; beyond that, phones struggle at a distance. */
export const DENSE_FROM = 78;
/** The quiet zone a QR code needs around it, in modules. */
export const QUIET_ZONE = 4;

export function qrCode(text: string): QrCode | null {
  for (const level of ['M', 'L'] as const) {
    const qr = qrcode(0, level);
    qr.addData(text, 'Byte');
    try {
      qr.make();
    } catch {
      continue; // Too long for this level.
    }
    const size = qr.getModuleCount();
    let path = '';
    for (let y = 0; y < size; y++) {
      // One rectangle per horizontal run of dark modules keeps the path short.
      for (let x = 0; x < size; ) {
        if (!qr.isDark(y, x)) {
          x++;
          continue;
        }
        let run = 1;
        while (x + run < size && qr.isDark(y, x + run)) run++;
        path += `M${x} ${y}h${run}v1h-${run}z`;
        x += run;
      }
    }
    return { size, path, dense: size >= DENSE_FROM };
  }
  return null;
}

/** The QR code as an `<svg>` string, dark modules in `currentColor` on a transparent ground. */
export function qrSvg(code: QrCode, label: string): string {
  const box = code.size + 2 * QUIET_ZONE;
  const esc = label.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-${QUIET_ZONE} -${QUIET_ZONE} ${box} ${box}" role="img" aria-label="${esc}" shape-rendering="crispEdges"><path fill="currentColor" d="${code.path}"/></svg>`;
}
