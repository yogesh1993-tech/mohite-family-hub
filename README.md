# Mohite Family Hub 🏡

A private, good-looking web app for your family. Open it on any phone or computer.

| Section | What it does |
|---|---|
| **Home** | Dashboard: upcoming birthdays/anniversaries, expiring documents, this month's money, recent activity |
| **Family members** | One portfolio per person: details, education/work, skills, achievements, emergency contact |
| **Documents** | Aadhaar, PAN, passport, certificates, insurance… Upload, **view online**, **download**, open in Drive. Expiry reminders |
| **Health** | Blood group, allergies, medicines, doctor, medical history with uploaded reports, follow-up dates, printable **emergency cards** |
| **Child profile** | Milestone timeline, photo album and height/weight growth charts (switch on for your daughter) |
| **Family tree** | Interactive tree with couples and in-law branches. Add parents / spouse / children with one tap |
| **Money & savings** | Monthly income, expenses, savings, budget, 6-month chart, savings goals, CSV export |
| **Mohite legacy** | Family story, roots (native place, kuldaivat, gotra), timeline, traditions, values, heirlooms |
| **Important dates** | Birthdays, anniversaries, remembrance days, renewals and your own reminders |

Every file can be kept in one of three ways:

1. **📂 Upload on Google Drive - no setup, the default.** The app opens Google Drive as that person's own Gmail, they upload the file there, then paste the share link back. Works on day one with no Google Cloud.
2. **☁️ Auto-save to Drive - after a one-time setup.** The app uploads for you, shows free space, and can use **several free Gmail accounts** (15 GB each). See section 3.
3. **💻 This device only** - saved in the browser, not available elsewhere.

---

## 1. Try it on your computer

The app is plain HTML/CSS/JavaScript - nothing to install or build.

* **Quickest:** double-click `index.html` (everything works except Google Drive sign-in).
* **With Drive sign-in:** serve the folder, e.g. `python -m http.server 8080` in this folder, then open <http://localhost:8080>.

On first launch press **"Explore with sample data"** to see every screen filled with a fictional family. Remove it any time from the Home page or Settings (your own entries stay).

---

## 2. Put it online with GitHub Pages (free live link)

> Git is not installed on every PC. You can do all of this in the browser.

1. Create a free account at <https://github.com> and click **New repository** (name e.g. `mohite-family-hub`). Public is fine - the repository only contains the *app code*. **Your family data is never in it** (see "Where your data lives").
2. Upload the files:
   * **No Git:** on the new repo page choose **uploading an existing file**, drag in *everything in this folder* (including the `js`, `css`, `assets` folders and the hidden `.nojekyll` / `.gitignore` files), then **Commit changes**.
   * **With Git:**
     ```bash
     git init
     git add .
     git commit -m "Mohite Family Hub"
     git branch -M main
     git remote add origin https://github.com/<your-username>/mohite-family-hub.git
     git push -u origin main
     ```
3. In the repo: **Settings → Pages → Build and deployment → Source: Deploy from a branch → Branch: `main`, folder `/ (root)` → Save.**
4. After about a minute your live link is `https://<your-username>.github.io/mohite-family-hub/`. Open it on every family phone and choose **"Add to Home screen"** - it then behaves like an app and opens offline.

When you change a file in GitHub, the live site updates in a minute or two.

---

## 3. Connect Google Drive (one-time, ~10 minutes)

This makes documents and photos available on all devices. The app only ever sees files **it created itself** (the `drive.file` permission) inside a folder called **Mohite Family Vault** in the Drive of the account that signed in.

> **Use the same Google account(s) on every device.** Because the app can only see its own files inside the account that created them, two people signing in with their *personal* Google accounts each get a separate, empty vault. Create a dedicated family Gmail, turn on 2-step verification for it, and sign in with that account on every family phone/PC. (The app PIN adds a second lock on each device.)

> **Why is there a "Client ID" step at all?** Google requires every website that saves to Drive to be registered once. You do it once as the owner (free, no credit card, no billing). After that, you and the family only ever tap "Sign in with Google" - nobody else touches Google Cloud.

### More free storage: connect several Gmail accounts
Each free Gmail has 15 GB (shared with its Gmail and Photos). When one fills up, add another:

1. **Settings → Google Drive storage → Add another Google account** and pick the new Gmail.
2. Settings shows **how much free space each account has**.
3. New uploads go to the account with the **most free space** ("Automatic"), or you can pick a default account in Settings, or choose per upload in the file picker.
4. Every file remembers which account holds it, so any device can open it later. A device only needs to have signed in to that account once (the app asks when needed).

The first account you connect is the **main account**: it also stores the small family-data file, so keep it as your best-protected one. Extra accounts only store uploaded documents/photos. Removing an extra account from the app does not delete anything in Google, but its files won't open in the app until you add the account again.

### Don't want the Google Cloud setup at all? Use "Upload on Google Drive"
No Client ID, no sign-in inside the app:

1. On each person's profile (**Family → person → Edit**) enter their **personal Gmail** and, optionally, the link of their own Drive folder.
2. When adding a document / report / photo, keep **Upload on Google Drive** selected and press **Open Google Drive**. It opens Drive as that person's Gmail (or straight to their folder).
3. In Drive: **New → File upload**, then right-click the file → **Share** → add only your family's Gmail addresses → keep access **Restricted** → **Copy link**.
4. Paste the link into the app and save. Use the 👁 / ↗ buttons any time to open the file in Drive.

