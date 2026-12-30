/* Child profile extras: milestones timeline, photo album and growth tracker. */
(function () {
  'use strict';
  const M = window.MFV;
  const { html } = M;
  const ic = (n, s) => M.ui.icon(n, s);
  const st = { order: 'desc', album: '' };
  const cat = (id) => M.C.milestoneCats.find((c) => c.id === id) || M.C.milestoneCats[M.C.milestoneCats.length - 1];

  /* ================= Milestones ================= */
  function milestonesHtml(p) {
    const list = M.store.db.milestones.filter((m) => m.memberId === p.id).sort(M.by((m) => m.date || '', st.order === 'desc' ? -1 : 1));
    const first = p.id ? p.name.split(' ')[0] : '';
    return html`<div class="tab-toolbar no-print"><p class="muted">${list.length} milestone${list.length === 1 ? '' : 's'} in ${first}'s story</p>
      <div class="inline-actions"><button class="btn btn-ghost btn-sm" data-action="ms.order">${st.order === 'desc' ? 'Newest first' : 'Oldest first'}</button><button class="btn btn-primary btn-sm" data-action="ms.add" data-member="${p.id}">${ic('plus', 16)} Add milestone</button></div></div>
      ${list.length ? html`<div class="timeline">${list.map((m) => {
        const c = cat(m.category);
        return html`<article class="timeline-item"><span class="tl-dot big" style="--c:${M.safeColor(p.color)}">${c.icon}</span>
          <div class="tl-card"><header><div><span class="chip chip-soft">${c.label}</span> <span class="muted small">${M.fmtDate(m.date, 'long')}${p.dob ? html` · ${M.ageAt(p.dob, m.date)}` : ''}</span></div>
            <span class="row-actions no-print"><button class="icon-btn" data-action="ms.edit" data-id="${m.id}" aria-label="Edit milestone" data-tip="Edit">${ic('edit', 17)}</button><button class="icon-btn" data-action="ms.del" data-id="${m.id}" aria-label="Delete milestone" data-tip="Delete">${ic('trash', 17)}</button></span></header>
            <h4>${m.title}</h4>${m.description ? html`<p class="prewrap">${m.description}</p>` : ''}
            ${m.photo ? html`<button class="ms-photo" data-action="file.view" data-coll="milestones" data-id="${m.id}" data-field="photo" data-idx="0" aria-label="View photo">${m.photo.thumb ? html`<img src="${m.photo.thumb}" alt="${m.title}">` : html`<span class="ph-fallback">${M.files.emojiOf(m.photo)}</span><small>${m.photo.name}</small>`}</button>` : ''}
          </div></article>`;
      })}</div>` : M.ui.empty({ emoji: '🌟', title: `Start ${first}'s milestone book`, text: 'First smile, first steps, first day at school - every little moment counts.', action: 'ms.add', label: 'Add first milestone', attrs: `data-member="${M.esc(p.id)}"` })}`;
  }

  function msForm(opts) {
    const existing = opts.id ? M.store.get('milestones', opts.id) : null;
    const kid = M.store.person(existing ? existing.memberId : opts.member);
    const v = existing ? { ...existing } : { date: M.todayISO(), category: 'first' };
    M.ui.form({
      title: existing ? 'Edit milestone' : `New milestone for ${kid.name.split(' ')[0]}`, size: 'lg', values: v,
      fields: [
        { name: 'title', label: 'What happened?', required: true, maxlength: 120, list: M.C.milestoneIdeas, placeholder: 'e.g. First steps', autofocus: true },
        { name: 'date', label: 'Date', type: 'date', required: true, half: true },
        { name: 'category', label: 'Type', type: 'select', half: true, options: M.C.milestoneCats.map((c) => ({ value: c.id, label: `${c.icon} ${c.label}` })) },
        { name: 'description', label: 'Story / notes', type: 'textarea', rows: 3, max: 1500, placeholder: 'Write a few lines you will love reading later…' },
        { name: 'photo', label: 'Photo (optional)', type: 'attachments', imagesOnly: true, ownerId: kid.id, existing: existing && existing.photo ? [existing.photo] : [] }
      ],
      async onSubmit(val, api) {
        const sel = val.photo;
        const added = await M.files.commit(sel, { ownerId: kid.id }, (msg) => api.busy(true, msg));
        const removed = existing && existing.photo && (sel.removeIds.includes(existing.photo.id) || added.length) ? [existing.photo] : [];
        const photo = added[0] || (existing && existing.photo && !removed.length ? existing.photo : null);
        const data = { memberId: kid.id, title: M.clip(val.title, 120), date: val.date, category: val.category, description: val.description, photo };
        if (existing) M.store.update('milestones', existing.id, data); else M.store.add('milestones', data);
        await M.files.removeMany(removed);
        M.ui.toast('Milestone saved 🎉', { type: 'ok' });
      }
    });
  }

  /* ================= Photo album ================= */
  function photosHtml(p) {
    const all = M.store.db.photos.filter((x) => x.memberId === p.id).sort(M.by((x) => x.date || '', -1));
    const albums = [...new Set(all.map((x) => x.album || 'Unsorted'))];
    const list = st.album ? all.filter((x) => (x.album || 'Unsorted') === st.album) : all;
    return html`<div class="tab-toolbar no-print"><p class="muted">${all.length} photo${all.length === 1 ? '' : 's'}</p><button class="btn btn-primary btn-sm" data-action="photo.add" data-member="${p.id}">${ic('upload', 16)} Add photos</button></div>
      ${albums.length > 1 ? html`<div class="chips filter-chips no-print"><button class="chip chip-btn ${!st.album ? 'is-on' : ''}" data-action="photo.album" data-album="">All</button>${albums.map((a) => html`<button class="chip chip-btn ${st.album === a ? 'is-on' : ''}" data-action="photo.album" data-album="${a}">${a}</button>`)}</div>` : ''}
      ${list.length ? html`<div class="photo-grid">${list.map((x) => html`<figure class="photo-tile">
        <button class="photo-open" data-action="photo.open" data-id="${x.id}" aria-label="Open photo ${x.caption || x.file.name}">${x.file.thumb ? html`<img src="${x.file.thumb}" alt="${x.caption || x.file.name}" loading="lazy">` : html`<span class="ph-fallback">${M.files.emojiOf(x.file)}</span>`}</button>
        <figcaption><span>${x.caption || x.album || ''}</span><small>${M.fmtDate(x.date)}${p.dob && x.date ? ' · ' + M.ageAt(p.dob, x.date) : ''}</small></figcaption>
        <span class="tile-actions no-print"><button class="icon-btn" data-action="photo.edit" data-id="${x.id}" aria-label="Edit photo details">${ic('edit', 15)}</button><button class="icon-btn" data-action="photo.del" data-id="${x.id}" aria-label="Delete photo">${ic('trash', 15)}</button></span></figure>`)}</div>`
        : M.ui.empty({ emoji: '📸', title: 'No photos yet', text: 'Save her best moments to Google Drive and view them anywhere.', action: 'photo.add', label: 'Add photos', attrs: `data-member="${M.esc(p.id)}"` })}`;
  }

  function photoForm(opts) {
    const existing = opts.id ? M.store.get('photos', opts.id) : null;
    const kid = M.store.person(existing ? existing.memberId : opts.member);
    const albums = [...new Set([...M.C.albums, ...M.store.db.photos.map((x) => x.album).filter(Boolean)])];
    M.ui.form({
      title: existing ? 'Edit photo details' : `Add photos of ${kid.name.split(' ')[0]}`, size: 'lg', values: existing ? { ...existing } : { album: '', date: '' },
      fields: [
        { name: 'album', label: 'Album', list: albums, half: true, maxlength: 60, placeholder: 'e.g. Birthdays' },
        { name: 'date', label: 'Date', type: 'date', half: true, hint: existing ? '' : 'Leave empty to use each photo\'s own date.' },
        { name: 'caption', label: 'Caption (optional)', maxlength: 160 },
        ...(existing ? [] : [{ name: 'files', label: 'Photos', type: 'attachments', multiple: true, imagesOnly: true, ownerId: kid.id }])
      ],
      async onSubmit(val, api) {
        if (existing) { M.store.update('photos', existing.id, { album: val.album, date: val.date || existing.date, caption: val.caption }); return; }
        const sel = val.files;
        if (!M.files.hasNew(sel)) throw new Error('Choose at least one photo (or paste a link).');
        const items = sel.mode === 'link' ? [sel] : sel.files.map((f) => ({ ...sel, files: [f] }));
        if (sel.mode === 'drive') await M.drive.ensure();
        let n = 0;
        for (const one of items) {
          api.busy(true, `Saving photo ${++n} of ${items.length}…`);
          const [att] = await M.files.commit(one, { ownerId: kid.id });
          const modified = one.files && one.files[0] && one.files[0].lastModified ? M.isoOf(new Date(one.files[0].lastModified)) : M.todayISO();
          M.store.add('photos', { memberId: kid.id, album: val.album, caption: items.length === 1 ? val.caption : val.caption, date: val.date || modified, file: att });
        }
        M.ui.toast(`${items.length} photo${items.length === 1 ? '' : 's'} added 📸`, { type: 'ok' });
      }
    });
  }

  function openPhoto(id) {
    const x = M.store.get('photos', id);
    if (!x) return;
    const all = M.store.db.photos.filter((y) => y.memberId === x.memberId).sort(M.by((y) => y.date || '', -1));
    const list = (st.album ? all.filter((y) => (y.album || 'Unsorted') === st.album) : all);
    const idx = Math.max(0, list.findIndex((y) => y.id === id));
    M.files.view(list.map((y) => y.file), idx);
  }

  /* ================= Growth ================= */
  function growthHtml(p) {
    const list = M.store.db.growth.filter((g) => g.memberId === p.id).sort(M.by((g) => g.date || ''));
    const pts = (key) => list.filter((g) => Number.isFinite(g[key])).map((g) => ({ t: M.parseISO(g.date).getTime(), v: g[key], label: `${M.fmtDate(g.date)}${p.dob ? ' · ' + M.ageAt(p.dob, g.date) : ''}` }));
    const hChart = M.charts.lineChart({ points: pts('height'), unit: 'cm', title: 'Height over time' });
    const wChart = M.charts.lineChart({ points: pts('weight'), unit: 'kg', title: 'Weight over time' });
    const last = list[list.length - 1];
    return html`<div class="tab-toolbar no-print"><p class="muted">${list.length} measurement${list.length === 1 ? '' : 's'}</p><button class="btn btn-primary btn-sm" data-action="gr.add" data-member="${p.id}">${ic('plus', 16)} Add measurement</button></div>
      ${last ? html`<div class="stat-row"><div class="stat"><span>Latest height</span><strong>${last.height != null ? last.height + ' cm' : '—'}</strong></div><div class="stat"><span>Latest weight</span><strong>${last.weight != null ? last.weight + ' kg' : '—'}</strong></div><div class="stat"><span>Measured on</span><strong>${M.fmtDate(last.date)}</strong></div></div>` : ''}
      ${list.length ? html`<div class="grid-2"><div class="card"><h3>Height (cm)</h3>${hChart || html`<p class="muted">Add at least two height measurements to see a chart.</p>`}</div><div class="card"><h3>Weight (kg)</h3>${wChart || html`<p class="muted">Add at least two weight measurements to see a chart.</p>`}</div></div>
        <div class="card"><h3>All measurements</h3><div class="table-wrap"><table class="data-table"><thead><tr><th>Date</th><th>Age</th><th class="num">Height (cm)</th><th class="num">Weight (kg)</th><th>Note</th><th></th></tr></thead><tbody>${list.slice().reverse().map((g) => html`<tr><td>${M.fmtDate(g.date)}</td><td>${p.dob ? M.ageAt(p.dob, g.date) : ''}</td><td class="num">${g.height ?? '—'}</td><td class="num">${g.weight ?? '—'}</td><td>${g.note || ''}</td><td class="num no-print"><button class="icon-btn" data-action="gr.edit" data-id="${g.id}" aria-label="Edit">${ic('edit', 16)}</button><button class="icon-btn" data-action="gr.del" data-id="${g.id}" aria-label="Delete">${ic('trash', 16)}</button></td></tr>`)}</tbody></table></div></div>`
        : M.ui.empty({ emoji: '📏', title: 'Track height & weight', text: 'Add measurements from check-ups to watch growth over time.', action: 'gr.add', label: 'Add first measurement', attrs: `data-member="${M.esc(p.id)}"` })}`;
  }

  function grForm(opts) {
    const existing = opts.id ? M.store.get('growth', opts.id) : null;
    const kidId = existing ? existing.memberId : opts.member;
    M.ui.form({
      title: existing ? 'Edit measurement' : 'Add measurement', size: 'sm', values: existing ? { ...existing } : { date: M.todayISO() },
      fields: [
        { name: 'date', label: 'Date', type: 'date', required: true },
        { name: 'height', label: 'Height (cm)', type: 'number', step: '0.1', min: 0, max: 250, half: true },
        { name: 'weight', label: 'Weight (kg)', type: 'number', step: '0.1', min: 0, max: 250, half: true },
        { name: 'note', label: 'Note (optional)', maxlength: 160 }
      ],
      onSubmit(val) {
        if (val.height == null && val.weight == null) throw new Error('Enter a height or a weight.');
        const data = { memberId: kidId, date: val.date, height: val.height, weight: val.weight, note: val.note };
        if (existing) M.store.update('growth', existing.id, data); else M.store.add('growth', data);
      }
    });
  }

  const del = (title, msg, fn) => async () => { if (await M.ui.confirm({ title, message: msg, confirmLabel: 'Delete', danger: true })) await fn(); };
  Object.assign(M.actions, {
    'ms.add': (el) => msForm({ member: el.dataset.member }),
    'ms.edit': (el) => msForm({ id: el.dataset.id }),
    'ms.order': () => { st.order = st.order === 'desc' ? 'asc' : 'desc'; M.app.refresh(); },
    'ms.del': (el) => del('Delete this milestone?', 'The photo (if any) is removed too.', async () => {
      const m = M.store.remove('milestones', el.dataset.id);
      if (m && m.photo) await M.files.remove(m.photo);
    })(),
    'photo.add': (el) => photoForm({ member: el.dataset.member }),
    'photo.edit': (el) => photoForm({ id: el.dataset.id }),
    'photo.open': (el) => openPhoto(el.dataset.id),
    'photo.album': (el) => { st.album = el.dataset.album; M.app.refresh(); },
    'photo.del': (el) => del('Delete this photo?', 'Google Drive copies are moved to the Drive trash.', async () => {
      const x = M.store.remove('photos', el.dataset.id);
      if (x) await M.files.remove(x.file);
    })(),
    'gr.add': (el) => grForm({ member: el.dataset.member }),
    'gr.edit': (el) => grForm({ id: el.dataset.id }),
    'gr.del': (el) => del('Delete this measurement?', 'This cannot be undone.', async () => { M.store.remove('growth', el.dataset.id); })()
  });

  M.kids = { milestonesHtml, photosHtml, growthHtml };
})();
