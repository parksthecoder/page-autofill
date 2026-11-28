/** Finding the live element on the page for a saved field. */
import { candidates, docAt, labelOf, type Fillable } from './dom';
import type { FieldEntry } from '../types';

/* --------------------------------------------------------------------- locate */

export interface Located {
  el: Fillable | null;
  /** True when only the position fallback was left, and it was refused because the layout changed. */
  shifted: boolean;
}

/** Find the live element for a saved field, or null. */
export const locate = (entry: FieldEntry): Fillable | null => locateDetailed(entry).el;

export function locateDetailed(entry: FieldEntry): Located {
  const { loc } = entry;
  const doc = docAt(loc.frame);
  if (!doc) return { el: null, shifted: false };
  const cands = candidates(doc, loc.tag, loc.type);
  // Old templates have no total; for them, keep the earlier behaviour.
  const layoutChanged = loc.total != null && cands.length !== loc.total;
  const found = (el: Fillable | null | undefined): Located => ({ el: el ?? null, shifted: false });

  /** Same position on the page — but only if the page has the same fields as when saved. */
  const byPosition = (ok: (el: Fillable) => boolean): Located => {
    const atIndex = cands[loc.index];
    if (!atIndex || !ok(atIndex)) return found(null);
    return layoutChanged ? { el: null, shifted: true } : found(atIndex);
  };

  if (loc.type === 'radio') {
    let m = cands.filter((c) => sameName(c, loc.name) && c.value === entry.value);
    // Radios without a name often all have value "on": tell them apart by label.
    if (m.length > 1 && loc.label) {
      const byLabel = m.filter((c) => labelOf(c) === loc.label);
      if (byLabel.length) m = byLabel;
    }
    if (m.length === 1) return found(m[0]);
    return m.length ? byPosition((c) => m.includes(c)) : found(null);
  }

  const byName = (c: Fillable) => sameName(c, loc.name);
  if (loc.id) {
    const m = cands.find((c) => c.id === loc.id);
    if (m) return found(m);
  }
  if (loc.name) {
    const m = cands.filter(byName);
    if (m.length === 1) return found(m[0]);
  }
  if (loc.label) {
    const m = cands.filter((c) => labelOf(c) === loc.label);
    if (m.length === 1) return found(m[0]);
    if (m.length > 1 && loc.name) {
      const mm = m.filter(byName);
      if (mm.length === 1) return found(mm[0]);
    }
  }
  // Last resort: same position on the page — but only if the label still agrees.
  return byPosition((c) => !loc.label || labelOf(c) === loc.label);
}

/** Missing name attributes read as null; saved ones as undefined. Treat them as the same. */
const sameName = (el: Element, name?: string) => (el.getAttribute('name') ?? undefined) === name;
