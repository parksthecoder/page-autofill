import { build } from 'esbuild';
import { execSync } from 'node:child_process';
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// `npm run build` (node scripts/build.mjs) builds dist/. With --site it also builds _site/, the
// hosted install page (GitHub Pages; see .github/workflows/pages.yml).

// Work from the project folder, wherever this is run from (Windows and Mac alike).
process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const SITE = process.argv.includes('--site');

// The one place the version number lives. The panel, install page and extension all take it from here.
const { version } = JSON.parse(readFileSync('package.json', 'utf8'));

execSync('npx tsc --noEmit', { stdio: 'inherit' });

/**
 * Turns assets/logo.svg into [tag, attributes, children] so the panel can draw it with DOM calls.
 * The SVG is our own simple file: elements and attributes only, no text.
 */
function svgToTree(svg) {
  const root = ['root', {}, []];
  const stack = [root];
  const tags = svg.replace(/<!--[\s\S]*?-->/g, '').matchAll(/<(\/?)([\w:-]+)([^>]*?)(\/?)>/g);
  for (const [, closing, tag, attrText, selfClosing] of tags) {
    if (closing) {
      stack.pop();
      continue;
    }
    const attrs = Object.fromEntries([...attrText.matchAll(/([\w:-]+)="([^"]*)"/g)].map((m) => [m[1], m[2]]));
    const node = [tag, attrs, []];
    stack.at(-1)[2].push(node);
    if (!selfClosing) stack.push(node);
  }
  return root[2][0];
}
const logoSvg = readFileSync('assets/logo.svg', 'utf8');

rmSync('dist', { recursive: true, force: true });
mkdirSync('dist/extension', { recursive: true });

await build({
  absWorkingDir: process.cwd(), // esbuild otherwise uses the folder it was started from
  entryPoints: ['src/main.ts'],
  bundle: true,
  minify: true,
  format: 'iife',
  target: 'chrome110',
  outfile: 'dist/autofill.js',
  legalComments: 'none',
  define: { __LOGO__: JSON.stringify(svgToTree(logoSvg)), __VERSION__: JSON.stringify(version) },
});

const code = readFileSync('dist/autofill.js', 'utf8').trim();
const bookmarklet = 'javascript:' + encodeURIComponent(code + ';void 0');
writeFileSync('dist/bookmarklet.txt', bookmarklet);

// Chrome/Edge extension = manifest + background worker + the same script
cpSync('extension', 'dist/extension', { recursive: true });
cpSync('dist/autofill.js', 'dist/extension/autofill.js');
const manifest = JSON.parse(readFileSync('extension/manifest.json', 'utf8'));
writeFileSync('dist/extension/manifest.json', JSON.stringify({ ...manifest, version }, null, 2) + '\n');

const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
/** The install page. `guide` is the HTML that points people to the illustrated guide. */
const installPage = (guide) =>
  readFileSync('pages/install.template.html', 'utf8')
    .replaceAll('%BOOKMARKLET%', esc(bookmarklet))
    .replaceAll('%VERSION%', version)
    .replaceAll('%GUIDE%', guide)
    .replaceAll('%LOGO%', logoSvg.trim())
    .replaceAll('%FAVICON%', 'data:image/svg+xml;base64,' + Buffer.from(logoSvg).toString('base64'));

writeFileSync('dist/install.html', installPage('<code>docs/GUIDE.md</code> in the download'));
// A made-up form to practise on, linked from the install page.
cpSync('pages/practice-form.html', 'dist/practice-form.html');
console.log(`Built dist/ for version ${version}: autofill.js (${(code.length / 1024).toFixed(1)} KB), bookmarklet, extension, install page.`);

if (SITE) {
  // On GitHub Actions these say which repository and release is being published.
  const { GITHUB_SERVER_URL: server = 'https://github.com', GITHUB_REPOSITORY: repo, GITHUB_REF_NAME: ref = 'main' } = process.env;
  const guide = repo
    ? `the <a href="${esc(`${server}/${repo}/blob/${ref}/docs/GUIDE.md`)}">illustrated guide</a>`
    : '<code>docs/GUIDE.md</code> in the project';
  rmSync('_site', { recursive: true, force: true });
  mkdirSync('_site', { recursive: true });
  writeFileSync('_site/index.html', installPage(guide));
  cpSync('pages/practice-form.html', '_site/practice-form.html');
  console.log(`Built _site/ (hosted install page) for version ${version}.`);
}
