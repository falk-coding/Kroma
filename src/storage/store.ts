/** JSON in localStorage. Falls back to memory when storage is blocked (private mode, sandboxed iframes). */
const memory = new Map<string, string>();
const PREFIX = 'piqi-niqi:';
/** The game's first name. Read once, so early players keep their progress. */
const OLD_PREFIX = 'kroma:';

export function load<T extends object>(key: string, defaults: T): T {
  let raw: string | null;
  try {
    raw = localStorage.getItem(PREFIX + key) ?? localStorage.getItem(OLD_PREFIX + key);
  } catch {
    raw = memory.get(key) ?? null;
  }
  if (!raw) return defaults;
  try {
    return merge(defaults, JSON.parse(raw));
  } catch {
    return defaults;
  }
}

export function save(key: string, value: object): void {
  const raw = JSON.stringify(value);
  try {
    localStorage.setItem(PREFIX + key, raw);
  } catch {
    memory.set(key, raw);
  }
}

/** Saved values win, but fields added in later versions get their defaults. */
export function merge<T extends object>(defaults: T, saved: unknown): T {
  if (typeof saved !== 'object' || saved === null || Array.isArray(saved) !== Array.isArray(defaults)) return defaults;
  if (Array.isArray(defaults)) return saved as T;
  const out = { ...defaults } as Record<string, unknown>;
  for (const [k, v] of Object.entries(saved)) {
    const d = out[k];
    if (v === null && d !== null && d !== undefined) continue;
    if (typeof d === 'object' && d !== null) out[k] = merge(d, v);
    else if (d === undefined || d === null || typeof d === typeof v) out[k] = v;
  }
  return out as T;
}
