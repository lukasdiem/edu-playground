/** Shared Vitest helpers. Import from `@edu/test-utils/unit`. */

export interface ResourceTree {
  [key: string]: string | ResourceTree;
}

function leaves(tree: ResourceTree, prefix = '', out = new Map<string, string>()): Map<string, string> {
  for (const [key, value] of Object.entries(tree)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof value === 'string') out.set(path, value);
    else leaves(value, path, out);
  }
  return out;
}

const placeholders = (s: string): string[] => [...s.matchAll(/\{\{\s*(\w+)\s*\}\}/g)].map((m) => m[1] ?? '').sort();

/**
 * Lists every problem between the German (source of truth) and English resources:
 * missing keys, extra keys, empty strings and mismatched `{{placeholders}}`.
 */
export function translationProblems(de: ResourceTree, en: ResourceTree): string[] {
  const a = leaves(de);
  const b = leaves(en);
  const problems: string[] = [];
  for (const [key, value] of a) {
    const other = b.get(key);
    if (other === undefined) problems.push(`en is missing ${key}`);
    else if (placeholders(value).join() !== placeholders(other).join()) problems.push(`placeholders differ in ${key}`);
    if (value.trim() === '') problems.push(`de has an empty string at ${key}`);
  }
  for (const [key, value] of b) {
    if (!a.has(key)) problems.push(`en has extra key ${key}`);
    if (value.trim() === '') problems.push(`en has an empty string at ${key}`);
  }
  return problems;
}
