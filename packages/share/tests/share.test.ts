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
