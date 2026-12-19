/**
 * Share a small JSON document inside a link: JSON → deflate-raw → base64url, put in the URL
 * fragment (`#set=…`). The fragment never leaves the browser (it is not sent to the server), so a
 * shared link reveals nothing to anyone but the people it is sent to. Works offline.
 * Decoded data is untrusted: callers validate it.
 */

export const HASH_KEY = 'set';
/** Decompressed JSON larger than this is rejected (protects against compression bombs). */
export const MAX_JSON_BYTES = 64 * 1024;

export type DecodeResult = { ok: true; value: unknown } | { ok: false; error: 'wrongFormat' | 'notJson' };

function toBase64Url(bytes: Uint8Array): string {
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(text: string): Uint8Array | null {
  if (!/^[A-Za-z0-9_-]*$/.test(text)) return null;
  try {
    const bin = atob(text.replace(/-/g, '+').replace(/_/g, '/'));
    return Uint8Array.from(bin, (c) => c.charCodeAt(0));
  } catch {
    return null;
  }
}

async function pipe(bytes: Uint8Array, transform: CompressionStream | DecompressionStream, limit: number): Promise<Uint8Array | null> {
  const stream = new Blob([bytes as BlobPart]).stream().pipeThrough(transform);
  const reader = stream.getReader();
  const parts: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > limit) {
        await reader.cancel();
        return null;
      }
      parts.push(value);
    }
  } catch {
    return null;
  }
  const out = new Uint8Array(size);
  let offset = 0;
  for (const p of parts) {
    out.set(p, offset);
    offset += p.byteLength;
  }
  return out;
}

export async function encodeJson(value: unknown): Promise<string> {
  const json = new TextEncoder().encode(JSON.stringify(value));
  const packed = await pipe(json, new CompressionStream('deflate-raw'), Number.POSITIVE_INFINITY);
  return toBase64Url(packed ?? new Uint8Array());
}

export async function decodeJson(encoded: string, maxBytes = MAX_JSON_BYTES): Promise<DecodeResult> {
  const bytes = fromBase64Url(encoded);
  if (!bytes || bytes.length === 0) return { ok: false, error: 'wrongFormat' };
  const json = await pipe(bytes, new DecompressionStream('deflate-raw'), maxBytes);
  if (!json) return { ok: false, error: 'wrongFormat' };
  try {
    return { ok: true, value: JSON.parse(new TextDecoder().decode(json)) as unknown };
  } catch {
    return { ok: false, error: 'notJson' };
  }
}

/** Read `#set=…` from a location hash; null if there is none. */
export function paramFromHash(hash: string, key = HASH_KEY): string | null {
  return new URLSearchParams(hash.replace(/^#/, '')).get(key);
}

/** Build a share link from the current page URL (query and old fragment dropped). */
export function shareUrl(pageUrl: string, encoded: string, key = HASH_KEY): string {
  const url = new URL(pageUrl);
  url.search = '';
  url.hash = `${key}=${encoded}`;
  return url.toString();
}

export interface ShareData {
  title: string;
  /** What is shared, in a sentence, e.g. "Formel-Waage: „Formeln 4B“ – 6 Aufgaben". */
  text: string;
  url: string;
}

/**
 * Share a link with a text saying what it is. Phones and tablets open their share sheet; elsewhere
 * text and link are copied together. `cancelled`: the person closed the share sheet.
 */
export async function shareLink(data: ShareData, nav: Pick<Navigator, 'share' | 'canShare' | 'clipboard'> = navigator): Promise<'shared' | 'copied' | 'cancelled' | 'failed'> {
  if (typeof nav.share === 'function' && (typeof nav.canShare !== 'function' || nav.canShare(data))) {
    try {
      await nav.share(data);
      return 'shared';
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return 'cancelled';
      // Fall through to copying (e.g. NotAllowedError without a user gesture).
    }
  }
  try {
    await nav.clipboard.writeText(`${data.text}\n${data.url}`);
    return 'copied';
  } catch {
    return 'failed';
  }
}
