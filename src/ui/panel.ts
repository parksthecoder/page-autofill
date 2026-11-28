import { capturePage, hasUntickedValues, stripUnticked } from '../core/capture';
import { clean, displayName } from '../core/dom';
import { fillFields, flash, undoFill } from '../core/fill';
import { locate } from '../core/locate';
import { logoElement } from './logo';
import { pageKey } from '../core/page';
import { storage, validTemplates } from '../core/storage';
import { CSS } from './styles';
import { VERSION } from '../version';
import type { FieldEntry, Restore, Template } from '../types';

/** Keeping answers already on the page is the default; only an explicit `false` overwrites. */
const keepsAnswers = (t: Template) => t.keepExisting !== false;

export const HOST_ID = '__page_autofill_host__';

type Kid = Node | string | null | undefined | false;

/** Tiny DOM helper: h('button', { class: 'x', onclick: fn }, 'Label') */
function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Record<string, any> = {}, ...kids: Kid[]) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else if (k in el) (el as any)[k] = v;
    else el.setAttribute(k, String(v));
  }
  for (const kid of kids) if (kid) el.append(kid);
  return el;
}

const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const fieldKey = (f: FieldEntry) =>
  [f.loc.frame.join('.'), f.loc.tag, f.loc.type, f.loc.id ?? f.loc.name ?? f.loc.label ?? '', f.loc.index].join('|');

function makeShadow(host: HTMLElement): ShadowRoot {
  const root = host.attachShadow({ mode: 'open' });
  // Constructable stylesheets aren't blocked by strict Content-Security-Policy; <style> tags can be.
  try {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(CSS);
    root.adoptedStyleSheets = [sheet];
  } catch {
    root.append(h('style', {}, CSS));
  }
  return root;
}

export interface App {
  toggle(): void;
  fillLast(): Promise<void>;
}

