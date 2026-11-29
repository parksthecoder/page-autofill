// Takes the screenshots for the user guide (docs/images/) by driving the real tool on the
// practice form, then adding numbered callouts. Run `npm run screenshots` after UI changes.
// Uses only made-up data. Needs Playwright's Chromium (`npx playwright install chromium`).
import { createServer } from 'node:http';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');

const OUT = 'docs/images';
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });

const server = createServer((req, res) => {
  const file = { '/': 'dist/install.html', '/install.html': 'dist/install.html', '/practice-form.html': 'dist/practice-form.html' }[req.url.split('?')[0]];
  if (!file) return res.writeHead(404).end();
  res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end(readFileSync(file));
}).listen(0);
const base = `http://localhost:${server.address().port}`;
const bookmarklet = readFileSync('dist/autofill.js', 'utf8');

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1280, height: 820 }, deviceScaleFactor: 2 });
// Hold the green "just filled" outlines on screen long enough to photograph them.
await context.addInitScript(() => {
  const real = window.setTimeout;
  window.setTimeout = (fn, ms, ...args) => real(fn, ms === 1600 ? 10 * 60 * 1000 : ms, ...args);
});
const page = await context.newPage();
// Prompts get `promptName`, or the suggested name when it's null.
let promptName = 'Routine visit';
page.on('dialog', (d) => (d.type() === 'prompt' ? d.accept(promptName ?? d.defaultValue()) : d.accept()));

const panel = () => page.locator('#__page_autofill_host__ .panel');
const btn = (name) => page.locator('#__page_autofill_host__').getByRole('button', { name, exact: true });
const field = (name) => page.locator('#__page_autofill_host__ .field', { hasText: name });
const runBookmarklet = () => page.evaluate(bookmarklet);
const settle = () => page.waitForTimeout(350);

/* ----------------------------------------------------------- callouts */

/**
 * Draws numbered callouts on top of a page (and the panel). Works on chrome:// pages too.
 * Each note: { at: Locator, text, side: 'left' | 'right' | 'below' | 'above' }.
 */
