import type { FieldEntry, FieldLocator, Template } from '../types';

const KEY = '__page_autofill_v1__';

export interface Backend {
  /** "extension" = Chrome extension storage; "site" = this website's localStorage (bookmarklet). */
  kind: 'extension' | 'site';
  read(): Promise<Template[]>;
  write(templates: Template[]): Promise<void>;
}

/* ------------------------------------------------------------- validation */

// Templates come from storage that the website (bookmarklet) can also write to, and from
// import files that may be damaged or hand-edited. Only well-formed entries with known
// fields are kept; anything else is dropped rather than trusted.

type Obj = Record<string, unknown>;
const isObj = (x: unknown): x is Obj => typeof x === 'object' && x !== null && !Array.isArray(x);
const isIndex = (x: unknown): x is number => Number.isInteger(x) && (x as number) >= 0;
const time = (x: unknown) => (typeof x === 'number' && Number.isFinite(x) ? x : 0);

function validField(x: unknown): FieldEntry | null {
  if (!isObj(x) || !isObj(x.loc) || typeof x.value !== 'string') return null;
  const l = x.loc;
  if (l.tag !== 'input' && l.tag !== 'textarea' && l.tag !== 'select') return null;
  if (typeof l.type !== 'string' || !isIndex(l.index) || !Array.isArray(l.frame) || !l.frame.every(isIndex)) return null;

  const loc: FieldLocator = { frame: [...l.frame], tag: l.tag, type: l.type, index: l.index };
  if (isIndex(l.total)) loc.total = l.total;
  for (const k of ['id', 'name', 'label'] as const) if (typeof l[k] === 'string') loc[k] = l[k];

  const f: FieldEntry = { loc, value: x.value, enabled: x.enabled === true };
  if (typeof x.text === 'string') f.text = x.text;
  return f;
}

/** Keep only well-formed templates and fields from untrusted data. */
export function validTemplates(data: unknown): Template[] {
  if (!Array.isArray(data)) return [];
  const out: Template[] = [];
  for (const t of data) {
    if (!isObj(t) || typeof t.id !== 'string' || !t.id || !Array.isArray(t.fields)) continue;
    out.push({
      id: t.id.slice(0, 64),
      name: typeof t.name === 'string' && t.name.trim() ? t.name.trim().slice(0, 80) : 'Untitled',
      page: typeof t.page === 'string' ? t.page : '/',
      fields: t.fields.map(validField).filter((f): f is FieldEntry => f !== null),
      created: time(t.created),
      lastUsed: time(t.lastUsed),
      ...(typeof t.keepExisting === 'boolean' ? { keepExisting: t.keepExisting } : {}),
      ...(Number.isInteger(t.shift) && (t.shift as number) >= 0 && (t.shift as number) < 24 * 60 ? { shift: t.shift as number } : {}),
      ...(() => {
        const field = isObj(t.shiftField) ? validField({ loc: t.shiftField, value: '', enabled: true }) : null;
        return field ? { shiftField: field.loc } : {};
      })(),
    });
  }
  return out;
}

/* ---------------------------------------------------------------- backends */

function pick(): Backend {
  const c = (globalThis as any).chrome;
  if (c?.runtime?.id && c?.storage?.local) {
    const key = `${KEY}:${location.origin}`;
    return {
      kind: 'extension',
      async read() {
        const r = await c.storage.local.get(key);
        return validTemplates(r[key]);
      },
      async write(t) {
        await c.storage.local.set({ [key]: t });
      },
    };
  }
  return {
    kind: 'site',
    async read() {
      try {
        return validTemplates(JSON.parse(localStorage.getItem(KEY) ?? '[]'));
      } catch {
        return [];
      }
    },
    async write(t) {
      localStorage.setItem(KEY, JSON.stringify(t));
    },
  };
}

export const storage = pick();
