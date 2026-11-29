<div align="center">

<img src="assets/banner.svg" width="100%" alt="Page Autofill: fill out a web form once, then fill it again in one click. A bookmarklet and Chrome/Edge extension for Windows and Mac. Everything stays in your browser, locally.">

<img src="docs/images/overview.png" width="100%" alt="Page Autofill on a practice visit form: pick a template and click Fill. It can also read the shift start time from the page and load the matching template for you. Filled fields are outlined in green, a colleague's existing answers stay outlined in amber, and the panel says what happened, with an Undo button.">

</div>

> [!WARNING]
> **Use at your own risk.** This tool is provided as-is, with no guarantees of any kind. It can put the wrong value in a field, so always check a form before you submit it. You are responsible for how you use it, including following your workplace's rules and any privacy laws that apply to the data you enter. See [Disclaimer](#disclaimer) and [License](#license).
>
> **Never save patient information, personal details, ID numbers, payment details or passwords in a template.** Read [Privacy, HIPAA and sensitive data](#privacy-hipaa-and-sensitive-data) before you start.

## What it does

Some web forms ask the same questions every time, with dozens of dropdowns and checkboxes. Page Autofill remembers your usual answers and puts them back for you:

- **One-click fill** of text boxes, dropdowns, checkboxes, radio buttons and dates.
- **Several templates per page**, such as "Routine" and "Follow-up".
- **Undo**, if you picked the wrong one.
- **Shift templates.** If the form shows a start time, such as 7:00 am or 3:00 pm, it picks that shift's template for you.
- **Safe on shared forms.** By default it fills only the fields nobody has answered yet, and leaves colleagues' answers alone. You can switch a template to overwrite instead.
- **Safe by default.** It never guesses: anything it can't match exactly is skipped and listed. Fields you untick are never saved.
- **Private.** No server, no account, no tracking. It doesn't use the internet at all.
- **Nothing to install** if you use the bookmarklet, and no admin rights needed.

It works on most web forms. See [Limitations](docs/LIMITATIONS.md) for the few kinds of fields it can't handle yet.

## Quick start

> [!TIP]
> **This is the recommended way to install: the quickest and easiest setup.** Nothing to download or unzip, no admin rights needed, and it takes about a minute.

1. **Open the install page** in Chrome or Edge: 👉 **[parksthecoder.github.io/page-autofill](https://parksthecoder.github.io/page-autofill/)**
2. **Show your bookmarks bar** (in Edge, the *favorites bar*): `Ctrl`+`Shift`+`B` on Windows, or `⌘`+`Shift`+`B` on Mac.
3. **Drag the 😉✍️ Autofill button** onto the bookmarks bar. Drag it, don't click it.
4. **Use it.** On your form, click **😉✍️ Autofill** → **+ Save page as template** → untick personal details → **Save**. Next time, click **😉✍️ Autofill** → **Fill**.

**Optional:** 🧪 try it first on the [practice form](https://parksthecoder.github.io/page-autofill/practice-form.html), a made-up visit form that sends nothing anywhere.

**Updating** is just as quick: when a new version comes out, open the install page again, drag the button onto the bar, and delete the old bookmark (right-click it → **Delete**). Your saved templates are kept.

📖 **New here? Follow the [illustrated first-time user guide](docs/GUIDE.md).** It covers every step on Windows and Mac, with pictures.

### Optional: install from a download

Use this instead of the Quick start if you'd rather keep your own copy, for example if the install page is blocked on your network. It installs exactly the same tool.

1. **Download.** On this page, click the green **Code** button, then **Download ZIP**.
2. **Unzip it.** On Windows, right-click the ZIP file → **Extract All…** → **Extract**. On Mac, double-click it.
3. **Open `dist/install.html`** from the unzipped folder in Chrome or Edge, and drag the **😉✍️ Autofill** button onto your bookmarks bar.
4. **Use it** as in step 4 of the Quick start. To practise first, 🧪 open `dist/practice-form.html`.

### Bookmarklet or extension?

| | Bookmarklet (recommended) | Extension (optional) |
|---|---|---|
| Install | Drag a button onto your bookmarks bar | Developer mode → **Load unpacked** ([steps](docs/GUIDE.md#14-optional-the-browser-extension)) |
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
- **Shared forms.** **Keep existing answers** is on by default: a template fills only fields nobody has answered yet, and leaves answers already on the page alone. A dropdown on "Please select" (or similar) counts as unanswered, and checkboxes are only ever ticked, never unticked. To overwrite instead, untick the box for that template; the choice is saved with it, and a warning stays under the box while overwrite is on. Reload the page just before filling, so you see colleagues' latest answers. [More in the guide](docs/GUIDE.md#10-shared-forms-keep-other-peoples-answers).
- **Shift templates.** On a form that shows the shift's start time (for example a Begin Time of 07:00 am), save one template per shift. Each is tagged with its shift, and the panel picks the matching one automatically. It never guesses: an unknown shift or an empty start time picks nothing. [More in the guide](docs/GUIDE.md#11-shift-templates-a-different-fill-for-each-shift).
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
- **Unused templates delete themselves after 30 days.** Filling, saving or importing a template counts as using it. With the bookmarklet, expired templates are deleted the next time Page Autofill is opened on that website, before anything is filled; the extension also sweeps them out whenever the browser starts. Export files are not affected, so delete old backups yourself.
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

## For developers

Page Autofill is written in TypeScript with no runtime dependencies, and tested automatically on Windows, Mac and Linux. Node.js is only needed to build and test it, not to use it.

- **[Contributing guide](docs/CONTRIBUTING.md):** setting up, how the project fits together, tests, and publishing releases.
- **[Security policy](docs/SECURITY.md):** how to report a security problem privately, and how data is handled.
- **[CHANGELOG.md](CHANGELOG.md):** what changed in each version.

## Disclaimer

This software is provided "as is", without warranty of any kind. Use it at your own risk.

- **Check before you submit.** Autofill can fill the wrong value, miss a field, or fill a field you didn't expect, especially if a website changes. Always review a form before submitting it.
- **You are responsible for your use.** Make sure using a tool like this is allowed where you work, and that you follow any laws and policies that apply to the information you handle, such as HIPAA for patient data. See [Privacy, HIPAA and sensitive data](#privacy-hipaa-and-sensitive-data).
- **No liability.** The authors and contributors are not liable for any errors, data loss, damages or other consequences of using this software.

## License

[MIT](LICENSE). You can use, copy, change and share this software freely, as long as you keep the copyright and license notice. It comes with no warranty.
