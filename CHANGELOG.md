# Changelog

All notable changes are listed here. Versions follow [Semantic Versioning](https://semver.org).

## Unreleased

## 1.0.0 (2026-11-28)

First public release.

- Save a page's form as a template and fill it again in one click: text boxes, text areas, dropdowns (including multi-select), checkboxes, radio buttons and date fields.
- Works as a bookmark (any website, no install) and as a Chrome or Edge extension with keyboard shortcuts.
- Several templates per page; record IDs in web addresses are ignored.
- Date shortcuts: `{{today}}`, `{{today+7}}`, `{{time}}`, `{{now}}`.
- Waits for dropdowns whose choices load after another dropdown changes.
- Works with React and Vue forms, same-site embedded frames, and sites with strict security policies.
- **Undo fill** puts the page back as it was.
- **Keep existing answers**, on by default for every template: fills only unanswered fields, recognises "Please select"-style placeholders, never unticks a box, and outlines kept answers in amber. Untick it for a template to overwrite answers instead; a warning stays visible while overwrite is on.
- Never fills a field it can't match safely, and explains every field it skipped.
- Unticked fields' values are never saved. Nothing is saved until you click Save.
- Edit, Update from page, Delete, Export and Import.
- **Shift templates**: a template can be tagged with a shift start time. On a form that shows the shift's start (such as a Begin Time of 07:00 am), the panel reads it and picks that shift's template, switching if the time changes. Times can be written any common way (07:00 am, 7am, 15:00); only the remembered start-time field is read, never the end time; nothing is picked for an unknown shift; and filling another shift's template asks first.
- **Unused templates delete themselves after 30 days**, to keep stored data safe. Filling, saving and importing count as use. The panel shows when each template was last used and when it will delete itself, warns when 3 days or fewer are left, and names anything it deletes. The extension also sweeps out expired templates in the background (new `alarms` permission).
- Version number shown in the panel and on the install page, with update instructions.
- The install page can be hosted on GitHub Pages, so people can install from a link. It's published automatically when a release is published, and only if every test passes.
- Practice form, illustrated user guide, and end-to-end tests on Windows, Mac and Linux.
