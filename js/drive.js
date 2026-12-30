/*
 * Google Drive storage + sync, with support for SEVERAL Google accounts (each has its own free 15 GB).
 *
 * Security design
 *  - Uses ONLY the "drive.file" scope: the app can see just the files/folders it created itself,
 *    never the rest of a Drive.
 *  - Uses Google Identity Services "token" flow (no client secret anywhere). Access tokens live in
 *    memory only (never written to localStorage) and expire after ~1 hour.
 *  - Deleting a file from the app moves it to the Drive trash (recoverable), never a hard delete.
 *  - The app never makes files public / never changes sharing permissions.
 *
 * Accounts
 *  - The FIRST connected account is the "primary": it also holds the family data file
 *    (mohite-family-data.json). Extra accounts only store uploaded documents/photos.
 *  - Each uploaded file remembers which account holds it (att.acct) so any device can open it.
 */
(function () {
  'use strict';
  const M = window.MFV;
  const SCOPE = 'https://www.googleapis.com/auth/drive.file';
  const API = 'https://www.googleapis.com/drive/v3';
  const UPLOAD = 'https://www.googleapis.com/upload/drive/v3';
  const ROOT_NAME = 'Mohite Family Vault';
  const DB_NAME = 'mohite-family-data.json';
  const FOLDER_MIME = 'application/vnd.google-apps.folder';
  const enc = encodeURIComponent;

  let tokenClient = null, gisPromise = null, pending = null;
  const sessions = new Map();   // email -> { token, exp }   (memory only)
  const verified = new Set();   // "email|folderId"
  const quotaCache = new Map(); // email -> { at, limit, usage }

  const idOk = (id) => /^[\w-]{5,100}$/.test(id || '');
  const emailOk = (e) => /^[^\s@]{1,64}@[^\s@]{1,100}$/.test(e || '');
  const norm = (e) => String(e || '').trim().toLowerCase();
  const qEsc = (s) => String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'");

  /* ---- accounts list (emails only, kept on this device) ---- */
  const accounts = () => (M.settings.get('driveAccounts', []) || []).filter((a) => a && emailOk(a.email));
  const primary = () => (accounts()[0] ? accounts()[0].email : null);
  const setAccounts = (list) => M.settings.set('driveAccounts', list.length ? list : undefined);
  const cacheAll = () => M.settings.get('driveCache', {}) || {};
  const cache = (acct) => cacheAll()[acct || primary()] || {};
  function cacheSet(patch, acct) {
    const a = acct || primary();
    if (!a) return;
    const all = cacheAll();
    all[a] = { ...(all[a] || {}), ...patch };
    M.settings.set('driveCache', all);
  }

  function clientId() { return String(M.settings.get('clientId', '') || (window.MOHITE_CONFIG || {}).GOOGLE_CLIENT_ID || '').trim(); }
  const configured = () => /^[\w.-]+\.apps\.googleusercontent\.com$/.test(clientId());

  /* ---- Google sign-in (token flow) ---- */
  function loadGIS() {
    if (window.google && google.accounts && google.accounts.oauth2) return Promise.resolve();
    if (gisPromise) return gisPromise;
    gisPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'https://accounts.google.com/gsi/client';
      s.async = true;
      s.onload = () => resolve();
      s.onerror = () => { gisPromise = null; reject(new Error('Could not load Google sign-in. Check your internet connection.')); };
      document.head.appendChild(s);
    });
    return gisPromise;
  }

  /** Google only allows sign-in from https:// sites or localhost - explain instead of showing Google's vague error. */
  function originProblem() {
    const { protocol, hostname, host } = location;
    if (protocol === 'https:' || (protocol === 'http:' && (hostname === 'localhost' || hostname === '127.0.0.1'))) return '';
    return protocol === 'file:'
      ? 'You opened the app as a file on your computer (the address starts with file://). Google sign-in cannot work that way. Open your live GitHub link (https://…) instead, or run "python -m http.server 8080" in the app folder and open http://localhost:8080.'
      : `Google sign-in needs an https:// address (like your GitHub link) or http://localhost. You are on ${protocol}//${host}.`;
  }

  function requestToken(prompt, hint) {
    if (!configured()) return Promise.reject(new Error('Add your Google client ID first (Settings → Google Drive).'));
    const bad = originProblem();
    if (bad) return Promise.reject(new Error(bad));
    return loadGIS().then(() => new Promise((resolve, reject) => {
      pending = { resolve, reject };
      if (!tokenClient || tokenClient.__cid !== clientId()) {
        tokenClient = google.accounts.oauth2.initTokenClient({
          client_id: clientId(),
          scope: SCOPE,
          callback: (r) => {
            const p = pending; pending = null;
            if (!p) return;
            if (r.error) return p.reject(new Error(r.error_description || r.error));
            if (!google.accounts.oauth2.hasGrantedAllScopes(r, SCOPE)) return p.reject(new Error('Google Drive permission was not granted.'));
            p.resolve({ token: r.access_token, exp: Date.now() + (Number(r.expires_in || 3600) - 90) * 1000 });
          },
          error_callback: (e) => {
            const p = pending; pending = null;
            if (!p) return;
            const t = e && e.type;
            p.reject(new Error(t === 'popup_closed' ? 'The Google sign-in window was closed.'
              : t === 'popup_failed_to_open' ? 'Your browser blocked the Google sign-in popup. Allow popups for this site and try again.'
              : 'Google sign-in failed.'));
          }
        });
        tokenClient.__cid = clientId();
      }
      const o = { prompt: prompt || '' };
      if (hint && emailOk(hint)) o.hint = hint;
      tokenClient.requestAccessToken(o);
    }));
  }

  /** Ask Google who this token belongs to (also returns free-space info). */
  async function identify(token) {
    let r;
    try { r = await fetch(`${API}/about?fields=${enc('user(emailAddress,displayName),storageQuota(limit,usage)')}`, { headers: { Authorization: 'Bearer ' + token } }); }
    catch (e) { throw new Error('Network problem - check your internet connection.'); }
    if (!r.ok) throw new Error(`Could not read the Google account details (Drive error ${r.status}).`);
    const j = await r.json();
    const email = norm(j.user && j.user.emailAddress);
    if (!emailOk(email)) throw new Error('Google did not return an email address for this account.');
    if (j.storageQuota) quotaCache.set(email, { at: Date.now(), limit: j.storageQuota.limit ? Number(j.storageQuota.limit) : null, usage: Number(j.storageQuota.usage || 0) });
    return { email, name: (j.user && j.user.displayName) || '' };
  }

  const sessionOk = (e) => { const s = sessions.get(e); return !!s && Date.now() < s.exp; };

  /** Interactive sign-in. Returns the account email. Only adds the account to the list when allowed. */
  async function signIn(prompt, hint, allowAdd) {
    const { token, exp } = await requestToken(M.settings.get('askAccount') ? 'select_account' : prompt, hint);
    const id = await identify(token);
    M.settings.set('askAccount', undefined);
    const list = accounts();
    let listed = list.some((a) => a.email === id.email);
    if (!listed && allowAdd) { list.push({ email: id.email, name: id.name }); setAccounts(list); listed = true; }
    if (listed) { sessions.set(id.email, { token, exp }); }
    return { email: id.email, stored: listed, name: id.name };
  }

  /** A valid access token for the account (signing in again if needed - must be called from a click). */
  async function ensureToken(acct) {
    const a = acct || primary();
    if (a && sessionOk(a)) return sessions.get(a).token;
    const r = await signIn('', a, !a);   // no account yet => this first one becomes the primary
    if (a && r.email !== a) throw new Error(`You signed in as ${r.email}, but this file needs ${a}. Please choose ${a} in the Google window.`);
    return sessions.get(r.email).token;
  }
  async function acctOf(acct) { await ensureToken(acct); return acct || primary(); }

  function isConnected(acct) {
    const a = acct || primary();
    return a ? sessionOk(a) : false;
  }

  async function api(url, opts = {}, acct, retry = true) {
    const a = acct || primary();
    const t = await ensureToken(a);
    let r;
    try { r = await fetch(url, { ...opts, headers: { ...(opts.headers || {}), Authorization: 'Bearer ' + t } }); }
    catch (e) { throw new Error('Network problem - check your internet connection.'); }
    if (r.status === 401 && retry) { if (a) sessions.delete(a); return api(url, opts, acct, false); }
    if (!r.ok) {
      let msg = '';
      try { const j = await r.json(); msg = j.error && j.error.message; } catch (e) { /* ignore */ }
      const err = new Error(msg || `Google Drive error (${r.status})`);
      err.status = r.status;
      throw err;
    }
    return r;
  }
  const jget = async (url, acct) => (await api(url, {}, acct)).json();

  /* ---- folders ---- */
  async function findFolder(name, parent, a) {
    let q = `mimeType='${FOLDER_MIME}' and name='${qEsc(name)}' and trashed=false`;
    if (parent && idOk(parent)) q += ` and '${parent}' in parents`;
    const r = await jget(`${API}/files?q=${enc(q)}&fields=${enc('files(id,name)')}&pageSize=5`, a);
    return r.files && r.files[0] ? r.files[0].id : null;
  }
  async function createFolder(name, parent, a) {
    const body = { name, mimeType: FOLDER_MIME };
    if (parent) body.parents = [parent];
    const r = await (await api(`${API}/files?fields=id`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }, a)).json();
    return r.id;
  }
  async function folderOk(id, a) {
    const key = a + '|' + id;
    if (verified.has(key)) return true;
    try {
      const r = await jget(`${API}/files/${id}?fields=id,trashed`, a);
      if (r.trashed) return false;
      verified.add(key);
      return true;
    } catch (e) { if (e.status === 404) return false; throw e; }
  }
  async function rootFolder(acct) {
    const a = await acctOf(acct);
    const c = cache(a);
    if (idOk(c.rootId) && await folderOk(c.rootId, a)) return c.rootId;
    let id = await findFolder(ROOT_NAME, null, a);
    if (!id) id = await createFolder(ROOT_NAME, null, a);
    verified.add(a + '|' + id);
    cacheSet({ rootId: id, folders: {}, dbFileId: null }, a);
    return id;
  }
  async function subFolder(name, acct) {
    const a = await acctOf(acct);
    const root = await rootFolder(a);
    const f = cache(a).folders || {};
    if (idOk(f[name]) && await folderOk(f[name], a)) return f[name];
    let id = await findFolder(name, root, a);
    if (!id) id = await createFolder(name, root, a);
    verified.add(a + '|' + id);
    cacheSet({ folders: { ...(cache(a).folders || {}), [name]: id } }, a);
    return id;
  }

  /* ---- files ---- */
  async function multipart(meta, blob, mime, extra, a) {
    const b = 'mfv' + M.uid();
    const body = new Blob([`--${b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n--${b}\r\nContent-Type: ${mime}\r\n\r\n`, blob, `\r\n--${b}--`]);
    const r = await api(`${UPLOAD}/files?uploadType=multipart&fields=${enc(extra || 'id,name,mimeType,size,modifiedTime')}`, { method: 'POST', headers: { 'Content-Type': `multipart/related; boundary=${b}` }, body }, a);
    return r.json();
  }
  async function resumable(meta, blob, mime, a) {
    const init = await api(`${UPLOAD}/files?uploadType=resumable&fields=${enc('id,name,mimeType,size')}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=UTF-8', 'X-Upload-Content-Type': mime, 'X-Upload-Content-Length': String(blob.size) },
      body: JSON.stringify(meta)
    }, a);
    const loc = init.headers.get('Location');
    if (!loc || !loc.startsWith('https://www.googleapis.com/')) throw new Error('Google Drive did not return an upload address.');
    let r;
    try { r = await fetch(loc, { method: 'PUT', headers: { 'Content-Type': mime }, body: blob }); }
    catch (e) { throw new Error('Upload interrupted - check your internet connection.'); }
    if (!r.ok) throw new Error(`Upload failed (${r.status}).`);
    return r.json();
  }
  async function upload(blob, { name, mime, folder, acct }) {
    const a = await acctOf(acct);
    const parent = await subFolder(folder || 'Family', a);
    const meta = { name: M.cleanFilename(name), parents: [parent], mimeType: mime };
    const r = blob.size <= 4 * 1024 * 1024 ? await multipart(meta, blob, mime, undefined, a) : await resumable(meta, blob, mime, a);
    quotaCache.delete(a);
    return { ...r, acct: a };
  }
  async function download(id, acct) {
    if (!idOk(id)) throw new Error('Invalid Drive file.');
    return (await api(`${API}/files/${id}?alt=media`, {}, acct)).blob();
  }
  async function trash(id, acct) {
    if (!idOk(id)) return;
    await api(`${API}/files/${id}?fields=id`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ trashed: true }) }, acct);
    quotaCache.delete(acct || primary());
  }

  /* ---- free-space info + choosing where to save ---- */
  async function quota(email, force) {
    const c = quotaCache.get(email);
    if (!force && c && Date.now() - c.at < 120000) return c;
    if (!sessionOk(email)) return c || null;
    await identify(sessions.get(email).token);
    return quotaCache.get(email) || null;
  }
  const freeBytes = (q) => (q ? (q.limit == null ? Infinity : Math.max(0, q.limit - q.usage)) : 0);

  /** choice: 'auto' | an account email | undefined (use the saved default). */
  async function pickAccount(bytes, choice) {
    const list = accounts().map((a) => a.email);
    if (!list.length) return null;
    const want = choice || M.settings.get('defaultAccount', 'auto');
    if (want !== 'auto' && list.includes(want)) return want;
    if (list.length === 1) return list[0];
    const live = list.filter(sessionOk);
    const pool = live.length ? live : [list[0]];
    let best = null, bestFree = -1;
    for (const e of pool) {
      let q = null;
      try { q = await quota(e); } catch (err) { /* ignore */ }
      const free = freeBytes(q);
      if (free >= (bytes || 0) && free > bestFree) { best = e; bestFree = free; }
    }
    return best || pool[0];
  }

  /* ---- the app's database file (always in the primary account) ---- */
  async function findDbFile() {
    const root = await rootFolder();
    const q = `name='${DB_NAME}' and '${root}' in parents and trashed=false`;
    const r = await jget(`${API}/files?q=${enc(q)}&fields=${enc('files(id,modifiedTime)')}&orderBy=${enc('modifiedTime desc')}&pageSize=1`);
    return r.files && r.files[0] ? r.files[0] : null;
  }
  async function readDb(id) { return (await api(`${API}/files/${id}?alt=media`)).json(); }
  async function writeDb(json, existingId) {
    if (existingId && idOk(existingId)) {
      const r = await api(`${UPLOAD}/files/${existingId}?uploadType=media&fields=${enc('id,modifiedTime')}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: json });
      return r.json();
    }
    const root = await rootFolder();
    return multipart({ name: DB_NAME, parents: [root], mimeType: 'application/json' }, new Blob([json]), 'application/json', 'id,modifiedTime');
  }

  const Drive = (M.drive = {
    configured, clientId, isConnected, upload, download, trash, subFolder, ensure: (acct) => ensureToken(acct),
    linked: () => accounts().length > 0,
    accounts, primary, quota, pickAccount, freeBytes,
    isAccountConnected: (e) => sessionOk(e),
    quotaPeek: (e) => quotaCache.get(e) || null,
    cache, cacheSet, findDbFile, readDb, writeDb,
    /** (Re)connect the primary account. The very first connection becomes the primary. */
    async connect() {
      const p = primary();
      const r = await signIn('', p, !p);
      if (p && r.email !== p) throw new Error(`The family data lives in ${p}. Please choose that account (use "Add another Google account" to add more storage).`);
      return r.email;
    },
    /** Add an extra Google account (e.g. a second free 15 GB Gmail). */
    async addAccount() {
      if (!primary()) throw new Error('Connect your main family account first.');
      const r = await signIn('select_account', null, true);
      return r.email;
    },
    removeAccount(email) {
      if (email === primary()) throw new Error('The main account holds the family data file. Use "Disconnect all" to remove it.');
      setAccounts(accounts().filter((a) => a.email !== email));
      sessions.delete(email); quotaCache.delete(email);
      const all = cacheAll(); delete all[email]; M.settings.set('driveCache', all);
      if (M.settings.get('defaultAccount') === email) M.settings.set('defaultAccount', undefined);
    },
    async folderUrl(acct) {
      const a = await acctOf(acct);
      const id = await rootFolder(a);
      return `https://drive.google.com/drive/folders/${enc(id)}?authuser=${enc(a)}`;
    },
    disconnect() {
      if (window.google && google.accounts && google.accounts.oauth2) {
        sessions.forEach((s) => { try { google.accounts.oauth2.revoke(s.token, () => {}); } catch (e) { /* ignore */ } });
      }
      sessions.clear(); verified.clear(); quotaCache.clear();
      ['driveAccounts', 'driveCache', 'syncDirty', 'defaultAccount'].forEach((k) => M.settings.set(k, undefined));
      Sync.setState('off');
    }
  });

  /* ================= Sync of the data file ================= */
  let running = false, again = false, timer = null, asking = false;

  const Sync = (M.sync = {
    state: 'off', message: '', last: null,
    setState(s, msg) { Sync.state = s; Sync.message = msg || ''; M.bus.emit('sync'); },
    get dirty() { return !!M.settings.get('syncDirty', false); },
    refreshState() {
      if (!configured() && !Drive.linked()) return Sync.setState('off');
      if (!isConnected()) return Sync.setState(Drive.linked() ? 'reconnect' : 'off');
      Sync.setState(Sync.dirty ? 'pending' : 'idle');
    },
    schedule() {
      clearTimeout(timer);
      if (!isConnected()) { Sync.refreshState(); return; }
      Sync.setState('pending');
      timer = setTimeout(() => { Sync.run().catch((e) => M.ui.toast('Google Drive sync problem: ' + e.message, { type: 'error' })); }, 2500);
    },
    /** Reconcile this device with Drive (push local changes, or pull newer data). */
    async run() {
      if (!isConnected()) { Sync.refreshState(); return 'offline'; }
      if (running) { again = true; return 'busy'; }
      running = true;
      Sync.setState('syncing');
      try {
        const res = await reconcile();
        Sync.last = new Date();
        Sync.setState('idle');
        return res;
      } catch (e) {
        Sync.setState('error', e.message);
        throw e;
      } finally {
        running = false;
        if (again) { again = false; setTimeout(() => Sync.run().catch(() => {}), 500); }
      }
    },
    async connect() {
      await Drive.connect();
      return Sync.run();
    }
  });

  async function reconcile() {
    const file = await findDbFile();
    const c = cache();
    const snap = M.store.db.updatedAt;
    const localJson = () => JSON.stringify(M.store.db);
    // After a push, stay "dirty" if the user edited something while the upload was running.
    const markDone = (f, clean) => {
      cacheSet({ dbFileId: f.id, remoteModified: f.modifiedTime });
      M.settings.set('syncDirty', clean ? false : M.store.db.updatedAt !== snap);
    };

    if (!file) { markDone(await writeDb(localJson(), null)); return 'pushed'; }

    if (file.id === c.dbFileId && file.modifiedTime === c.remoteModified) { // nobody else changed Drive
      if (!Sync.dirty) return 'same';
      markDone(await writeDb(localJson(), file.id));
      return 'pushed';
    }

    // Drive changed (other device) or first connection on this device
    const remote = M.store.normalize(await readDb(file.id));
    const local = M.store.db;
    if (remote.updatedAt && remote.updatedAt === local.updatedAt) { markDone(file, true); return 'same'; }
    if (M.store.isEmpty() && !Sync.dirty) { M.store.replace(remote); markDone(file, true); return 'pulled'; }

    if (asking) return 'busy';
    asking = true;
    try {
      const remoteNewer = (remote.updatedAt || '') > (local.updatedAt || '');
      const when = (iso) => (iso ? new Date(iso).toLocaleString('en-IN') : 'unknown');
      const pick = await M.ui.choose({
        title: 'Two versions of your family data',
        message: 'Google Drive and this device have different versions. Pick the one to keep (the other is replaced).',
        options: [
          { value: 'remote', label: 'Use the Google Drive version', desc: `Last updated ${when(remote.updatedAt)}${remoteNewer ? ' - newer' : ''}`, primary: remoteNewer },
          { value: 'local', label: 'Use this device\'s version', desc: `Last updated ${when(local.updatedAt)}${remoteNewer ? '' : ' - newer'}`, primary: !remoteNewer }
        ]
      });
      if (pick === 'remote') { M.store.replace(remote); markDone(file, true); return 'pulled'; }
      if (pick === 'local') { markDone(await writeDb(localJson(), file.id)); return 'pushed'; }
      throw new Error('Not synced - you chose to keep both versions for now.');
    } finally { asking = false; }
  }

  M.bus.on('dirty', () => {
    M.settings.set('syncDirty', true);
    if (Drive.linked() || configured()) Sync.schedule();
  });
})();
