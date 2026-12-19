/**
 * Versioned, namespaced key-value store over `sessionStorage`.
 *
 * Keys look like `edu:<gameId>:v<version>:<key>`. Values are JSON. Everything is gone when the tab
 * closes. `deviceBackend()` (localStorage) is only for data a student chose to keep on the device
 * with an explicit switch, declared as `<kind>:device-opt-in` in the manifest (decision 15). If storage is unavailable (private mode, quota), the store keeps working in memory.
 * A future backend implements the same `StorageBackend` interface, so games never change.
 */

export interface StorageBackend {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
  key(index: number): string | null;
  readonly length: number;
}

export interface StoreOptions {
  version: number;
  /** Defaults to `sessionStorage`, or memory when that is not available. */
  backend?: StorageBackend;
}

export interface Store {
  readonly prefix: string;
  /** Returns the parsed value if `guard` accepts it, otherwise `undefined`. */
  get<T>(key: string, guard: (value: unknown) => value is T): T | undefined;
  set(key: string, value: unknown): void;
  remove(key: string): void;
  /** Keys of this store, without prefix. */
  keys(): string[];
  /** Remove every key of this store (all versions are left alone). */
  clear(): void;
}

export function createMemoryBackend(): StorageBackend {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, v),
    removeItem: (k) => void map.delete(k),
    key: (i) => [...map.keys()][i] ?? null,
    get length() {
      return map.size;
    },
  };
}

function defaultBackend(): StorageBackend {
  try {
    const s = globalThis.sessionStorage;
    const probe = '__edu_probe__';
    s.setItem(probe, '1');
    s.removeItem(probe);
    return s;
  } catch {
    return createMemoryBackend();
  }
}

/**
 * `localStorage`, or memory when that is not available. Use it only behind an opt-in switch the student
 * turns on, for game progress, never for anything about the person (see COMPLIANCE.md).
 */
export function deviceBackend(): StorageBackend {
  try {
    const s = globalThis.localStorage;
    const probe = '__edu_probe__';
    s.setItem(probe, '1');
    s.removeItem(probe);
    return s;
  } catch {
    return createMemoryBackend();
  }
}

const GAME_ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export function createStore(gameId: string, options: StoreOptions): Store {
  if (!GAME_ID.test(gameId)) throw new Error(`Invalid game id: ${gameId}`);
  if (!Number.isInteger(options.version) || options.version < 1) throw new Error('version must be a positive integer');
  const backend = options.backend ?? defaultBackend();
  const prefix = `edu:${gameId}:v${options.version}:`;

  const keys = (): string[] => {
    const out: string[] = [];
    for (let i = 0; i < backend.length; i++) {
      const k = backend.key(i);
      if (k?.startsWith(prefix)) out.push(k.slice(prefix.length));
    }
    return out;
  };

  return {
    prefix,
    get(key, guard) {
      const raw = backend.getItem(prefix + key);
      if (raw === null) return undefined;
      try {
        const parsed: unknown = JSON.parse(raw);
        return guard(parsed) ? parsed : undefined;
      } catch {
        return undefined;
      }
    },
    set(key, value) {
      try {
        backend.setItem(prefix + key, JSON.stringify(value));
      } catch {
        // Quota exceeded or storage disabled: the game keeps running without persistence.
      }
    },
    remove(key) {
      backend.removeItem(prefix + key);
    },
    keys,
    clear() {
      for (const k of keys()) backend.removeItem(prefix + k);
    },
  };
}
