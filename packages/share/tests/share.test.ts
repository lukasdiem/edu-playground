import { describe, expect, it } from 'vitest';
import { decodeJson, encodeJson, paramFromHash, shareUrl } from '../src/index.ts';

describe('share links', () => {
  it('round-trips JSON through a URL-safe string', async () => {
    const value = { title: 'Gleichungen – 4B', tasks: [{ eq: '2(x + 3) = 14', target: 'x' }] };
    const encoded = await encodeJson(value);
    expect(encoded).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(await decodeJson(encoded)).toEqual({ ok: true, value });
  });

  it('rejects garbage, empty input and oversized documents', async () => {
    expect(await decodeJson('')).toEqual({ ok: false, error: 'wrongFormat' });
    expect(await decodeJson('not base64!')).toEqual({ ok: false, error: 'wrongFormat' });
    expect(await decodeJson('AAAA')).toEqual({ ok: false, error: 'wrongFormat' });
    const big = await encodeJson({ text: 'a'.repeat(100_000) });
    expect(await decodeJson(big)).toEqual({ ok: false, error: 'wrongFormat' });
  });

  it('reads the fragment and builds a link without query or old fragment', () => {
    expect(paramFromHash('#set=abc')).toBe('abc');
    expect(paramFromHash('')).toBeNull();
    expect(shareUrl('https://example.org/g/?lang=de#old', 'abc')).toBe('https://example.org/g/#set=abc');
  });
});

describe('link previews and the share button', () => {
  it('meta tags: absolute image URL under the site base, escaped text', async () => {
    const { shareMetaTags } = await import('../src/meta.ts');
    const html = shareMetaTags({ title: 'Formel-Waage', description: 'A "quote" & <tag>', path: 'games/formel-waage/', imageAlt: 'Karte' });
    expect(html).toContain('<meta property="og:image" content="https://lukasdiem.github.io/edu-playground/games/formel-waage/share-card.png" />');
    expect(html).toContain('<meta property="og:url" content="https://lukasdiem.github.io/edu-playground/games/formel-waage/" />');
    expect(html).toContain('content="A &quot;quote&quot; &amp; &lt;tag&gt;"');
    expect(html).toContain('<meta name="twitter:card" content="summary_large_image" />');
  });

  it('uses the share sheet when there is one, otherwise copies text and link', async () => {
    const { shareLink } = await import('../src/index.ts');
    const data = { title: 'T', text: 'Formel-Waage: „4B“', url: 'https://x/#set=abc' };
    const shared: unknown[] = [];
    const copied: string[] = [];
    const clipboard = { writeText: async (s: string) => void copied.push(s) } as unknown as Clipboard;
    expect(await shareLink(data, { share: async (d) => void shared.push(d), canShare: () => true, clipboard })).toBe('shared');
    expect(shared).toEqual([data]);
    // No share sheet (desktop): copy both.
    expect(await shareLink(data, { clipboard } as unknown as Navigator)).toBe('copied');
    expect(copied).toEqual(['Formel-Waage: „4B“\nhttps://x/#set=abc']);
    // Closed the sheet: nothing else happens.
    const abort = async () => {
      throw new DOMException('closed', 'AbortError');
    };
    expect(await shareLink(data, { share: abort, canShare: () => true, clipboard })).toBe('cancelled');
  });
});
