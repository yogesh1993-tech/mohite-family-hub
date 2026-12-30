/* Settings: Google Drive, security (PIN), appearance, backup, guide. */
(function () {
  'use strict';
  const M = window.MFV;
  const { html, raw } = M;
  const ic = (n, s) => M.ui.icon(n, s);

  const SyncLabel = {
    off: 'Not connected', idle: 'Up to date', pending: 'Changes waiting to sync', syncing: 'Syncing…', error: 'Sync problem', reconnect: 'Session ended - reconnect'
  };

  const gb = (n) => (n / 1073741824).toFixed(1);

  function accountRow(a, i) {
    const email = a.email, main = i === 0;
    const live = M.drive.isAccountConnected(email);
    const q = M.drive.quotaPeek(email);
    if (live && !q) M.drive.quota(email, true).then(() => M.app.refresh()).catch(() => {});
    const pct = q && q.limit ? Math.round((q.usage / q.limit) * 100) : 0;
    const n = M.store.allAttachments().filter((x) => x.att.storage === 'drive' && (x.att.acct === email || (!x.att.acct && main))).length;
    return html`<li class="acct"><div class="acct-top"><span class="acct-ic">${ic('drive', 18)}</span><div class="acct-main"><strong>${email}</strong><small>${main ? 'Main account · also holds the family data file' : 'Extra storage'} · ${n} file${n === 1 ? '' : 's'}</small></div><span class="status-dot ${live ? 'on' : ''}">${live ? 'Connected' : 'Reconnect needed'}</span>
      <span class="row-actions">${live ? html`<button class="icon-btn" data-action="drive.folder" data-email="${email}" data-tip="Open vault folder in Drive" aria-label="Open vault folder in Drive">${ic('external', 16)}</button>` : ''}${main ? '' : html`<button class="icon-btn" data-action="drive.removeaccount" data-email="${email}" data-tip="Remove from this app" aria-label="Remove ${email}">${ic('trash', 16)}</button>`}</span></div>
      ${q ? html`${M.charts.meter(pct, 'spend')}<small class="muted">${q.limit ? `${gb(q.usage)} GB of ${gb(q.limit)} GB used (shared with Gmail and Photos) · ${gb(q.limit - q.usage)} GB free` : `${gb(q.usage)} GB used · no storage limit`}</small>` : (live ? html`<small class="muted">Checking free space…</small>` : '')}</li>`;
  }

  function driveCard() {
    const cfgOk = M.drive.configured();
    const connected = M.drive.isConnected();
    const list = M.drive.accounts();
    const localCount = M.store.allAttachments().filter((x) => x.att.storage === 'local').length;
    const fromConfig = !M.settings.get('clientId') && !!(window.MOHITE_CONFIG && window.MOHITE_CONFIG.GOOGLE_CLIENT_ID);
    const def = M.settings.get('defaultAccount', 'auto');
    const origin = /^https?:/.test(location.protocol) ? location.origin : '';
    return html`<div class="card settings-card"><div class="card-head"><h3>${ic('cloud', 20)} Google Drive storage</h3><span class="status-dot ${connected ? 'on' : ''}">${connected ? 'Connected' : (M.drive.linked() ? 'Reconnect needed' : 'Not connected')}</span></div>
      <p class="muted">Documents and photos are saved in a private folder called <strong>Mohite Family Vault</strong> inside each connected Google account's Drive (each free Gmail has 15 GB), so you can open them from any phone or computer. The app can only see files it created itself.</p>
      <dl class="kv-list">
        <div class="kv"><dt>Client ID</dt><dd>${cfgOk ? html`<code>${M.drive.clientId().slice(0, 12)}…${M.drive.clientId().slice(-30)}</code> <span class="muted small">${fromConfig ? '(from config.js)' : '(saved on this device)'}</span>` : html`<span class="warn-text">Not set - needed once, see the steps below</span>`}</dd></div>
        ${origin ? html`<div class="kv"><dt>This site's address</dt><dd><code>${origin}</code> <button class="btn btn-ghost btn-sm" data-action="copy.origin">Copy</button><br><span class="muted small">Paste it under "Authorized JavaScript origins" when creating the Client ID.</span></dd></div>` : (location.protocol === 'file:' ? html`<div class="kv"><dt>This site's address</dt><dd class="bad-text">You opened the app as a local file. Google sign-in cannot work from <code>file://</code>. Use your https:// GitHub link, or run <code>python -m http.server 8080</code> in the app folder and open <code>http://localhost:8080</code>.</dd></div>` : '')}
        <div class="kv"><dt>Sync status</dt><dd>${SyncLabel[M.sync.state] || ''}${M.sync.message ? html` <span class="bad-text">- ${M.sync.message}</span>` : ''}${M.sync.last ? html` <span class="muted small">· last ${M.sync.last.toLocaleTimeString('en-IN')}</span>` : ''}</dd></div>
      </dl>
      ${list.length ? html`<h4 class="sub">Google accounts <span class="muted">(each one has its own free storage)</span></h4><ul class="acct-list">${list.map(accountRow)}</ul>` : ''}
      <div class="btn-row">
        ${cfgOk ? html`${connected ? html`<button class="btn btn-primary" data-action="drive.sync">${ic('sync', 16)} Sync now</button>` : html`<button class="btn btn-primary" data-action="drive.chip">${ic('cloud', 16)} ${M.drive.linked() ? 'Reconnect' : 'Connect Google Drive'}</button>`}${list.length ? html`<button class="btn btn-ghost" data-action="drive.addaccount">${ic('plus', 16)} Add another Google account</button><button class="btn btn-ghost danger-hover" data-action="drive.disconnect">Disconnect all</button>` : ''}` : ''}
        ${fromConfig ? '' : html`<button class="btn btn-ghost" data-action="drive.clientid">${cfgOk ? 'Change client ID' : 'Enter client ID'}</button>`}
      </div>
      ${list.length > 1 ? html`<div class="field inline-field"><label for="def-acct">Default Google account for uploads</label><select id="def-acct" data-setting="defaultAccount"><option value="auto" ${def === 'auto' ? raw('selected') : ''}>Automatic - the account with the most free space</option>${list.map((a) => html`<option value="${a.email}" ${def === a.email ? raw('selected') : ''}>${a.email}</option>`)}</select><small class="hint">You can also choose per upload. When one Gmail fills up, "Automatic" moves on to the next.</small></div>` : ''}
      ${connected && localCount ? html`<div class="callout-inline"><span>${localCount} file${localCount === 1 ? ' is' : 's are'} saved only on this device.</span><button class="btn btn-ghost btn-sm" data-action="drive.moveall">Move to Google Drive</button></div>` : ''}
      <details class="howto"><summary>How do I get a Google client ID? (one-time, ~10 minutes, free)</summary>
        <p>Google requires every website that saves to Drive to be registered once. You do this once as the owner; the family just taps "Sign in with Google" afterwards. No billing or credit card is needed.</p>
        <ol>
          <li>Open <strong>console.cloud.google.com</strong>, sign in with your family Gmail and create a project (e.g. "Mohite Family Hub").</li>
          <li><em>APIs &amp; Services → Library</em> → enable <strong>Google Drive API</strong>.</li>
          <li><em>OAuth consent screen</em> (or "Google Auth Platform") → External → fill the app name &amp; your email → add the <strong>.../auth/drive.file</strong> scope → add every Gmail you will connect as a <em>Test user</em> (or publish to "In production").</li>
          <li><em>Credentials → Create credentials → OAuth client ID → Web application</em>. Under <strong>Authorized JavaScript origins</strong> paste this site's address (copy it above) and optionally <code>http://localhost:8080</code>.</li>
          <li>Copy the <strong>Client ID</strong> (ends in <code>.apps.googleusercontent.com</code>) and paste it here, or into <code>js/config.js</code> so every device has it.</li>
        </ol><p class="muted small">Never share a "client secret" or password with this app - it does not need one. You can skip all of this: choose <strong>Upload on Google Drive</strong> when saving a file. The app opens Drive for that person's Gmail, they upload the file there and paste the share link back. Full steps are in README.md.</p></details></div>`;
  }
  function securityCard() {
    const has = M.security.hasPin();
    const mins = M.security.minutes();
    return html`<div class="card settings-card"><div class="card-head"><h3>${ic('lock', 20)} Security</h3><span class="status-dot ${has ? 'on' : ''}">${has ? 'PIN on' : 'PIN off'}</span></div>
      <p class="muted">A family PIN hides everything when the app is opened or left idle. It is a privacy screen for this device; your real protection is your Google account (turn on 2-step verification) and a locked phone.</p>
      <div class="btn-row">${has ? html`<button class="btn btn-ghost" data-action="sec.setpin">Change PIN</button><button class="btn btn-ghost" data-action="app.lock">Lock now</button>` : html`<button class="btn btn-primary" data-action="sec.setpin">Set a family PIN</button>`}</div>
      ${has ? html`<div class="field inline-field"><label for="autolock">Lock automatically after</label><select id="autolock" data-setting="autolock">${[[1, '1 minute'], [5, '5 minutes'], [15, '15 minutes'], [60, '1 hour'], [0, 'Never']].map(([v, l]) => html`<option value="${v}" ${v === mins ? raw('selected') : ''}>${l}</option>`)}</select></div>` : ''}</div>`;
  }

  function prefsCard() {
    const theme = M.settings.get('theme', 'auto'), cur = M.settings.get('currency', 'INR'), def = M.settings.get('defaultStorage', M.drive.configured() && M.drive.linked() ? 'drive' : 'link');
    return html`<div class="card settings-card"><div class="card-head"><h3>${ic('sliders', 20)} Preferences</h3></div>
      <div class="pref-grid">
        <div class="field"><label for="pref-theme">Theme</label><select id="pref-theme" data-setting="theme">${[['auto', 'Match my device'], ['light', 'Light'], ['dark', 'Dark']].map(([v, l]) => html`<option value="${v}" ${v === theme ? raw('selected') : ''}>${l}</option>`)}</select></div>
        <div class="field"><label for="pref-cur">Currency</label><select id="pref-cur" data-setting="currency">${Object.entries(M.CURRENCIES).map(([v, l]) => html`<option value="${v}" ${v === cur ? raw('selected') : ''}>${l}</option>`)}</select></div>
        <div class="field"><label for="pref-store">Default place to save files</label><select id="pref-store" data-setting="defaultStorage"><option value="link" ${def === 'link' ? raw('selected') : ''}>Upload on Google Drive, paste the link (no setup)</option><option value="drive" ${def === 'drive' ? raw('selected') : ''}>Auto-save to Google Drive (needs setup)</option><option value="local" ${def === 'local' ? raw('selected') : ''}>This device only</option></select></div>
      </div></div>`;
  }

  function dataCard() {
    return html`<div class="card settings-card"><div class="card-head"><h3>${ic('download', 20)} Backup &amp; data</h3></div>
      <p class="muted">Your data lives on this device and (if connected) in your Google Drive. Make a backup file now and then.</p>
      <div class="btn-row"><button class="btn btn-ghost" data-action="data.export">${ic('download', 16)} Download backup (.json)</button><button class="btn btn-ghost" data-action="data.import">${ic('upload', 16)} Restore from backup</button>${M.sample.hasSample() ? html`<button class="btn btn-ghost" data-action="sample.clear">Remove sample data</button>` : html`<button class="btn btn-ghost" data-action="sample.load">Load sample data</button>`}<button class="btn btn-ghost danger-hover" data-action="data.erase">${ic('trash', 16)} Erase data on this device</button></div>
      <p class="muted small">⚠️ A backup contains personal and medical details (not the uploaded files). Keep it somewhere private and <strong>never upload it to GitHub</strong>.</p></div>`;
  }

  function guideCard() {
    const items = [
      ['Add a document (simplest way)', 'Open a member → Documents → Add document → "Upload on Google Drive". Press "Open Google Drive" (it opens as that person\'s own Gmail - add it on their profile), upload the file there, right-click → Share → add only family Gmails and keep it Restricted → Copy link, then paste the link into the app. Later use 👁 to open it online.'],
      ['Add a document (automatic)', 'If you finished the one-time Google setup (Settings → Google Drive), choose "Auto-save to Drive" and the app uploads the file for you, with view/download inside the app.'],
      ['Share a document with someone', 'Open it, press Download, and send the file - or open it in Google Drive and use Drive\'s own Share button. The app never makes files public by itself.'],
      ['Child profile (milestones & photos)', 'Edit a member and tick "Child profile". They get Milestones, a Photo album and a Growth tracker.'],
      ['Family tree', 'Open Family tree → tap a person → add child, spouse or parent. Relatives without a portfolio appear only in the tree.'],
      ['Use it on your phone', 'Open your live link in Chrome/Safari and choose "Add to Home screen". It then opens like an app.'],
      ['Use it on several devices', 'Connect Google Drive on each device. Changes sync automatically; if two devices changed the same time, the app asks which version to keep.']
    ];
    return html`<div class="card settings-card"><div class="card-head"><h3>${ic('book', 20)} Quick guide</h3></div>${items.map(([q, a]) => html`<details class="howto"><summary>${q}</summary><p>${a}</p></details>`)}</div>`;
  }

  const SettingsView = {
    title: 'Settings',
    render() {
      return html`<section class="page narrow"><div class="page-head"><div><h1>Settings</h1><p class="muted">Storage, security and preferences.</p></div></div>${driveCard()}${securityCard()}${prefsCard()}${dataCard()}${guideCard()}<p class="muted small center">Mohite Family Hub · version ${M.VERSION} · your data stays in your browser and your own Google Drive.</p></section>`;
    },
    mount(root) {
      root.querySelectorAll('[data-setting]').forEach((sel) => sel.addEventListener('change', () => {
        const k = sel.dataset.setting;
        const v = k === 'autolock' ? Number(sel.value) : sel.value;
        M.settings.set(k, v);
        if (k === 'theme') M.app.applyTheme();
        if (k === 'autolock') M.security.bump();
        if (k === 'currency') M.ui.toast('Currency updated.', { type: 'ok' });
      }));
    }
  };

  /* ---------- actions ---------- */
  async function connect() {
    if (!M.drive.configured()) { M.ui.toast('Enter your Google client ID first.', { type: 'info' }); location.hash = '#/settings'; return; }
    try {
      const res = await M.sync.connect();
      M.ui.toast(res === 'pulled' ? 'Connected - your family data was loaded from Drive.' : 'Google Drive connected ✓', { type: 'ok' });
    } catch (e) { M.ui.toast(e.message, { type: 'error' }); }
    M.app.refresh();
  }

  function pinForm(changing) {
    const fields = [
      ...(changing ? [{ name: 'old', label: 'Current PIN', type: 'password', required: true, maxlength: 12, autofocus: true }] : []),
      { name: 'pin', label: 'New PIN (6-12 digits)', type: 'password', required: true, maxlength: 12, autofocus: !changing, hint: 'Avoid birthdays and simple patterns like 123456.' },
      { name: 'pin2', label: 'Repeat new PIN', type: 'password', required: true, maxlength: 12 }
    ];
    M.ui.form({
      title: changing ? 'Change PIN' : 'Set a family PIN', size: 'sm', fields, submitLabel: 'Save PIN',
      async onSubmit(v) {
        if (changing) { const r = await M.security.verify(v.old); if (!r.ok) throw new Error(r.wait ? `Too many attempts. Wait ${r.wait}s.` : 'Current PIN is incorrect.'); }
        if (v.pin !== v.pin2) throw new Error('The two PINs do not match.');
        await M.security.setPin(v.pin);
        M.ui.toast('PIN saved. The app will lock after being idle.', { type: 'ok' });
        M.app.refresh();
      },
      onMount(m) { m.el.querySelectorAll('input[type=password]').forEach((i) => { i.setAttribute('inputmode', 'numeric'); i.setAttribute('pattern', '[0-9]{6,12}'); i.setAttribute('autocomplete', 'off'); }); }
    });
  }

  Object.assign(M.actions, {
    'nav.settings': () => { location.hash = '#/settings'; },
    'drive.chip': () => connect(),
    'drive.addaccount': async () => {
      try {
        const email = await M.drive.addAccount();
        M.ui.toast(`${email} added - new files can now be saved there too.`, { type: 'ok' });
      } catch (e) { M.ui.toast(e.message, { type: 'error' }); }
      M.app.refresh();
    },
    'drive.removeaccount': async (el) => {
      const email = el.dataset.email;
      const n = M.store.allAttachments().filter((x) => x.att.storage === 'drive' && x.att.acct === email).length;
      if (!await M.ui.confirm({
        title: `Remove ${email}?`,
        message: n ? `${n} file${n === 1 ? ' is' : 's are'} stored in this account. They stay safe in that Google Drive, but won't open in this app until you add the account again.` : 'No files are stored in this account. It stays untouched in Google.',
        confirmLabel: 'Remove from app', danger: true
      })) return;
      try { M.drive.removeAccount(email); } catch (e) { M.ui.toast(e.message, { type: 'error' }); }
      M.app.refresh();
    },
    'copy.origin': async () => {
      try { await navigator.clipboard.writeText(location.origin); M.ui.toast('Address copied - paste it into Google Cloud.', { type: 'ok' }); }
      catch (e) { M.ui.toast('Could not copy automatically. Select the address and copy it.', { type: 'info' }); }
    },
    'drive.sync': async () => {
      try { const r = await M.sync.run(); M.ui.toast(r === 'same' ? 'Already up to date ✓' : 'Synced with Google Drive ✓', { type: 'ok' }); } catch (e) { M.ui.toast(e.message, { type: 'error' }); }
      M.app.refresh();
    },
    'drive.folder': async (el) => { try { window.open(await M.drive.folderUrl(el.dataset.email || undefined), '_blank', 'noopener,noreferrer'); } catch (e) { M.ui.toast(e.message, { type: 'error' }); } },
    'drive.disconnect': async () => {
      if (!await M.ui.confirm({ title: 'Disconnect all Google accounts?', message: 'Your data stays on this device and your files stay in Drive. Files saved to Drive can no longer be opened here until you reconnect.', confirmLabel: 'Disconnect all', danger: true })) return;
      M.drive.disconnect(); M.app.refresh();
    },
    'drive.clientid': () => M.ui.form({
      title: 'Google client ID', size: 'sm', values: { id: M.settings.get('clientId', '') },
      intro: 'Paste the OAuth client ID from Google Cloud Console. It is a public identifier, not a password. Do not paste a client secret.',
      fields: [{ name: 'id', label: 'Client ID', required: true, maxlength: 200, placeholder: '123456789-abc.apps.googleusercontent.com', autofocus: true }],
      onSubmit(v) {
        if (!/^[\w.-]+\.apps\.googleusercontent\.com$/.test(v.id)) throw new Error('That does not look like a client ID (it should end with .apps.googleusercontent.com).');
        M.settings.set('clientId', v.id);
        M.sync.refreshState();
        M.app.refresh();
      }
    }),
    'drive.moveall': async () => {
      try {
        const n = await M.files.moveLocalToDrive((msg) => M.ui.toast(msg, { timeout: 1500 }));
        M.ui.toast(`${n} file${n === 1 ? '' : 's'} moved to Google Drive ✓`, { type: 'ok' });
      } catch (e) { M.ui.toast(e.message, { type: 'error' }); }
      M.app.refresh();
    },
    'sec.setpin': () => {
      if (!M.security.supported()) { M.ui.toast('A secure PIN needs https:// or localhost.', { type: 'error' }); return; }
      pinForm(M.security.hasPin());
    },
    'data.export': async () => {
      if (!await M.ui.confirm({ title: 'Download a backup?', message: 'The file contains personal and medical details in plain text. Store it privately and never upload it to GitHub or share it publicly.', confirmLabel: 'Download backup' })) return;
      M.saveBlob(new Blob([M.store.exportJSON()], { type: 'application/json' }), `mohite-family-backup-${M.todayISO()}.json`);
    },
    'data.import': () => {
      const inp = document.createElement('input');
      inp.type = 'file'; inp.accept = 'application/json,.json';
      inp.addEventListener('change', async () => {
        const f = inp.files[0];
        if (!f) return;
        if (f.size > 30 * 1024 * 1024) { M.ui.toast('That file is too large to be a backup.', { type: 'error' }); return; }
        try {
          const text = await f.text();
          if (!await M.ui.confirm({ title: 'Replace data with this backup?', message: 'Everything currently on this device is replaced by the contents of the backup file.', confirmLabel: 'Restore', danger: true })) return;
          M.store.importJSON(text);
          M.ui.toast('Backup restored ✓', { type: 'ok' });
        } catch (e) { M.ui.toast(e.message, { type: 'error' }); }
      });
      inp.click();
    },
    'data.erase': () => M.ui.form({
      title: 'Erase all data on this device', size: 'sm', danger: true, submitLabel: 'Erase everything',
      intro: 'This deletes the family data and every file saved ONLY on this device. Data in Google Drive is not touched and returns when you reconnect. Type ERASE to confirm.',
      fields: [{ name: 'word', label: 'Type ERASE', required: true, maxlength: 10, autofocus: true }],
      async onSubmit(v) {
        if (v.word !== 'ERASE') throw new Error('Type ERASE in capital letters to confirm.');
        await M.store.eraseAll();
        // forget what we knew about Drive's copy so a later sync PULLS from Drive instead of overwriting it
        M.settings.set('syncDirty', undefined);
        M.settings.set('driveCache', undefined);
        M.ui.toast('This device has been erased.');
        location.hash = '#/home';
      }
    })
  });

  M.views = M.views || {};
  M.views.settings = SettingsView;
})();
