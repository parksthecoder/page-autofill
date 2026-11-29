<div align="center">

<img src="../assets/banner-guide.svg" width="100%" alt="Page Autofill: first-time user guide">

</div>

This guide walks you through installing Page Autofill and every part of it, with pictures. It works on **Windows and Mac**, in **Google Chrome** and **Microsoft Edge**.

> [!IMPORTANT]
> **Use at your own risk, and never save private information in a template.** That includes patient details, names, ID numbers, payment details and passwords. Always check a form before you submit it. Read [Privacy, HIPAA and sensitive data](../README.md#privacy-hipaa-and-sensitive-data) before using this at work, and check that your workplace allows tools like this.

**At a glance**

![Page Autofill on the practice form: pick a template and click Fill (it can also load the matching shift template from the page's start time), with filled fields outlined in green and kept answers in amber](images/overview.png)

**Contents**

1. [Download it](#1-download-it)
2. [Add the bookmark](#2-add-the-bookmark)
3. [Practise on the practice form](#3-practise-on-the-practice-form)
4. [Save your first template](#4-save-your-first-template)
5. [Fill a form](#5-fill-a-form)
6. [Undo a fill](#6-undo-a-fill)
7. [Edit a template](#7-edit-a-template)
8. [Update a template from the page](#8-update-a-template-from-the-page)
9. [When a page has changed](#9-when-a-page-has-changed)
10. [Shared forms: keep other people's answers](#10-shared-forms-keep-other-peoples-answers)
11. [Shift templates: a different fill for each shift](#11-shift-templates-a-different-fill-for-each-shift)
12. [Back up, restore and delete](#12-back-up-restore-and-delete)
13. [Move, minimize and dark mode](#13-move-minimize-and-dark-mode)
14. [Optional: the browser extension](#14-optional-the-browser-extension)
15. [Updating to a new version](#updating-to-a-new-version)
16. [Keyboard shortcuts](#keyboard-shortcuts)
17. [Troubleshooting](#troubleshooting)
18. [Removing it](#removing-it)

---

## 1. Download it

> [!TIP]
> **Easiest: use the online install page, [parksthecoder.github.io/page-autofill](https://parksthecoder.github.io/page-autofill/).** Open it in Chrome or Edge and skip straight to [step 2](#2-add-the-bookmark), part 2. There's nothing to download. Use the practice form linked from that page for [step 3](#3-practise-on-the-practice-form).

1. On the project's GitHub page, click the green **Code** button, then **Download ZIP**.
2. Unzip it:
   - **Windows:** open your Downloads folder, right-click the ZIP file, choose **Extract All…**, then click **Extract**. Use the extracted folder, not the ZIP itself.
   - **Mac:** open your Downloads folder and double-click the ZIP file. A folder appears next to it.
3. Move the folder somewhere you'll keep it, such as **Documents**. If you plan to use the browser extension, it runs from this folder, so don't delete it later.

You don't need to install anything else, and you don't need admin rights.

## 2. Add the bookmark

1. In the folder, open **`dist`**, then open **`install.html`** in your browser:
   - **Windows:** right-click `install.html` → **Open with** → **Google Chrome** or **Microsoft Edge**.
   - **Mac:** right-click `install.html` → **Open With** → **Google Chrome** or **Microsoft Edge**.
2. Show your bookmarks bar if it's hidden. In Edge it's called the *favorites bar*.
   - **Windows:** press `Ctrl` + `Shift` + `B`.
   - **Mac:** press `⌘ Cmd` + `Shift` + `B`.
3. **Drag the blue 😉✍️ Autofill button onto the bookmarks bar.** Don't click it; drag it.

![The install page, with the Autofill button to drag onto the bookmarks bar](images/01-install-page.png)

Bookmarks can't have their own picture, so the 😉✍️ in the name stands in for the logo. You can rename the bookmark to anything you like.

<details>
<summary><b>Can't drag it?</b> Add it by hand instead.</summary>

1. On the install page, open **Can't drag? Add it by hand**, click inside the box of code and copy it all (`Ctrl` + `C` on Windows, `⌘ Cmd` + `C` on Mac).
2. In Chrome, right-click the bookmarks bar and choose **Add page…**. In Edge, or if you don't see that option, open the bookmarks (favorites) manager from the browser's menu and add a new bookmark there.
3. Name it `😉✍️ Autofill` and paste the code into the **URL** box. Save it.

</details>

## 3. Practise on the practice form

> [!TIP]
> **🧪 Start here if you're new.** The practice form is a made-up visit form, with lots of dropdowns like a real one, that sends nothing anywhere. Try every button on it before using Page Autofill on a real system.

Open **`dist/practice-form.html`** the same way you opened the install page, or click the **practice form** link on the install page. Fill it in by hand with pretend details, the way you would on a real visit:

![The practice form, filled in by hand with made-up details](images/02-fill-by-hand.png)

## 4. Save your first template

Click the **😉✍️ Autofill** bookmark. The Page Autofill panel opens in the top-right corner of the page. Click **+ Save page as template** and type a name, such as *Routine visit*.

![The panel the first time it opens, with no templates yet](images/03-open-panel.png)

You now see every field the tool found, with a tick box for each:

- **Ticked** fields are filled every time you use this template.
- **Unticked** fields are never filled, and **their values are not saved**.

Untick anything that's different every time, especially personal details like the patient's name, date of birth and record number. Change any values if you like, then click **Save**. Nothing is stored until you click Save; **Cancel** saves nothing.

![Reviewing the fields before saving: personal details unticked](images/04-review-and-save.png)

> [!TIP]
> The safest habit is to save templates from a **blank form**, or one filled with made-up details, so personal information is never on the page when you save.

Your template is saved. From now on, the panel shows it whenever you open this page:

![The panel with a saved template, showing its buttons](images/05-saved-template.png)

You can save several templates for the same page, such as *Routine visit* and *Follow-up*. The one you used last is picked for you. Record numbers in the web address are ignored, so a template saved on `/patients/123/note` also shows up on `/patients/456/note`.

## 5. Fill a form

Open the form, click the **😉✍️ Autofill** bookmark, check the right template is chosen, then click **Fill**.

- Filled fields flash **green**.
- The message tells you how many fields were filled, and lists anything that couldn't be, and why.
- Dropdowns that depend on another dropdown, like *Location* here, are filled once their choices load.

![After clicking Fill: filled fields outlined in green](images/06-fill.png)

**Always check the form before you submit it.**

## 6. Undo a fill

Picked the wrong template? Click **Undo fill** to put every field back exactly as it was. Undo works until you submit the form or leave the page.

![After clicking Undo fill: the form is back to how it was](images/07-undo.png)

## 7. Edit a template

Click **Edit** to change what a template fills in, without touching the page.

- **Type a date shortcut** instead of a fixed date. It's filled in when you click Fill:

  | Type this | To get |
  |---|---|
  | `{{today}}` | Today's date |
  | `{{today+7}}` | The date in 7 days (any number works) |
  | `{{today-1}}` | Yesterday's date |
  | `{{time}}` | The current time |
  | `{{now}}` | Today's date and the current time |

- **Click a field's name** to scroll to it on the page. It flashes blue so you can see which one it is.
- **Tick or untick** fields, or use **All** and **None**.

Click **Save** when you're done, or **Cancel** to leave the template as it was.

![The edit view, with {{today}} typed into the visit date](images/08-edit.png)

## 8. Update a template from the page

When your usual answers change, you don't need to start again. Fill the page with the template, change the fields by hand, then click **Update from page**.

The panel shows the template with the new values from the page. Ticked fields stay ticked and unticked fields stay unticked. Nothing changes until you click **Save**.

![Update from page: reviewing the new values before saving](images/09-update-from-page.png)

## 9. When a page has changed

Websites change. If a field is gone or a dropdown choice no longer exists, Page Autofill skips it and tells you exactly what and why. It never guesses. Fill those fields by hand. If the change is permanent, click **Update from page** afterwards.

![A fill on a page that changed, with the skipped fields listed](images/10-page-changed.png)

The messages you might see:

| Message | What it means |
|---|---|
| **Not found on this page** | The field isn't on this page any more. |
| **Saved choice is no longer offered** | The dropdown is there, but the saved choice isn't one of its options now. |
| **Skipped because the page has a different number of fields** | The field had no name or label, so it can only be found by its position. The page layout changed, so it was skipped rather than risk filling the wrong field. |
| **Locked on this page (disabled)** | The field is there but greyed out, so it can't be filled. |

## 10. Shared forms: keep other people's answers

Some forms are worked on by several people, so when you open one, a colleague may already have answered part of it. That's why **Keep existing answers** is on by default: a template only fills the fields **nobody has answered yet**, and everything already answered is left alone.

![Keep existing answers: a colleague's answers kept in amber, unanswered fields filled in green](images/11-keep-existing.png)

After a fill:

- Fields that were filled from your template flash **green**.
- Answers that were already there, and kept, flash **amber**.
- The message says how many answers were kept.

**Want to overwrite instead?** Untick **Keep existing answers** under the template's name. That template then fills every ticked field and replaces whatever is on the page, which suits forms only you work on. While overwrite is on, a warning stays under the box so it can't be forgotten. The choice is saved with the template, so you only change it once, and you can tick it again at any time. **Undo fill** works in both modes.

![Overwrite switched on: a warning under the box says Fill will replace answers colleagues have already entered](images/12-overwrite-warning.png)

**What counts as "already answered"?**

| Field | Answered when… |
|---|---|
| Text box | It has anything typed in it |
| Dropdown | It's on a real choice, not a placeholder such as "Please select", "Select…" or "-- Choose --" |
| Radio buttons | Any choice in the group is picked |
| Checkbox | It's ticked. Keep mode can tick an empty box, but **never unticks one**, because someone may have unticked it on purpose |

> [!IMPORTANT]
> Page Autofill only sees the page **as it was when you opened it**. If a colleague saves their answers after you opened it, your copy doesn't show them, and submitting could overwrite their work whether you use autofill or not. **Reload the page just before filling**, and check the amber fields before you submit.

## 11. Shift templates: a different fill for each shift

Some forms are filled differently depending on the shift, for example 7:00 am, 3:00 pm, 11:00 pm and 12:00 am. If the form shows the shift's start time, such as a **Begin Time** box reading *07:00 am*, Page Autofill can pick the right template for you.

**Set it up once per shift:**

1. Open the form for one shift, so its start time shows (for example *07:00 am*), and fill it in by hand as usual.
2. Click **+ Save page as template**. It's named after the shift, such as *7:00 am shift*, and tagged with that shift automatically. Click **Save**.
3. Do the same for each of the other shifts.

**From then on**, open the form, click **😉✍️ Autofill**, and the panel shows the shift start it found and picks that shift's template. Check it, then click **Fill**.

![The panel reads the page's start time, 7:00 am, and picks the 7:00 am shift's template](images/13-shift-templates.png)

- **Change the start time** with the panel open, and it switches to the matching template.
- **Any way of writing the time works:** *07:00 am*, *7:00 AM*, *7am* and *07:00* are all the same shift, and *12:00 am* is midnight.
- **Only the start time counts.** Page Autofill remembers which box holds it, so the end time is never used. Before a shift template exists, it uses the first time shown on the page.
- **It never guesses.** If there's no template for the shift on the page yet, or the start time is empty, nothing is picked and the panel says why. If you choose another shift's template yourself, it asks before filling.
- **The extension's fill shortcut** (`Alt`+`Shift`+`F`, or `⌥ Option`+`Shift`+`F` on Mac) follows the same rule.

**Change a template's shift** in **Edit**, using the **Shift start** box. Type a time such as *3:00 pm* or *23:00*, or leave it blank to use the template for any shift.

![The Shift start box in the edit view](images/14-shift-start.png)

## 12. Back up, restore and delete

![The Delete, Export and Import buttons](images/15-backup-and-delete.png)

- **Unused templates delete themselves after 30 days.** Under the template's name, the panel shows when it was last used and the date it will delete itself if it isn't used again. Filling, saving and importing all count as using it. It turns amber when there are 3 days or fewer left. This keeps old data from lingering in a browser after you stop using a system:
  - With the **bookmark**, templates are checked and expired ones deleted the next time you open Page Autofill on that website, before anything can be filled. The panel tells you what it deleted.
  - With the **extension**, expired templates are also swept out automatically whenever the browser starts, even if you never open the panel again.
- **Delete** removes the chosen template. It asks first.
- **Export** saves all your templates for this website to a file. It's worth doing now and then: with the bookmark, clearing your browser's cookies and site data also clears your templates.
- **Import** restores templates from an exported file. Damaged files are refused safely.

> [!WARNING]
> Export files are plain text. Keep them private. Don't email them or put them on shared drives.

## 13. Move, minimize and dark mode

- **Move the panel** by dragging its title bar.
- **Minimize** it with **–**, and bring it back with **▢**.
- **Close** it with **×**, or click the bookmark again.

![The panel minimized to its title bar](images/16-minimized.png)

If your computer is set to dark mode, the panel follows it:

![The panel in dark mode](images/17-dark-mode.png)

## 14. Optional: the browser extension

The extension does the same job as the bookmark, plus:

- **Keyboard shortcuts.**
- **Templates kept in the extension's own storage**, so clearing a website's data doesn't remove them.
- **It works on the few websites that block bookmarks** like this one.

Work computers often block extensions like this, so the bookmark is the main way to use Page Autofill.

**Install it:**

1. Go to the extensions page by typing this in the address bar:
   - **Chrome:** `chrome://extensions`
   - **Edge:** `edge://extensions`
2. Turn on **Developer mode**: top right in Chrome, left sidebar in Edge.
3. Click **Load unpacked** and choose the **`dist/extension`** folder inside the folder you downloaded.
4. Pin it to the toolbar:
   - **Chrome:** click the puzzle-piece icon, then the pin next to Page Autofill.
   - **Edge:** click the Extensions icon, then the eye icon next to Page Autofill.

![The Chrome extensions page with Developer mode on and Page Autofill installed](images/18-extension-installed.png)

Click the Page Autofill icon (the winking smiley with a pen) to open the panel. Everything else works exactly as in this guide.

**Good to know:**

- Templates saved with the bookmark and with the extension are kept separately. Use **Export** in one and **Import** in the other to move them across.
- To use the extension on files on your own computer, such as the practice form, open the extension's **Details** and turn on **Allow access to file URLs**. Websites don't need this.
- Edge may remind you that you have extensions in developer mode. You can keep it turned on.
- If the icon shows a red **!**, the browser doesn't allow extensions on that page, such as its own settings or new-tab pages.

## Updating to a new version

The version you have is shown at the bottom-right of the panel (for example **v1.0.0**). The install page shows the newest version at the top.

**Bookmark:** if yours is older, open the install page and drag the **😉✍️ Autofill** button onto your bookmarks bar again, then delete the old bookmark (right-click it → **Delete**). **Your saved templates are kept**, because they're stored in your browser, not in the bookmark.

**Extension:** download the new version, replace your old Page Autofill folder with the new one, then go to `chrome://extensions` (or `edge://extensions`) and click the **reload** arrow on Page Autofill's card. Your templates are kept.

## Keyboard shortcuts

These work with the extension. The bookmark has no shortcuts.

| Action | Windows | Mac |
|---|---|---|
| Open or close the panel | `Alt` + `Shift` + `A` | `⌥ Option` + `Shift` + `A` |
| Fill with this page's last-used template | `Alt` + `Shift` + `F` | `⌥ Option` + `Shift` + `F` |
| Show or hide the bookmarks bar | `Ctrl` + `Shift` + `B` | `⌘ Cmd` + `Shift` + `B` |

To change the shortcuts, go to `chrome://extensions/shortcuts` in Chrome or `edge://extensions/shortcuts` in Edge. The Mac shows them as symbols (`⌥⇧A`):

![The extension's keyboard shortcuts page](images/19-extension-shortcuts.png)

## Troubleshooting

**I clicked the bookmark and nothing happened.**
A few websites block bookmarks like this one. Use the [extension](#14-optional-the-browser-extension) on those sites.

**My templates have disappeared.**
With the bookmark, templates are stored in that website's data in your browser, so clearing cookies and site data removes them. Restore them with **Import** from your last **Export**. Templates are also kept for each website separately, and for each browser and browser profile.

**A field wasn't filled.**
Read the message in the panel: it says what was skipped and why. See [When a page has changed](#9-when-a-page-has-changed).

**A dropdown on my form isn't listed.**
Some websites draw their own dropdowns instead of using a standard one, and Page Autofill can't see those yet. The same goes for formatted text boxes (rich text editors), fields inside some modern page components, and fields inside an embedded page from another website. See [Limitations](LIMITATIONS.md) for the full list.

**The panel is covering something.**
Drag it by its title bar, or minimize it.

**It doesn't work in my desktop app or Citrix.**
Page Autofill only works on web pages in Chrome or Edge.

## Removing it

- **The bookmark:** right-click it on the bookmarks bar and choose **Delete**.
- **The extension:** go to `chrome://extensions` or `edge://extensions` and click **Remove**.
- **Saved templates:** delete each one with **Delete** in the panel. Clearing a website's data in your browser also removes the bookmark's templates for that site. Removing the extension removes its templates.
