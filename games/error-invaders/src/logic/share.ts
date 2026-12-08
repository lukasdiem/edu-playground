/**
 * Share a set inside a link: JSON → deflate-raw → base64url, put in the URL fragment (`#set=…`).
 * The fragment never leaves the browser (it is not sent to the server), so a shared link reveals
 * nothing to anyone but the people it is sent to. Works offline.
 */
import { validateSetFile, type SetFile, type SetResult } from './sets.ts';

export const HASH_KEY = 'set';
/** Decompressed JSON larger than this is rejected (protects against compression bombs). */
const MAX_JSON_BYTES = 64 * 1024;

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

export async function encodeSet(file: SetFile): Promise<string> {
  const json = new TextEncoder().encode(JSON.stringify(file));
  const packed = await pipe(json, new CompressionStream('deflate-raw'), Number.POSITIVE_INFINITY);
  return toBase64Url(packed ?? new Uint8Array());
}

export async function decodeSet(encoded: string): Promise<SetResult> {
  const bytes = fromBase64Url(encoded);
  if (!bytes || bytes.length === 0) return { ok: false, error: { code: 'wrongFormat' } };
  const json = await pipe(bytes, new DecompressionStream('deflate-raw'), MAX_JSON_BYTES);
  if (!json) return { ok: false, error: { code: 'wrongFormat' } };
  let data: unknown;
  try {
    data = JSON.parse(new TextDecoder().decode(json));
  } catch {
    return { ok: false, error: { code: 'notJson' } };
  }
  return validateSetFile(data);
}

/** Read `#set=…` from a location hash; null if there is none. */
export function setParamFromHash(hash: string): string | null {
  return new URLSearchParams(hash.replace(/^#/, '')).get(HASH_KEY);
}

/** Build a share link from the current page URL (query and old fragment dropped). */
export function shareUrl(pageUrl: string, encoded: string): string {
  const url = new URL(pageUrl);
  url.search = '';
  url.hash = `${HASH_KEY}=${encoded}`;
  return url.toString();
}
