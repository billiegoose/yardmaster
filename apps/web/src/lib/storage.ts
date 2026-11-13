// localStorage can throw (private mode, blocked site data) — every access is guarded.

const PREFIX = 'yardmaster:';
/** The prefix before the rename (T3 Board): settings saved under it still count until saved again. */
const LEGACY_PREFIX = 't3board:';

export function readString(key: string): string | null {
  try {
    return window.localStorage.getItem(PREFIX + key) ?? window.localStorage.getItem(LEGACY_PREFIX + key);
  } catch {
    return null;
  }
}

export function writeString(key: string, value: string | null): void {
  try {
    if (value === null) window.localStorage.removeItem(PREFIX + key);
    else window.localStorage.setItem(PREFIX + key, value);
  } catch {
    // ignore
  }
}

export function readJson<T>(key: string, fallback: T): T {
  const raw = readString(key);
  if (raw === null) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function writeJson(key: string, value: unknown): void {
  try {
    writeString(key, JSON.stringify(value));
  } catch {
    // ignore
  }
}
