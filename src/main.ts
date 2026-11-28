import { createApp, type App } from './ui/panel';

declare global {
  interface Window {
    __pageAutofill?: App;
    /** Set by the extension before injecting: "fill" = fill with last-used template, otherwise toggle the panel. */
    __pageAutofillCmd?: string;
  }
}

const cmd = window.__pageAutofillCmd;
window.__pageAutofillCmd = undefined;

// Running the bookmarklet again reuses the same panel instead of stacking new ones.
const app = (window.__pageAutofill ??= createApp());
if (cmd === 'fill') app.fillLast();
else app.toggle();
