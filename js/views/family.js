/* Family members list, individual portfolio pages, and the add/edit person form. */
(function () {
  'use strict';
  const M = window.MFV;
  const { html, raw, esc, icon } = Object.assign({}, M, { icon: (n, s) => M.ui.icon(n, s) });
  const ic = (n, s) => M.ui.icon(n, s);

  const TABS_BASE = [
    { id: 'profile', label: 'Profile', icon: 'users' },
    { id: 'portfolio', label: 'Portfolio', icon: 'star' },
    { id: 'documents', label: 'Documents', icon: 'folder' },
    { id: 'health', label: 'Health', icon: 'pulse' }
  ];
  const TABS_KID = [
    { id: 'milestones', label: 'Milestones', icon: 'flag' },
    { id: 'photos', label: 'Photo album', icon: 'camera' },
    { id: 'growth', label: 'Growth', icon: 'sync' }
  ];
  const tabsFor = (p) => (p.isChild ? [...TABS_BASE, ...TABS_KID] : TABS_BASE);

  function personName(id) { const p = M.store.person(id); return p ? p.name : ''; }
  function personLink(id) {
    const p = M.store.person(id);
    if (!p) return html`<span class="muted">—</span>`;
    return p.core ? html`<a href="#/member/${p.id}">${p.name}</a>` : html`<a href="#/tree" data-action="tree.focus" data-id="${p.id}">${p.name}</a>`;
  }
  function kv(label, value) {
    if (value === '' || value == null || (value instanceof M.SafeHtml && !value.s)) return '';
    return html`<div class="kv"><dt>${label}</dt><dd>${value}</dd></div>`;
  }

  /* ---------- list of members ---------- */
  function memberCard(p) {
    const docs = M.store.db.documents.filter((d) => d.memberId === p.id).length;
    const recs = M.store.db.records.filter((d) => d.memberId === p.id).length;
    const next = M.nextAnnual(p.dob);
    const gone = !!p.dod;
    return html`<a class="member-card" href="#/member/${p.id}" style="--c:${M.safeColor(p.color)}">
      <span class="mc-band"></span>
      ${M.ui.avatar(p, 76, 'ring')}
      <h3>${p.name}</h3>
      <p class="mc-rel">${p.relation || 'Family member'}${p.dob && !gone ? html` · ${M.ageText(p.dob)}` : ''}${gone ? ' · in loving memory' : ''}</p>
      <div class="mc-stats"><span>${ic('folder', 14)} ${docs}</span><span>${ic('pulse', 14)} ${recs}</span>${p.isChild ? html`<span>${ic('camera', 14)} ${M.store.db.photos.filter((x) => x.memberId === p.id).length}</span>` : ''}</div>
      ${next && !gone ? html`<span class="chip chip-soft">🎂 ${next.days === 0 ? 'Birthday today!' : 'Birthday ' + M.daysLabel(next.days)}</span>` : ''}
    </a>`;
  }

  const FamilyView = {
    title: 'Family members',
    render() {
      const members = M.store.members();
      return html`<section class="page">
        <div class="page-head"><div><h1>Family members</h1><p class="muted">Each person has their own portfolio - details, documents, health history and more.</p></div>
        <button class="btn btn-primary" data-action="person.add">${ic('plus', 18)} Add family member</button></div>
        ${members.length ? html`<div class="member-grid">${members.map(memberCard)}</div>` : M.ui.empty({ emoji: '👨‍👩‍👧‍👦', title: 'Add your family members', text: 'Create a portfolio for each of the 5 members - name, photo, documents, medical history and more.', action: 'person.add', label: 'Add the first member' })}
        <p class="muted small mt">Looking for grandparents, uncles, cousins? Add them as relatives in the <a href="#/tree">Family Tree</a>.</p>
      </section>`;
    }
  };

  /* ---------- one member's portfolio ---------- */
  function profileTab(p) {
    const spouse = p.spouseId ? M.store.person(p.spouseId) : null;
    const kids = M.store.db.people.filter((c) => c.fatherId === p.id || c.motherId === p.id);
    const ageStr = p.dob ? (p.dod ? `${M.ageText(p.dob, p.dod)} (passed away ${M.fmtDate(p.dod)})` : M.ageText(p.dob)) : '';
    return html`<div class="grid-2">
      <div class="card"><div class="card-head"><h3>Personal details</h3><button class="btn btn-ghost btn-sm" data-action="person.edit" data-id="${p.id}">${ic('edit', 16)} Edit</button></div>
        <dl class="kv-list">
          ${kv('Full name', p.name)}${kv('Relation', p.relation)}${kv('Gender', { M: 'Male', F: 'Female', O: 'Other' }[p.gender] || '')}
          ${kv('Date of birth', p.dob ? html`${M.fmtDate(p.dob, 'long')} <span class="muted">· ${ageStr}</span>` : '')}
          ${kv('Birthplace', p.birthplace)}${kv('Phone', p.phone ? html`<a href="tel:${p.phone.replace(/[^+\d]/g, '')}">${p.phone}</a>` : '')}
          ${kv('Email', p.email ? html`<a href="mailto:${p.email}">${p.email}</a>` : '')}
          ${kv('Google Drive', p.gmail || p.driveFolder ? html`${p.gmail || 'Drive folder'} <button class="btn btn-ghost btn-sm no-print" data-action="drive.open" data-id="${p.id}">${ic('external', 14)} Open Drive</button>` : '')}${kv('Address', p.address)}
          ${kv('Spouse', spouse ? personLink(spouse.id) : '')}${kv('Marriage date', p.marriageDate ? M.fmtDate(p.marriageDate, 'long') : '')}
          ${kv('Father', p.fatherId ? personLink(p.fatherId) : '')}${kv('Mother', p.motherId ? personLink(p.motherId) : '')}
          ${kv('Children', kids.length ? html`${kids.map((c, i) => html`${i ? ', ' : ''}${personLink(c.id)}`)}` : '')}
        </dl></div>
      <div class="stack">
        <div class="card"><h3>About</h3>${p.bio ? html`<p class="prewrap">${p.bio}</p>` : html`<p class="muted">No bio yet. <button class="link-btn" data-action="person.edit" data-id="${p.id}">Add one</button></p>`}</div>
        <div class="card"><h3>Emergency contact</h3>${p.emergencyName || p.emergencyPhone ? html`<p><strong>${p.emergencyName || 'Contact'}</strong><br>${p.emergencyPhone ? html`<a href="tel:${p.emergencyPhone.replace(/[^+\d]/g, '')}">${p.emergencyPhone}</a>` : ''}</p>` : html`<p class="muted">Not set. <button class="link-btn" data-action="person.edit" data-id="${p.id}">Add contact</button></p>`}</div>
      </div></div>`;
  }

  function chips(list) { return list && list.length ? html`<div class="chips">${list.map((x) => html`<span class="chip">${x}</span>`)}</div>` : html`<p class="muted">—</p>`; }

  function portfolioTab(p) {
    const ach = (p.achievements || []).slice().sort(M.by((a) => a.year || '', -1));
    return html`<div class="grid-2">
      <div class="card"><div class="card-head"><h3>Education &amp; work</h3><button class="btn btn-ghost btn-sm" data-action="person.portfolio" data-id="${p.id}">${ic('edit', 16)} Edit</button></div>
        <dl class="kv-list">${kv('Education', p.education)}${kv('Occupation', p.occupation)}${kv('Workplace / School', p.workplace)}</dl>
        ${!p.education && !p.occupation && !p.workplace ? html`<p class="muted">Nothing added yet.</p>` : ''}
        <h4 class="sub">Skills</h4>${chips(p.skills)}<h4 class="sub">Hobbies &amp; interests</h4>${chips(p.hobbies)}<h4 class="sub">Languages</h4>${chips(p.languages)}</div>
      <div class="card"><div class="card-head"><h3>Achievements</h3><button class="btn btn-ghost btn-sm" data-action="ach.add" data-id="${p.id}">${ic('plus', 16)} Add</button></div>
        ${ach.length ? html`<ul class="ach-list">${ach.map((a) => html`<li><span class="ach-year">${a.year || '—'}</span><div><strong>${a.title}</strong>${a.desc ? html`<p>${a.desc}</p>` : ''}</div><span class="row-actions"><button class="icon-btn" data-action="ach.edit" data-id="${p.id}" data-aid="${a.id}" aria-label="Edit">${ic('edit', 16)}</button><button class="icon-btn" data-action="ach.del" data-id="${p.id}" data-aid="${a.id}" aria-label="Delete">${ic('trash', 16)}</button></span></li>`)}</ul>` : html`<p class="muted">Awards, certificates, sports, performances - add the proud moments here.</p>`}</div></div>`;
  }

  const MemberView = {
    title: 'Portfolio',
    render(params) {
      const p = M.store.person(params[0]);
      if (!p) return html`<section class="page">${M.ui.empty({ emoji: '🤷', title: 'Member not found', text: 'This profile may have been removed.', action: 'nav.family', label: 'Back to family' })}</section>`;
      const tabs = tabsFor(p);
      let tab = params[1] && tabs.some((t) => t.id === params[1]) ? params[1] : 'profile';
      let body;
      if (tab === 'profile') body = profileTab(p);
      else if (tab === 'portfolio') body = portfolioTab(p);
      else if (tab === 'documents') body = M.docs.memberHtml(p);
      else if (tab === 'health') body = M.health.memberHtml(p);
      else if (tab === 'milestones') body = M.kids.milestonesHtml(p);
      else if (tab === 'photos') body = M.kids.photosHtml(p);
      else body = M.kids.growthHtml(p);
      const next = M.nextAnnual(p.dob);
      return html`<section class="page member-page" style="--c:${M.safeColor(p.color)}">
        <a class="back-link" href="#/family">${ic('left', 16)} All members</a>
        <div class="portfolio-hero">
          ${M.ui.avatar(p, 112, 'ring big')}
          <div class="ph-text"><h1>${p.name}</h1><p>${p.relation || ''}${p.dob ? html` · ${p.dod ? M.ageText(p.dob, p.dod) + ' (late)' : M.ageText(p.dob)}` : ''}${p.occupation ? html` · ${p.occupation}` : ''}</p>
            <div class="chips">${p.isChild ? html`<span class="chip chip-light">🌱 Child profile</span>` : ''}${p.health && p.health.bloodGroup ? html`<span class="chip chip-light">🩸 ${p.health.bloodGroup}</span>` : ''}${next && !p.dod ? html`<span class="chip chip-light">🎂 ${next.days === 0 ? 'Birthday today!' : 'Birthday ' + M.daysLabel(next.days)}</span>` : ''}</div></div>
          <div class="ph-actions no-print"><button class="btn btn-light btn-sm" data-action="person.edit" data-id="${p.id}">${ic('edit', 16)} Edit</button><button class="btn btn-light btn-sm" data-action="app.print">${ic('print', 16)} Print</button><button class="btn btn-light btn-sm danger-hover" data-action="person.delete" data-id="${p.id}">${ic('trash', 16)}</button></div>
        </div>
        <div class="tabs no-print" role="tablist">${tabs.map((t) => html`<a role="tab" class="tab ${t.id === tab ? 'is-active' : ''}" aria-selected="${t.id === tab}" href="#/member/${p.id}/${t.id}">${ic(t.icon, 16)}<span>${t.label}</span></a>`)}</div>
        <div class="tab-body">${body}</div>
      </section>`;
    }
  };

  /* ---------- person form ---------- */
  function parentOptions(excludeId) {
    return [{ value: '', label: '— none / not in the app —' }, ...M.store.db.people.filter((x) => x.id !== excludeId).map((x) => ({ value: x.id, label: x.name + (x.relation ? ` (${x.relation})` : '') }))];
  }

  /** Keep spouse links two-way and consistent. */
  function linkSpouse(person, newSpouseId, marriageDate) {
    const old = person.spouseId && M.store.person(person.spouseId);
    if (old && old.id !== newSpouseId && old.spouseId === person.id) { old.spouseId = ''; old.marriageDate = ''; }
    person.spouseId = newSpouseId || '';
    person.marriageDate = newSpouseId ? marriageDate : '';
    if (newSpouseId) {
      const sp = M.store.person(newSpouseId);
      if (sp) {
        const prev = sp.spouseId && sp.spouseId !== person.id && M.store.person(sp.spouseId);
        if (prev && prev.spouseId === sp.id) { prev.spouseId = ''; prev.marriageDate = ''; }
        sp.spouseId = person.id; sp.marriageDate = marriageDate;
      }
    }
  }

  /**
   * Open the person form.
   *  opts.id       - edit existing person
   *  opts.core     - default for "has portfolio" (new person)
   *  opts.prefill  - {fatherId, motherId, spouseId, gender, relation}
   *  opts.onSaved  - callback(person)
   */
  function personForm(opts = {}) {
    const existing = opts.id ? M.store.person(opts.id) : null;
    const v = existing ? { ...existing } : { core: opts.core !== false, gender: 'M', color: M.C.colors[M.store.db.people.length % M.C.colors.length], ...(opts.prefill || {}) };
    const fields = [
      { name: 'name', label: 'Full name', required: true, autofocus: true, maxlength: 80 },
      { name: 'relation', label: 'Relation (e.g. Father, Daughter)', list: M.C.relations, half: true, maxlength: 40 },
      { name: 'gender', label: 'Gender', type: 'select', half: true, options: [{ value: 'M', label: 'Male' }, { value: 'F', label: 'Female' }, { value: 'O', label: 'Other' }] },
      { name: 'dob', label: 'Date of birth', type: 'date', half: true },
      { name: 'dod', label: 'Date of passing (if applicable)', type: 'date', half: true },
      { name: 'birthplace', label: 'Birthplace / native place', half: true, maxlength: 80 },
      { name: 'phone', label: 'Phone', type: 'tel', half: true, maxlength: 30 },
      { name: 'email', label: 'Email', type: 'email', half: true, maxlength: 120 },
      { name: 'gmail', label: 'Personal Gmail (to open their Google Drive)', type: 'email', half: true, maxlength: 120, hint: 'Only used to open Drive as this person. Never enter a password.' },
      { name: 'driveFolder', label: 'Their Google Drive folder link (optional)', type: 'url', half: true, maxlength: 500, placeholder: 'https://drive.google.com/drive/folders/…', hint: 'Open the folder in Drive and copy the address from the browser.' },
      { name: 'address', label: 'Address', type: 'textarea', rows: 2, max: 300 },
      { section: 'Family links' },
      { name: 'fatherId', label: 'Father', type: 'select', half: true, options: parentOptions(opts.id) },
      { name: 'motherId', label: 'Mother', type: 'select', half: true, options: parentOptions(opts.id) },
      { name: 'spouseId', label: 'Spouse', type: 'select', half: true, options: parentOptions(opts.id) },
      { name: 'marriageDate', label: 'Marriage date', type: 'date', half: true },
      { section: 'Photo & options' },
      { name: 'avatar', label: 'Photo', type: 'image', default: v.avatar || '' },
      { name: 'color', label: 'Profile colour', type: 'select', half: true, options: M.C.colors.map((c, i) => ({ value: c, label: ['Indigo', 'Pink', 'Amber', 'Green', 'Sky', 'Violet', 'Red', 'Teal'][i] })) },
      { name: 'core', label: 'Create a full portfolio (documents, health, etc.)', type: 'checkbox', default: v.core !== false, hint: 'Turn off for extended relatives who only appear in the family tree.' },
      { name: 'isChild', label: 'Child profile - enables Milestones, Photo album and Growth tracker', type: 'checkbox' },
      { section: 'Emergency contact' },
      { name: 'emergencyName', label: 'Contact name', half: true, maxlength: 80 },
      { name: 'emergencyPhone', label: 'Contact phone', type: 'tel', half: true, maxlength: 30 },
      { name: 'bio', label: 'About', type: 'textarea', rows: 3, max: 1500 }
    ];
    M.ui.form({
      title: existing ? `Edit ${existing.name}` : 'Add a person', size: 'lg', fields, values: v,
      submitLabel: existing ? 'Save changes' : 'Add person',
      async onSubmit(val, api) {
        if (val.fatherId && val.fatherId === val.motherId) throw new Error('Father and mother must be different people.');
        const gmail = String(val.gmail || '').toLowerCase();
        if (gmail && !/^[^\s@]{1,64}@[^\s@]{1,100}$/.test(gmail)) throw new Error('Enter a valid Gmail address (like name@gmail.com).');
        let driveFolder = '';
        if (val.driveFolder) {
          const u = M.safeUrl(val.driveFolder);
          let ok = false;
          try { ok = !!u && /(^|\.)google\.com$/.test(new URL(u).hostname); } catch (e) { ok = false; }
          if (!ok) throw new Error('The Drive folder link must start with https://drive.google.com/');
          driveFolder = u;
        }
        const imgSel = val.avatar;
        let avatar = existing ? existing.avatar : null;
        if (imgSel.remove) avatar = null;
        if (imgSel.file) avatar = await M.files.squareImage(imgSel.file, 256);
        const data = {
          name: M.clip(val.name, 80), relation: val.relation, gender: val.gender, dob: val.dob, dod: val.dod, birthplace: val.birthplace,
          phone: val.phone, email: val.email, gmail, driveFolder, address: val.address, fatherId: val.fatherId, motherId: val.motherId,
          color: M.safeColor(val.color), core: val.core, isChild: val.isChild, emergencyName: val.emergencyName, emergencyPhone: val.emergencyPhone,
          bio: val.bio, avatar
        };
        let person;
        if (existing) { Object.assign(existing, data); person = existing; }
        else person = { id: M.uid(), skills: [], hobbies: [], languages: [], achievements: [], health: {}, createdAt: new Date().toISOString(), ...data };
        if (!existing) M.store.db.people.push(person);
        linkSpouse(person, val.spouseId === person.id ? '' : val.spouseId, val.marriageDate);
        M.store.commit();
        M.ui.toast(existing ? 'Saved.' : `${person.name} added.`, { type: 'ok' });
        if (opts.onSaved) opts.onSaved(person);
        else if (!existing && person.core) location.hash = '#/member/' + person.id;
      }
    });
  }

  function portfolioForm(id) {
    const p = M.store.person(id);
    if (!p) return;
    M.ui.form({
      title: `Portfolio - ${p.name}`, values: p,
      fields: [
        { name: 'education', label: 'Education', maxlength: 160 },
        { name: 'occupation', label: 'Occupation', half: true, maxlength: 100 },
        { name: 'workplace', label: 'Workplace / School', half: true, maxlength: 120 },
        { name: 'skills', label: 'Skills', type: 'tags', hint: 'Comma separated' },
        { name: 'hobbies', label: 'Hobbies & interests', type: 'tags' },
        { name: 'languages', label: 'Languages', type: 'tags' }
      ],
      onSubmit(val) { M.store.update('people', id, { education: val.education, occupation: val.occupation, workplace: val.workplace, skills: val.skills, hobbies: val.hobbies, languages: val.languages }); }
    });
  }

  function achForm(pid, aid) {
    const p = M.store.person(pid);
    const a = (p.achievements || []).find((x) => x.id === aid);
    M.ui.form({
      title: a ? 'Edit achievement' : 'Add achievement', size: 'sm', values: a || { year: String(new Date().getFullYear()) },
      fields: [{ name: 'title', label: 'Title', required: true, maxlength: 120, autofocus: true }, { name: 'year', label: 'Year', maxlength: 4, half: true }, { name: 'desc', label: 'Details (optional)', type: 'textarea', rows: 2, max: 500 }],
      onSubmit(val) {
        if (a) Object.assign(a, { title: val.title, year: val.year, desc: val.desc });
        else p.achievements.push({ id: M.uid(), title: val.title, year: val.year, desc: val.desc });
        M.store.commit();
      }
    });
  }

  Object.assign(M.actions, {
    'person.add': () => personForm({ core: true }),
    'person.edit': (el) => personForm({ id: el.dataset.id }),
    'person.portfolio': (el) => portfolioForm(el.dataset.id),
    'ach.add': (el) => achForm(el.dataset.id),
    'ach.edit': (el) => achForm(el.dataset.id, el.dataset.aid),
    'ach.del': async (el) => {
      const p = M.store.person(el.dataset.id);
      if (!await M.ui.confirm({ title: 'Delete achievement?', message: 'This cannot be undone.', confirmLabel: 'Delete', danger: true })) return;
      p.achievements = p.achievements.filter((a) => a.id !== el.dataset.aid);
      M.store.commit();
    },
    'nav.family': () => { location.hash = '#/family'; },
    'person.delete': async (el) => {
      const p = M.store.person(el.dataset.id);
      if (!p) return;
      const n = M.store.db.documents.filter((d) => d.memberId === p.id).length + M.store.db.records.filter((d) => d.memberId === p.id).length;
      const ok = await M.ui.confirm({
        title: `Delete ${p.name}?`,
        message: `This removes ${p.name}'s profile and ${n} document/health record${n === 1 ? '' : 's'}, plus milestones and photos. Files saved in Google Drive are moved to the Drive trash (recoverable for 30 days). This cannot be undone inside the app.`,
        confirmLabel: 'Delete everything', danger: true
      });
      if (!ok) return;
      const atts = M.store.removePerson(p.id);
      await M.files.removeMany(atts);
      location.hash = '#/family';
      M.ui.toast(`${p.name} removed.`);
    }
  });

  M.personForm = personForm;
  M.views = M.views || {};
  M.views.family = FamilyView;
  M.views.member = MemberView;
})();
