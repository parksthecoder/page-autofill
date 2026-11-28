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