export function createApp(): App {
  const host = document.createElement('div');
  host.id = HOST_ID;
  host.style.cssText = 'all: initial; position: fixed; z-index: 2147483647; top: 16px; right: 16px;';
  const root = makeShadow(host);
  const panel = h('div', { class: 'panel', role: 'dialog', 'aria-label': 'Page Autofill' });
  const logo = logoElement(20); // built once and reused, since its gradient ids must be unique
  root.append(panel);

  let templates: Template[] = [];
  let selectedId = '';
  let editing: Template | null = null;
  /** What the edit view is for. Nothing is stored for "new" or "update" until Save is clicked. */
  let editMode: 'new' | 'update' | 'edit' = 'edit';
  let minimized = false;
  let status = { text: '', kind: 'ok' as 'ok' | 'warn' | 'err' };
  /** The most recent fill, kept so it can be undone. */
  let lastFill: { name: string; undo: Restore[] } | null = null;
  const page = pageKey();

  /* ---------------------------------------------------------------- data */

  const load = async () => {
    templates = await storage.read();
    // Templates saved by older versions kept the values of unticked fields: clean them now.
    // If that save fails, persist() has already shown why; the panel still opens.
    if (templates.some((t) => hasUntickedValues(t.fields))) await persist().catch(() => {});
  };
  /** Every save goes through here, so unticked values can never reach storage. */
  const persist = async () => {
    templates = templates.map((t) => ({ ...t, fields: stripUnticked(t.fields) }));
    try {
      await storage.write(templates);
    } catch (e) {
      setStatus(`Could not save: ${(e as Error).message}`, 'err');
      throw e;
    }
  };
  const forPage = () => templates.filter((t) => t.page === page).sort((a, b) => b.lastUsed - a.lastUsed);
  const otherPages = () => templates.filter((t) => t.page !== page).sort((a, b) => a.name.localeCompare(b.name));
  const selected = () => templates.find((t) => t.id === selectedId) ?? null;

  function setStatus(text: string, kind: typeof status.kind = 'ok') {
    status = { text, kind };
    render();
  }

  /* ------------------------------------------------------------- actions */

  async function doFill(t: Template) {
    lastFill = null;
    setStatus('Filling…');
    const rep = await fillFields(t.fields, { keepExisting: keepsAnswers(t) });
    t.lastUsed = Date.now();
    if (rep.undo.length) lastFill = { name: t.name, undo: rep.undo };
    await persist();

    const names = (fs: FieldEntry[]) => fs.map(displayName).join(', ');
    const problems = [
      rep.missing.length && `Not found on this page: ${names(rep.missing)}.`,
      rep.shifted.length &&
        `Skipped because the page has a different number of fields than when saved, so they can't be matched safely: ${names(rep.shifted)}. If the page has changed for good, fill those by hand, then use Update from page.`,
      rep.noOption.length &&
        `Saved choice is no longer offered: ${rep.noOption.map((f) => `${displayName(f)} (“${f.text || f.value}”)`).join(', ')}.`,
      rep.disabled.length && `Locked on this page (disabled): ${names(rep.disabled)}.`,
    ].filter(Boolean);
    const kept = rep.kept.length
      ? ` Kept ${rep.kept.length} answer${rep.kept.length === 1 ? '' : 's'} already on the page (outlined in amber).`
      : '';
    const done = `Filled ${rep.filled} field${rep.filled === 1 ? '' : 's'} from “${t.name}”.${kept}`;
    setStatus([done, ...problems].join(' '), problems.length ? 'warn' : 'ok');
    return rep;
  }

  async function doUndo() {
    const fill = lastFill;
    if (!fill) return;
    lastFill = null;
    setStatus('Undoing…');
    const { restored, failed } = await undoFill(fill.undo);
    if (!failed) setStatus(`Undid the fill from “${fill.name}” (${restored} field${restored === 1 ? '' : 's'} put back).`);
    else setStatus(`Put back ${restored} field${restored === 1 ? '' : 's'}. ${failed} couldn't be put back because the page changed them.`, 'warn');
  }

  async function saveNew() {
    const fields = capturePage();
    if (!fields.length) return setStatus('No fillable fields found on this page.', 'err');
    const name = prompt('Name this template:', `Template ${forPage().length + 1}`);
    if (name == null) return;
    const t: Template = {
      id: newId(),
      name: clean(name) || 'Untitled',
      page,
      fields,
      created: Date.now(),
      lastUsed: Date.now(),
    };
    // Not stored yet: the user reviews it first, and only ticked values are kept on Save.
    editing = t;
    editMode = 'new';
    setStatus(`Found ${fields.length} fields. Untick anything that shouldn't be filled every time, then click Save. Unticked fields' values are not saved.`);
  }

  function updateFromPage(t: Template) {
    const fresh = capturePage();
    if (!fresh.length) return setStatus('No fillable fields found on this page.', 'err');
    const old = new Map(t.fields.map((f) => [fieldKey(f), f]));
    // Keep the user's ticked/unticked choices for fields already in the template.
    // New fields start ticked if they have a value, as when saving a new template.
    const fields = fresh.map((f) => {
      const prev = old.get(fieldKey(f));
      return prev ? { ...f, enabled: prev.enabled } : f;
    });
    const added = fresh.filter((f) => !old.has(fieldKey(f))).length;
    // Shown for review; nothing is stored until Save.
    editing = { ...structuredClone(t), fields, page };
    editMode = 'update';
    setStatus(
      `Took the current values from the page${added ? `, including ${added} new field${added === 1 ? '' : 's'}` : ''}. Check what's ticked, then click Save. Unticked fields' values are not saved.`,
    );
  }

  async function remove(t: Template) {
    if (!confirm(`Delete template “${t.name}”?`)) return;
    templates = templates.filter((x) => x.id !== t.id);
    selectedId = '';
    await persist();
    setStatus(`Deleted “${t.name}”.`);
  }

  function exportAll() {
    const data = JSON.stringify({ app: 'page-autofill', version: 1, origin: location.origin, templates }, null, 2);
    const url = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
    const a = h('a', { href: url, download: `autofill-${location.hostname || 'page'}.json` });
    root.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    setStatus(`Exported ${templates.length} template${templates.length === 1 ? '' : 's'}. Keep the file somewhere private.`);
  }

  function importFile() {
    const input = h('input', { type: 'file', accept: '.json,application/json' });
    input.addEventListener('change', async () => {
      const file = input.files?.[0];
      if (!file) return;
      try {
        let parsed: unknown;
        try {
          parsed = JSON.parse(await file.text());
        } catch {
          throw new Error("this file isn't a Page Autofill export.");
        }
        const incoming = validTemplates(Array.isArray(parsed) ? parsed : (parsed as { templates?: unknown })?.templates);
        if (!incoming.length) throw new Error('no templates found in this file.');
        // Merge into a copy, so a failed save leaves the current templates untouched.
        const before = templates;
        const byId = new Map(templates.map((t) => [t.id, t]));
        incoming.forEach((t) => byId.set(t.id, t));
        templates = [...byId.values()];
        try {
          await persist();
        } catch (e) {
          templates = before;
          throw e;
        }
        setStatus(`Imported ${incoming.length} template${incoming.length === 1 ? '' : 's'}.`);
      } catch (e) {
        setStatus(`Import failed: ${(e as Error).message}`, 'err');
      }
    });
    input.click();
  }

  /* --------------------------------------------------------------- views */

  function header() {
    const bar = h(
      'div',
      { class: 'head' },
      logo,
      h('span', { class: 'title' }, 'Page Autofill'),
      h('button', { class: 'icon', title: minimized ? 'Expand' : 'Minimize', 'aria-label': minimized ? 'Expand' : 'Minimize', onclick: () => ((minimized = !minimized), render()) }, minimized ? '▢' : '–'),
      h('button', { class: 'icon', title: 'Close', 'aria-label': 'Close', onclick: () => host.remove() }, '×'),
    );
    enableDrag(bar);
    return bar;
  }

  function mainView() {
    const mine = forPage();
    const rest = otherPages();
    if (!templates.some((t) => t.id === selectedId)) selectedId = mine[0]?.id ?? '';

    const body = h('div', { class: 'body' }, h('div', { class: 'muted small' }, 'This page: ', h('code', {}, page)));

    if (!templates.length) {
      body.append(
        h('p', { class: 'hint' }, 'No templates yet. Fill out the form on this page by hand, then click ', h('b', {}, 'Save page as template'), '.'),
      );
    } else {
      const sel = h('select', { class: 'grow', 'aria-label': 'Template', onchange: () => ((selectedId = sel.value), render()) });
      if (!selectedId) sel.append(h('option', { value: '' }, '— choose a template —'));
      if (mine.length) sel.append(h('optgroup', { label: 'This page' }, ...mine.map((t) => h('option', { value: t.id }, t.name))));
      if (rest.length)
        sel.append(
          h('optgroup', { label: 'Other pages on this site' }, ...rest.map((t) => h('option', { value: t.id }, `${t.name}  (${t.page})`))),
        );
      sel.value = selectedId;
      const t = selected();
      body.append(
        h(
          'div',
          { class: 'row' },
          sel,
          h('button', { class: 'primary', disabled: !t, onclick: () => t && doFill(t) }, 'Fill'),
        ),
      );
      if (t) {
        // Saved with the template, so a shared form's template always fills this way.
        const keep = h('input', {
          type: 'checkbox',
          id: 'pa-keep',
          checked: keepsAnswers(t),
          onchange: async () => {
            t.keepExisting = keep.checked;
            await persist();
            setStatus(
              keep.checked
                ? `“${t.name}” will only fill fields nobody has answered yet, and leave answers already on the page alone.`
                : `Overwrite mode is on for “${t.name}”.`,
              keep.checked ? 'ok' : 'warn',
            );
          },
        });
        body.append(
          h(
            'label',
            {
              class: 'row small keep',
              htmlFor: 'pa-keep',
              title: 'On by default. Fields that already have an answer are left alone, and checkboxes are only ever ticked, never unticked. Untick to overwrite: fill every ticked field, replacing what is on the page.',
            },
            keep,
            h('span', {}, 'Keep existing answers ', h('span', { class: 'muted' }, '(default, for shared forms)')),
          ),
        );
        // Stays visible for as long as overwrite is on, right where it was switched on.
        if (!keepsAnswers(t))
          body.append(
            h(
              'div',
              { class: 'overwrite-warn', role: 'alert' },
              h('b', {}, '⚠ Overwrite is on. '),
              "Fill will replace answers colleagues have already entered on this page. Tick the box above to keep them.",
            ),
          );
      }
      if (t)
        body.append(
          h(
            'div',
            { class: 'row' },
            h('button', { onclick: () => ((editing = structuredClone(t)), (editMode = 'edit'), (status.text = ''), render()) }, 'Edit'),
            h('button', { onclick: () => updateFromPage(t) }, 'Update from page'),
            h('button', { class: 'danger', onclick: () => remove(t) }, 'Delete'),
          ),
        );
    }
    body.append(h('div', { class: 'row' }, h('button', { class: 'wide', onclick: saveNew }, '+ Save page as template')));
    return body;
  }

  function valueControl(f: FieldEntry) {
    if (f.loc.type === 'checkbox') {
      const s = h('select', { onchange: () => (f.value = s.value) }, h('option', { value: 'true' }, 'Checked'), h('option', { value: 'false' }, 'Unchecked'));
      s.value = f.value;
      return s;
    }
    if (f.loc.type === 'radio') return h('span', { class: 'muted' }, 'select this option');

    if (f.loc.tag === 'select') {
      const live = locate(f) as HTMLSelectElement | null;
      if (live && !live.multiple) {
        const s = h('select', {
          onchange: () => {
            f.value = s.value;
            f.text = clean(s.selectedOptions[0]?.text);
          },
        });
        Array.from(live.options).forEach((o) => s.append(h('option', { value: o.value }, clean(o.text) || '(blank)')));
        if (!Array.from(live.options).some((o) => o.value === f.value))
          s.append(h('option', { value: f.value }, f.text || f.value ? `${f.text || f.value} (saved)` : '(nothing saved — choose)'));
        s.value = f.value;
        return s;
      }
    }
    if (f.loc.tag === 'textarea') return h('textarea', { rows: 2, value: f.value, oninput: (e: Event) => (f.value = (e.target as HTMLTextAreaElement).value) });
    return h('input', { type: 'text', value: f.value, oninput: (e: Event) => (f.value = (e.target as HTMLInputElement).value) });
  }

  function editView(draft: Template) {
    const count = () => `${draft.fields.filter((f) => f.enabled).length} of ${draft.fields.length} fields will be filled`;
    const counter = h('span', { class: 'muted small' }, count());
    const boxes: HTMLInputElement[] = [];

    const rows = draft.fields.map((f) => {
      const box = h('input', {
        type: 'checkbox',
        checked: f.enabled,
        'aria-label': `Fill ${displayName(f)}`,
        onchange: () => ((f.enabled = box.checked), (counter.textContent = count())),
      });
      boxes.push(box);
      const label = h(
        'button',
        {
          class: 'link field-name',
          title: 'Show this field on the page',
          onclick: () => {
            const el = locate(f);
            if (!el) return setStatus(`“${displayName(f)}” isn't on this page right now.`, 'warn');
            el.scrollIntoView({ block: 'center', behavior: 'smooth' });
            flash(el, '#2563eb');
          },
        },
        displayName(f),
      );
      const control = valueControl(f);
      control.setAttribute('aria-label', `Value for ${displayName(f)}`);
      return h('div', { class: 'field' }, box, label, control);
    });

    const setAll = (on: boolean) => {
      draft.fields.forEach((f, i) => ((f.enabled = on), (boxes[i].checked = on)));
      counter.textContent = count();
    };

    const save = async () => {
      draft.name = clean(nameInput.value) || templates.find((t) => t.id === draft.id)?.name || 'Untitled';
      const i = templates.findIndex((t) => t.id === draft.id);
      if (i >= 0) templates[i] = draft;
      else templates.push(draft);
      selectedId = draft.id;
      await persist();
      editing = null;
      setStatus(`Saved “${draft.name}”.`);
    };

    const cancel = () => {
      editing = null;
      if (editMode === 'edit') status.text = '';
      else status = { text: editMode === 'new' ? 'Template not saved.' : 'Update cancelled. Nothing was changed.', kind: 'ok' };
      render();
    };

    // Kept on the draft as you type, so a redraw (e.g. a status message) doesn't lose it.
    const nameInput = h('input', { type: 'text', class: 'grow', id: 'pa-name', value: draft.name, oninput: () => (draft.name = nameInput.value) });
    return h(
      'div',
      { class: 'body' },
      h('div', { class: 'row' }, h('label', { class: 'small', htmlFor: 'pa-name' }, 'Name'), nameInput),
      h(
        'div',
        { class: 'row small' },
        counter,
        h('span', { class: 'grow' }),
        h('button', { class: 'link', onclick: () => setAll(true) }, 'All'),
        h('button', { class: 'link', onclick: () => setAll(false) }, 'None'),
      ),
      h('div', { class: 'list' }, ...rows),
      h('p', { class: 'hint small' }, 'Unticked fields are not filled, and their values are not saved.'),
      h('p', { class: 'hint small' }, 'Tip: type ', h('code', {}, '{{today}}'), ', ', h('code', {}, '{{today+1}}'), ' or ', h('code', {}, '{{time}}'), ' to insert the date or time when filling.'),
      h(
        'div',
        { class: 'row' },
        h('button', { class: 'primary', onclick: save }, 'Save'),
        h('button', { onclick: cancel }, 'Cancel'),
      ),
    );
  }

  function footer() {
    return h(
      'div',
      { class: 'foot' },
      status.text && h('div', { class: `status ${status.kind}` }, status.text),
      lastFill && !editing && h('button', { class: 'wide', onclick: doUndo }, 'Undo fill'),
      h(
        'div',
        { class: 'row small' },
        h('span', { class: 'muted grow', title: storage.kind === 'site' ? "Saved in this website's browser storage. Clearing site data deletes it — use Export to back up." : 'Saved in the extension.' }, storage.kind === 'site' ? 'Stored in this browser' : 'Stored in extension'),
        h('button', { class: 'link', onclick: exportAll }, 'Export'),
        h('button', { class: 'link', onclick: importFile }, 'Import'),
        h('span', { class: 'muted version', title: `Page Autofill version ${VERSION}` }, `v${VERSION}`),
      ),
    );
  }

  function render() {
    panel.classList.toggle('min', minimized);
    if (minimized) return panel.replaceChildren(header());
    // Redrawing replaces the field list, so keep its scroll position (long forms).
    const scroll = panel.querySelector('.list')?.scrollTop ?? 0;
    panel.replaceChildren(header(), editing ? editView(editing) : mainView(), footer());
    const list = panel.querySelector('.list');
    if (list) list.scrollTop = scroll;
  }

  function enableDrag(handle: HTMLElement) {
    handle.addEventListener('pointerdown', (e) => {
      if ((e.target as HTMLElement).closest('button')) return;
      const r = host.getBoundingClientRect();
      const dx = e.clientX - r.left;
      const dy = e.clientY - r.top;
      const move = (ev: PointerEvent) => {
        host.style.left = `${Math.max(0, ev.clientX - dx)}px`;
        host.style.top = `${Math.max(0, ev.clientY - dy)}px`;
        host.style.right = 'auto';
      };
      const up = () => (removeEventListener('pointermove', move), removeEventListener('pointerup', up));
      addEventListener('pointermove', move);
      addEventListener('pointerup', up);
    });
  }

  async function show() {
    if (!host.isConnected) document.documentElement.append(host);
    await load();
    render();
  }

  return {
    toggle() {
      if (host.isConnected) host.remove();
      else show();
    },
    async fillLast() {
      await load();
      const t = forPage()[0];
      selectedId = t?.id ?? '';
      if (!host.isConnected) document.documentElement.append(host);
      if (!t) return setStatus('No template saved for this page yet.', 'warn');
      editing = null;
      await doFill(t);
    },
  };
}
