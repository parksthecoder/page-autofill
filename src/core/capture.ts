/** Snapshotting the fields on the page into a template, and what is kept when it's saved. */
import { allDocs, clean, fillables, labelOf, tagOf, typeOf, type Fillable } from './dom';
import type { FieldEntry, FieldLocator } from '../types';

/* -------------------------------------------------------------------- capture */

// Framework-generated ids (":r3:", "mui-12345", "j_id0:j_id12"…) change between page loads.
const looksGenerated = (id: string) => /\d{4,}|^:|[0-9a-f]{8}-[0-9a-f]{4}|^(mui|react|ember|ext-gen|j_id)/i.test(id);

function isVisible(el: Element): boolean {
  return (el as HTMLElement).getClientRects().length > 0;
}

/** A native <select> hidden behind a custom widget (Chosen, Select2…) still drives that widget. */
function isVisibleOrWrapped(el: Fillable): boolean {
  if (isVisible(el)) return true;
  return tagOf(el) === 'select' && !!el.nextElementSibling && isVisible(el.nextElementSibling);
}

function readValue(el: Fillable): { value: string; text?: string } {
  if (typeOf(el) === 'checkbox') return { value: String((el as HTMLInputElement).checked) };
  if (tagOf(el) === 'select') {
    const opts = Array.from((el as HTMLSelectElement).selectedOptions);
    return { value: opts.map((o) => o.value).join('\n'), text: opts.map((o) => clean(o.text)).join('\n') };
  }
  return { value: el.value };
}

/** Snapshot every visible, editable field on the page (and same-origin iframes). */
export function capturePage(): FieldEntry[] {
  const out: FieldEntry[] = [];
  for (const { doc, path } of allDocs()) {
    const all = fillables(doc);
    const groups = new Map<string, Fillable[]>();
    for (const el of all) {
      const k = tagOf(el) + '|' + typeOf(el);
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k)!.push(el);
    }

    for (const el of all) {
      if (el.disabled || (el as HTMLInputElement).readOnly || !isVisibleOrWrapped(el)) continue;
      const tag = tagOf(el);
      const type = typeOf(el);
      if (type === 'radio' && !(el as HTMLInputElement).checked) continue; // only the chosen radio matters

      const group = groups.get(tag + '|' + type)!;
      const loc: FieldLocator = { frame: path, tag, type, index: group.indexOf(el), total: group.length };
      if (el.id && !looksGenerated(el.id)) loc.id = el.id;
      const name = el.getAttribute('name');
      if (name) loc.name = name;
      const label = labelOf(el);
      if (label) loc.label = label;

      const { value, text } = readValue(el);
      // Pre-tick only fields that actually have something in them, so filling never wipes things out.
      const enabled = type === 'checkbox' ? value === 'true' : type === 'radio' || value.trim() !== '';
      out.push({ loc, value, text, enabled });
    }
  }
  return out;
}

/* -------------------------------------------------------------------- privacy */

/**
 * Unticked fields are never filled, so their values are never stored either. This keeps
 * personal details that happened to be on the page (a patient's name, say) out of storage
 * and out of export files. Only how to find the field again is kept.
 */
export function stripUnticked(fields: FieldEntry[]): FieldEntry[] {
  const out: FieldEntry[] = [];
  for (const f of fields) {
    if (f.enabled) out.push(f);
    // A radio's value and label are the chosen answer itself, so nothing is worth keeping.
    else if (f.loc.type === 'radio') continue;
    else {
      const { text: _dropped, ...rest } = f;
      out.push({ ...rest, value: f.loc.type === 'checkbox' ? 'false' : '' });
    }
  }
  return out;
}

/** True if any unticked field still holds a value (templates saved by older versions). */
export const hasUntickedValues = (fields: FieldEntry[]) =>
  fields.some((f) => !f.enabled && (f.loc.type === 'radio' || f.text != null || f.value !== (f.loc.type === 'checkbox' ? 'false' : '')));
