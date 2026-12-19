/**
 * The generic part of a progress code (see "Progress codes" in docs/COMPLIANCE.md): a bit string is
 * packed into data symbols of Crockford's base 32 (no I, L, O, U) plus one check symbol, and shown in
 * groups of four, e.g. "1A2B-3C4D-5E6F". What the bits mean is up to each game.
 */

export const ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

/** Data symbols in the standard 12-symbol code (11 data + 1 check = 55 bits). */
export const DATA_SYMBOLS = 11;

/**
 * Weighted sum modulo 32 with odd weights 1, 3, 5, …: an odd weight times any change of one symbol
 * (−31…31, never 0) is never a multiple of 32, so every single wrong symbol is caught, including 0 ↔ Z,
 * which a modulus of 31 would miss. Swaps of neighbours are caught unless the two differ by exactly 16.
 */
export function checkSymbol(values: readonly number[]): number {
  return values.reduce((sum, v, i) => sum + v * (2 * i + 1), 0) % 32;
}

/** Writes `value` as `width` bits (clamped to what fits). */
export function bitsOf(value: number, width: number): string {
  const max = 2 ** width - 1;
  return Math.min(Math.max(0, Math.floor(value)), max)
    .toString(2)
    .padStart(width, "0");
}

/** Packs a bit string (at most dataSymbols × 5 bits) into a grouped code with a check symbol. */
export function bitsToCode(bits: string, dataSymbols = DATA_SYMBOLS): string {
  if (bits.length > dataSymbols * 5)
    throw new Error("too many bits for the code");
  const padded = bits.padEnd(dataSymbols * 5, "0");
  const values: number[] = [];
  for (let i = 0; i < dataSymbols; i++)
    values.push(parseInt(padded.slice(i * 5, i * 5 + 5), 2));
  values.push(checkSymbol(values));
  const code = values.map((v) => ALPHABET[v]).join("");
  return (code.match(/.{1,4}/g) ?? []).join("-");
}

/** Upper case, without spaces and dashes; O → 0 and I, L → 1 as in Crockford's base 32. */
export function normalizeCode(input: string): string {
  return input
    .toUpperCase()
    .replace(/[\s\-–_.]/g, "")
    .replace(/O/g, "0")
    .replace(/[IL]/g, "1");
}

export type CodeError = "empty" | "length" | "symbol" | "check";
export type BitsResult =
  | { ok: true; bits: string }
  | { ok: false; error: CodeError };

/** Reads a code typed by a student back into its bit string (dataSymbols × 5 bits). */
export function codeToBits(
  input: string,
  dataSymbols = DATA_SYMBOLS,
): BitsResult {
  const code = normalizeCode(input);
  if (code.length === 0) return { ok: false, error: "empty" };
  if (code.length !== dataSymbols + 1) return { ok: false, error: "length" };
  const values = [...code].map((c) => ALPHABET.indexOf(c));
  if (values.some((v) => v < 0)) return { ok: false, error: "symbol" };
  const data = values.slice(0, dataSymbols);
  if (checkSymbol(data) !== values[dataSymbols])
    return { ok: false, error: "check" };
  return {
    ok: true,
    bits: data.map((v) => v.toString(2).padStart(5, "0")).join(""),
  };
}
