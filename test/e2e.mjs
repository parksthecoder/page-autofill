// End-to-end test: serves demo pages with a strict Content-Security-Policy, runs the built
// script the same way the bookmarklet would, saves a template, reloads, and fills.
import { build } from 'esbuild';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import assert from 'node:assert/strict';

await build({ entryPoints: ['test/react-form.tsx'], bundle: true, outfile: 'test/.build/react-form.js', define: { 'process.env.NODE_ENV': '"production"' }, logLevel: 'error' });

const files = {
  '/demo.html': 'test/demo.html',
  '/demo.js': 'test/demo.js',
  '/frame.html': 'test/frame.html',
  '/react.html': 'test/react.html',
  '/react-form.js': 'test/.build/react-form.js',
  '/shift.html': 'test/shift.html',
  '/shift.js': 'test/shift.js',
};
const server = createServer((req, res) => {
  // /record/<anything>/demo.html → demo.html, so we can check templates follow the page across record IDs
  const path = req.url.split('?')[0].replace(/^\/record\/[^/]+/, '');
  const file = files[path];
  if (!file) return res.writeHead(404).end();
  res.writeHead(200, {
    'content-type': path.endsWith('.js') ? 'text/javascript' : 'text/html',
    // Strict policy: no inline scripts or inline <style>. The panel must still work and be styled.
    'content-security-policy': "default-src 'self'; script-src 'self'; style-src 'self'",
  });
  res.end(readFileSync(file));
}).listen(0);
const base = `http://localhost:${server.address().port}`;

const code = readFileSync('dist/autofill.js', 'utf8');
assert.doesNotMatch(readFileSync('dist/install.html', 'utf8'), /%[A-Z]+%/, 'install page has no unfilled placeholders');
const { version } = JSON.parse(readFileSync('package.json', 'utf8'));
assert.match(readFileSync('dist/install.html', 'utf8'), new RegExp(`version ${version.replaceAll('.', '\\.')}`), 'install page shows the version');
const browser = await chromium.launch();
const page = await browser.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
// Dialogs: prompts get `promptAnswer` (null = accept the suggested name); confirms get `confirmAnswer`.
let promptAnswer = 'Routine visit';
let confirmAnswer = true;
const dialogs = [];
page.on('dialog', (d) => {
  dialogs.push({ type: d.type(), message: d.message(), suggested: d.defaultValue() });
  if (d.type() === 'prompt') return d.accept(promptAnswer ?? d.defaultValue());
  return d.type() === 'confirm' && !confirmAnswer ? d.dismiss() : d.accept();
});

const runBookmarklet = () => page.evaluate(code);
const panel = () => page.locator('#__page_autofill_host__');
const btn = (name) => panel().getByRole('button', { name, exact: true });
const status = () => panel().locator('.status').textContent();
const stored = () => page.evaluate(() => localStorage.getItem('__page_autofill_v1__') ?? '');
const templateCount = async () => JSON.parse((await stored()) || '[]').length;

/* ---------- Plain HTML form, with iframe, dependent dropdown, strict CSP ---------- */
await page.goto(`${base}/record/1001/demo.html`);
await page.fill('#reason', 'Annual check');
await page.selectOption('#ptype', '2');
await page.selectOption('#severity', '2');
await page.fill('textarea[name=notes]', 'No concerns.\nContinue current plan.');
await page.check('input[name=consent]');
await page.check('input[value=stable]');
await page.fill('input[name=vdate]', '2026-01-15');
await page.selectOption('#region', 'east');
await page.waitForFunction(() => document.querySelectorAll('#clinic option').length > 2);
await page.selectOption('#clinic', 'albany');
await page.fill('#pname', 'Jane Doe');
await page.frameLocator('iframe').locator('input[name=billing]').fill('99213');
await page.check('text=Urgent');
const grid = page.locator('#grid select');
await grid.nth(0).selectOption('b');
await grid.nth(1).selectOption('c');
await grid.nth(2).selectOption('a');

