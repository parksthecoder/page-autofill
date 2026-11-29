# Security policy

Page Autofill is often used on forms that hold sensitive information, so security reports are taken seriously.

## Reporting a vulnerability

**Please don't open a public issue for a security problem.** Report it privately using GitHub's **Report a vulnerability** button on this repository's **Security** tab.

Include what you found, how to reproduce it, and what an attacker could do with it. **Don't include real personal information**; use made-up data or the practice form (`dist/practice-form.html`).

You should get a reply within a week. This is a volunteer project with no warranty, so fixes are made on a best-effort basis.

## How Page Autofill handles data

- **Nothing is sent over the network.** The tool has no server, no analytics and no remote code. It makes no network requests.
- **Templates stay in your browser.** The bookmark stores them in the website's own `localStorage`; the extension stores them in `chrome.storage.local`. Neither is encrypted.
- **Unticked fields keep no value.** Only how to find the field again is stored.
- **Unused templates delete themselves after 30 days.** The bookmark deletes expired templates the next time it's opened on that website, before anything is filled. The extension also sweeps them out in the background every 6 hours.
- **Password, hidden and file fields are never read.**
- **The extension asks for the fewest permissions it can:** `activeTab` (access to a tab only when you click the icon or press its shortcut), `scripting` (to run the panel in that tab), `storage` (for templates) and `alarms` (to sweep out expired templates in the background). It can't read other tabs or browse in the background.
- **Data from storage and import files is checked** and anything malformed is dropped. The panel never inserts page or template text as HTML.

## Known limits

- **Bookmark templates are readable by the website.** In bookmark mode, templates live in the website's `localStorage`, so that website's own scripts can read them. Another reason never to save personal information in a template.
- **Anyone with access to your browser profile can see your templates and export files.**
