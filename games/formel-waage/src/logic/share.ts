/** Teacher sets in a link (`#set=…`), using the shared codec. The fragment never reaches a server. */
import { decodeJson, encodeJson } from '@edu/share';
import { validateSetFile, type Result, type SetError, type SetFile } from './sets.ts';

export const encodeSet = (file: SetFile): Promise<string> => encodeJson(file);

export async function decodeSet(encoded: string): Promise<Result<SetFile, SetError>> {
  const r = await decodeJson(encoded);
  if (!r.ok) return { ok: false, error: { code: r.error } };
  return validateSetFile(r.value);
}
