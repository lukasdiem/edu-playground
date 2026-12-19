import { describe, expect, it } from "vitest";
import {
  ALPHABET,
  bitsOf,
  bitsToCode,
  codeToBits,
  normalizeCode,
} from "../src/index.ts";

describe("progress code", () => {
  it("round trips any bit string", () => {
    for (const bits of ["", "1", "0001", "1".repeat(55), "1010".repeat(13)]) {
      const r = codeToBits(bitsToCode(bits));
      expect(r).toEqual({ ok: true, bits: bits.padEnd(55, "0") });
    }
  });

  it("is twelve symbols in groups of four", () => {
    expect(bitsToCode("0001")).toMatch(/^[0-9A-Z]{4}-[0-9A-Z]{4}-[0-9A-Z]{4}$/);
  });

  it("catches every single wrong symbol, also 0 ↔ Z", () => {
    for (const bits of ["0001101011110000101", "", "1".repeat(55)]) {
      const code = normalizeCode(bitsToCode(bits));
      for (let i = 0; i < code.length; i++) {
        for (const c of ALPHABET) {
          if (c === code[i]) continue;
          const typo = code.slice(0, i) + c + code.slice(i + 1);
          expect(codeToBits(typo).ok).toBe(false);
        }
      }
    }
  });

  it("accepts lower case, spaces, O for 0 and I/L for 1", () => {
    const code = bitsToCode("000110101111");
    const sloppy = code
      .toLowerCase()
      .replaceAll("-", " ")
      .replaceAll("0", "o")
      .replaceAll("1", "l");
    expect(codeToBits(sloppy)).toEqual(codeToBits(code));
  });

  it("explains errors", () => {
    expect(codeToBits("")).toEqual({ ok: false, error: "empty" });
    expect(codeToBits("ABC")).toEqual({ ok: false, error: "length" });
    expect(codeToBits("UUUU-UUUU-UUUU")).toEqual({
      ok: false,
      error: "symbol",
    });
  });

  it("clamps values into their width", () => {
    expect(bitsOf(5, 3)).toBe("101");
    expect(bitsOf(99, 3)).toBe("111");
    expect(bitsOf(-2, 3)).toBe("000");
  });
});