await runBookmarklet();
await page.getByText('Page Autofill').waitFor();
const bg = await panel().evaluate((h) => getComputedStyle(h.shadowRoot.querySelector('.panel')).borderRadius);
assert.equal(bg, '10px', 'panel styles apply under strict CSP');
assert.ok(await panel().evaluate((h) => !!h.shadowRoot.querySelector('.head svg circle')), 'logo draws under strict CSP');
assert.equal(await panel().locator('.version').textContent(), `v${version}`, 'panel shows the version');
await page.screenshot({ path: 'test/.build/1-empty-panel.png' });

await btn('+ Save page as template').click();
await panel().getByText('fields will be filled').waitFor();
// Untick patient name (changes every visit)
const nameRow = panel().locator('.field', { hasText: 'Patient name' });
await nameRow.locator('input[type=checkbox]').uncheck();
// Change the visit date to {{today}}
await panel().locator('.field', { hasText: 'Visit date' }).locator('input[type=text]').fill('{{today}}');
await page.screenshot({ path: 'test/.build/2-edit-view.png' });
await btn('Save').click();
assert.match(await status(), /Saved “Routine visit”/);
assert.doesNotMatch(await stored(), /Jane Doe/, 'unticked value is not stored');
assert.match(await stored(), /Annual check/, 'ticked value is stored');
console.log('✓ unticked field values are never stored');

/* ---------- Different record ID: template should still be offered and fill everything ---------- */
await page.goto(`${base}/record/2002/demo.html`);
await runBookmarklet();
await btn('Fill').click();
await panel().locator('.status', { hasText: 'Filled' }).waitFor();
await page.screenshot({ path: 'test/.build/3-filled.png' });

const today = await page.evaluate(() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; });
const readForm = () => page.evaluate(() => {
  const radio = (text) => [...document.querySelectorAll('label')].find((l) => l.textContent.trim() === text).querySelector('input').checked;
  return {
    reason: document.querySelector('#reason').value,
    ptype: document.querySelector('#ptype').value,
    notes: document.querySelector('textarea').value,
    consent: document.querySelector('[name=consent]').checked,
    status: document.querySelector('[name=status]:checked')?.value,
    vdate: document.querySelector('[name=vdate]').value,
    region: document.querySelector('#region').value,
    clinic: document.querySelector('#clinic').value,
    pname: document.querySelector('#pname').value,
    billing: document.querySelector('iframe').contentDocument.querySelector('[name=billing]').value,
    urgent: radio('Urgent'),
    callback: radio('Callback'),
    grid: [...document.querySelectorAll('#grid select')].map((s) => s.value),
    severity: document.querySelector('#severity').value,
  };
});
assert.deepEqual(await readForm(), {
  reason: 'Annual check', ptype: '2', notes: 'No concerns.\nContinue current plan.', consent: true, status: 'stable',
  vdate: today, region: 'east', clinic: 'albany', pname: '', billing: '99213',
  urgent: true, callback: false, grid: ['b', 'c', 'a'], severity: '2',
});
console.log('✓ plain form: text, textarea, select, checkbox, radio, unnamed radio, date+{{today}}, dependent dropdown, iframe, unlabelled dropdowns, unticked field skipped');
console.log('  status:', await status());

/* ---------- Undo puts every field back as it was before the fill ---------- */
await btn('Undo fill').click();
await panel().locator('.status', { hasText: 'Undid' }).waitFor();
await page.waitForTimeout(400); // clinic options reload after region goes back to empty
assert.deepEqual(await readForm(), {
  reason: '', ptype: '', notes: '', consent: false, status: undefined,
  vdate: '', region: '', clinic: '', pname: '', billing: '',
  urgent: false, callback: false, grid: ['', '', ''], severity: '0',
});
assert.equal(await btn('Undo fill').count(), 0, 'undo is offered once');
console.log('✓ undo fill restores the page');
console.log('  status:', await status());

