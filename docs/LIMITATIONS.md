# Limitations

Page Autofill works on most web forms. These are the cases it can't handle yet, and what to do instead.

- **Custom dropdowns.** Some dropdowns are built from styled `div`s rather than a real `<select>`, and the tool can't see those yet. Many libraries, such as Select2 and Chosen, keep a hidden real `<select>` underneath, and that one works.
- **Cross-origin iframes.** Fields inside an iframe from a different domain can't be reached. Same-domain iframes work.
- **Strict security policies.** A few sites block bookmarklets from running at all. If clicking the bookmark does nothing, use the [extension](GUIDE.md#13-optional-the-browser-extension). Its injected script isn't affected by the site's security policy.
- **Web components.** Fields inside a web component's shadow DOM, used by some newer sites such as Salesforce Lightning, can't be seen yet.
- **Rich text editors.** Formatted text boxes, such as CKEditor or TinyMCE, aren't real form fields, so they aren't saved or filled. Plain text boxes work.
- **Browsers.** Built and tested for Google Chrome and Microsoft Edge on Windows and Mac. Not for desktop apps or Citrix.

If something isn't filling as expected, the panel's message says what was skipped and why. See [Troubleshooting](GUIDE.md#troubleshooting) in the user guide.

Found another limitation? [Open an issue](https://github.com/parksthecoder/page-autofill/issues/new?template=bug_report.md), using made-up details only, never real personal information.
