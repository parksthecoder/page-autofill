// Injects the same script the bookmarklet uses into the current tab.
// "activeTab" means it only ever gets access to a tab when you click the button or press the shortcut.
async function run(tabId, cmd) {
  try {
    await chrome.scripting.executeScript({
      target: { tabId },
      func: (c) => { window.__pageAutofillCmd = c; },
      args: [cmd],
    });
    await chrome.scripting.executeScript({ target: { tabId }, files: ['autofill.js'] });
    await chrome.action.setBadgeText({ tabId, text: '' });
    await chrome.action.setTitle({ tabId, title: 'Page Autofill (Alt+Shift+A)' });
  } catch (e) {
    // Chrome doesn't let extensions run on its own pages (chrome://, the Web Store, the new-tab page).
    console.warn('Page Autofill could not run on this tab:', e);
    await chrome.action.setBadgeBackgroundColor({ tabId, color: '#cf222e' });
    await chrome.action.setBadgeText({ tabId, text: '!' });
    await chrome.action.setTitle({ tabId, title: "Page Autofill can't run on this page" });
  }
}

chrome.action.onClicked.addListener((tab) => {
  if (tab.id) run(tab.id, 'toggle');
});

chrome.commands.onCommand.addListener((command, tab) => {
  if (command === 'fill-last' && tab?.id) run(tab.id, 'fill');
});

// Unused templates delete themselves after 30 days (see src/core/expiry.ts). The extension keeps
// every site's templates in its own storage, so it can sweep out expired ones in the background:
// when the browser starts, and every 6 hours, even if the panel is never opened again.
const TEMPLATES_KEY = '__page_autofill_v1__:';
const KEEP_DAYS = 30;
const DAY = 24 * 60 * 60 * 1000;

async function purgeExpired(now = Date.now()) {
  const all = await chrome.storage.local.get(null);
  const changes = {};
  let removed = 0;
  for (const [key, list] of Object.entries(all)) {
    if (!key.startsWith(TEMPLATES_KEY) || !Array.isArray(list)) continue;
    // A template with no last-used time is left for the panel, which starts its count from then.
    const kept = list.filter((t) => !(typeof t?.lastUsed === 'number' && t.lastUsed > 0 && now >= t.lastUsed + KEEP_DAYS * DAY));
    if (kept.length !== list.length) {
      changes[key] = kept;
      removed += list.length - kept.length;
    }
  }
  if (removed) await chrome.storage.local.set(changes);
  return removed;
}

chrome.runtime.onInstalled.addListener(() => {
  chrome.alarms.create('purge-expired', { periodInMinutes: 6 * 60 });
  purgeExpired();
});
chrome.runtime.onStartup.addListener(() => purgeExpired());
chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === 'purge-expired') purgeExpired();
});