async function annotate(notes, p = page, key = null) {
  const boxes = [];
  for (const n of notes) {
    if (n.swatch) {
      boxes.push({ swatch: n.swatch, text: n.text });
      continue;
    }
    // `at` can be one locator or several; several get one ring around them all.
    const rects = await Promise.all([n.at].flat().map((l) => l.boundingBox()));
    const x = Math.min(...rects.map((r) => r.x));
    const y = Math.min(...rects.map((r) => r.y));
    const width = Math.max(...rects.map((r) => r.x + r.width)) - x;
    const height = Math.max(...rects.map((r) => r.y + r.height)) - y;
    boxes.push({ x, y, width, height, text: n.text, side: n.side ?? 'left', badge: n.badge ?? 'corner' });
  }
  await p.evaluate(([boxes, key]) => {
    document.getElementById('__shots__')?.remove();
    const layer = document.createElement('div');
    layer.id = '__shots__';
    layer.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:2147483647;font:600 14px/1.3 system-ui,-apple-system,"Segoe UI",sans-serif';
    document.documentElement.append(layer); // on the page first, so the labels can be measured
    let n = 0;
    boxes.forEach((b) => {
      if (b.swatch) return; // explained in the key only
      const i = n++;
      const pad = 5;
      const ring = document.createElement('div');
      ring.style.cssText = `position:fixed;left:${b.x - pad}px;top:${b.y - pad}px;width:${b.width + pad * 2}px;height:${b.height + pad * 2}px;border:3px solid #e5484d;border-radius:9px;box-shadow:0 0 0 4px rgba(229,72,77,.18)`;
      const tag = document.createElement('div');
      tag.style.cssText = 'position:fixed;display:flex;align-items:center;gap:8px;max-width:290px;padding:7px 12px 7px 7px;border-radius:20px;background:#e5484d;color:#fff;box-shadow:0 4px 14px rgba(0,0,0,.22)';
      const num = document.createElement('span');
      num.style.cssText = 'flex:none;display:grid;place-items:center;width:22px;height:22px;border-radius:50%;background:#fff;color:#e5484d';
      num.textContent = String(i + 1);
      tag.append(num, [b.text].flat().join(' '));
      layer.append(ring, tag);
      if (key) {
        // Crowded spot: a numbered badge on the ring, and the text goes in the key box.
        tag.style.cssText = 'position:fixed;display:grid;place-items:center;width:26px;height:26px;border-radius:50%;background:#e5484d;color:#fff;box-shadow:0 2px 8px rgba(0,0,0,.25)';
        tag.replaceChildren(String(i + 1));
        // 'corner' sits on the ring's top-left corner; the others sit beside it, clear of other rows.
        const mid = b.y + b.height / 2 - 13;
        const centre = b.x + b.width / 2 - 13;
        const [x, y] = {
          corner: [b.x - pad - 13, b.y - pad - 13],
          left: [b.x - pad - 32, mid],
          right: [b.x + b.width + pad + 6, mid],
          above: [centre, b.y - pad - 32],
          below: [centre, b.y + b.height + pad + 6],
        }[b.badge];
        tag.style.left = `${x}px`;
        tag.style.top = `${y}px`;
        return;
      }
      const t = tag.getBoundingClientRect();
      const cy = b.y + b.height / 2 - t.height / 2;
      const cx = b.x + b.width / 2 - t.width / 2;
      const pos = {
        left: [b.x - pad - 14 - t.width, cy],
        right: [b.x + b.width + pad + 14, cy],
        below: [cx, b.y + b.height + pad + 12],
        above: [cx, b.y - pad - 12 - t.height],
      }[b.side];
      tag.style.left = `${Math.max(8, Math.min(pos[0], innerWidth - t.width - 8))}px`;
      tag.style.top = `${Math.max(8, pos[1])}px`;
    });
    if (key) {
      const box = document.createElement('div');
      box.style.cssText = `position:fixed;left:${key.x}px;top:${key.y}px;width:${key.width ?? 320}px;padding:12px 14px;display:grid;gap:${key.gap ?? 9}px;background:#fff;color:#1f2328;border:2px solid #e5484d;border-radius:12px;box-shadow:0 8px 24px rgba(0,0,0,.18);font-size:${key.fontSize ?? 14}px`;
      if (key.title) {
        const title = document.createElement('div');
        title.style.cssText = 'font-size:1.2em;font-weight:700;margin-bottom:2px';
        title.textContent = key.title;
        box.append(title);
      }
      let k = 0;
      boxes.forEach((b) => {
        const row = document.createElement('div');
        row.style.cssText = 'display:flex;gap:10px;align-items:flex-start;line-height:1.3';
        const num = document.createElement('span');
        if (b.swatch) num.style.cssText = `flex:none;width:22px;height:22px;border-radius:6px;border:3px solid ${b.swatch};background:#fff`;
        else {
          num.style.cssText = 'flex:none;display:grid;place-items:center;width:22px;height:22px;border-radius:50%;background:#e5484d;color:#fff;font-size:13px';
          num.textContent = String(++k);
        }
        // Text can be [name, explanation]: the name is bold, the explanation plain.
        const text = document.createElement('span');
        const [name, ...rest] = [b.text].flat();
        if (rest.length) {
          const strong = document.createElement('b');
          strong.textContent = name;
          const plain = document.createElement('span');
          plain.style.fontWeight = '400';
          plain.textContent = ' ' + rest.join(' ');
          text.append(strong, plain);
        } else text.textContent = name;
        row.append(num, text);
        box.append(row);
      });
      layer.append(box);
    }
  }, [boxes, key]);
}
/** Remove the held green "just filled" outlines, so they don't linger into later shots. */
const clearFlash = () => page.evaluate(() => document.querySelectorAll('input, select, textarea').forEach((e) => (e.style.outline = '')));
const clearNotes = () => page.evaluate(() => document.getElementById('__shots__')?.remove());

async function shot(name, clip) {
  await settle();
  await page.screenshot({ path: `${OUT}/${name}.png`, ...(clip ? { clip } : {}) });
  console.log(`${OUT}/${name}.png`);
  await clearNotes();
}
/** The panel's area plus a margin, for close-ups. */
async function panelClip(margin = 24, extraLeft = 0) {
  const b = await panel().boundingBox();
  const x = Math.max(0, b.x - margin - extraLeft);
  return { x, y: Math.max(0, b.y - margin), width: Math.min(1280 - x, b.width + margin * 2 + extraLeft), height: b.height + margin * 2 };
}

