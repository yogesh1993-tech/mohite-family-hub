/* Health: per-member medical history with uploaded reports, plus a family overview and printable emergency cards. */
(function () {
  'use strict';
  const M = window.MFV;
  const { html } = M;
  const ic = (n, s) => M.ui.icon(n, s);
  const TYPE_ICON = { 'Doctor visit': '🩺', 'Lab report': '🧪', Prescription: '💊', Vaccination: '💉', 'Scan / X-ray': '🩻', 'Surgery / Procedure': '🏥', Hospitalization: '🛏️', Dental: '🦷', 'Eye check-up': '👓', 'Check-up / Vitals': '📋', Other: '📄' };
  const rowFilter = { type: '' };
  const maskNum = (n) => (String(n).length > 4 ? '•••• ' + String(n).slice(-4) : '••••');

  const records = (id) => M.store.db.records.filter((r) => r.memberId === id).sort(M.by((r) => r.date || '', -1));
  const hl = (p) => p.health || {};

  function followUp(r) {
    if (!r.nextVisit) return '';
    const n = M.daysFromToday(r.nextVisit);
    if (n == null) return '';
    if (n < 0) return html`<span class="badge badge-bad">${ic('alert', 14)} Follow-up was ${M.fmtDate(r.nextVisit)}</span>`;
    return html`<span class="badge ${n <= 14 ? 'badge-warn' : 'badge-ok'}">${ic('calendar', 14)} Follow-up ${M.daysLabel(n)} · ${M.fmtDate(r.nextVisit)}</span>`;
  }

  function recordCard(r, showMember) {
    const owner = M.store.person(r.memberId);
    return html`<article class="timeline-item rec">
      <span class="tl-dot" style="--c:${M.safeColor(owner && owner.color)}">${TYPE_ICON[r.type] || '📄'}</span>
      <div class="tl-card">
        <header><div><span class="chip chip-soft">${r.type}</span> <span class="muted small">${M.fmtDate(r.date, 'long')}</span></div>
          <span class="row-actions no-print"><button class="icon-btn" data-action="rec.edit" data-id="${r.id}" aria-label="Edit record" data-tip="Edit">${ic('edit', 17)}</button><button class="icon-btn" data-action="rec.del" data-id="${r.id}" aria-label="Delete record" data-tip="Delete">${ic('trash', 17)}</button></span></header>
        <h4>${r.title}${showMember && owner ? html` <small class="muted">· <a href="#/member/${owner.id}/health">${owner.name}</a></small>` : ''}</h4>
        ${r.doctor || r.facility ? html`<p class="muted small">${[r.doctor, r.facility].filter(Boolean).join(' · ')}</p>` : ''}
        ${r.notes ? html`<p class="prewrap">${r.notes}</p>` : ''}
        ${followUp(r)}
        ${r.files.length ? html`<div class="files">${r.files.map((a, i) => M.files.fileRow(a, { coll: 'records', id: r.id, field: 'files', idx: i }))}</div>` : ''}
      </div></article>`;
  }

  function basics(p) {
    const h = hl(p);
    const row = (l, v) => (v ? html`<div class="kv"><dt>${l}</dt><dd class="prewrap">${v}</dd></div>` : '');
    const any = h.bloodGroup || h.allergies || h.conditions || h.medications || h.doctor || h.insurance || h.notes;
    return html`<div class="card"><div class="card-head"><h3>Health summary</h3><button class="btn btn-ghost btn-sm no-print" data-action="health.edit" data-id="${p.id}">${ic('edit', 16)} Edit</button></div>
      ${any ? html`<div class="blood">${h.bloodGroup ? html`<span class="blood-drop">🩸 ${h.bloodGroup}</span>` : ''}</div><dl class="kv-list">
        ${row('Allergies', h.allergies)}${row('Conditions', h.conditions)}${row('Current medication', h.medications)}
        ${row('Doctor', [h.doctor, h.doctorPhone].filter(Boolean).join(' · '))}
        ${h.insurance || h.insurancePolicy ? html`<div class="kv"><dt>Insurance</dt><dd>${h.insurance || ''} ${h.insurancePolicy ? html`<span class="secret" data-full="${h.insurancePolicy}">${maskNum(h.insurancePolicy)}</span> <button class="icon-btn" data-action="secret.toggle" aria-label="Show or hide policy number">${ic('eye', 16)}</button>` : ''}</dd></div>` : ''}
        ${row('Notes', h.notes)}</dl>` : html`<p class="muted">Add blood group, allergies, conditions and medicines so they're at hand in an emergency.</p>`}</div>`;
  }

  function memberHtml(p) {
    let list = records(p.id);
    const types = [...new Set(list.map((r) => r.type))];
    const shown = rowFilter.type ? list.filter((r) => r.type === rowFilter.type) : list;
    return html`<div class="grid-health">
      ${basics(p)}
      <div>
        <div class="tab-toolbar no-print"><p class="muted">${list.length} medical record${list.length === 1 ? '' : 's'}</p>
          <div class="inline-actions">${types.length > 1 ? html`<select data-action-change="rec.filter" id="rec-filter" aria-label="Filter records"><option value="">All types</option>${types.map((t) => html`<option ${t === rowFilter.type ? M.raw('selected') : ''}>${t}</option>`)}</select>` : ''}
          <button class="btn btn-primary btn-sm" data-action="rec.add" data-member="${p.id}">${ic('plus', 16)} Add record</button></div></div>
        ${shown.length ? html`<div class="timeline">${shown.map((r) => recordCard(r, false))}</div>` : M.ui.empty({ emoji: '🩺', title: 'No medical history yet', text: 'Upload lab reports, prescriptions, vaccination cards and discharge summaries.', action: 'rec.add', label: 'Add first record', attrs: `data-member="${M.esc(p.id)}"` })}
      </div></div>`;
  }

  /* ---------- family overview ---------- */
  const HealthView = {
    title: 'Health centre',
    render() {
      const members = M.store.members();
      const upcoming = M.store.db.records.filter((r) => r.nextVisit && M.daysFromToday(r.nextVisit) >= 0).sort(M.by((r) => r.nextVisit));
      return html`<section class="page">
        <div class="page-head"><div><h1>Health centre</h1><p class="muted">Medical history for every family member in one place.</p></div>
          <div class="inline-actions"><button class="btn btn-ghost" data-action="health.emergency">${ic('print', 18)} Emergency cards</button><button class="btn btn-primary" data-action="rec.add">${ic('plus', 18)} Add record</button></div></div>
        ${upcoming.length ? html`<div class="card callout"><h3>${ic('calendar', 18)} Upcoming follow-ups &amp; vaccinations</h3><ul class="plain-list">${upcoming.slice(0, 6).map((r) => { const o = M.store.person(r.memberId); return html`<li><strong>${o ? o.name : ''}</strong> - ${r.title} <span class="muted">· ${M.fmtDate(r.nextVisit)} (${M.daysLabel(M.daysFromToday(r.nextVisit))})</span></li>`; })}</ul></div>` : ''}
        ${members.length ? html`<div class="health-grid">${members.map((p) => {
          const h = hl(p), recs = records(p.id), last = recs[0];
          return html`<a class="health-card" href="#/member/${p.id}/health" style="--c:${M.safeColor(p.color)}">
            <div class="hc-top">${M.ui.avatar(p, 48)}<div><h3>${p.name}</h3><small>${p.relation || ''}${p.dob ? ' · ' + M.ageText(p.dob, p.dod) : ''}</small></div>${h.bloodGroup ? html`<span class="blood-drop sm">🩸 ${h.bloodGroup}</span>` : ''}</div>
            <dl class="mini-kv"><div><dt>Allergies</dt><dd>${h.allergies || '—'}</dd></div><div><dt>Conditions</dt><dd>${h.conditions || '—'}</dd></div><div><dt>Medication</dt><dd>${h.medications || '—'}</dd></div><div><dt>Last record</dt><dd>${last ? `${last.title} · ${M.fmtDate(last.date)}` : '—'}</dd></div></dl>
            <span class="hc-foot">${recs.length} record${recs.length === 1 ? '' : 's'} ${ic('chevron', 14)}</span></a>`;
        })}</div>` : M.ui.empty({ emoji: '🩺', title: 'Add family members first', text: 'Health records belong to a family member.', action: 'person.add', label: 'Add member' })}
      </section>`;
    }
  };

  /* ---------- forms ---------- */
  function healthForm(id) {
    const p = M.store.person(id);
    M.ui.form({
      title: `Health summary - ${p.name}`, values: hl(p),
      fields: [
        { name: 'bloodGroup', label: 'Blood group', type: 'select', half: true, options: M.C.bloodGroups },
        { name: 'doctor', label: 'Family doctor', half: true, maxlength: 100 },
        { name: 'doctorPhone', label: 'Doctor phone', type: 'tel', half: true, maxlength: 30 },
        { name: 'allergies', label: 'Allergies', type: 'textarea', rows: 2, max: 400 },
        { name: 'conditions', label: 'Medical conditions', type: 'textarea', rows: 2, max: 400 },
        { name: 'medications', label: 'Current medication', type: 'textarea', rows: 2, max: 400 },
        { name: 'insurance', label: 'Health insurance provider / plan', half: true, maxlength: 100 },
        { name: 'insurancePolicy', label: 'Policy number', half: true, maxlength: 60, hint: 'Hidden by default on screen.' },
        { name: 'notes', label: 'Other notes', type: 'textarea', rows: 2, max: 600 }
      ],
      onSubmit(val) { p.health = { ...hl(p), ...val }; M.store.commit(); M.ui.toast('Health summary saved.', { type: 'ok' }); }
    });
  }

  function recordForm(opts) {
    const existing = opts.id ? M.store.get('records', opts.id) : null;
    const members = M.store.members();
    if (!members.length) { M.ui.toast('Add a family member first.', { type: 'info' }); return; }
    const v = existing ? { ...existing } : { memberId: opts.member || members[0].id, type: 'Doctor visit', date: M.todayISO() };
    M.ui.form({
      title: existing ? 'Edit medical record' : 'Add medical record', size: 'lg', values: v,
      submitLabel: existing ? 'Save changes' : 'Save record',
      fields: [
        { name: 'memberId', label: 'Family member', type: 'select', half: true, required: true, options: members.map((p) => ({ value: p.id, label: p.name })) },
        { name: 'type', label: 'Type', type: 'select', half: true, options: M.C.recordTypes },
        { name: 'title', label: 'Title', required: true, maxlength: 120, placeholder: 'e.g. Fever & cold, Blood test, MMR vaccine', autofocus: true },
        { name: 'date', label: 'Date', type: 'date', half: true, required: true },
        { name: 'nextVisit', label: 'Follow-up / next due date', type: 'date', half: true },
        { name: 'doctor', label: 'Doctor', half: true, maxlength: 100 },
        { name: 'facility', label: 'Hospital / clinic / lab', half: true, maxlength: 120 },
        { name: 'notes', label: 'Notes / diagnosis / prescription summary', type: 'textarea', rows: 3, max: 2000 },
        { name: 'files', label: 'Reports & documents', type: 'attachments', multiple: true, ownerId: v.memberId, existing: existing ? existing.files : [] }
      ],
      async onSubmit(val, api) {
        const sel = val.files;
        const added = await M.files.commit(sel, { ownerId: val.memberId }, (msg) => api.busy(true, msg));
        const removed = existing ? existing.files.filter((a) => sel.removeIds.includes(a.id)) : [];
        const keep = existing ? existing.files.filter((a) => !sel.removeIds.includes(a.id)) : [];
        const data = { memberId: val.memberId, type: val.type, title: M.clip(val.title, 120), date: val.date, nextVisit: val.nextVisit, doctor: val.doctor, facility: val.facility, notes: val.notes, files: [...keep, ...added] };
        if (existing) M.store.update('records', existing.id, data); else M.store.add('records', data);
        await M.files.removeMany(removed);
        M.ui.toast('Record saved.', { type: 'ok' });
      }
    });
  }

  function emergencyCards() {
    const members = M.store.members().filter((p) => !p.dod);
    const card = (p) => { const h = hl(p); return html`<div class="em-card" style="--c:${M.safeColor(p.color)}">
      <div class="em-top">${M.ui.avatar(p, 44)}<div><strong>${p.name}</strong><small>${p.relation || ''}${p.dob ? ' · DOB ' + M.fmtDate(p.dob) : ''}</small></div><span class="em-blood">${h.bloodGroup || '—'}</span></div>
      <dl><div><dt>Allergies</dt><dd>${h.allergies || 'None recorded'}</dd></div><div><dt>Conditions</dt><dd>${h.conditions || 'None recorded'}</dd></div><div><dt>Medication</dt><dd>${h.medications || 'None recorded'}</dd></div><div><dt>Doctor</dt><dd>${[h.doctor, h.doctorPhone].filter(Boolean).join(' · ') || '—'}</dd></div><div><dt>Emergency contact</dt><dd>${[p.emergencyName, p.emergencyPhone].filter(Boolean).join(' · ') || '—'}</dd></div></dl></div>`; };
    const m = M.ui.modal({
      title: 'Emergency cards', size: 'xl', className: 'print-area',
      body: html`<p class="muted no-print">Print or save as PDF and keep a copy in your wallet, car and fridge door. Contains sensitive health information - keep it private.</p><div class="em-grid">${members.length ? members.map(card) : html`<p class="muted">No members yet.</p>`}</div>`,
      footer: html`<button class="btn btn-ghost" data-action="modal.close">Close</button><button class="btn btn-primary" data-action="app.print.modal">${ic('print', 16)} Print</button>`
    });
    return m;
  }

  Object.assign(M.actions, {
    'health.edit': (el) => healthForm(el.dataset.id),
    'health.emergency': () => emergencyCards(),
    'rec.add': (el) => recordForm({ member: el.dataset.member }),
    'rec.edit': (el) => recordForm({ id: el.dataset.id }),
    'rec.del': async (el) => {
      const r = M.store.get('records', el.dataset.id);
      if (!r) return;
      if (!await M.ui.confirm({ title: `Delete "${r.title}"?`, message: r.files.length ? 'Attached files will be removed too (Google Drive copies go to the Drive trash).' : 'This cannot be undone.', confirmLabel: 'Delete', danger: true })) return;
      M.store.remove('records', r.id);
      await M.files.removeMany(r.files);
    }
  });
  document.addEventListener('change', (ev) => {
    if (ev.target.id === 'rec-filter') { rowFilter.type = ev.target.value; M.app.refresh(); }
  });

  M.health = { memberHtml, recordCard };
  M.views = M.views || {};
  M.views.health = HealthView;
})();
