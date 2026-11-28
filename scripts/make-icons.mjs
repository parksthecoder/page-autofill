// Renders assets/logo.svg to the PNG icons the Chrome extension needs (extension/icons/).
// Run `npm run icons` after changing the logo, and commit the PNGs. Uses Playwright's Chromium.
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');

const svg = readFileSync('assets/logo.svg', 'utf8');
const browser = await chromium.launch();
const page = await browser.newPage();
for (const size of [16, 32, 48, 128]) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<style>html,body{margin:0;background:transparent}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`);
  await page.locator('svg').screenshot({ path: `extension/icons/icon-${size}.png`, omitBackground: true });
  console.log(`extension/icons/icon-${size}.png`);
}
await browser.close();
