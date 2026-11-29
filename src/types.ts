export type FieldTag = 'input' | 'textarea' | 'select';

/** Several ways to find the same field again later; tried in order of reliability. */
export interface FieldLocator {
  /** Path of iframe indexes from the top page ([] = top page). */
  frame: number[];
  tag: FieldTag;
  /** input type (text, date, checkbox, radio…) or the tag for textarea/select. */
  type: string;
  /** Position among fields of the same tag+type in its document (last-resort fallback). */
  index: number;
  /**
   * How many fields of the same tag+type its document had when saved. If that count
   * changes, the position fallback is refused, so a layout shift can't fill the wrong field.
   */
  total?: number;
  id?: string;
  name?: string;
  label?: string;
}

export interface FieldEntry {
  loc: FieldLocator;
  /** Text value; "true"/"false" for checkboxes; option value(s) for selects (multi-select: newline-separated). */
  value: string;
  /** Visible option text for selects, used when option values change between page loads. */
  text?: string;
  /** Unchecked fields are kept in the template but skipped when filling. */
  enabled: boolean;
}

export interface Template {
  id: string;
  name: string;
  /** Normalized page key (see page.ts) this template was saved on. */
  page: string;
  fields: FieldEntry[];
  created: number;
  /** When it was last filled, saved or imported. After 30 days without use it deletes itself (see core/expiry.ts). */
  lastUsed: number;
  /**
   * Only fill fields nobody has answered yet, and leave answers already on the page alone
   * (safe for forms several people work on). On unless this is `false`: missing means on,
   * so templates saved before this setting existed get the safe behaviour too.
   * `false` means overwrite: fill every ticked field, replacing what's on the page.
   */
  keepExisting?: boolean;
  /**
   * The shift this template is for, as minutes after midnight (420 = 7:00 am). When a page's
   * first time field shows this time, the panel picks this template. Missing means any shift.
   */
  shift?: number;
  /** Which field holds the shift start (e.g. "Begin Time"), so only that field is read for it. */
  shiftField?: FieldLocator;
}

export interface FillReport {
  filled: number;
  /** Fields not on the page at all. */
  missing: FieldEntry[];
  /** Fields that could only be matched by position, and the page layout has changed since saving. */
  shifted: FieldEntry[];
  /** Dropdowns that were found, but the saved option is no longer offered. */
  noOption: FieldEntry[];
  /** Fields that were found but are disabled. */
  disabled: FieldEntry[];
  /** Fields left alone because they already had an answer (keepExisting). */
  kept: FieldEntry[];
  /** Puts back what the filled fields held before; see undoFill(). */
  undo: Restore[];
}

/** Restores one field to its earlier value. Returns false if it can't yet (e.g. options still loading). */
export type Restore = () => boolean;
