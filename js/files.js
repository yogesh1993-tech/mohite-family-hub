/*
 * Files: save documents/photos to Google Drive, this device (IndexedDB), or as an external link;
 * view them in-app, download them, or open them in Drive.
 *
 * Safety rules
 *  - Only images (png/jpg/gif/webp/avif/bmp) and PDFs are previewed in-app, and the preview blob
 *    is ALWAYS created with a MIME type chosen by this app (never trusted from the file), so a
 *    malicious file can't run as a web page. Everything else is download-only.
 *  - Scripts / executables / HTML / SVG are refused as uploads.
 *  - External links must be http(s); they open with rel=noopener.
 */
(function () {
  'use strict';
  const M = window.MFV;
  const { html, raw, esc } = M;
  const { icon } = (M.ui || {});

  const VIEW_IMG = { 'image/png': 1, 'image/jpeg': 1, 'image/gif': 1, 'image/webp': 1, 'image/avif': 1, 'image/bmp': 1 };
  const EXT_MIME = {
    pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', avif: 'image/avif', bmp: 'image/bmp', heic: 'image/heic', heif: 'image/heif',
    txt: 'text/plain', md: 'text/plain', csv: 'text/csv', rtf: 'application/rtf',
    doc: 'application/msword', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    xls: 'application/vnd.ms-excel', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    ppt: 'application/vnd.ms-powerpoint', pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    zip: 'application/zip', mp4: 'video/mp4', mov: 'video/quicktime', mp3: 'audio/mpeg'
  };
  const BLOCKED = /\.(exe|msi|bat|cmd|com|scr|ps1|vbs|js|jse|jar|apk|dll|sh|hta|lnk|html?|xhtml|svg|svgz)$/i;
  const MAX_BYTES = 25 * 1024 * 1024;
  const TEXT_LIMIT = 1024 * 1024;

  const ext = (n) => (String(n).split('.').pop() || '').toLowerCase();
  function mimeOf(file) {
    const m = EXT_MIME[ext(file.name)];
    if (m) return m;
    return /^[\w.+-]+\/[\w.+-]+$/.test(file.type || '') ? file.type : 'application/octet-stream';
  }
  function kindOf(att) {
    if (att.storage === 'link') return 'link';
    if (VIEW_IMG[att.mime]) return 'image';
    if (att.mime === 'application/pdf') return 'pdf';
    if (att.mime === 'text/plain' || att.mime === 'text/csv') return 'text';
    return 'other';
  }
  const safeType = (att) => (VIEW_IMG[att.mime] || att.mime === 'application/pdf' ? att.mime : att.mime === 'text/plain' || att.mime === 'text/csv' ? 'text/plain' : 'application/octet-stream');
  function emojiOf(att) {
    const k = kindOf(att);
    if (k === 'link') return '🔗';
    if (k === 'image' || /^image\//.test(att.mime)) return '🖼️';
    if (k === 'pdf') return '📕';
    if (/word|rtf/.test(att.mime)) return '📝';
    if (/excel|spreadsheet|csv/.test(att.mime)) return '📊';
    if (/zip/.test(att.mime)) return '🗜️';
    return '📄';
  }
  const STORAGE_LABEL = { drive: '☁️ Google Drive', local: '💻 This device', link: '🔗 Link (Drive or other)' };

  /* ---- "Upload on Google Drive" flow: no Google Cloud setup. Open Drive as the person's own Gmail, upload there, paste the link back. ---- */
  const isGoogleHost = (u) => { try { return /(^|\.)google\.com$/.test(new URL(u).hostname); } catch (e) { return false; } };
  const emailOk = (e) => /^[^\s@]{1,64}@[^\s@]{1,100}$/.test(e || '');
  /** Adds ?authuser=<email> so Google opens the link with that Gmail when several accounts are signed in. */
  function googleUrl(u, acct) {
    if (!u) return '';
    if (acct && emailOk(acct) && isGoogleHost(u)) {
      try { const x = new URL(u); if (!x.searchParams.has('authuser')) x.searchParams.set('authuser', acct); return x.href; } catch (e) { return u; }
    }
    return u;
  }
  /** Open Google Drive (or the person's own Drive folder) in a new tab, as the given Gmail. */
  function openDrive(email, folder) {
    let u = M.safeUrl(folder);
    if (!u || !isGoogleHost(u)) u = 'https://drive.google.com/drive/my-drive';
    window.open(googleUrl(u, (email || '').toLowerCase()), '_blank', 'noopener,noreferrer');
  }
  /** Gmails we know about: the owner's first, then other family members, then API-connected accounts. */
  function driveChoices(ownerId) {
    const out = [], seen = new Set();
    const add = (email, label, folder) => { const e = String(email || '').toLowerCase(); if (!emailOk(e) || seen.has(e)) return; seen.add(e); out.push({ email: e, label, folder: folder || '' }); };
    const owner = ownerId && M.store.person(ownerId);
    if (owner) add(owner.gmail, owner.name, owner.driveFolder);
    M.store.db.people.forEach((p) => add(p.gmail, p.name, p.driveFolder));
    M.drive.accounts().forEach((a) => add(a.email, 'Family account', ''));
    return out;
  }
  const driveUrl = (att) => `https://drive.google.com/file/d/${encodeURIComponent(att.driveId)}/view${att.acct ? '?authuser=' + encodeURIComponent(att.acct) : ''}`;

  /* ---------- images ---------- */
  async function bitmap(file) {
    try { return await createImageBitmap(file, { imageOrientation: 'from-image' }); }
    catch (e) { return createImageBitmap(file); }
  }
  async function makeThumb(file, max = 240) {
    try {
      const b = await bitmap(file);
      const s = Math.min(1, max / Math.max(b.width, b.height));
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(b.width * s)); c.height = Math.max(1, Math.round(b.height * s));
      c.getContext('2d').drawImage(b, 0, 0, c.width, c.height);
      if (b.close) b.close();
      return c.toDataURL('image/jpeg', 0.7);
    } catch (e) { return undefined; }
  }
  async function squareImage(file, size = 256) {
    const b = await bitmap(file);
    const s = Math.min(b.width, b.height);
    const c = document.createElement('canvas');
    c.width = c.height = size;
    c.getContext('2d').drawImage(b, (b.width - s) / 2, (b.height - s) / 2, s, s, 0, 0, size, size);
    if (b.close) b.close();
    return c.toDataURL('image/jpeg', 0.85);
  }

  /* ---------- saving ---------- */
  function check(file) {
    if (BLOCKED.test(file.name)) throw new Error(`"${file.name}" is a type that can run code, so it isn't allowed. Zip it or upload a PDF/photo instead.`);
    if (file.size > MAX_BYTES) throw new Error(`"${file.name}" is larger than ${M.fmtBytes(MAX_BYTES)}.`);
    if (file.size === 0) throw new Error(`"${file.name}" is empty.`);
  }
  async function saveOne(file, ctx, mode) {
    check(file);
    const mime = mimeOf(file);
    const att = { id: M.uid(), name: M.cleanFilename(file.name), mime, size: file.size, storage: mode };
    if (VIEW_IMG[mime]) att.thumb = await makeThumb(file);
    if (mode === 'local') {
      await M.idb.put('files', att.id, file.slice(0, file.size, mime));
    } else if (mode === 'drive') {
      const r = await M.drive.upload(file, { name: att.name, mime, folder: ctx.folder, acct: ctx.acct });
      att.driveId = r.id; att.acct = r.acct;
    } else throw new Error('Unknown storage choice.');
    return att;
  }
  function folderName(ownerId) {
    const p = ownerId && M.store.person(ownerId);
    return p ? M.cleanFilename(p.name).slice(0, 60) : 'Family';
  }
  const hasNew = (sel) => !!sel && (sel.mode === 'link' ? !!sel.linkUrl : sel.files.length > 0);

  /** Turn a picker selection into attachment records (uploads happen here). */
  async function commit(sel, ctx, progress) {
    const out = [];
    if (!hasNew(sel)) return out;
    if (sel.mode === 'link') {
      const u = M.safeUrl(sel.linkUrl);
      if (!u) throw new Error('Please paste a valid link starting with https://');
      let host = '';
      try { host = new URL(u).hostname; } catch (e) { /* ignore */ }
      const la = String(sel.linkAcct || '').toLowerCase();
      // photos: an optional local copy is used ONLY to make a small preview picture - it is never uploaded
      const img = (sel.files || []).find((x) => VIEW_IMG[mimeOf(x)]);
      const thumb = img ? await makeThumb(img) : undefined;
      out.push({ id: M.uid(), name: M.clip(sel.linkName, 120) || (img && M.cleanFilename(img.name)) || host || 'Link', mime: 'text/uri-list', size: 0, storage: 'link', url: u, thumb, acct: emailOk(la) && isGoogleHost(u) ? la : undefined });
      return out;
    }
    sel.files.forEach(check);
    let acct;
    if (sel.mode === 'drive') {
      // choose which Google account stores these files (default: the one with the most free space)
      acct = await M.drive.pickAccount(sel.files.reduce((s, f) => s + f.size, 0), sel.acct);
      await M.drive.ensure(acct); // the sign-in popup must happen right after the click
    }
    let i = 0;
    for (const f of sel.files) {
      if (progress) progress(`Saving file ${++i} of ${sel.files.length}…`);
      out.push(await saveOne(f, { folder: folderName(ctx && ctx.ownerId), acct }, sel.mode));
    }
    return out;
  }

  /* ---------- reading ---------- */
  async function getBlob(att) {
    if (att.storage === 'local') {
      const b = await M.idb.get('files', att.id);
      if (!b) throw new Error('This file was saved on a different device (or the browser data was cleared). Files stored on "This device" only open there - use Google Drive to open files anywhere.');
      return new Blob([b], { type: safeType(att) });
    }
    if (att.storage === 'drive') {
      const b = await M.drive.download(att.driveId, att.acct);
      return new Blob([b], { type: safeType(att) });
    }
    throw new Error('External links open in a new tab.');
  }
  function openExternal(att) {
    const u = att.storage === 'drive' ? driveUrl(att) : googleUrl(M.safeUrl(att.url), att.acct);
    if (!u) throw new Error('No link available for this file.');
    window.open(u, '_blank', 'noopener,noreferrer');
  }
  async function download(att) {
    if (att.storage === 'link') return openExternal(att);
    const blob = await getBlob(att);
    M.saveBlob(blob, att.name);
  }

  /* ---------- removing ---------- */
  async function remove(att) {
    if (!att) return;
    if (att.storage === 'local') { try { await M.idb.del('files', att.id); } catch (e) { /* ignore */ } }
    else if (att.storage === 'drive') {
      try { await M.drive.trash(att.driveId, att.acct); }
      catch (e) { M.ui.toast('Removed from the app, but the Google Drive copy could not be moved to the trash (' + e.message + '). You can delete it from your "Mohite Family Vault" folder.', { type: 'error', timeout: 9000 }); }
    }
  }
  async function removeMany(list) { for (const a of list.filter(Boolean)) await remove(a); }

  /* ---------- viewer ---------- */
  const urls = new Set();
  function releaseUrls() { urls.forEach((u) => URL.revokeObjectURL(u)); urls.clear(); }

  function view(list, start) {
    const atts = (list || []).filter(Boolean);
    if (!atts.length) return;
    let i = Math.min(Math.max(start || 0, 0), atts.length - 1);
    let token = 0, cur = { blob: null, url: null };
    const m = M.ui.modal({
      title: '', size: 'xl', className: 'viewer',
      body: html`<div class="viewer-stage" data-stage></div>`,
      footer: html`<div class="viewer-bar"><span class="viewer-info" data-info></span><span class="spacer"></span><button type="button" class="btn btn-ghost btn-sm" data-prev>${M.ui.icon('left', 16)} Prev</button><span data-count class="muted"></span><button type="button" class="btn btn-ghost btn-sm" data-next>Next ${M.ui.icon('chevron', 16)}</button><button type="button" class="btn btn-ghost btn-sm" data-open>${M.ui.icon('external', 16)} <span data-open-label>Open</span></button><button type="button" class="btn btn-primary btn-sm" data-dl>${M.ui.icon('download', 16)} Download</button></div>`,
      onClose: () => { document.removeEventListener('keydown', onKey); if (cur.url) { URL.revokeObjectURL(cur.url); urls.delete(cur.url); } }
    });
    const q = (s) => m.el.querySelector(s);
    const stage = q('[data-stage]');
    function onKey(ev) { if (ev.key === 'ArrowRight') go(1); else if (ev.key === 'ArrowLeft') go(-1); }
    document.addEventListener('keydown', onKey);
    function go(d) { if (atts.length > 1) { i = (i + d + atts.length) % atts.length; paint(); } }
    q('[data-prev]').addEventListener('click', () => go(-1));
    q('[data-next]').addEventListener('click', () => go(1));
    q('[data-prev]').hidden = q('[data-next]').hidden = atts.length < 2;

    q('[data-dl]').addEventListener('click', async () => {
      try { if (cur.blob) M.saveBlob(cur.blob, atts[i].name); else await download(atts[i]); }
      catch (e) { M.ui.toast(e.message, { type: 'error' }); }
    });
    q('[data-open]').addEventListener('click', () => {
      const a = atts[i];
      try {
        if (a.storage === 'local' && cur.url) window.open(cur.url, '_blank', 'noopener');
        else openExternal(a);
      } catch (e) { M.ui.toast(e.message, { type: 'error' }); }
    });

    function note(parent, ic, title, text) {
      const d = document.createElement('div');
      d.className = 'viewer-note';
      d.innerHTML = `<div class="big">${ic}</div><h4></h4><p></p>`;
      d.querySelector('h4').textContent = title;
      d.querySelector('p').textContent = text;
      parent.replaceChildren(d);
    }
    async function paint() {
      const my = ++token;
      const a = atts[i];
      if (cur.url) { URL.revokeObjectURL(cur.url); urls.delete(cur.url); }
      cur = { blob: null, url: null };
      m.el.querySelector('h3').textContent = a.name;
      q('[data-info]').textContent = `${a.storage === 'link' ? 'External link' : M.fmtBytes(a.size)} · ${STORAGE_LABEL[a.storage] || ''}`;
      q('[data-count]').textContent = atts.length > 1 ? `${i + 1} / ${atts.length}` : '';
      q('[data-open-label]').textContent = a.storage === 'drive' ? 'Open in Drive' : a.storage === 'link' ? 'Open link' : 'Open in new tab';
      q('[data-dl]').hidden = a.storage === 'link';
      q('[data-open]').hidden = a.storage === 'local' && kindOf(a) === 'other';
      stage.innerHTML = '<div class="spinner" aria-label="Loading"></div>';
      const k = kindOf(a);
      try {
        if (k === 'link') return note(stage, '🔗', a.name, 'This file lives on another website. Use "Open link" to see it.');
        const blob = await getBlob(a);
        if (my !== token) return;
        cur.blob = blob;
        if (k === 'image') {
          cur.url = URL.createObjectURL(blob); urls.add(cur.url);
          const img = document.createElement('img');
          img.alt = a.name; img.src = cur.url; img.className = 'viewer-img';
          stage.replaceChildren(img);
        } else if (k === 'pdf') {
          cur.url = URL.createObjectURL(blob); urls.add(cur.url);
          const f = document.createElement('iframe');
          f.src = cur.url; f.title = a.name; f.className = 'viewer-frame';
          stage.replaceChildren(f);
        } else if (k === 'text' && blob.size <= TEXT_LIMIT) {
          const pre = document.createElement('pre');
          pre.className = 'viewer-text'; pre.textContent = await blob.text();
          stage.replaceChildren(pre);
        } else {
          note(stage, emojiOf(a), a.name, 'Preview is not available for this file type. Use Download to open it on your device.');
        }
      } catch (e) {
        if (my === token) note(stage, '⚠️', 'Could not open this file', e.message || 'Unknown error');
      }
    }
    paint();
  }

  /* ---------- UI: file rows ---------- */
  function fileRow(att, ref) {
    const data = `data-coll="${esc(ref.coll)}" data-id="${esc(ref.id)}" data-field="${esc(ref.field)}" data-idx="${Number(ref.idx) || 0}"`;
    const ty = kindOf(att) === 'link' ? 'Link' : (ext(att.name) || 'file').toUpperCase();
    return html`<div class="file-row"><span class="file-ic">${att.thumb ? html`<img src="${att.thumb}" alt="">` : emojiOf(att)}</span><div class="file-meta"><strong title="${att.name}">${att.name}</strong><small>${ty}${att.size ? ' · ' + M.fmtBytes(att.size) : ''} · ${STORAGE_LABEL[att.storage] || ''}</small></div><div class="file-actions"><button type="button" class="icon-btn" data-action="file.view" ${raw(data)} data-tip="View" aria-label="View ${esc(att.name)}">${M.ui.icon('eye', 18)}</button>${att.storage === 'link' ? '' : html`<button type="button" class="icon-btn" data-action="file.download" ${raw(data)} data-tip="Download" aria-label="Download ${esc(att.name)}">${M.ui.icon('download', 18)}</button>`}${att.storage === 'drive' || att.storage === 'link' ? html`<button type="button" class="icon-btn" data-action="file.external" ${raw(data)} data-tip="${att.storage === 'drive' ? 'Open in Google Drive' : 'Open link'}" aria-label="Open externally">${M.ui.icon('external', 18)}</button>` : ''}</div></div>`;
  }
  function resolve(el) {
    const it = M.store.get(el.dataset.coll, el.dataset.id);
    if (!it) return { list: [], idx: 0 };
    const v = it[el.dataset.field];
    return { list: (Array.isArray(v) ? v : [v]).filter(Boolean), idx: Number(el.dataset.idx) || 0 };
  }
  M.actions['file.view'] = (el) => { const r = resolve(el); view(r.list, r.idx); };
  M.actions['file.download'] = async (el) => { const r = resolve(el); if (r.list[r.idx]) await download(r.list[r.idx]); };
  M.actions['file.external'] = (el) => { const r = resolve(el); if (r.list[r.idx]) openExternal(r.list[r.idx]); };
  /** "Open Google Drive" buttons: with a person's id it uses their Gmail / folder, otherwise plain Drive. */
  M.actions['drive.open'] = (el) => {
    const p = el.dataset.id ? M.store.person(el.dataset.id) : null;
    openDrive(p ? p.gmail : '', p ? p.driveFolder : '');
  };

  /* ---------- UI: picker used inside forms ---------- */
  function defaultMode() {
    const d = M.settings.get('defaultStorage');
    if (d === 'drive' && !M.drive.configured()) return 'link';
    if (d) return d;
    // no setup needed for the "upload on Google Drive, paste the link" flow, so it is the default until auto-save is set up
    return M.drive.configured() && M.drive.linked() ? 'drive' : 'link';
  }
  function pickerHtml(f) {
    const driveOk = M.drive.configured();
    const mode = defaultMode();
    const accts = M.drive.accounts();
    const defAcct = M.settings.get('defaultAccount', 'auto');
    const choices = driveChoices(f.ownerId);
    const accept = f.imagesOnly ? 'image/*' : '';
    const opt = (v, ic, t, s, disabled) => html`<label class="storage-opt ${disabled ? 'is-disabled' : ''}"><input type="radio" name="${f.name}__mode" value="${v}" ${mode === v ? raw('checked') : ''} ${disabled ? raw('disabled') : ''}><span class="so-body"><span class="so-ic">${ic}</span><strong>${t}</strong><small>${s}</small></span></label>`;
    return html`<div class="picker" data-picker="${f.name}" data-multi="${f.multiple ? 1 : 0}" data-accept="${accept}">
      ${f.existing && f.existing.length ? html`<div class="existing"><small class="hint">Already attached</small>${f.existing.map((a) => html`<label class="existing-row"><span>${a.name} <small class="muted">· ${STORAGE_LABEL[a.storage] || ''}</small></span><span class="check inline"><input type="checkbox" data-rm value="${a.id}"><span>Remove</span></span></label>`)}</div>` : ''}
      <div class="storage-opts">
        ${opt('link', '📂', 'Upload on Google Drive', 'Opens Drive, you paste the link', false)}
        ${opt('drive', '☁️', 'Auto-save to Drive', driveOk ? 'Saved by the app' : 'Needs one-time setup', !driveOk)}
        ${opt('local', '💻', 'This device', 'Not available elsewhere', false)}
      </div>
      <div class="acct-row" data-acctrow ${accts.length > 1 && mode === 'drive' ? '' : raw('hidden')}><label>Save in Google account <select data-acct aria-label="Google account to save in"><option value="auto">Automatic - most free space</option>${accts.map((a) => html`<option value="${a.email}" ${a.email === defAcct ? raw('selected') : ''}>${a.email}</option>`)}</select></label></div>
      <div class="drop" data-drop><input type="file" ${f.multiple ? raw('multiple') : ''} ${accept ? raw('accept="image/*"') : ''} aria-label="Choose files"><div class="drop-text">${M.ui.icon('upload', 22)}<span><b>Choose ${f.multiple ? 'files' : 'a file'}</b> or drag &amp; drop here</span><small>PDF, photos, Word, Excel… up to 25 MB each</small></div></div>
      <div class="link-helper" data-linkrow hidden>
        <ol class="steps">
          <li><span>Open Google Drive as</span> <select data-linkacct aria-label="Gmail account to open Drive with"><option value="">whichever Google account is signed in</option>${choices.map((c) => html`<option value="${c.email}" data-folder="${c.folder}">${c.label} · ${c.email}</option>`)}</select> <button type="button" class="btn btn-primary btn-sm" data-open-drive>${M.ui.icon('external', 14)} Open Google Drive</button></li>
          <li>Upload the file there (<b>New → File upload</b>). Then right-click it → <b>Share</b>, add only your family's Gmail addresses and keep access <b>Restricted</b> (avoid "Anyone with the link"), then <b>Copy link</b>.</li>
          <li><span>Paste the link here</span><div class="link-row"><input type="url" data-link placeholder="https://drive.google.com/file/d/…" maxlength="1000" aria-label="Link to the file"><input type="text" data-linkname placeholder="Name (optional)" maxlength="120" aria-label="Link name"></div></li>
        </ol>
        <small class="muted">OneDrive, Dropbox or iCloud links work too. The app only stores the link; it never uploads or changes sharing.</small>
      </div>
      <ul class="picked" data-picked></ul>
      <small class="hint" data-hint></small>
    </div>`;
  }
  function mountPicker(el, f) {
    const files = [];
    const multi = el.dataset.multi === '1';
    const input = el.querySelector('input[type=file]');
    const drop = el.querySelector('[data-drop]');
    const list = el.querySelector('[data-picked]');
    const hint = el.querySelector('[data-hint]');
    const linkRow = el.querySelector('[data-linkrow]');
    const modeOf = () => (el.querySelector('input[type=radio]:checked') || {}).value || 'local';

    function renderList() {
      list.replaceChildren(...files.map((fl, idx) => {
        const li = document.createElement('li');
        const span = document.createElement('span');
        span.textContent = `${fl.name} · ${M.fmtBytes(fl.size)}`;
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'icon-btn'; b.setAttribute('aria-label', 'Remove ' + fl.name); b.textContent = '×';
        b.addEventListener('click', () => { files.splice(idx, 1); renderList(); });
        li.append(span, b);
        return li;
      }));
    }
    function add(fileList) {
      const errs = [];
      for (const fl of fileList) {
        try { check(fl); if (multi) files.push(fl); else { files.length = 0; files.push(fl); } }
        catch (e) { errs.push(e.message); }
      }
      hint.textContent = errs.join(' ');
      hint.classList.toggle('is-error', !!errs.length);
      renderList();
    }
    function mode() {
      const md = modeOf();
      drop.hidden = md === 'link' && !f.imagesOnly; // photos: optional local copy just to build a preview
      linkRow.hidden = md !== 'link';
      const acctRow = el.querySelector('[data-acctrow]');
      acctRow.hidden = !(md === 'drive' && el.querySelectorAll('[data-acct] option').length > 2);
      if (!hint.classList.contains('is-error')) {
        hint.textContent = md === 'drive' ? (M.drive.isConnected() ? 'Saved to your private "Mohite Family Vault" folder in Google Drive.' : 'You will be asked to sign in with Google when you save.')
          : md === 'local' ? 'Saved only in this browser on this device. Use Google Drive to open it anywhere.' : (f.imagesOnly ? 'Follow the 3 steps above. Optional: choose the same photo here so the album can show a small preview (it is not uploaded).' : 'Follow the 3 steps above. Nothing is uploaded by this app - only the link is stored.');
      }
    }
    const openBtn = el.querySelector('[data-open-drive]');
    const acctSel = el.querySelector('[data-linkacct]');
    // pre-select the Gmail of the person this document belongs to (first choice after the blank one)
    if (acctSel && acctSel.options.length > 1) acctSel.selectedIndex = 1;
    if (openBtn) openBtn.addEventListener('click', () => { const o = acctSel.selectedOptions[0]; openDrive(acctSel.value, o && o.dataset.folder); });
    input.addEventListener('change', () => { add([...input.files]); input.value = ''; });
    ['dragenter', 'dragover'].forEach((e) => drop.addEventListener(e, (ev) => { ev.preventDefault(); drop.classList.add('is-over'); }));
    ['dragleave', 'drop'].forEach((e) => drop.addEventListener(e, (ev) => { ev.preventDefault(); drop.classList.remove('is-over'); }));
    drop.addEventListener('drop', (ev) => add([...ev.dataTransfer.files]));
    el.querySelectorAll('input[type=radio]').forEach((r) => r.addEventListener('change', () => { hint.classList.remove('is-error'); mode(); }));
    mode();
    return {
      getSelection() {
        return {
          mode: modeOf(), files: files.slice(), acct: (el.querySelector('[data-acct]') || {}).value || '',
          linkUrl: el.querySelector('[data-link]').value.trim(), linkName: el.querySelector('[data-linkname]').value.trim(),
          linkAcct: (el.querySelector('[data-linkacct]') || {}).value || '',
          removeIds: [...el.querySelectorAll('input[data-rm]:checked')].map((c) => c.value)
        };
      }
    };
  }

  /** Upload every file that is still stored only on this device to Google Drive. */
  async function moveLocalToDrive(progress) {
    await M.drive.ensure();
    const items = M.store.allAttachments().filter((x) => x.att.storage === 'local');
    let n = 0;
    for (const { att, owner } of items) {
      const blob = await M.idb.get('files', att.id);
      if (!blob) continue;
      progress && progress(`Moving ${++n} of ${items.length}…`);
      const acct = await M.drive.pickAccount(blob.size);
      const r = await M.drive.upload(blob, { name: att.name, mime: att.mime, folder: folderName(owner), acct });
      att.storage = 'drive'; att.driveId = r.id; att.acct = r.acct;
      await M.idb.del('files', att.id);
      M.store.commit(true);
    }
    M.store.commit();
    return n;
  }

  M.files = {
    pickerHtml, mountPicker, commit, hasNew, view, download, openExternal, remove, removeMany, fileRow,
    squareImage, folderName, releaseUrls, moveLocalToDrive, kindOf, emojiOf, STORAGE_LABEL, openDrive, googleUrl
  };
})();