/* ---------- Layout changed: position-only fields are skipped, not filled wrong; clear reasons given ---------- */
await page.goto(`${base}/record/3003/demo.html?extra=1&drop=1`);
await runBookmarklet();
await btn('Fill').click();
await panel().locator('.status', { hasText: 'Filled' }).waitFor();
const shifted = await readForm();
assert.deepEqual(shifted.grid, ['', '', '', ''], 'unlabelled dropdowns are not filled when one was added above them');
assert.equal(shifted.ptype, '', 'removed option is not replaced by another');
assert.equal(shifted.reason, 'Annual check', 'fields with ids still fill');
assert.equal(shifted.clinic, 'albany');
const msg = await status();
assert.match(msg, /Skipped because the page has a different number of fields/);
assert.match(msg, /Saved choice is no longer offered: Visit type \(“Follow-up”\)/);
assert.doesNotMatch(msg, /Not found/);
console.log('✓ layout change: shifted fields skipped, missing option reported clearly');
console.log('  status:', msg);

/* ---------- Cancelling a new template stores nothing ---------- */
const before = await templateCount();
await btn('+ Save page as template').click();
await btn('Cancel').click();
assert.equal(await templateCount(), before, 'cancelled template is not stored');
assert.match(await status(), /not saved/);
console.log('✓ cancelling a new template stores nothing');

/* ---------- Update from page: review first, unticked stays unticked and unstored ---------- */
await page.goto(`${base}/record/4004/demo.html`);
await runBookmarklet();
await btn('Fill').click();
await panel().locator('.status', { hasText: 'Filled' }).waitFor();
await page.fill('#reason', 'Follow-up check');
await page.fill('#pname', 'John Roe');
await btn('Update from page').click();
await panel().getByText('fields will be filled').waitFor();
assert.doesNotMatch(await stored(), /Follow-up check/, 'nothing stored before Save');
const pnameBox = panel().locator('.field', { hasText: 'Patient name' }).locator('input[type=checkbox]');
assert.equal(await pnameBox.isChecked(), false, 'unticked field stays unticked after Update from page');
await btn('Save').click();
assert.match(await stored(), /Follow-up check/, 'updated ticked value is stored');
assert.doesNotMatch(await stored(), /John Roe/, 'unticked value is still not stored');
console.log('✓ update from page: reviewed before saving, unticked fields stay unticked and unstored');

/* ---------- Templates saved by older versions are cleaned when the panel opens ---------- */
await page.evaluate(() => {
  const all = JSON.parse(localStorage.getItem('__page_autofill_v1__'));
  const t = all[0];
  const name = t.fields.find((f) => f.loc.label === 'Patient name');
  name.value = 'Secret Person';
  t.fields.push({ loc: { frame: [], tag: 'input', type: 'radio', index: 0, name: 'status', label: 'Old Radio Choice' }, value: 'worse', enabled: false });
  localStorage.setItem('__page_autofill_v1__', JSON.stringify(all));
});
await page.reload();
await runBookmarklet();
await btn('Fill').waitFor();
assert.doesNotMatch(await stored(), /Secret Person|Old Radio Choice/, 'old unticked values removed on open');
console.log('✓ older templates are cleaned of unticked values');

/* ---------- Export and Import: backups round-trip, damaged files are refused safely ---------- */
const [download] = await Promise.all([page.waitForEvent('download'), panel().getByRole('button', { name: 'Export' }).click()]);
const exported = readFileSync(await download.path(), 'utf8');
assert.equal(JSON.parse(exported).templates.length, await templateCount());
assert.doesNotMatch(exported, /John Roe|Jane Doe|Secret Person/, 'export holds no unticked values');

