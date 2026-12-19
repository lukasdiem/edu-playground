/**
 * Share a set inside a link (`#set=…`). The codec lives in `@edu/share`; this file adds the
 * Error Invaders set validation on top. The fragment never leaves the browser. Works offline.
 */
import { HASH_KEY as SHARE_KEY, decodeJson, encodeJson, paramFromHash, shareUrl as buildShareUrl } from '@edu/share';
import { validateSetFile, type SetFile, type SetResult } from './sets.ts';

export const HASH_KEY = SHARE_KEY;

export async function encodeSet(file: SetFile): Promise<string> {
  return encodeJson(file);
}

export async function decodeSet(encoded: string): Promise<SetResult> {
  const r = await decodeJson(encoded);
  if (!r.ok) return { ok: false, error: { code: r.error } };
  return validateSetFile(r.value);
}

/** Read `#set=…` from a location hash; null if there is none. */
export function setParamFromHash(hash: string): string | null {
  return paramFromHash(hash);
}

/** Build a share link from the current page URL (query and old fragment dropped). */
export function shareUrl(pageUrl: string, encoded: string): string {
  return buildShareUrl(pageUrl, encoded);
}
