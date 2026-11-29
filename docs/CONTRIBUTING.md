# Contributing

Thanks for helping improve Page Autofill. Bug reports, fixes and ideas are all welcome.

This guide covers everything for developers: setting up, how the project fits together, making a change, and publishing a release. To report a security problem, see [SECURITY.md](SECURITY.md) instead.

## Ground rules

- **No real personal information anywhere:** not in code, tests, screenshots, issues or pull requests. Use made-up data and the practice form.
- **Keep it private by design.** The tool must never send data over the network or add tracking.
- **Keep it small.** No runtime dependencies: the bookmark has to stay a single self-contained script.

## Setting up

You need [Node.js](https://nodejs.org) 20 or newer and Git. Node.js is only needed to build and test; people using Page Autofill don't need it. Everything works the same on Windows, Mac and Linux.

```bash
git clone https://github.com/parksthecoder/page-autofill.git
cd page-autofill
npm install
npx playwright install chromium
```

> **Windows:** if PowerShell says running scripts is disabled when you run `npm`, use **Command Prompt** instead, or run `npm.cmd` in place of `npm`.

## Everyday commands

| Command | What it does |
|---|---|
| `npm run build` | Type-checks, then builds `dist/`: the bookmarklet, extension, install page and practice form |
| `npm test` | Builds, then runs end-to-end tests of the bookmarklet and the extension in Chromium |
| `npm run screenshots` | Retakes the user guide's screenshots in `docs/images/` |
| `npm run icons` | Regenerates the extension icons and the README and guide header banners from `assets/logo.svg` |

## How it fits together

`npm run build` bundles the TypeScript in `src/` into one file, `dist/autofill.js`. That file is the whole app. The bookmarklet runs it in the current tab; the extension injects the same file when you click its icon or press a shortcut.

```
src/                  TypeScript source, bundled by esbuild into dist/autofill.js
  main.ts             Entry point: opens the panel, or fills right away for the extension's shortcut
  types.ts            The shapes of templates and fields, shared by everything
  version.ts          The version number, from package.json
  core/               How fields are found, saved and filled. No user interface in here.
    dom.ts            Finds form fields, including in same-site frames, and works out their labels
    capture.ts        Reads the page's fields into a template; strips unticked values before saving
    locate.ts         Finds the live field for a saved one: by id, name, label, then position
    fill.ts           Fills fields so the page notices (React and Vue too), keeps existing answers, and undoes a fill
    page.ts           Turns the web address into a page key, ignoring record IDs
    shift.ts          Reads the shift start time from the page, for shift templates
    expiry.ts         When unused templates delete themselves (30 days)
    storage.ts        Saves templates, and validates anything read from storage or import files
  ui/                 The floating panel people see
    panel.ts          Buttons, edit view and messages (in a shadow DOM, so pages can't restyle it)
    styles.ts         The panel's CSS
    logo.ts           Draws the logo in the panel header
extension/            The Chrome/Edge extension (Manifest V3): manifest, background worker, icons
pages/                The install page template and the practice form
assets/               The logo (logo.svg) and the header banners made from it
scripts/              build.mjs (type-checks, bundles and writes dist/, and _site/ for the hosted install page),
                      plus the icon, banner and screenshot generators
test/                 End-to-end tests (bookmarklet and extension) and their demo pages
docs/                 The user guide, limitations, this contributing guide, the security policy, and screenshots
.github/workflows/    Tests on Windows, Mac and Linux (test.yml); publishing the install page (pages.yml)
dist/                 Built output, committed so people can install without building
```

## Making a change

1. Make your change in `src/core/` (field logic) or `src/ui/` (the panel), or in `extension/` or `pages/`.
2. Add or update a test in `test/` for what you changed.
3. Run `npm test`.
4. **Commit the rebuilt `dist/` folder too.** People install straight from it without building, and CI fails if it doesn't match the source.
5. If the panel looks different, run `npm run screenshots` and commit the new images.
6. Add a line to `CHANGELOG.md` under "Unreleased".

Tests run automatically on Windows, Mac and Linux for every push and pull request.

## For maintainers

### Releasing a new version

The version number lives in one place, `package.json`. The build stamps it into the panel (bottom-right), the install page and the extension.

1. Set the new version, for example 1.1.0: `npm version 1.1.0 --no-git-tag-version`. This works the same on Windows and Mac.
2. Run `npm test`. That also rebuilds `dist/` with the new number.
3. Move the "Unreleased" notes in `CHANGELOG.md` under a heading for the new version.
4. Commit and push.
5. On GitHub, go to **Releases → Draft a new release**. Create the tag **`v1.1.0`** (it must match `package.json`), paste the changelog notes, and click **Publish release**.

Publishing the release updates the hosted install page within a few minutes. Let people know: they drag the button again to update, and their templates are kept.

### How the install page is published

The **Publish install page** workflow (`.github/workflows/pages.yml`) runs when a release is published. It checks the release tag matches `package.json`, runs every test, then builds the install page and practice form and publishes them to GitHub Pages. If any step fails, nothing is published.

The hosted page runs nothing on anyone's computer by itself. It only hands out the bookmark, which then works entirely in the browser.

**One-time setup for a new copy of the repository**, such as a fork: in the repository, go to **Settings → Pages**, set **Build and deployment → Source** to **GitHub Actions**, then publish a release. The install page appears at `https://<username>.github.io/<repository-name>/`.