Notes and trade-offs:
* **Safest default:** keep Drive sharing on **Restricted** (named people only). "Anyone with the link" works too but anyone who gets the link can read the file - avoid it for IDs and medical papers. The app can't see or change your Drive sharing, so this is up to you.
* The app can't preview Drive-link files itself (they open in Drive), and it can't show free space. Pick **Auto-save to Drive** if you want in-app preview, download and free-space bars.
* For photos you can optionally pick the same picture in the form so the album shows a small preview (the picture is not uploaded).
* Each person's Gmail only controls *which Google account opens*; the app never asks for or stores a password.

1. Go to <https://console.cloud.google.com> → create a project (e.g. "Mohite Family Hub").
2. **APIs & Services → Library →** search **Google Drive API → Enable**.
3. **APIs & Services → OAuth consent screen** (Google may call it *Google Auth Platform*):
   * User type **External**, fill app name + your email.
   * Add the scope **`.../auth/drive.file`**.
   * Either set the status to **In production** (the `drive.file` scope is non-sensitive, so no Google review should be needed), **or** keep **Testing** and add the family Google account under **Test users**.
4. **Credentials → Create credentials → OAuth client ID → Web application.**
   * **Authorized JavaScript origins:** add `https://<your-username>.github.io` (just the domain - no path, no trailing slash) and, for local testing, `http://localhost:8080`.
   * Leave "Authorized redirect URIs" empty.
5. Copy the **Client ID** (looks like `123456789-abc….apps.googleusercontent.com`) and either
   * paste it into `js/config.js` → `GOOGLE_CLIENT_ID: "…"` and commit (works on every device automatically), **or**
   * paste it in the app: **Settings → Google Drive → Enter client ID** (remembered on that device only).
6. In the app press **Connect Google Drive** and sign in.

> A Client ID is a *public* identifier - safe to commit. **Never** paste a *client secret*, password, API key or token into this app or the repo. It doesn't need any.

Google sign-in lasts about an hour per session; when it expires the app shows **Reconnect** (one tap). Your data keeps saving on the device meanwhile and syncs after you reconnect.

---

## Where your data lives

| Data | Stored in |
|---|---|
| Profiles, records, finances, legacy (small JSON) | This device (IndexedDB) **and**, if connected, one file `mohite-family-data.json` in your Drive vault folder |
| Uploaded documents / photos | The choice you make per upload: Google Drive folder, this device only, or an external link |
| App PIN | Only a salted hash on this device |
| Google access token | Memory only (never written to disk), expires after ~1 hour |

Nothing is stored on GitHub except the app code.

### Syncing several devices
Changes upload automatically a few seconds after you save. If two devices changed things at the same time, the app shows both dates and **asks which version to keep** (nothing is silently overwritten).

---

## Security notes (please read)

* **Public link ≠ public data.** Anyone can open your live link, but they only see an empty app; the data is in *your* browser and *your* Google account. A **PIN is required**: you create it the first time the app opens on each device, and the screen locks when the app opens or sits idle. "Forgot PIN" erases that device and disconnects Google Drive.
* **The PIN is a privacy screen, not encryption.** It keeps family and passers-by out. Real protection = **2-step verification on your Google account** + a locked phone/PC. Forgot the PIN? The only reset erases the data on that device (your Drive copy is untouched) - there is deliberately no bypass.
* **Files are never made public.** The app doesn't create share links or change Drive sharing. To share a document, download it or use Drive's own Share button.
* **Delete = Drive Trash** (recoverable ~30 days), never a permanent delete.
* **Safe previews.** Only PDFs and common image types preview in-app. Scripts, executables, HTML and SVG uploads are refused. Everything you type is escaped before display, and a strict Content-Security-Policy blocks inline/third-party scripts.
* **Backups contain personal and medical details.** `.gitignore` already blocks `*backup*.json` and `.csv`; still, never upload an export to GitHub or share it publicly.
* Sensitive numbers (document/policy numbers) are masked on screen until you tap the eye icon. Prefer uploading the scan over typing full numbers.

---

## Good to know / limits

* iPhone **HEIC** photos can be stored but not previewed in the browser (they download fine). Set the camera to "Most Compatible" or share as JPG.
* Max 25 MB per file. A few hundred photos work comfortably (small thumbnails are kept inside the data file).
* Files stored on **This device** only open on that device. Settings → **Move to Google Drive** uploads them all once Drive is connected.
* Sync is "whole data file, newest wins (you choose on conflict)" - ideal for a family, not for dozens of simultaneous editors.
* The Drive integration was tested here against a simulated Google Drive. If your first real sign-in shows an error such as `origin_mismatch`, the **Authorized JavaScript origin** in step 4 doesn't exactly match the address bar.

## Troubleshooting

| Problem | Fix |
|---|---|
| "Access blocked / app not verified" | Add the family Google account as a **Test user** (step 3) or switch the consent screen to **In production** |
| Another family member sees an empty vault | They signed in with a personal Google account. Everyone must use the same shared family account |
| `origin_mismatch` | Add the exact site origin (e.g. `https://name.github.io`) to *Authorized JavaScript origins* |
| "Access blocked: Authorization Error" / `invalid_request` | (1) The app was opened as a file (`file://`) - use the https GitHub link or `http://localhost:8080`. (2) The credential isn't type **Web application** - create a new OAuth client of that type. (3) The Client ID is incomplete or copied with a stray space. (4) Click **error details** on the Google page for the exact reason |
| Sign-in popup doesn't appear | Allow pop-ups for the site, then press Reconnect |
| Page looks old after an update | Reload twice (the offline cache refreshes in the background) |
| A file says "saved on a different device" | It was saved with *This device*. Open it on that device and use Settings → Move to Google Drive |

## Project layout

```
index.html            page shell + security policy
css/styles.css        all styling (light/dark/print/mobile)
js/                   app code (no build step, no libraries)
  views/              one file per screen
sw.js, manifest.webmanifest, assets/   installable offline app + icons
```