/** Fill the practice form by hand, as a first-time user would (made-up details only). */
async function fillByHand() {
  await page.fill('#patient-name', 'Pat Example');
  await page.fill('#dob', '1980-04-12');
  await page.fill('#record-no', 'EX-000123');
  await page.fill('#visit-date', '2026-01-15');
  await page.selectOption('#visit-type', 'routine');
  await page.selectOption('#provider', 'p2');
  await page.selectOption('#region', 'north');
  await page.waitForFunction(() => document.querySelectorAll('#location option').length > 1);
  await page.selectOption('#location', 'lakeside');
  await page.selectOption('#follow-up', '2w');
  const findings = ['1', '1', '1', '1', '2', '2', '1', '1'];
  for (let i = 0; i < findings.length; i++) await page.selectOption(`select[name=assess_${i}]`, findings[i]);
  await page.check('input[name=consent]');
  await page.check('input[name=allergies_reviewed]');
  await page.check('input[name=meds_reviewed]');
  await page.check('input[value=stable]');
  await page.fill('#notes', 'Routine review. No new concerns.');
}

/* ---------------------------------------------------------- 1. install */
await page.setViewportSize({ width: 1000, height: 760 });
await page.goto(`${base}/install.html`);
await annotate([{ at: page.locator('a.drag'), text: 'Drag this button onto your bookmarks bar', side: 'right' }]);
await shot('01-install-page');

/* ------------------------------------------------- 2. practice by hand */
await page.setViewportSize({ width: 1280, height: 820 });
await page.goto(`${base}/practice-form.html`);
await fillByHand();
await page.evaluate(() => scrollTo(0, 0));
await shot('02-fill-by-hand');

/* ----------------------------------------------------- 3. open panel */
await runBookmarklet();
await panel().waitFor();
await annotate([{ at: btn('+ Save page as template'), text: 'Save what is on the page as a template', side: 'left' }]);
await shot('03-open-panel');

/* -------------------------------------------- 4. review before saving */
await btn('+ Save page as template').click();
await field('Patient name').waitFor();
for (const name of ['Patient name', 'Date of birth', 'Record number']) await field(name).locator('input[type=checkbox]').uncheck();
await annotate([
  { at: page.locator('#__page_autofill_host__ .list .field').nth(0).locator('input[type=checkbox]'), text: 'Untick personal details. Their values are never saved.', side: 'left' },
  { at: page.locator('#__page_autofill_host__ .list .field').nth(3).locator('input[type=checkbox]'), text: 'Ticked fields are filled every time', side: 'left' },
  { at: btn('Save'), text: 'Then click Save', side: 'left' },
]);
await shot('04-review-and-save');

/* ------------------------------------------------- 5. the main panel */
await btn('Save').click();
await btn('Fill').waitFor();
await annotate(
  [
    { at: page.locator('#__page_autofill_host__ select.grow'), text: 'Pick a template. Your most recent one is chosen for you.', badge: 'left' },
    { at: btn('Fill'), text: 'Fill the page with it', badge: 'corner' },
    { at: page.locator('#__page_autofill_host__ label.keep'), text: "On by default: colleagues' answers are left alone. Untick to overwrite.", badge: 'left' },
    { at: btn('Edit').locator('..'), text: 'Edit the template, update it from the page, or delete it', badge: 'left' },
    { at: btn('+ Save page as template'), text: 'Save another template, e.g. "Follow-up"', badge: 'left' },
  ],
  page,
  { x: 536, y: 60, width: 320 },
);
await shot('05-saved-template', await panelClip(24, 360));

/* ---------------------------------------------------------- 6. fill */
await page.goto(`${base}/practice-form.html`);
await runBookmarklet();
await btn('Fill').click();
await page.locator('#__page_autofill_host__ .status', { hasText: 'Filled' }).waitFor();
await annotate(
  [
    { at: page.locator('fieldset').nth(1), text: 'Filled fields flash green. The patient details were unticked, so they stay empty.' },
    { at: page.locator('#__page_autofill_host__ .status'), text: 'What was filled, and anything that was not' },
    { at: btn('Undo fill'), text: 'Wrong template? Undo puts everything back.' },
  ],
  page,
  { x: 905, y: 392, width: 355 },
);
await shot('06-fill');

