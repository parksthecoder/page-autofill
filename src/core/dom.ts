/** Finding the form fields on a page (and in same-origin iframes), and their labels. */
import type { FieldEntry, FieldTag } from '../types';

export type Fillable = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

const SKIP_TYPES = new Set(['hidden', 'password', 'file', 'submit', 'button', 'reset', 'image']);
const FRAME_SEL = 'iframe, frame';

// Elements inside iframes come from a different window, so `instanceof` is unreliable.
// Everything here checks tagName / type instead.
export const tagOf = (el: Element) => el.tagName.toLowerCase() as FieldTag;
export const typeOf = (el: Fillable) => (tagOf(el) === 'input' ? (el as HTMLInputElement).type : tagOf(el));

export const clean = (s?: string | null) => (s ?? '').replace(/\s+/g, ' ').trim().slice(0, 80);

export const isVisible = (el: Element) => (el as HTMLElement).getClientRects().length > 0;

/** A native <select> hidden behind a custom widget (Chosen, Select2…) still drives that widget. */
export function isVisibleOrWrapped(el: Fillable): boolean {
  if (isVisible(el)) return true;
  return tagOf(el) === 'select' && !!el.nextElementSibling && isVisible(el.nextElementSibling);
}

/* ------------------------------------------------------------------ documents */

interface DocRef {
  doc: Document;
  path: number[];
}

/** The top page plus every same-origin iframe inside it (cross-origin frames can't be reached). */
export function allDocs(): DocRef[] {
  const out: DocRef[] = [];
  const walk = (doc: Document, path: number[]) => {
    out.push({ doc, path });
    doc.querySelectorAll(FRAME_SEL).forEach((f, i) => {
      try {
        const d = (f as HTMLIFrameElement).contentDocument;
        if (d?.documentElement) walk(d, [...path, i]);
      } catch {
        /* cross-origin */
      }
    });
  };
  walk(document, []);
  return out;
}

export function docAt(path: number[]): Document | null {
  let doc: Document = document;
  for (const i of path) {
    try {
      const d = (doc.querySelectorAll(FRAME_SEL)[i] as HTMLIFrameElement | undefined)?.contentDocument;
      if (!d) return null;
      doc = d;
    } catch {
      return null;
    }
  }
  return doc;
}

export function fillables(doc: Document): Fillable[] {
  return Array.from(doc.querySelectorAll<Fillable>('input, textarea, select')).filter(
    (el) => !(tagOf(el) === 'input' && SKIP_TYPES.has((el as HTMLInputElement).type)),
  );
}

export const candidates = (doc: Document, tag: string, type: string) =>
  fillables(doc).filter((e) => tagOf(e) === tag && typeOf(e) === type);

/* --------------------------------------------------------------------- labels */

function textWithoutControls(el: Element): string {
  const copy = el.cloneNode(true) as Element;
  copy.querySelectorAll('input, select, textarea, option, script, style, button').forEach((n) => n.remove());
  return clean(copy.textContent);
}

/** Best human-readable label for a field. */
export function labelOf(el: Fillable): string {
  const doc = el.ownerDocument;
  const aria = clean(el.getAttribute('aria-label'));
  if (aria) return aria;

  const by = el.getAttribute('aria-labelledby');
  if (by) {
    const t = clean(by.split(/\s+/).map((id) => doc.getElementById(id)?.textContent ?? '').join(' '));
    if (t) return t;
  }

  const lbl = el.labels?.[0];
  if (lbl) {
    const t = textWithoutControls(lbl);
    if (t) return t;
  }

  for (const attr of ['placeholder', 'title']) {
    const t = clean(el.getAttribute(attr));
    if (t) return t;
  }

  // Table layouts: <td>Label</td><td><input></td>
  const cell = el.closest('td, th');
  if (cell?.previousElementSibling) {
    const t = textWithoutControls(cell.previousElementSibling);
    if (t) return t;
  }

  // <span>Label</span><input>
  const prev = el.previousElementSibling;
  if (prev && !prev.matches('input, select, textarea')) {
    const t = textWithoutControls(prev);
    if (t) return t;
  }
  return '';
}

export function displayName(f: FieldEntry): string {
  const { loc } = f;
  if (loc.type === 'radio') return `${loc.name ?? 'Option'}: ${loc.label || f.value}`;
  return loc.label || loc.name || loc.id || `${loc.type} #${loc.index + 1}`;
}
