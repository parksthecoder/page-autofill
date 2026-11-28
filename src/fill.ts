/** Filling saved values into the page, and undoing a fill. */
import { clean, tagOf, typeOf, type Fillable } from './dom';
import { locate, locateDetailed } from './locate';
import type { FieldEntry, FillReport, Restore } from './types';

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const pad = (n: number) => String(n).padStart(2, '0');

/* ----------------------------------------------------------------------- fill */

/** Replace {{today}}, {{today+3}}, {{time}}, {{now}} with real values in the right format for the field. */
export function expand(value: string, type: string): string {
  return value.replace(/\{\{\s*(today|date|time|now)\s*(?:([+-])\s*(\d+))?\s*\}\}/gi, (_m, word: string, sign?: string, n?: string) => {
    const d = new Date();
    if (sign && n) d.setDate(d.getDate() + (sign === '-' ? -1 : 1) * parseInt(n, 10));
    const iso = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    const hm = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
    const w = word.toLowerCase();
    if (type === 'date') return iso;
    if (type === 'time') return hm;
    if (type === 'datetime-local') return `${iso}T${hm}`;
    if (w === 'time') return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    if (w === 'now') return d.toLocaleString([], { dateStyle: 'short', timeStyle: 'short' });
    return d.toLocaleDateString([], { year: 'numeric', month: '2-digit', day: '2-digit' });
  });
}

/**
 * Set .value through the prototype's setter. React/Vue/Angular wrap the instance's
 * value property to track changes; going through the prototype makes them notice.
 */
function setNativeValue(el: Fillable, value: string) {
  const setter = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value')?.set;
  if (setter) setter.call(el, value);
  else el.value = value;
}

function fire(el: Element, type: string) {
  const W = (el.ownerDocument.defaultView ?? window) as typeof window;
  el.dispatchEvent(new W.Event(type, { bubbles: true }));
}

function fillOne(el: Fillable, f: FieldEntry): boolean {
  const type = typeOf(el);

  if (type === 'checkbox') {
    const want = f.value === 'true';
    if ((el as HTMLInputElement).checked !== want) (el as HTMLInputElement).click();
    return true;
  }
  if (type === 'radio') {
    if (!(el as HTMLInputElement).checked) (el as HTMLInputElement).click();
    return true;
  }

  if (tagOf(el) === 'select') {
    const sel = el as HTMLSelectElement;
    const opts = Array.from(sel.options);
    const optText = (o: HTMLOptionElement) => clean(o.text);
    if (sel.multiple) {
      const vals = f.value.split('\n');
      const texts = (f.text ?? '').split('\n').filter(Boolean);
      opts.forEach((o) => (o.selected = vals.includes(o.value) || texts.includes(optText(o))));
    } else {
      const v = expand(f.value, type);
      const opt =
        opts.find((o) => o.value === v) ??
        (f.text ? opts.find((o) => optText(o) === f.text) : undefined) ??
        opts.find((o) => optText(o).toLowerCase() === v.toLowerCase());
      if (!opt) return false; // option not loaded yet (dependent dropdown) — retried later
      setNativeValue(sel, opt.value);
    }
    fire(sel, 'input');
    fire(sel, 'change');
    return true;
  }

  el.focus({ preventScroll: true });
  setNativeValue(el, expand(f.value, type));
  fire(el, 'input');
  fire(el, 'change');
  el.blur();
  return true;
}

/** Outline colour for fields left alone because they already had an answer. */
export const KEPT_COLOR = '#d97706';

export function flash(el: Element, color = '#16a34a') {
  const s = (el as HTMLElement).style;
  const prev = { outline: s.outline, offset: s.outlineOffset };
  s.outline = `2px solid ${color}`;
  s.outlineOffset = '1px';
  setTimeout(() => {
    s.outline = prev.outline;
    s.outlineOffset = prev.offset;
  }, 1600);
}

/* ----------------------------------------------------------------------- undo */

/** Remember what a field holds now, so a fill can be undone. */
function snapshot(el: Fillable): Restore {
  const type = typeOf(el);
  const gone = () => !el.isConnected || el.disabled;

  if (type === 'checkbox') {
    const was = (el as HTMLInputElement).checked;
    return () => {
      if (gone()) return false;
      if ((el as HTMLInputElement).checked !== was) (el as HTMLInputElement).click();
      return true;
    };
  }

  if (type === 'radio') {
    const r = el as HTMLInputElement;
    // Radios sharing a name (in the same form) are one group; an unnamed radio is its own group.
    const group = r.name
      ? Array.from(el.ownerDocument.querySelectorAll<HTMLInputElement>('input[type=radio]')).filter(
          (x) => x.name === r.name && x.form === r.form,
        )
      : [r];
    const prev = group.find((x) => x.checked) ?? null;
    return () => {
      if (gone()) return false;
      if (prev) {
        if (!prev.checked) prev.click();
      } else if (r.checked) {
        r.checked = false; // nothing was chosen before; a click can't un-choose a radio
        fire(r, 'input');
        fire(r, 'change');
      }
      return true;
    };
  }

  if (tagOf(el) === 'select') {
    const sel = el as HTMLSelectElement;
    const was = Array.from(sel.selectedOptions).map((o) => o.value);
    return () => {
      if (gone()) return false;
      const opts = Array.from(sel.options);
      if (sel.multiple) opts.forEach((o) => (o.selected = was.includes(o.value)));
      else {
        const opt = opts.find((o) => o.value === (was[0] ?? ''));
        if (!opt) return false; // dependent dropdown: wait for its options to come back
        setNativeValue(sel, opt.value);
      }
      fire(sel, 'input');
      fire(sel, 'change');
      return true;
    };
  }

  const was = el.value;
  return () => {
    if (gone()) return false;
    setNativeValue(el, was);
    fire(el, 'input');
    fire(el, 'change');
    return true;
  };
}