/* ---------------------------------------------------------- 7. undo */
await btn('Undo fill').click();
await page.locator('#__page_autofill_host__ .status', { hasText: 'Undid' }).waitFor();
await page.waitForTimeout(500);
await clearFlash();
await annotate([{ at: page.locator('#__page_autofill_host__ .status'), text: 'Every field is put back as it was', side: 'left' }]);
await shot('07-undo');
await btn('Fill').click();
await page.locator('#__page_autofill_host__ .status', { hasText: 'Filled' }).waitFor();
await clearFlash();

/* ---------------------------------------------------------- 8. edit */
await btn('Edit').click();
await field('Visit date').waitFor();
await field('Visit date').locator('input[type=text]').fill('{{today}}');
await field('Provider').locator('button.field-name').click();
await page.waitForTimeout(700);
await annotate(
  [
    { at: field('Visit date').locator('input[type=text]'), text: 'Type {{today}} to fill in the date of the day you fill' },
    { at: field('Provider').locator('button.field-name'), text: 'Click a field name to find it on the page...' },
    { at: page.locator('#provider'), text: '...it scrolls into view and flashes blue' },
    { at: btn('Save'), text: 'Save your changes' },
  ],
  page,
  { x: 360, y: 470, width: 380 },
);
await shot('08-edit');
await btn('Save').click();

/* --------------------------------------------------- 9. update from page */
await page.goto(`${base}/practice-form.html`);
await runBookmarklet();
await btn('Fill').click();
await page.locator('#__page_autofill_host__ .status', { hasText: 'Filled' }).waitFor();
await clearFlash();
await page.selectOption('#follow-up', '1m');
await btn('Update from page').click();
await field('Follow-up in').waitFor();
await field('Follow-up in').scrollIntoViewIfNeeded();
await annotate([
  { at: page.locator('#__page_autofill_host__ .status'), text: 'Nothing changes until you click Save', side: 'left' },
  { at: field('Follow-up in').locator('select'), text: 'The new value from the page', side: 'left' },
]);
await shot('09-update-from-page');
await btn('Save').click();

/* ---------------------------------------------- 10. a page that changed */
await page.goto(`${base}/practice-form.html`);
// Pretend the site changed since the template was saved: an option and a field are gone.
await page.evaluate(() => {
  document.querySelector('#follow-up option[value="1m"]').remove();
  document.querySelector('#notes').closest('fieldset').remove();
});
await runBookmarklet();
await btn('Fill').click();
await page.locator('#__page_autofill_host__ .status', { hasText: 'Filled' }).waitFor();
await clearFlash();
await annotate([{ at: page.locator('#__page_autofill_host__ .status'), text: 'If the page changed, you are told exactly what was skipped and why', side: 'left' }]);
await shot('10-page-changed', await panelClip(24, 360));

/* ------------------------------------------- 11. keep existing answers */
await page.goto(`${base}/practice-form.html`);
// A colleague has already answered some of the form.
await page.selectOption('#visit-type', 'follow-up');
await page.selectOption('#provider', 'p1');
for (const [i, v] of [[0, '3'], [1, '2'], [4, '4']]) await page.selectOption(`select[name=assess_${i}]`, v);
await runBookmarklet();
// Keep existing answers is on by default, so there's nothing to tick.
await btn('Fill').click();
await page.locator('#__page_autofill_host__ .status', { hasText: 'Filled' }).waitFor();
await annotate(
  [
    { at: page.locator('#__page_autofill_host__ label.keep'), text: 'On by default. Untick it for a template to overwrite answers instead.', badge: 'left' },
    { at: page.locator('#visit-type'), text: "A colleague's answer: kept, outlined in amber" },
    { at: page.locator('#region'), text: 'Unanswered: filled from your template, outlined in green' },
    { at: page.locator('#__page_autofill_host__ .status'), text: 'How many answers were kept' },
  ],
  page,
  { x: 905, y: 400, width: 355 },
);
await shot('11-keep-existing');
await clearFlash();

