// End-to-end test of the Chrome extension: loads dist/extension into Chromium, then runs it the
// same way clicking the toolbar icon (toggle) and the Alt+Shift+F shortcut (fill) do.
//
// The real extension only asks for "activeTab": Chrome grants access to a tab when the user
// clicks the icon or presses the shortcut. A test can't click the browser's toolbar, so it loads
// a copy whose manifest also allows the local test server. Everything else is the shipped code.
import { createServer } from 'node:http';
import { cpSync, readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)('playwright');

const server = createServer((req, res) => {
  if (!req.url.startsWith('/practice-form.html')) return res.writeHead(404).end();
  res.writeHead(200, { 'content-type': 'text/html' }).end(readFileSync('dist/practice-form.html'));
}).listen(0);
const base = `http://localhost:${server.address().port}`;

const profile = mkdtempSync(join(tmpdir(), 'page-autofill-ext-'));
const extensionPath = join(profile, 'extension');
cpSync(resolve('dist/extension'), extensionPath, { recursive: true });
const testManifest = JSON.parse(readFileSync(join(extensionPath, 'manifest.json'), 'utf8'));
testManifest.host_permissions = ['http://localhost/*'];
writeFileSync(join(extensionPath, 'manifest.json'), JSON.stringify(testManifest));
const userData = join(profile, 'profile');
const context = await chromium.launchPersistentContext(userData, {
  channel: 'chromium', // the full browser: the lightweight headless shell can't load extensions
  args: [`--disable-extensions-except=${extensionPath}`, `--load-extension=${extensionPath}`],
});
const worker = context.serviceWorkers()[0] ?? (await context.waitForEvent('serviceworker'));
const manifest = await worker.evaluate(() => chrome.runtime.getManifest());
assert.equal(manifest.name, 'Page Autofill');
assert.equal(manifest.icons['128'], 'icons/icon-128.png');
assert.equal(manifest.version, JSON.parse(readFileSync('package.json', 'utf8')).version, 'extension version matches package.json');

const page = context.pages()[0] ?? (await context.newPage());
page.on('dialog', (d) => (d.type() === 'prompt' ? d.accept('Routine') : d.accept()));
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));

/** Do what clicking the icon ("toggle") or pressing Alt+Shift+F ("fill") does, on the active tab. */
const trigger = (cmd) =>
  worker.evaluate(async (cmd) => {
    const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    await run(tab.id, cmd);
    return tab.id;
  }, cmd);
const panel = () => page.locator('#__page_autofill_host__');
const btn = (name) => panel().getByRole('button', { name, exact: true });

/* ---------- Icon click opens the panel, and templates go to extension storage ---------- */
await page.goto(`${base}/practice-form.html`);
await page.bringToFront();
await page.selectOption('#visit-type', 'routine');
await page.fill('#patient-name', 'Pat Example');
await trigger('toggle');
await panel().getByText('Stored in extension').waitFor();
await btn('+ Save page as template').click();
await panel().locator('.field', { hasText: 'Patient name' }).locator('input[type=checkbox]').uncheck();
await btn('Save').click();
const stored = await worker.evaluate(() => chrome.storage.local.get(null));
const json = JSON.stringify(stored);
assert.match(json, /routine/, 'template saved in extension storage');
assert.doesNotMatch(json, /Pat Example/, 'unticked value not saved');
assert.equal(await page.evaluate(() => localStorage.length), 0, "nothing written to the website's own storage");
console.log('✓ extension: icon opens the panel, templates saved in extension storage');

/* ---------- Alt+Shift+F fills with the last-used template ---------- */
await page.reload();
await trigger('fill');
await panel().locator('.status', { hasText: 'Filled' }).waitFor();
assert.equal(await page.inputValue('#visit-type'), 'routine');
assert.equal(await page.inputValue('#patient-name'), '');
console.log('✓ extension: fill shortcut fills the page');

/* ---------- Clicking the icon again closes the panel ---------- */
await trigger('toggle');
assert.equal(await panel().count(), 0);
console.log('✓ extension: clicking the icon again closes the panel');

/* ---------- The background sweep deletes templates unused for 30 days ---------- */
const swept = await worker.evaluate(async () => {
  const DAY = 24 * 60 * 60 * 1000;
  await chrome.storage.local.set({
    '__page_autofill_v1__:https://example.test': [
      { id: 'old', name: 'Old', lastUsed: Date.now() - 31 * DAY, fields: [] },
      { id: 'recent', name: 'Recent', lastUsed: Date.now() - 2 * DAY, fields: [] },
    ],
  });
  const removed = await purgeExpired();
  const left = await chrome.storage.local.get('__page_autofill_v1__:https://example.test');
  return { removed, left: left['__page_autofill_v1__:https://example.test'].map((t) => t.id) };
});
assert.deepEqual(swept, { removed: 1, left: ['recent'] });
assert.deepEqual(manifest.permissions, ['activeTab', 'scripting', 'storage'], 'only the three permissions it needs');
console.log('✓ extension: the startup sweep deletes templates unused for 30 days, with only three permissions');

/* ---------- Pages Chrome protects get a red "!" badge instead of failing silently ---------- */
await page.goto('chrome://version');
const tabId = await trigger('toggle');
assert.equal(await worker.evaluate((tabId) => chrome.action.getBadgeText({ tabId }), tabId), '!');
console.log('✓ extension: shows a "!" badge on pages it is not allowed to run on');

assert.deepEqual(errors, [], 'no page errors');
await context.close();
rmSync(profile, { recursive: true, force: true });
server.close();
console.log('All extension tests passed.');
