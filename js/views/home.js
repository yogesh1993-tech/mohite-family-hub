/* Home dashboard. */
(function () {
  'use strict';
  const M = window.MFV;
  const { html } = M;
  const ic = (n, s) => M.ui.icon(n, s);

  function greeting() {
    const h = new Date().getHours();
    return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
  }

  function checklist() {
    if (M.settings.get('hideChecklist')) return '';
    const d = M.store.db;
    const steps = [
      { done: d.people.filter((p) => p.core).length >= 1, text: `Add your family members (${d.people.filter((p) => p.core).length} added)`, action: 'person.add', label: 'Add member' },
      { done: M.security.hasPin(), text: 'Protect the app with a family PIN', action: 'sec.setpin', label: 'Set PIN' },
      { done: M.store.db.people.some((p) => p.gmail) || (M.drive.configured() && M.drive.linked()), text: 'Add each person\'s Gmail so documents open in their own Google Drive', action: 'home.gmail', label: 'Add Gmail' },
      { done: d.documents.length > 0, text: 'Add your first document', action: 'doc.add', label: 'Add document' }
    ];
    if (steps.every((s) => s.done)) return '';
    const n = steps.filter((s) => s.done).length;
    return html`<div class="card checklist"><div class="card-head"><h3>Get started <small class="muted">${n} of ${steps.length} done</small></h3><button class="link-btn no-print" data-action="home.hidechecklist">Hide</button></div>
      <ul>${steps.map((s) => html`<li class="${s.done ? 'is-done' : ''}"><span class="cl-box">${s.done ? ic('check', 14) : ''}</span><span>${s.text}</span>${s.done ? '' : html`<button class="btn btn-ghost btn-sm" data-action="${s.action}">${s.label}</button>`}</li>`)}</ul></div>`;
  }

  function alerts() {
    const out = [];
    const soon = M.store.db.documents.filter((d) => d.expiry && M.daysFromToday(d.expiry) <= 60).sort(M.by((d) => d.expiry));
    if (soon.length) {
      out.push(html`<div class="alert alert-warn">${ic('alert', 20)}<div><strong>${soon.length} document${soon.length === 1 ? ' needs' : 's need'} attention</strong><ul>${soon.slice(0, 4).map((d) => { const o = M.store.person(d.memberId); const n = M.daysFromToday(d.expiry); return html`<li>${d.title}${o ? ` (${o.name})` : ''} - ${n < 0 ? 'expired ' + M.fmtDate(d.expiry) : 'expires ' + M.daysLabel(n)}</li>`; })}</ul></div><a class="btn btn-ghost btn-sm" href="#/vault">Open vault</a></div>`);
    }
    if (M.drive.linked() && !M.drive.isConnected()) {
      out.push(html`<div class="alert alert-info">${ic('cloud', 20)}<div><strong>Google Drive is paused</strong><p>Your Drive session ended (they last about an hour). Reconnect to sync and open Drive files.</p></div><button class="btn btn-primary btn-sm" data-action="drive.chip">Reconnect</button></div>`);
    }
    if (M.sample.hasSample()) {
      out.push(html`<div class="alert alert-info">${ic('info', 20)}<div><strong>You are looking at sample data</strong><p>Fictional people and numbers so you can explore. Remove it any time - your own entries stay.</p></div><button class="btn btn-ghost btn-sm" data-action="sample.clear">Remove sample data</button></div>`);
    }
    return out;
  }

  const HomeView = {
    title: 'Home',
    render() {
      const d = M.store.db;
      const members = M.store.members();
      if (!d.people.length && !d.finance.txns.length && !d.documents.length) {
        return html`<section class="page"><div class="hero hero-welcome"><div class="hero-text"><p class="eyebrow">Namaskar 🙏</p><h1>Welcome to the ${d.family.name} Hub</h1><p>One private place for every family member's details, documents, health history, memories, money and your family's legacy.</p>
          <div class="hero-actions"><button class="btn btn-accent btn-lg" data-action="person.add">${ic('plus', 18)} Add the first family member</button><button class="btn btn-light btn-lg" data-action="sample.load">Explore with sample data</button></div></div></div>
          ${checklist()}</section>`;
      }
      const ev = M.events.gather().filter((e) => e.days >= 0).slice(0, 6);
      const key = M.finance.curMonth();
      const t = M.finance.totals(M.finance.inMonth(key));
      const budget = d.finance.budget;
      const memories = d.milestones.length + d.photos.length;
      const recent = [
        ...d.documents.map((x) => ({ at: x.createdAt || '', icon: M.docs.catOf(x.category).icon, title: x.title, sub: 'Document', href: `#/member/${x.memberId}/documents`, who: x.memberId })),
        ...d.records.map((x) => ({ at: x.createdAt || '', icon: '🩺', title: x.title, sub: 'Health record', href: `#/member/${x.memberId}/health`, who: x.memberId })),
        ...d.milestones.map((x) => ({ at: x.createdAt || '', icon: '🌟', title: x.title, sub: 'Milestone', href: `#/member/${x.memberId}/milestones`, who: x.memberId })),
        ...d.photos.map((x) => ({ at: x.createdAt || '', icon: '📸', title: x.caption || x.file.name, sub: 'Photo', href: `#/member/${x.memberId}/photos`, who: x.memberId }))
      ].sort(M.by((x) => x.at, -1)).slice(0, 6);
      return html`<section class="page home">
        <div class="hero"><div class="hero-text"><p class="eyebrow">${greeting()} 🙏</p><h1>${d.family.name}</h1><p>${d.family.tagline || 'Everything about our family, safe in one place.'}</p>
          <div class="hero-actions no-print"><button class="btn btn-accent" data-action="doc.add">${ic('upload', 18)} Add document</button><button class="btn btn-light" data-action="txn.add" data-type="expense">${ic('plus', 18)} Add expense</button><button class="btn btn-light" data-action="home.memory">${ic('camera', 18)} Add a memory</button></div></div>
          <div class="hero-members" aria-label="Family members">${members.slice(0, 7).map((p) => html`<a href="#/member/${p.id}" data-tip="${p.name}">${M.ui.avatar(p, 54, 'ring')}</a>`)}</div></div>
        ${alerts()}
        ${checklist()}
        <div class="stat-tiles">
          <a class="stat-tile link" href="#/family"><span class="st-label">Family members</span><strong class="st-value">${members.length}</strong><span class="delta">${d.people.length - members.length ? `+${d.people.length - members.length} relatives in tree` : 'portfolios'}</span></a>
          <a class="stat-tile link" href="#/vault"><span class="st-label">Documents</span><strong class="st-value">${d.documents.length}</strong><span class="delta">${d.documents.reduce((s, x) => s + x.files.length, 0)} files</span></a>
          <a class="stat-tile link" href="#/health"><span class="st-label">Health records</span><strong class="st-value">${d.records.length}</strong><span class="delta">across the family</span></a>
          <a class="stat-tile link" href="#/finance"><span class="st-label">Saved this month</span><strong class="st-value">${M.fmtMoney(t.saving)}</strong><span class="delta">${memories} memories saved</span></a>
        </div>
        <div class="home-grid">
          <div class="card"><div class="card-head"><h3>Coming up</h3><a class="link-btn" href="#/events">See all</a></div>${ev.length ? html`<ul class="event-list compact">${ev.map(M.events.row)}</ul>` : html`<p class="muted">Add birth dates, marriage dates and expiry dates to see reminders here.</p>`}</div>
          <div class="card"><div class="card-head"><h3>This month's money</h3><a class="link-btn" href="#/finance">Open</a></div>
            <dl class="money-lines"><div><dt>Income</dt><dd>${M.fmtMoney(t.income)}</dd></div><div><dt>Spent</dt><dd>${M.fmtMoney(t.expense)}</dd></div><div><dt>Saved</dt><dd>${M.fmtMoney(t.saving)}</dd></div></dl>
            ${budget > 0 ? html`${M.charts.meter(Math.round((t.expense / budget) * 100), 'spend')}<p class="muted small">Budget: ${M.fmtMoney(t.expense)} of ${M.fmtMoney(budget)}</p>` : html`<p class="muted small">Set a monthly budget on the Money page.</p>`}</div>
          <div class="card"><div class="card-head"><h3>Recently added</h3></div>${recent.length ? html`<ul class="recent-list">${recent.map((r) => { const o = M.store.person(r.who); return html`<li><a href="${r.href}"><span class="ev-ic">${r.icon}</span><div class="ev-main"><strong>${r.title}</strong><small>${r.sub}${o ? ' · ' + o.name : ''}</small></div></a></li>`; })}</ul>` : html`<p class="muted">New documents, records and memories show up here.</p>`}</div>
          <a class="card motto-card" href="#/legacy"><span class="mc-orn" aria-hidden="true">❖</span><p class="mc-quote">${d.legacy.motto || 'Add your family motto'}</p><span class="muted small">Our legacy ${ic('chevron', 14)}</span></a>
        </div>
      </section>`;
    }
  };

  Object.assign(M.actions, {
    'home.gmail': () => {
      const first = M.store.members()[0];
      if (!first) { M.ui.toast('Add a family member first, then add their Gmail on their profile.', { type: 'info' }); return; }
      M.personForm({ id: first.id });
    },
    'home.hidechecklist': () => { M.settings.set('hideChecklist', true); M.app.refresh(); },
    'home.memory': () => {
      const kids = M.store.members().filter((p) => p.isChild);
      if (!kids.length) { M.ui.toast('Mark a family member as a child profile to enable milestones and photos.', { type: 'info' }); location.hash = '#/family'; return; }
      location.hash = `#/member/${kids[0].id}/photos`;
    },
    'sample.load': () => { M.sample.load(); M.ui.toast('Sample family loaded - have a look around!', { type: 'ok' }); },
    'sample.clear': async () => {
      if (!await M.ui.confirm({ title: 'Remove the sample data?', message: 'Only the fictional sample entries are removed. Anything you added yourself stays.', confirmLabel: 'Remove sample data', danger: true })) return;
      M.sample.clear();
    }
  });

  M.views = M.views || {};
  M.views.home = HomeView;
})();
