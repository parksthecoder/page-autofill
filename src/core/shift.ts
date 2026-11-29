/**
 * Shift templates: a template can belong to a shift, identified by the first time shown on the
 * page (for example a "Begin Time" box reading "07:00 am"). Times are kept as minutes after
 * midnight, so "07:00 am", "7:00 AM", "7am" and "07:00" are all the same shift (420).
 */
import { looksGenerated } from './capture';
import { allDocs, candidates, fillables, isVisibleOrWrapped, labelOf, tagOf, typeOf, type Fillable } from './dom';
import { locate } from './locate';
import type { FieldLocator } from '../types';

// 12-hour times need am/pm: "7am", "7:00 pm", "07:00:00 PM", "7:00 a.m.".
const TWELVE_HOUR = /^(\d{1,2})(?::([0-5]\d))?(?::[0-5]\d)?\s*([ap])\.?\s*m\.?$/i;
// 24-hour times need a colon, so plain numbers ("7", "15") are never mistaken for times.
const TWENTY_FOUR_HOUR = /^(\d{1,2}):([0-5]\d)(?::[0-5]\d(?:\.\d+)?)?$/;

/** Minutes after midnight for a time written in any common way, or null if it isn't a time. */
export function parseTime(text: string): number | null {
  const s = text.trim();
  let m = TWELVE_HOUR.exec(s);
  if (m) {
    const hour = Number(m[1]);
    if (hour < 1 || hour > 12) return null;
    const pm = m[3].toLowerCase() === 'p';
    return ((hour % 12) + (pm ? 12 : 0)) * 60 + Number(m[2] ?? 0);
  }
  m = TWENTY_FOUR_HOUR.exec(s);
  if (m) {
    const hour = Number(m[1]);
    return hour > 23 ? null : hour * 60 + Number(m[2]);
  }
  return null;
}

/** "7:00 am", "3:00 pm", "12:00 am" (midnight), "12:00 pm" (noon). */
export function formatTime(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const mm = String(minutes % 60).padStart(2, '0');
  return `${h % 12 || 12}:${mm} ${h < 12 ? 'am' : 'pm'}`;
}

/** What a field shows, for time detection. Dropdowns are read by their visible text. */
function shownText(el: Fillable): string {
  if (tagOf(el) === 'select') return (el as HTMLSelectElement).selectedOptions[0]?.text ?? '';
  const type = typeOf(el);
  // Only fields that hold free text or a time can show one: not checkboxes, dates, numbers…
  return type === 'text' || type === 'time' || type === 'search' || type === '' ? el.value : '';
}

export interface Shift {
  /** Minutes after midnight. */
  minutes: number;
  /** The field's label, e.g. "Begin Time", so people can see which field was read. */
  label: string;
  /** How to find that field again. */
  loc: FieldLocator;
}

/** How to find this field again later (the same rules capturePage uses). */
function locatorFor(el: Fillable, doc: Document, path: number[]): FieldLocator {
  const tag = tagOf(el);
  const type = typeOf(el);
  const group = candidates(doc, tag, type);
  const loc: FieldLocator = { frame: path, tag, type, index: group.indexOf(el), total: group.length };
  if (el.id && !looksGenerated(el.id)) loc.id = el.id;
  const name = el.getAttribute('name');
  if (name) loc.name = name;
  const label = labelOf(el);
  if (label) loc.label = label;
  return loc;
}

/**
 * The shift start on this page.
 *
 * If a shift template already says which field holds the start time (`known`), only that field
 * is read: when it's empty, the shift isn't set yet, and a later time on the page (such as an
 * end time) is never used instead. Otherwise it's the first visible field, top to bottom, that
 * shows a time. Read-only fields count, since time pickers are often read-only text boxes.
 */
export function detectShift(known?: FieldLocator): Shift | null {
  if (known) {
    const el = locate({ loc: known, value: '', enabled: true });
    if (el) {
      const minutes = parseTime(shownText(el));
      return minutes == null ? null : { minutes, label: labelOf(el), loc: known };
    }
    // That field isn't on this page (the layout changed): fall back to the first time shown.
  }
  for (const { doc, path } of allDocs())
    for (const el of fillables(doc)) {
      if (!isVisibleOrWrapped(el)) continue;
      const minutes = parseTime(shownText(el));
      if (minutes != null) return { minutes, label: labelOf(el), loc: locatorFor(el, doc, path) };
    }
  return null;
}