/* ------------------------------------------- 12. overwrite, with warning */
await page.locator('#__page_autofill_host__').getByLabel('Keep existing answers').uncheck();
await annotate(
  [
    { at: page.locator('#__page_autofill_host__ label.keep'), text: 'Untick to overwrite instead', badge: 'left' },
    { at: page.locator('#__page_autofill_host__ .overwrite-warn'), text: 'A warning stays here for as long as overwrite is on', badge: 'left' },
  ],
  page,
  { x: 536, y: 90, width: 320 },
);
await shot('12-overwrite-warning', await panelClip(24, 360));
// Back to the default for the next shots.
await page.locator('#__page_autofill_host__').getByLabel('Keep existing answers').check();

/* --------------------------------------------------- 12. export/import */
await page.goto(`${base}/practice-form.html`);
await runBookmarklet();
await btn('Fill').waitFor();
await annotate(
  [
    { at: page.locator('#__page_autofill_host__ .last-used'), text: 'When it was last used. Unused for 30 days, it deletes itself.', badge: 'left' },
    { at: btn('Delete'), text: 'Delete the chosen template (asks first)', badge: 'right' },
    { at: btn('Export'), text: 'Back up all templates on this site to a file. Keep it private.' },
    { at: btn('Import'), text: 'Restore templates from a backup file' },
  ],
  page,
  { x: 540, y: 90, width: 330 },
);
await shot('15-backup-and-delete', await panelClip(24, 360));

/* -------------------------------------------------------- 12. minimize */
await page.locator('#__page_autofill_host__').getByRole('button', { name: 'Minimize' }).click();
await annotate([{ at: panel(), text: 'Minimized. Click ▢ to expand it, or drag the title bar to move it.', side: 'below' }]);
await shot('16-minimized', { x: 760, y: 0, width: 520, height: 150 });

/* ------------------------------------------------------- 13. dark mode */
await page.emulateMedia({ colorScheme: 'dark' });
await page.locator('#__page_autofill_host__').getByRole('button', { name: 'Expand' }).click();
await btn('Fill').click();
await page.locator('#__page_autofill_host__ .status', { hasText: 'Filled' }).waitFor();
await shot('17-dark-mode', await panelClip(16));
await page.emulateMedia({ colorScheme: 'light' });

/* ---------------------------------------------- 13–14. shift templates */
// Taken last, so the earlier shots show a page without shift templates.
promptName = null; // accept the suggested names, e.g. "7:00 am shift"
for (const [begin, end, visit, provider] of [
  ['03:00 pm', '11:00 pm', 'follow-up', 'p3'],
  ['07:00 am', '03:00 pm', 'routine', 'p2'],
]) {
  await page.goto(`${base}/practice-form.html`);
  await page.fill('#begin-time', begin);
  await page.fill('#end-time', end);
  await page.selectOption('#visit-type', visit);
  await page.selectOption('#provider', provider);
  await runBookmarklet();
  await btn('+ Save page as template').click();
  await btn('Save').click();
  await page.locator('#__page_autofill_host__ .status', { hasText: 'Saved' }).waitFor();
}
await page.goto(`${base}/practice-form.html`);
await page.fill('#begin-time', '07:00 am');
await runBookmarklet();
await page.locator('#__page_autofill_host__ .shift-line').waitFor();
await annotate(
  [
    { at: page.locator('#begin-time'), text: "The page's first time: when this shift starts" },
    { at: page.locator('#__page_autofill_host__ .shift-line'), text: 'Page Autofill reads it…' },
    { at: page.locator('#__page_autofill_host__ select.grow'), text: '…and picks that shift\'s template for you' },
  ],
  page,
  { x: 905, y: 400, width: 355 },
);
await shot('13-shift-templates');

await btn('Edit').click();
await page.locator('#__page_autofill_host__ #pa-shift').waitFor();
await annotate(
  [{ at: page.locator('#__page_autofill_host__ #pa-shift'), text: 'The shift this template is for. Change it, or leave it blank for any shift.' }],
  page,
  { x: 536, y: 90, width: 320 },
);
await shot('14-shift-start', await panelClip(24, 360));
await btn('Cancel').click();