/** Undo a fill. Runs in fill order with retries, so parent dropdowns reload their children first. */
export async function undoFill(restores: Restore[]): Promise<{ restored: number; failed: number }> {
  let pending = restores;
  let restored = 0;
  for (let pass = 0; pass < 6 && pending.length; pass++) {
    if (pass > 0) await sleep(400);
    const next: Restore[] = [];
    for (const r of pending) {
      if (r()) {
        restored++;
        await sleep(0);
      } else next.push(r);
    }
    pending = next;
  }
  return { restored, failed: pending.length };
}

/* -------------------------------------------------------- existing answers */

// "Please select", "Select…", "-- Choose --", "Pick one", or just dashes or nothing.
const PLACEHOLDER = /^[\s\-–—_.…*]*((please\s+)?(select|choose|pick)\b.*)?[\s\-–—_.…*]*$/i;

/** Is this dropdown choice a "nothing chosen yet" placeholder rather than a real answer? */
function isPlaceholder(o: HTMLOptionElement, index: number): boolean {
  if (o.value === '') return true; // the standard way to mark a placeholder
  if (o.disabled || o.hidden) return true; // placeholders that can't be picked again
  return index === 0 && PLACEHOLDER.test(o.text); // first choice that reads like one
}

/**
 * Has someone already answered this field? Used by "Keep answers already on the page".
 * Unticked checkboxes count as unanswered, but keep mode never unticks a box (see fillFields).
 */
export function hasAnswer(el: Fillable): boolean {
  const type = typeOf(el);
  if (type === 'checkbox') return (el as HTMLInputElement).checked;
  if (type === 'radio') {
    const r = el as HTMLInputElement;
    if (!r.name) return r.checked;
    return Array.from(el.ownerDocument.querySelectorAll<HTMLInputElement>('input[type=radio]')).some(
      (x) => x.name === r.name && x.form === r.form && x.checked,
    );
  }
  if (tagOf(el) === 'select') {
    const sel = el as HTMLSelectElement;
    return Array.from(sel.options).some((o, i) => o.selected && !isPlaceholder(o, i));
  }
  return el.value.trim() !== '';
}

/* ------------------------------------------------------------------- fill all */

export interface FillOptions {
  /** Leave fields that already have an answer alone (forms several people work on). */
  keepExisting?: boolean;
}

/**
 * Fill all enabled fields. Runs a few passes so fields that only appear (or only
 * get their options) after an earlier field changes still get filled.
 */
export async function fillFields(fields: FieldEntry[], options: FillOptions = {}): Promise<FillReport> {
  let pending = fields.filter((f) => f.enabled);
  let filled = 0;
  const undo: Restore[] = [];
  const kept: FieldEntry[] = [];

  if (options.keepExisting) {
    // Decide before filling anything, so the page reacting to our own changes
    // (e.g. a dropdown picking a default) isn't mistaken for someone else's answer.
    pending = pending.filter((f) => {
      const el = locate(f);
      if (!el) return true; // not on the page yet (may load later), so nobody has answered it
      if (hasAnswer(el)) {
        kept.push(f);
        flash(el, KEPT_COLOR);
        return false;
      }
      // An unticked box may be someone's deliberate "no", so keep mode only ever ticks boxes.
      return !(typeOf(el) === 'checkbox' && f.value !== 'true');
    });
  }
  for (let pass = 0; pass < 6 && pending.length; pass++) {
    if (pass > 0) await sleep(400);
    const next: FieldEntry[] = [];
    for (const f of pending) {
      const el = locate(f);
      if (!el || el.disabled) {
        next.push(f);
        continue;
      }
      const restore = snapshot(el);
      if (fillOne(el, f)) {
        filled++;
        undo.push(restore);
        flash(el);
        await sleep(0); // let the page react (e.g. load dependent options)
      } else next.push(f);
    }
    pending = next;
  }

  // Sort out why each leftover field wasn't filled, so the message can say so.
  const report: FillReport = { filled, missing: [], shifted: [], noOption: [], disabled: [], kept, undo };
  for (const f of pending) {
    const { el, shifted } = locateDetailed(f);
    if (shifted) report.shifted.push(f);
    else if (!el) report.missing.push(f);
    else if (el.disabled) report.disabled.push(f);
    else report.noOption.push(f);
  }
  return report;
}
