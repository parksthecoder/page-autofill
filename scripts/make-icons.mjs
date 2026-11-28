// Makes every graphic that comes from the logo, so they always match assets/logo.svg:
//   extension/icons/icon-*.png   the extension's icons (rendered with Playwright's Chromium)
//   assets/banner.svg            the README's header: logo, title and tagline, already centred
//   assets/banner-guide.svg      the user guide's header
// The banners are images so they look centred in every Markdown viewer, including ones that
// ignore align="center". Run `npm run icons` after changing the logo, and commit the results.
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');

const svg = readFileSync('assets/logo.svg', 'utf8');

/* ------------------------------------------------------------------ icons */

const browser = await chromium.launch();
const page = await browser.newPage();
for (const size of [16, 32, 48, 128]) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<style>html,body{margin:0;background:transparent}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`);
  await page.locator('svg').screenshot({ path: `extension/icons/icon-${size}.png`, omitBackground: true });
  console.log(`extension/icons/icon-${size}.png`);
}
await browser.close();

/* ---------------------------------------------------------------- banners */

// The logo's drawing (everything inside its <svg> tag), to place inside a banner.
const logoInner = svg.slice(svg.indexOf('>', svg.indexOf('<svg')) + 1, svg.lastIndexOf('</svg>')).trim();
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

/**
 * A wide header image with everything centred: logo, title, then up to two lines of smaller text.
 * Text is dark on light backgrounds and light in dark mode.
 */
function banner({ title, lines, alt, logoSize = 120, titleSize = 52 }) {
  const width = 960;
  const top = 12;
  const titleY = top + logoSize + 14 + titleSize * 0.8;
  let y = titleY + 18;
  // The first line is the lead (bolder, darker); the rest are supporting text.
  const rows = lines.map(([text, size, weight], i) => {
    y += size * (i === 0 ? 1.45 : 1.4);
    return `<text x="${width / 2}" y="${y.toFixed(1)}" class="${i === 0 ? 'lead' : 'sub'}" font-size="${size}" font-weight="${weight}">${esc(text)}</text>`;
  });
  const height = Math.ceil(y + 18);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="${esc(alt)}">
  <style>
    text { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Noto Sans", Helvetica, Arial, sans-serif; text-anchor: middle; }
    .title { fill: #1f2328; }
    .lead { fill: #31373d; }
    .sub { fill: #454c54; }
    @media (prefers-color-scheme: dark) {
      .title { fill: #f0f6fc; }
      .lead { fill: #e6edf3; }
      .sub { fill: #c3cad3; }
    }
  </style>
  <g transform="translate(${(width - logoSize) / 2} ${top}) scale(${logoSize / 128})">
${logoInner.replace(/^/gm, '    ')}
  </g>
  <text x="${width / 2}" y="${titleY.toFixed(1)}" class="title" font-size="${titleSize}" font-weight="700">${esc(title)}</text>
  ${rows.join('\n  ')}
</svg>
`;
}

writeFileSync(
  'assets/banner.svg',
  banner({
    title: 'Page Autofill',
    alt: 'Page Autofill: fill out a web form once, then fill it again in one click.',
    lines: [
      ['Fill out a web form once. After that, fill it again in one click.', 27, 600],
      ['A bookmarklet and Chrome/Edge extension for Windows and Mac.', 23, 400],
      ['Everything stays in your browser, locally.', 23, 400],
    ],
  }),
);
console.log('assets/banner.svg');

writeFileSync(
  'assets/banner-guide.svg',
  banner({
    title: 'Page Autofill',
    alt: 'Page Autofill: first-time user guide',
    logoSize: 104,
    titleSize: 46,
    lines: [['First-time user guide', 28, 600]],
  }),
);
console.log('assets/banner-guide.svg');