/* ------------------------------------- overview: every part of the panel */
// A real result to explain: the 7:00 am shift template, filled into a form a colleague has
// already started, so the picture shows the shift start, kept answers, the status and Undo.
// Replace the short 7:00 am template from the shift shots with a complete one.
await page.goto(`${base}/practice-form.html`);
await page.fill('#begin-time', '07:00 am');
await runBookmarklet();
await btn('Delete').click(); // the 7:00 am shift template, picked automatically
await page.locator('#__page_autofill_host__ .status', { hasText: 'Deleted' }).waitFor();
await fillByHand();
for (const id of ['#patient-name', '#dob', '#record-no']) await page.fill(id, '');
await page.fill('#end-time', '03:00 pm');
await btn('+ Save page as template').click();
await btn('Save').click();
await page.locator('#__page_autofill_host__ .status', { hasText: 'Saved' }).waitFor();

// The whole practice page, with the panel where it normally sits, after a real fill.
await page.setViewportSize({ width: 1280, height: 900 });
await page.goto(`${base}/practice-form.html`);
await page.fill('#begin-time', '07:00 am');
await page.selectOption('#visit-type', 'follow-up');
await page.selectOption('#provider', 'p1');
for (const [i, v] of [[0, '3'], [1, '2']]) await page.selectOption(`select[name=assess_${i}]`, v);
await runBookmarklet();
await btn('Fill').click();
await page.locator('#__page_autofill_host__ .status', { hasText: 'Kept' }).waitFor();
await settle();

const host = page.locator('#__page_autofill_host__');
await annotate(
  [
    { at: host.locator('.shift-line'), text: ['Is able to read a shift start time', "on the page. It's optional: templates work without one."], badge: 'left' },
    { at: [host.locator('select.grow'), btn('Fill')], text: ['Pick your template', "and click Fill. If the page shows the shift's start time, the matching template is loaded for you."], badge: 'left' },
    { at: [host.locator('.status'), btn('Undo fill')], text: ['Tells you what happened', 'and Undo puts it all back'], badge: 'left' },
    { swatch: '#16a34a', text: ['Green', 'filled from your template'] },
    { swatch: '#d97706', text: ["Amber", "a colleague's answer, kept"] },
  ],
  page,
  { x: 905, y: 462, width: 355, fontSize: 15 },
);
await page.screenshot({ path: `${OUT}/overview.png` });
console.log(`${OUT}/overview.png`);
await clearNotes();
await browser.close();

/* ------------------------------------------------- 14–15. the extension */
const temp = mkdtempSync(join(tmpdir(), 'page-autofill-shots-'));
const extPath = join(temp, 'page-autofill');
cpSync(resolve('dist/extension'), extPath, { recursive: true });
const ext = await chromium.launchPersistentContext(join(temp, 'profile'), {
  channel: 'chromium',
  viewport: { width: 1100, height: 560 },
  deviceScaleFactor: 2,
  args: [`--disable-extensions-except=${extPath}`, `--load-extension=${extPath}`],
});
const extPage = ext.pages()[0] ?? (await ext.newPage());
await extPage.goto('chrome://extensions');
await extPage.locator('#devMode').click();
await extPage.locator('extensions-item').first().waitFor();
await extPage.waitForTimeout(500);
await annotate(
  [
    { at: extPage.locator('#devMode'), text: 'Turn on Developer mode' },
    { at: extPage.locator('#loadUnpacked'), text: 'Click Load unpacked and choose the dist/extension folder' },
    { at: extPage.locator('extensions-item').first(), text: 'Page Autofill is installed. Pin it from the puzzle-piece menu.' },
  ],
  extPage,
  { x: 24, y: 330, width: 400 },
);
await extPage.screenshot({ path: `${OUT}/18-extension-installed.png` });
console.log(`${OUT}/18-extension-installed.png`);

await extPage.goto('chrome://extensions/shortcuts');
await extPage.getByText('Fill this page with its most recently used template').waitFor();
await extPage.evaluate(() => document.activeElement?.blur());
await extPage.mouse.click(5, 300);
await extPage.waitForTimeout(400);
await extPage.screenshot({ path: `${OUT}/19-extension-shortcuts.png`, clip: { x: 0, y: 0, width: 1100, height: 330 } });
console.log(`${OUT}/19-extension-shortcuts.png`);
await ext.close();
rmSync(temp, { recursive: true, force: true });
server.close();
