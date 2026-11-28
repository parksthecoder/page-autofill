# Contributing

Thanks for helping improve Page Autofill. Bug reports, fixes and ideas are all welcome.

## Ground rules

- **No real personal information anywhere:** not in code, tests, screenshots, issues or pull requests. Use made-up data and the practice form.
- **Keep it private by design.** The tool must never send data over the network or add tracking.
- **Keep it small.** No runtime dependencies: the bookmark has to stay a single self-contained script.

## Setting up

You need [Node.js](https://nodejs.org) 20 or newer and Git. Everything works the same on Windows, Mac and Linux.

```bash
git clone <this repository's URL>
cd page-autofill
npm install
npx playwright install chromium
```

> **Windows:** if PowerShell says running scripts is disabled when you run `npm`, use **Command Prompt** instead, or run `npm.cmd` in place of `npm`.

## Everyday commands

| Command | What it does |
|---|---|
| `npm run build` | Type-checks and builds everything into `dist/` |
| `npm test` | Builds, then runs the end-to-end tests for the bookmark and the extension in Chromium |
| `npm run screenshots` | Retakes the user guide's screenshots in `docs/images/` |
| `npm run icons` | Regenerates the extension icons from `assets/logo.svg` |

## Making a change

1. Make your change in `src/` (or `extension/`, `pages/`).
2. Add or update a test in `test/` for what you changed.
3. Run `npm test`.
4. **Commit the rebuilt `dist/` folder too.** People install straight from it without building, and CI fails if it doesn't match the source.
5. If the panel looks different, run `npm run screenshots` and commit the new images.
6. Add a line to `CHANGELOG.md` under "Unreleased".

To publish a new version for everyone, see [Releasing a new version](README.md#releasing-a-new-version) in the README.

See the [README's Development section](README.md#development) for what each file does.
