/* Document vault: personal documents for every family member (view online / download / open in Drive). */
(function () {
  'use strict';
  const M = window.MFV;
  const { html } = M;
  const ic = (n, s) => M.ui.icon(n, s);
  const state = { member: '', cat: '', q: '' };

  const catOf = (id) => M.C.docCategories.find((c) => c.id === id) || M.C.docCategories[M.C.docCategories.length - 1];
  const maskNum = (n) => (String(n).length > 4 ? '•••• ' + String(n).slice(-4) : '••••');

  function expiryBadge(d) {
    if (!d.expiry) return '';
    const n = M.daysFromToday(d.expiry);
    if (n == null) return '';
    if (n < 0) return html`<span class="badge badge-bad">${ic('alert', 14)} Expired ${-n} days ago</span>`;
    if (n <= 60) return html`<span class="badge badge-warn">${ic('alert', 14)} Expires ${M.daysLabel(n)}</span>`;
    return html`<span class="badge badge-ok">${ic('check', 14)} Valid until ${M.fmtDate(d.expiry)}</span>`;
  }

  function docCard(d, showMember) {
    const cat = catOf(d.category);
    const owner = M.store.person(d.memberId);
    return html`<article class="doc-card" style="--c:${M.safeColor(owner && owner.color)}">
      <header>
        <span class="doc-ic">${cat.icon}</span>
        <div class="doc-title"><h4>${d.title}</h4><small>${cat.label}${showMember && owner ? html` · <a href="#/member/${owner.id}/documents">${owner.name}</a>` : ''}</small></div>
        <span class="row-actions no-print"><button class="icon-btn" data-action="doc.edit" data-id="${d.id}" aria-label="Edit ${d.title}" data-tip="Edit">${ic('edit', 17)}</button><button class="icon-btn" data-action="doc.del" data-id="${d.id}" aria-label="Delete ${d.title}" data-tip="Delete">${ic('trash', 17)}</button></span>
      </header>
      <div class="doc-meta">
        ${expiryBadge(d)}
        ${d.number ? html`<span class="secret-row"><span class="muted">No.</span> <span class="secret" data-full="${d.number}">${maskNum(d.number)}</span> <button class="icon-btn" data-action="secret.toggle" aria-label="Show or hide number" data-tip="Show / hide">${ic('eye', 16)}</button></span>` : ''}
        ${d.issued ? html`<span class="muted">Issued ${M.fmtDate(d.issued)}</span>` : ''}
      </div>
      ${d.notes ? html`<p class="doc-notes">${d.notes}</p>` : ''}
      <div class="files">${d.files.length ? d.files.map((a, i) => M.files.fileRow(a, { coll: 'documents', id: d.id, field: 'files', idx: i })) : html`<p class="muted small">No file attached yet. <button class="link-btn" data-action="doc.edit" data-id="${d.id}">Upload or link one</button></p>`}</div>
    </article>`;
  }

  function filtered() {
    const q = state.q.trim().toLowerCase();
    return M.store.db.documents.filter((d) => {
      if (state.member && d.memberId !== state.member) return false;
      if (state.cat && d.category !== state.cat) return false;
      if (q) {
        const owner = M.store.person(d.memberId);
        if (!`${d.title} ${d.notes || ''} ${catOf(d.category).label} ${owner ? owner.name : ''}`.toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }
  function grouped(list, showMember) {
    if (!list.length) return M.ui.empty({ emoji: '🗂️', title: 'No documents found', text: 'Add Aadhaar, PAN, certificates, insurance and other papers and keep them safe in one place.', action: 'doc.add', label: 'Add a document' });
    const groups = M.C.docCategories.map((c) => ({ c, items: list.filter((d) => d.category === c.id).sort(M.by((d) => d.title.toLowerCase())) })).filter((g) => g.items.length);
    return html`${groups.map((g) => html`<h3 class="group-title">${g.c.icon} ${g.c.label} <small>${g.items.length}</small></h3><div class="doc-grid">${g.items.map((d) => docCard(d, showMember))}</div>`)}`;
  }

  const VaultView = {
    title: 'Document vault',
    render() {
      const all = M.store.db.documents;
      const soon = all.filter((d) => d.expiry && M.daysFromToday(d.expiry) <= 60).length;
      const members = M.store.db.people.filter((p) => p.core);
      return html`<section class="page">
        <div class="page-head"><div><h1>Document vault</h1><p class="muted">${all.length} document${all.length === 1 ? '' : 's'}${soon ? html` · <span class="warn-text">${soon} expiring or expired</span>` : ''}. View online or download any time.</p></div>
          <div class="inline-actions"><button class="btn btn-ghost" data-action="drive.open">${ic('external', 18)} Open Google Drive</button><button class="btn btn-primary" data-action="doc.add">${ic('plus', 18)} Add document</button></div></div>
        <div class="toolbar">
          <label class="search">${ic('search', 18)}<input id="vault-q" type="search" placeholder="Search documents…" value="${state.q}" aria-label="Search documents"></label>
          <select id="vault-member" aria-label="Filter by member"><option value="">Everyone</option>${members.map((p) => html`<option value="${p.id}" ${p.id === state.member ? M.raw('selected') : ''}>${p.name}</option>`)}</select>
        </div>
        <div class="chips filter-chips">${html`<button class="chip chip-btn ${!state.cat ? 'is-on' : ''}" data-action="vault.cat" data-cat="">All</button>`}${M.C.docCategories.map((c) => html`<button class="chip chip-btn ${state.cat === c.id ? 'is-on' : ''}" data-action="vault.cat" data-cat="${c.id}">${c.icon} ${c.label}</button>`)}</div>
        <div id="vault-list">${grouped(filtered(), true)}</div>
      </section>`;
    },
    mount(root) {
      const q = root.querySelector('#vault-q');
      q.addEventListener('input', M.debounce(() => { state.q = q.value; root.querySelector('#vault-list').innerHTML = grouped(filtered(), true); }, 150));
      root.querySelector('#vault-member').addEventListener('change', (e) => { state.member = e.target.value; root.querySelector('#vault-list').innerHTML = grouped(filtered(), true); });
    }
  };

  function memberHtml(p) {
    const list = M.store.db.documents.filter((d) => d.memberId === p.id);
    return html`<div class="tab-toolbar no-print"><p class="muted">${list.length} document${list.length === 1 ? '' : 's'} for ${p.name}</p><div class="inline-actions"><button class="btn btn-ghost btn-sm" data-action="drive.open" data-id="${p.id}">${ic('external', 16)} Open ${p.name.split(' ')[0]}'s Google Drive</button><button class="btn btn-primary btn-sm" data-action="doc.add" data-member="${p.id}">${ic('plus', 16)} Add document</button></div></div>${grouped(list, false)}`;
  }

  /* ---------- form ---------- */
  function docForm(opts) {
    const existing = opts.id ? M.store.get('documents', opts.id) : null;
    const members = M.store.db.people.filter((p) => p.core);
    if (!members.length) { M.ui.toast('Add a family member first.', { type: 'info' }); return; }
    const v = existing ? { ...existing } : { memberId: opts.member || state.member || members[0].id, category: 'identity' };
    M.ui.form({
      title: existing ? 'Edit document' : 'Add document', size: 'lg', values: v,
      submitLabel: existing ? 'Save changes' : 'Save document',
      fields: [
        { name: 'memberId', label: 'Belongs to', type: 'select', half: true, required: true, options: members.map((p) => ({ value: p.id, label: p.name })) },
        { name: 'category', label: 'Category', type: 'select', half: true, options: M.C.docCategories.map((c) => ({ value: c.id, label: `${c.icon} ${c.label}` })) },
        { name: 'title', label: 'Document name', required: true, maxlength: 120, placeholder: 'e.g. Aadhaar Card, Passport, 10th Marksheet', autofocus: true },
        { name: 'number', label: 'Document / policy number (optional)', half: true, maxlength: 60, hint: 'Hidden by default on screen. Prefer uploading the scan over typing sensitive numbers.' },
        { name: 'issued', label: 'Issue date', type: 'date', half: true },
        { name: 'expiry', label: 'Expiry / renewal date', type: 'date', half: true, hint: 'You will get a reminder on the Home page.' },
        { name: 'notes', label: 'Notes', type: 'textarea', rows: 2, max: 600 },
        { name: 'files', label: 'File(s)', type: 'attachments', multiple: true, ownerId: v.memberId, existing: existing ? existing.files : [] }
      ],
      async onSubmit(val, api) {
        const sel = val.files;
        const added = await M.files.commit(sel, { ownerId: val.memberId }, (msg) => api.busy(true, msg));
        const removed = existing ? existing.files.filter((a) => sel.removeIds.includes(a.id)) : [];
        const keep = existing ? existing.files.filter((a) => !sel.removeIds.includes(a.id)) : [];
        const data = { memberId: val.memberId, category: val.category, title: M.clip(val.title, 120), number: val.number, issued: val.issued, expiry: val.expiry, notes: val.notes, files: [...keep, ...added] };
        if (existing) M.store.update('documents', existing.id, data); else M.store.add('documents', data);
        await M.files.removeMany(removed);
        M.ui.toast('Document saved.', { type: 'ok' });
      }
    });
  }

  Object.assign(M.actions, {
    'doc.add': (el) => docForm({ member: el.dataset.member }),
    'doc.edit': (el) => docForm({ id: el.dataset.id }),
    'doc.del': async (el) => {
      const d = M.store.get('documents', el.dataset.id);
      if (!d) return;
      const ok = await M.ui.confirm({ title: `Delete "${d.title}"?`, message: d.files.length ? `The ${d.files.length} attached file(s) will be removed too (Google Drive copies go to the Drive trash).` : 'This cannot be undone.', confirmLabel: 'Delete', danger: true });
      if (!ok) return;
      M.store.remove('documents', d.id);
      await M.files.removeMany(d.files);
      M.ui.toast('Document deleted.');
    },
    'vault.cat': (el) => { state.cat = el.dataset.cat; M.app.refresh(); },
    'secret.toggle': (el) => {
      const s = el.parentElement.querySelector('.secret');
      const shown = s.dataset.shown === '1';
      if (shown) { s.textContent = maskNum(s.dataset.full); s.dataset.shown = '0'; return; }
      s.textContent = s.dataset.full; s.dataset.shown = '1';
      setTimeout(() => { if (s.isConnected) { s.textContent = maskNum(s.dataset.full); s.dataset.shown = '0'; } }, 15000);
    }
  });

  M.docs = { memberHtml, docCard, catOf };
  M.views = M.views || {};
  M.views.vault = VaultView;
})();