const importFile = async (name, text) => {
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), panel().getByRole('button', { name: 'Import' }).click()]);
  const previous = await status();
  await chooser.setFiles({ name, mimeType: 'application/json', buffer: Buffer.from(text) });
  await page.waitForFunction((previous) => {
    const text = document.querySelector('#__page_autofill_host__').shadowRoot.querySelector('.status')?.textContent;
    return text && text !== previous;
  }, previous);
  return status();
};
const countBefore = await templateCount();
assert.match(await importFile('broken.json', '{not json'), /Import failed: this file isn't a Page Autofill export/);
assert.match(await importFile('junk.json', JSON.stringify({ templates: [{ id: 'x', fields: 'nope' }, { fields: [] }] })), /Import failed: no templates found/);
// A file with a damaged field: the good parts are kept, the damaged field is dropped.
const damaged = JSON.parse(exported);
damaged.templates[0].id = 'restored-copy';
damaged.templates[0].name = 'Restored copy';
damaged.templates[0].fields.push({ loc: { tag: 'script', type: 'x', index: 0, frame: [] }, value: 'bad', enabled: true }, null, 42);
assert.match(await importFile('backup.json', JSON.stringify(damaged)), /Imported 1 template\./);
assert.equal(await templateCount(), countBefore + 1);
assert.doesNotMatch(await stored(), /"script"/, 'damaged field dropped');
console.log('✓ export and import: round-trip works, damaged files are refused or cleaned');

/* ---------- Keep existing answers: the default, for forms several people work on ---------- */
await page.goto(`${base}/record/6006/demo.html`);
// Someone else has already answered a few fields, differently from the template.
await page.fill('#reason', 'Answered by a colleague');
await page.selectOption('#ptype', '1');
await page.check('input[value=worse]');
await page.check('input[name=consent]');
await runBookmarklet();
await panel().locator('select.grow').selectOption({ label: 'Routine visit' });
const keepBox = panel().getByLabel('Keep existing answers');
assert.equal(await keepBox.isChecked(), true, 'on by default, even for templates saved before the setting existed');
await btn('Fill').click();
await panel().locator('.status', { hasText: 'Filled' }).waitFor();
const shared = await readForm();
assert.equal(shared.reason, 'Answered by a colleague', 'answered text box kept');
assert.equal(shared.ptype, '1', 'answered dropdown kept');
assert.equal(shared.status, 'worse', 'answered radio group kept');
assert.equal(shared.consent, true, 'ticked box stays ticked');
assert.equal(shared.severity, '2', '"Please select" with a non-empty value counts as unanswered, so it is filled');
assert.equal(shared.region, 'east', 'blank dropdown filled');
assert.equal(shared.clinic, 'albany', 'dependent dropdown filled');
assert.deepEqual(shared.grid, ['b', 'c', 'a'], 'blank unlabelled dropdowns filled');
assert.match(await status(), /Kept 4 answers already on the page/);
const outline = (sel) => page.evaluate((sel) => document.querySelector(sel).style.outlineColor, sel);
assert.equal(await outline('#ptype'), 'rgb(217, 119, 6)', 'kept fields outlined in amber');
assert.equal(await outline('#region'), 'rgb(22, 163, 74)', 'filled fields outlined in green');

// Undo only touches what was filled, never the kept answers.
await btn('Undo fill').click();
await panel().locator('.status', { hasText: 'Undid' }).waitFor();
const undone = await readForm();
assert.equal(undone.reason, 'Answered by a colleague');
assert.equal(undone.ptype, '1');
assert.equal(undone.region, '');

console.log('✓ keep existing answers (default): answered fields kept, blank ones filled');

// Keep mode never unticks a box someone ticked, even if the template has it unticked.
await page.evaluate(() => {
  const all = JSON.parse(localStorage.getItem('__page_autofill_v1__'));
  const t = all.find((t) => t.name === 'Routine visit');
  t.fields.find((f) => f.loc.name === 'consent').value = 'false';
  localStorage.setItem('__page_autofill_v1__', JSON.stringify(all));
});
await page.reload();
await page.check('input[name=consent]');
await runBookmarklet();
await panel().locator('select.grow').selectOption({ label: 'Routine visit' });
await btn('Fill').click();
await panel().locator('.status', { hasText: 'Filled' }).waitFor();
assert.equal((await readForm()).consent, true, 'a ticked box is never unticked in keep mode');
console.log('✓ keep mode never unticks a box');

/* ---------- Overwrite: untick the box to replace answers already on the page ---------- */
await page.reload();
await page.fill('#reason', 'Answered by a colleague');
await page.selectOption('#ptype', '1');
await page.check('input[value=worse]');
await page.check('input[name=consent]');
await runBookmarklet();
await panel().locator('select.grow').selectOption({ label: 'Routine visit' });
const overwriteWarning = () => panel().locator('.overwrite-warn');
assert.equal(await overwriteWarning().count(), 0, 'no warning while answers are kept');
await panel().getByLabel('Keep existing answers').uncheck();
assert.match(await status(), /Overwrite mode is on/);
assert.match(await overwriteWarning().textContent(), /Overwrite is on\. Fill will replace answers colleagues have already entered/, 'warning shown when overwrite is switched on');
await btn('Fill').click();
await panel().locator('.status', { hasText: 'Filled' }).waitFor();
const overwritten = await readForm();
assert.notEqual(overwritten.reason, 'Answered by a colleague', 'text box replaced');
assert.equal(overwritten.ptype, '2', 'dropdown replaced');
assert.equal(overwritten.status, 'stable', 'radio choice replaced');
assert.equal(overwritten.consent, false, 'overwrite mode does untick a box when the template says so');
assert.doesNotMatch(await status(), /Kept/);
// Overwrite is remembered for this template.
await page.reload();
await runBookmarklet();
await panel().locator('select.grow').selectOption({ label: 'Routine visit' });
assert.equal(await panel().getByLabel('Keep existing answers').isChecked(), false, 'overwrite choice remembered');
assert.equal(await overwriteWarning().count(), 1, 'warning still shown after reopening');
await panel().getByLabel('Keep existing answers').check();
assert.equal(await overwriteWarning().count(), 0, 'warning goes away when answers are kept again');
console.log('✓ overwrite: unticking the box replaces existing answers, and the choice is remembered');

/* ---------- Unused templates delete themselves after 30 days ---------- */
const DAY = 24 * 60 * 60 * 1000;
const testStart = Date.now();
await page.goto(`${base}/record/7007/demo.html`);
// Add copies of the routine template, last used 31 days ago and 28.5 days ago.
await page.evaluate((DAY) => {
  const all = JSON.parse(localStorage.getItem('__page_autofill_v1__'));
  const base = all.find((t) => t.name === 'Routine visit');
  all.push(
    { ...base, id: 'old-one', name: 'Old template', lastUsed: Date.now() - 31 * DAY },
    { ...base, id: 'nearly', name: 'Nearly expired', lastUsed: Date.now() - 28.5 * DAY },
    { ...base, id: 'no-date', name: 'No date', lastUsed: 0 },
  );
  localStorage.setItem('__page_autofill_v1__', JSON.stringify(all));
}, DAY);
await runBookmarklet();
await panel().locator('.status', { hasText: 'Deleted 1 template not used for 30 days' }).waitFor();
assert.match(await status(), /“Old template”/, 'says which template was deleted');
const afterSweep = JSON.parse(await stored());
assert.ok(!afterSweep.some((t) => t.id === 'old-one'), 'expired template deleted from storage');
assert.ok(afterSweep.some((t) => t.id === 'nearly'), 'template used within 30 days kept');
assert.ok(afterSweep.find((t) => t.id === 'no-date').lastUsed >= testStart, 'a template with no date starts counting from now, not deleted');

// The panel shows when it was last used, and warns when deletion is close.
await panel().locator('select.grow').selectOption({ label: 'Nearly expired' });
assert.match(await panel().locator('.last-used').textContent(), /^Last used .+\. Deletes itself in 1 day unless used\.$/);
assert.equal(await panel().locator('.last-used.soon').count(), 1, 'shown as a warning when close');
// Filling counts as using it: the clock starts again.
await btn('Fill').click();
await panel().locator('.status', { hasText: 'Filled' }).waitFor();
assert.ok(JSON.parse(await stored()).find((t) => t.id === 'nearly').lastUsed >= testStart, 'fill updated last used');
assert.match(await panel().locator('.last-used').textContent(), /Deletes itself if not used by /);
assert.equal(await panel().locator('.last-used.soon').count(), 0);

// Restoring an old backup counts as using it, so it isn't deleted on arrival.
const oldBackup = { templates: [{ ...afterSweep.find((t) => t.id === 'nearly'), id: 'from-backup', name: 'From old backup', lastUsed: Date.now() - 90 * DAY }] };
const [restoreChooser] = await Promise.all([page.waitForEvent('filechooser'), panel().getByRole('button', { name: 'Import' }).click()]);
await restoreChooser.setFiles({ name: 'old-backup.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(oldBackup)) });
await panel().locator('.status', { hasText: 'Imported 1 template' }).waitFor();
await page.reload();
await runBookmarklet();
const restored = JSON.parse(await stored()).find((t) => t.id === 'from-backup');
assert.ok(restored && restored.lastUsed >= testStart, 'imported backup kept, with last used set to now');
// Tidy up so the later tests start from the same templates as before.
await page.evaluate(() => {
  const all = JSON.parse(localStorage.getItem('__page_autofill_v1__'));
  localStorage.setItem('__page_autofill_v1__', JSON.stringify(all.filter((t) => !['nearly', 'no-date', 'from-backup'].includes(t.id))));
});
console.log('✓ unused templates delete themselves after 30 days; filling, saving and importing count as use');

/* ---------- Shift templates: the first time on the page picks the template ---------- */
promptAnswer = null; // accept the suggested names, e.g. "7:00 am shift"
const shiftPage = (begin, extra = '') => page.goto(`${base}/shift.html?begin=${encodeURIComponent(begin)}&end=03:00%20pm${extra}`);
const shiftForm = () => page.evaluate(() => ({ activity: document.querySelector('#activity').value, staffing: document.querySelector('#staffing').value }));
const selectedName = () => panel().locator('select.grow').evaluate((s) => s.selectedOptions[0]?.text ?? '');
const saveShiftTemplate = async (begin, activity, staffing) => {
  await shiftPage(begin);
  await page.selectOption('#activity', activity);
  await page.selectOption('#staffing', staffing);
  await runBookmarklet();
  await btn('+ Save page as template').click();
  await panel().locator('#pa-shift').waitFor();
  const shiftBox = await panel().locator('#pa-shift').inputValue();
  await btn('Save').click();
  await panel().locator('.status', { hasText: 'Saved' }).waitFor();
  return { suggested: dialogs.at(-1).suggested, shiftBox };
};

// Save a template for each of three shifts.
let saved = await saveShiftTemplate('07:00 am', 'a', 'x');
assert.equal(saved.suggested, '7:00 am shift', 'new template named after the shift');
assert.equal(saved.shiftBox, '7:00 am', 'shift start filled in from the page');
saved = await saveShiftTemplate('03:00 pm', 'b', 'y');
assert.equal(saved.suggested, '3:00 pm shift');
saved = await saveShiftTemplate('12:00 am', 'c', 'z');
assert.equal(saved.suggested, '12:00 am shift', 'midnight is 12:00 am');
assert.match(await stored(), /"shift":420/, 'stored as minutes after midnight');
console.log('✓ shift templates: saving tags each template with the page\'s shift start');

// Each shift's page picks its own template, however the time is written.
for (const [begin, name, extra] of [
  ['07:00 am', '7:00 am shift', ''],
  ['7:00 AM', '7:00 am shift', ''],
  ['7am', '7:00 am shift', ''],
  ['3:00 PM', '3:00 pm shift', ''],
  ['15:00', '3:00 pm shift', ''],
  ['15:00', '3:00 pm shift', '&type=time'],
  ['07:00 am', '7:00 am shift', '&readonly=1'],
  ['00:00', '12:00 am shift', ''],
]) {
  await shiftPage(begin, extra);
  await runBookmarklet();
  await panel().locator('.shift-line').waitFor();
  assert.equal(await selectedName(), name, `${begin}${extra} picks ${name}`);
  assert.match(await status(), new RegExp(`picked “${name}”`));
  assert.match(await panel().locator('.shift-line').textContent(), /\(Begin Time\)/, 'says which field was read');
}
await shiftPage('3:00 pm');
await runBookmarklet();
await btn('Fill').click();
await panel().locator('.status', { hasText: 'Filled' }).waitFor();
assert.deepEqual(await shiftForm(), { activity: 'b', staffing: 'y' }, 'the 3:00 pm template filled the 3:00 pm page');
console.log('✓ shift templates: each page picks its shift\'s template (12- and 24-hour, text and time fields)');

// A shift with no template yet, or no start time at all: nothing is picked, and it says why.
await shiftPage('11:00 pm');
await runBookmarklet();
await panel().locator('.status', { hasText: 'No template for the 11:00 pm shift yet' }).waitFor();
assert.equal(await panel().locator('select.grow').inputValue(), '', 'nothing picked for an unknown shift');
// Begin Time empty while End Time shows 3:00 pm: the end time is never used as the shift start.
await shiftPage('');
await runBookmarklet();
await panel().locator('.status', { hasText: 'No shift start time on this page yet' }).waitFor();
assert.equal(await panel().locator('select.grow').inputValue(), '');
assert.equal(await panel().locator('.shift-line').count(), 0);
console.log('✓ shift templates: unknown shift or no start time picks nothing');

// Changing the start time with the panel open switches templates.
await page.fill('#begin', '07:00 am');
await page.locator('#begin').dispatchEvent('change');
await panel().locator('.status', { hasText: 'picked “7:00 am shift”' }).waitFor();
await page.fill('#begin', '03:00 pm');
await page.locator('#begin').dispatchEvent('change');
await panel().locator('.status', { hasText: 'picked “3:00 pm shift”' }).waitFor();
console.log('✓ shift templates: changing the start time switches the template');

// Filling another shift's template asks first; saying no fills nothing.
await panel().locator('select.grow').selectOption({ label: '7:00 am shift' });
confirmAnswer = false;
await btn('Fill').click();
await panel().locator('.status', { hasText: 'Not filled.' }).waitFor();
assert.match(dialogs.at(-1).message, /is for the 7:00 am shift, but this page's shift starts at 3:00 pm/);
assert.deepEqual(await shiftForm(), { activity: '', staffing: '' }, 'nothing filled after saying no');
confirmAnswer = true;
console.log('✓ shift templates: another shift\'s template asks before filling');

// The extension's fill shortcut uses the same rule. It loads the script with a "fill" instruction.
const fillShortcut = async () => {
  await page.evaluate(() => (window.__pageAutofillCmd = 'fill'));
  await runBookmarklet();
};
await shiftPage('12:00 am');
await fillShortcut();
await panel().locator('.status', { hasText: 'Filled' }).waitFor();
assert.deepEqual(await shiftForm(), { activity: 'c', staffing: 'z' }, 'shortcut filled the midnight shift template');
await shiftPage('11:00 pm');
await fillShortcut();
await panel().locator('.status', { hasText: 'No template for the 11:00 pm shift yet' }).waitFor();
assert.deepEqual(await shiftForm(), { activity: '', staffing: '' }, 'shortcut never fills another shift');
console.log('✓ shift templates: the fill shortcut picks the right shift, or fills nothing');

// The Shift start box only accepts times (or blank, for any shift).
await shiftPage('3:00 pm');
await runBookmarklet();
await btn('Edit').click();
await panel().locator('#pa-shift').fill('lunchtime');
await btn('Save').click();
await panel().locator('.status', { hasText: "isn't a time" }).waitFor();
await panel().locator('#pa-shift').fill('11pm');
await btn('Save').click();
await panel().locator('.status', { hasText: 'Saved' }).waitFor();
assert.match(await stored(), /"shift":1380/, '"11pm" saved as 11:00 pm');
assert.ok(JSON.parse(await stored()).find((t) => t.shift === 1380).lastUsed >= testStart, 'saving counts as using it');
promptAnswer = 'Routine visit';
console.log('✓ shift templates: Shift start can be edited, and only takes times');

/* ---------- React controlled inputs ---------- */
await page.goto(`${base}/react.html`);
await page.fill('input:not([type])', 'Mild cough');
await page.selectOption('select', 'high');
await page.check('input[type=checkbox]');
await runBookmarklet();
await btn('+ Save page as template').click();
await btn('Save').click();
await page.reload();
assert.equal(await page.textContent('#state'), '{"summary":"","severity":"","followup":false}');
await runBookmarklet();
await btn('Fill').click();
await panel().locator('.status', { hasText: 'Filled' }).waitFor();
assert.equal(await page.textContent('#state'), '{"summary":"Mild cough","severity":"high","followup":true}');
console.log('✓ React controlled inputs: React state updated');

/* ---------- Toggle: running it again closes the panel ---------- */
await runBookmarklet();
assert.equal(await panel().count(), 0);
console.log('✓ clicking the bookmarklet again closes the panel');

assert.deepEqual(errors, [], 'no page errors');
await browser.close();
server.close();
console.log('All tests passed.');
