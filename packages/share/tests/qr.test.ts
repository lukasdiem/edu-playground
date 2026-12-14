import { describe, expect, it } from 'vitest';
import { DENSE_FROM, qrCode, qrSvg } from '../src/qr.ts';

const link = (n: number): string => `https://lukasdiem.github.io/edu-playground/games/formel-waage/#set=${'a'.repeat(n)}`;

describe('QR codes for share links', () => {
  it('draws a typical teacher link as a code that is easy to photograph', () => {
    const code = qrCode(link(260));
    expect(code).not.toBeNull();
    expect(code?.dense).toBe(false);
    // The top-left finder pattern starts with a full row of seven dark modules.
    expect(code?.path.startsWith('M0 0h7v1h-7z')).toBe(true);
  });

  it('grows with the link, flags dense codes and gives up when a link does not fit', () => {
    const small = qrCode(link(50));
    const large = qrCode(link(1200));
    expect(small && large && large.size > small.size).toBe(true);
    expect(large?.dense).toBe(true);
    expect(large?.size).toBeGreaterThanOrEqual(DENSE_FROM);
    expect(qrCode(link(4000))).toBeNull();
  });

  it('renders an SVG with a quiet zone and an escaped label', () => {
    const code = qrCode(link(10));
    if (!code) throw new Error('no code');
    const svg = qrSvg(code, 'QR-Code für „A & B“');
    expect(svg).toContain(`viewBox="-4 -4 ${code.size + 8} ${code.size + 8}"`);
    expect(svg).toContain('aria-label="QR-Code für „A &amp; B“"');
    expect(svg).toContain('fill="currentColor"');
  });
});
