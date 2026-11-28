<p align="center"><img src="assets/logo.svg" width="112" alt="Page Autofill logo: a grinning smiley with little devil horns"></p>

<h1 align="center">Page Autofill</h1>

<p align="center"><b>Fill out a web form once. After that, fill it again in one click.</b><br>
A bookmarklet and Chrome/Edge extension for Windows and Mac. Everything stays in your browser, locally.</p>

<p align="center"><img src="docs/images/06-fill.png" width="820" alt="Page Autofill filling a practice visit form: filled fields are outlined in green and the panel says 19 fields were filled"></p>

> [!WARNING]
> **Use at your own risk.** This tool is provided as-is, with no guarantees of any kind. It can put the wrong value in a field, so always check a form before you submit it. You are responsible for how you use it, including following your workplace's rules and any privacy laws that apply to the data you enter. See [Disclaimer](#disclaimer) and [License](#license).
>
> **Never save patient information, personal details, ID numbers, payment details or passwords in a template.** Read [Privacy, HIPAA and sensitive data](#privacy-hipaa-and-sensitive-data) before you start.

## What it does

Some web forms ask the same questions every time, with dozens of dropdowns and checkboxes. Page Autofill remembers your usual answers and puts them back for you:

- **One-click fill** of text boxes, dropdowns, checkboxes, radio buttons and dates.
- **Several templates per page**, such as "Routine" and "Follow-up".
- **Undo**, if you picked the wrong one.
- **Shared forms.** For forms several people fill in, it can fill only the fields nobody has answered yet, and leave colleagues' answers alone.
- **Safe by default.** It never guesses: anything it can't match exactly is skipped and listed. Fields you untick are never saved.
- **Private.** No server, no account, no tracking. It doesn't use the internet at all.
- **Nothing to install** if you use the bookmarklet, and no admin rights needed.

## Get started

### 👉 Install it: [parksthecoder.github.io/page-autofill](https://parksthecoder.github.io/page-autofill/)

Open that link in Chrome or Edge and drag the **😈 Autofill** button onto your bookmarks bar. Nothing to download.

📖 **New here? Follow the [illustrated first-time user guide](docs/GUIDE.md).** It covers every step on Windows and Mac, with pictures.

The short version:

1. **Download** (or skip this and use the link above). Click the green **Code** button, then **Download ZIP**, and unzip it. On Windows, right-click → **Extract All…**; on Mac, double-click.
2. **Install.** Open the install page (the link above, or `dist/install.html`) in Chrome or Edge and drag the **😈 Autofill** button onto your bookmarks bar. Show the bar with `Ctrl`+`Shift`+`B` on Windows or `⌘`+`Shift`+`B` on Mac.
3. **Practise.** Open `dist/practice-form.html`, a made-up form that sends nothing anywhere, and try it there first.
4. **Use it.** On your form, click **😈 Autofill** → **+ Save page as template** → untick personal details → **Save**. Next time, click **😈 Autofill** → **Fill**.

### Bookmarklet or extension?

| | Bookmarklet (recommended) | Extension (optional) |
|---|---|---|
| Install | Drag a button onto your bookmarks bar | Developer mode → **Load unpacked** ([steps](docs/GUIDE.md#13-optional-the-browser-extension)) |
| Can a work computer block it? | Rarely. It's a bookmark. | Often, if the browser is managed by IT |
| Keyboard shortcuts | None | Open: `Alt`+`Shift`+`A` (Mac: `⌥`+`Shift`+`A`)<br>Fill: `Alt`+`Shift`+`F` (Mac: `⌥`+`Shift`+`F`) |
| Where templates are saved | The website's own browser storage | The extension's storage, which survives clearing site data |
| Sites that block bookmarklets | Doesn't run | Works |

## Tips

- **Record IDs in the web address are ignored.** A template saved on `/patients/123/note` also appears on `/patients/456/note`. Templates from other pages on the same site are listed under "Other pages on this site".
- **Dates.** A value of `{{today}}`, `{{today+7}}`, `{{today-1}}`, `{{time}}` or `{{now}}` becomes the real date or time when you fill. It's formatted correctly for date pickers.
- **Dependent dropdowns.** If picking one dropdown loads the choices for another, the fill waits a couple of seconds for them to appear.
- **Fields with no label.** A field with no id, name or label can only be found by its position on the page. If the page has more or fewer fields of that kind than when you saved, those fields are skipped and listed rather than risk filling the wrong one.
- **Update from page.** Takes every field's current value from the page and shows it for review. Ticked fields stay ticked and unticked fields stay unticked. New fields start ticked if they have a value. Nothing changes until you click **Save**.
- **Shared forms.** Tick **Keep answers already on the page** to fill only fields nobody has answered yet. It's saved with the template. A dropdown on "Please select" (or similar) counts as unanswered, and checkboxes are only ever ticked, never unticked. Reload the page just before filling, so you see colleagues' latest answers. [More in the guide](docs/GUIDE.md#10-shared-forms-keep-other-peoples-answers).
- **Back up** with **Export** now and then. With the bookmarklet, clearing a site's cookies and data also clears its templates. **Import** restores them.
- **Bookmarklet and extension keep separate templates.** Use **Export** and **Import** to move them across.

## Privacy, HIPAA and sensitive data

This tool is often used on forms that hold private information, such as patient records. Read this section before you save your first template.

### Never save these in a template

Templates are meant for the answers that are **the same for everyone**. Never save any of the following, whether a field is ticked or not:

- **Health information about a person (PHI).** Patient names, dates of birth, medical record numbers (MRNs), insurance member or policy numbers, diagnoses, medications, test results, or notes about a specific patient.
- **Anything that identifies a person.** Names, addresses, phone numbers, email addresses, photos, account or case numbers, student IDs, employee IDs.
- **Government ID numbers.** Social Security numbers, passport, driver's licence, and national insurance or health service numbers.
- **Payment and bank details.** Card numbers, security codes (CVV), expiry dates, bank account and routing numbers.
- **Passwords and secrets.** Passwords, PINs, security-question answers, one-time codes, API keys and access tokens. Password boxes are skipped automatically, but a secret typed into an ordinary text box is not.
- **Anything your employer classes as confidential or restricted.**

What's fine to save: standard dropdown choices, checkboxes that are always the same, boilerplate wording that isn't about a particular person, and dates using `{{today}}`.

### What to watch out for

- **Ticked fields are saved exactly as they are.** Unticked fields keep no value: only how to find the field again, such as its label, is stored. Templates saved by older versions of this tool are cleaned of unticked values the next time you open the panel. But a ticked field with a patient's name in it *will* be saved, so read the list before you click **Save**. Fields that have a value start ticked. The safest habit is to **save templates from a blank form or one filled with made-up test data**.
- **Check new fields after Update from page.** Fields that weren't in the template before start ticked if they have a value. Look through the list before you click **Save**.
- **Saved templates are not encrypted.** The bookmarklet stores them in that website's browser storage, and the extension stores them in the browser's extension storage. Both are plain files on the computer. Anyone who can use your browser profile can see them.
- **With the bookmarklet, the website can read your templates.** They're kept in the website's own storage, so that website's scripts can see them. The extension keeps them separate.
- **Export files are plain text.** Treat them as sensitive. Don't email them, upload them to shared drives or chat apps, or leave them in Downloads on a shared computer.
- **Shared computers.** On a workstation that several people use, everyone on the same browser profile sees the same templates.
- **Filling the wrong record.** Check you're on the right patient or record before you click **Fill**, and check the form before you submit. **Undo fill** helps only until you submit.
- **Copied notes.** Filling the same clinical findings into every note can be seen as "cloned" or copy-and-paste documentation, which auditors and payers look for. Only document what actually happened for that patient, and use templates for structure and routine choices, not findings.
- **Ask before using it at work.** Many organisations need IT or security approval before staff use bookmarklets or browser extensions on systems with patient or customer data. Check your organisation's policy first.

### Laws and standards that may apply

Depending on where you are and what data you handle, rules like these may apply. This list is not complete and is not legal advice.

| Rule | Where | What it covers |
|---|---|---|
| **HIPAA** (Privacy and Security Rules) | United States | Health information held by healthcare providers, health plans and their business associates |
| **HITECH Act** | United States | Breach notification and stronger HIPAA enforcement |
| **42 CFR Part 2** | United States | Substance use disorder treatment records |
| **FERPA** | United States | Student education records |
| **GLBA** | United States | Customer information held by financial institutions |
| **CCPA / CPRA** and other state privacy laws | California and other US states | Consumers' personal information |
| **GDPR** and **UK GDPR** | European Union and United Kingdom | All personal data, with stricter rules for health data |
| **PIPEDA** and provincial health laws such as **PHIPA** | Canada | Personal and health information |
| **Privacy Act 1988** | Australia | Personal and health information |
| **PCI DSS** | Worldwide (card industry standard) | Payment card data |

**This tool is not "HIPAA compliant" or "GDPR compliant" on its own, and no tool is.** Compliance depends on how an organisation uses software, its policies and its safeguards. The tool sends nothing over the internet, but where and how you store templates, and what you put in them, is up to you and your organisation.

## Limitations

- **Custom dropdowns.** Some dropdowns are built from styled `div`s rather than a real `<select>`, and the tool can't see those yet. Many libraries, such as Select2 and Chosen, keep a hidden real `<select>` underneath, and that one works.
- **Cross-origin iframes.** Fields inside an iframe from a different domain can't be reached. Same-domain iframes work.
- **Strict security policies.** A few sites block bookmarklets from running at all. If clicking the bookmark does nothing, use the extension. Its injected script isn't affected by the site's security policy.
- **Web components.** Fields inside a web component's shadow DOM, used by some newer sites such as Salesforce Lightning, can't be seen yet.
- **Rich text editors.** Formatted text boxes, such as CKEditor or TinyMCE, aren't real form fields, so they aren't saved or filled. Plain text boxes work.
- **Browsers.** Built and tested for Google Chrome and Microsoft Edge on Windows and Mac. Not for desktop apps or Citrix.

## Development

Node.js is only needed to build and test. Users don't need it: the bookmarklet and extension are plain JavaScript that runs in the browser. Everything below works the same on Windows, Mac and Linux.

**Requirements:** [Node.js](https://nodejs.org) 20 or newer.

```bash
npm install
npx playwright install chromium
```

| Command | What it does |
|---|---|
| `npm run build` | Type-checks, then builds `dist/`: the bookmarklet, extension, install page and practice form |
| `npm test` | Builds, then runs end-to-end tests of the bookmarklet and the extension in Chromium |
| `npm run screenshots` | Retakes the guide's screenshots in `docs/images/` |
| `npm run icons` | Regenerates the extension icons from `assets/logo.svg` |

> **Windows:** if PowerShell says running scripts is disabled when you run `npm`, use **Command Prompt**, or type `npm.cmd` instead of `npm`.

**How it fits together.** `npm run build` bundles the TypeScript in `src/` into one file, `dist/autofill.js`. That file is the whole app. The bookmarklet runs it in the current tab; the extension injects the same file when you click its icon or press a shortcut.

```
src/                  TypeScript source, bundled by esbuild into dist/autofill.js
  main.ts             Entry point: opens the panel, or fills right away for the extension's shortcut
  panel.ts            The floating panel: buttons, edit view, messages (in a shadow DOM)
  styles.ts           The panel's CSS
  logo.ts             Draws the logo in the panel header
  dom.ts              Finds form fields, including in same-site frames, and works out their labels
  capture.ts          Reads the page's fields into a template; strips unticked values before saving
  locate.ts           Finds the live field for a saved one: by id, name, label, then position
  fill.ts             Fills fields so the page notices (React and Vue too), and undoes a fill
  page.ts             Turns the web address into a page key, ignoring record IDs
  storage.ts          Saves templates, and validates anything read from storage or import files
  types.ts            The shapes of templates and fields
extension/            The Chrome/Edge extension (Manifest V3): manifest, background worker, icons
pages/                The install page template and the practice form
assets/logo.svg       The logo
scripts/              Icon and screenshot generators
test/                 End-to-end tests (bookmarklet and extension) and their demo pages
docs/                 The user guide and its screenshots
build.mjs             Type-checks, bundles and writes dist/
dist/                 Built output, committed so people can install without building
```

### Hosting the install page on GitHub Pages

Coworkers can install from a link instead of downloading anything. The **Publish install page** workflow (`.github/workflows/pages.yml`) builds the install page and practice form and publishes them to GitHub Pages, but only if every test passes.

**One-time setup** (after the repository is on GitHub):

1. In the repository, go to **Settings → Pages**.
2. Under **Build and deployment → Source**, choose **GitHub Actions**.
3. Publish your first release (below). The install page then appears at `https://<your-username>.github.io/<repository-name>/`. Share that link.

The hosted page runs nothing on anyone's computer by itself. It only hands out the bookmark, which then works entirely in the browser, as before.

### Releasing a new version

The version number lives in one place, `package.json`. The build stamps it into the panel (bottom-right), the install page and the extension.

1. Set the new version, for example 1.1.0: `npm version 1.1.0 --no-git-tag-version`. This works the same on Windows and Mac.
2. Run `npm test`. That also rebuilds `dist/` with the new number.
3. Move the "Unreleased" notes in `CHANGELOG.md` under a heading for the new version.
4. Commit and push.
5. On GitHub, go to **Releases → Draft a new release**. Create the tag **`v1.1.0`** (it must match `package.json`), paste the changelog notes, and click **Publish release**.

Publishing the release updates the hosted install page within a few minutes. Let coworkers know: they drag the button again to update, and their templates are kept.

Tests run automatically on Windows, Mac and Linux for every push and pull request. See [CONTRIBUTING.md](CONTRIBUTING.md) to help out, [SECURITY.md](SECURITY.md) to report a security problem privately, and [CHANGELOG.md](CHANGELOG.md) for what's changed.

## Disclaimer

This software is provided "as is", without warranty of any kind. Use it at your own risk.

- **Check before you submit.** Autofill can fill the wrong value, miss a field, or fill a field you didn't expect, especially if a website changes. Always review a form before submitting it.
- **You are responsible for your use.** Make sure using a tool like this is allowed where you work, and that you follow any laws and policies that apply to the information you handle, such as HIPAA for patient data. See [Privacy, HIPAA and sensitive data](#privacy-hipaa-and-sensitive-data).
- **No liability.** The authors and contributors are not liable for any errors, data loss, damages or other consequences of using this software.

## License

[MIT](LICENSE). You can use, copy, change and share this software freely, as long as you keep the copyright and license notice. It comes with no warranty.
