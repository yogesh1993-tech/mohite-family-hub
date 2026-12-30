/* Important dates: birthdays, anniversaries, remembrance days, document expiries, follow-ups and custom events. */
(function () {
  'use strict';
  const M = window.MFV;
  const { html } = M;
  const ic = (n, s) => M.ui.icon(n, s);
  const st = { kind: 'all' };
  const KINDS = { all: 'All', birthday: '🎂 Birthdays', anniversary: '💍 Anniversaries', memorial: '🕯️ Remembrance', expiry: '📄 Documents', health: '🩺 Health', custom: '📌 My events' };

  function ordinal(n) {
    const v = n % 100;
    if (v >= 11 && v <= 13) return n + 'th';
    return n + ({ 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] || 'th');
  }

  function gather() {
    const d = M.store.db, out = [];
    const link = (p) => (p.core ? `#/member/${p.id}` : '#/tree');
    d.people.forEach((p) => {
      if (p.dob && !p.dod) {
        const n = M.nextAnnual(p.dob);
        if (n) out.push({ kind: 'birthday', icon: '🎂', title: `${p.name}'s birthday`, sub: n.years > 0 ? `Turns ${n.years}` : '', date: M.isoOf(n.date), days: n.days, href: link(p) });
      }
      if (p.dod) {
        const n = M.nextAnnual(p.dod);
        if (n) out.push({ kind: 'memorial', icon: '🕯️', title: `Remembering ${p.name}`, sub: n.years > 0 ? `${n.years} years since they passed` : '', date: M.isoOf(n.date), days: n.days, href: link(p) });
      }
    });
    const seen = new Set();
    d.people.forEach((p) => {
      const sp = p.spouseId && M.store.person(p.spouseId);
      if (!p.marriageDate || !sp || p.dod || sp.dod) return;
      const key = [p.id, sp.id].sort().join('|');
      if (seen.has(key)) return;
      seen.add(key);
      const n = M.nextAnnual(p.marriageDate);
      if (n) out.push({ kind: 'anniversary', icon: '💍', title: `${p.name} & ${sp.name}`, sub: n.years > 0 ? `${ordinal(n.years)} anniversary` : 'Anniversary', date: M.isoOf(n.date), days: n.days, href: link(p) });
    });
    d.documents.forEach((x) => {
      const n = M.daysFromToday(x.expiry);
      if (n == null || n < -60 || n > 400) return;
      const o = M.store.person(x.memberId);
      out.push({ kind: 'expiry', icon: M.docs.catOf(x.category).icon, title: `${x.title} ${n < 0 ? 'expired' : 'expires'}`, sub: o ? o.name : '', date: x.expiry, days: n, href: o ? `#/member/${o.id}/documents` : '#/vault', urgent: n <= 30 });
    });
    d.records.forEach((r) => {
      const n = M.daysFromToday(r.nextVisit);
      if (n == null || n < -30 || n > 400) return;
      const o = M.store.person(r.memberId);
      out.push({ kind: 'health', icon: '🩺', title: `Follow-up: ${r.title}`, sub: o ? o.name : '', date: r.nextVisit, days: n, href: o ? `#/member/${o.id}/health` : '#/health' });
    });
    d.events.forEach((e) => {
      const o = e.memberId && M.store.person(e.memberId);
      let n, date;
      if (e.repeat === 'yearly') { const a = M.nextAnnual(e.date); if (!a) return; n = a.days; date = M.isoOf(a.date); }
      else { n = M.daysFromToday(e.date); date = e.date; if (n == null || n < -14) return; }
      out.push({ kind: 'custom', icon: '📌', title: e.title, sub: [o ? o.name : '', e.repeat === 'yearly' ? 'Every year' : '', e.notes].filter(Boolean).join(' · '), date, days: n, id: e.id });
    });
    return out.sort(M.by((x) => x.days));
  }

  function row(e) {
    const tone = e.days < 0 ? 'late' : e.days <= 7 ? 'soon' : '';
    const inner = html`<span class="ev-ic">${e.icon}</span><div class="ev-main"><strong>${e.title}</strong><small>${e.sub || ''}</small></div><div class="ev-when"><strong>${M.fmtDate(e.date, 'short')}</strong><small class="${tone ? 'tone-' + tone : ''}">${M.daysLabel(e.days)}</small></div>`;
    const actions = e.id ? html`<span class="row-actions no-print"><button class="icon-btn" data-action="ev.edit" data-id="${e.id}" aria-label="Edit event">${ic('edit', 16)}</button><button class="icon-btn" data-action="ev.del" data-id="${e.id}" aria-label="Delete event">${ic('trash', 16)}</button></span>` : '';
    return e.href ? html`<li class="event ${tone}"><a class="ev-link" href="${e.href}">${inner}</a>${actions}</li>` : html`<li class="event ${tone}"><div class="ev-link">${inner}</div>${actions}</li>`;
  }

  const EventsView = {
    title: 'Important dates',
    render() {
      const all = gather();
      const list = st.kind === 'all' ? all : all.filter((e) => e.kind === st.kind);
      const groups = [
        { t: 'Overdue / just passed', f: (e) => e.days < 0 },
        { t: 'Today', f: (e) => e.days === 0 },
        { t: 'This week', f: (e) => e.days > 0 && e.days <= 7 },
        { t: 'This month', f: (e) => e.days > 7 && e.days <= 31 },
        { t: 'Later this year', f: (e) => e.days > 31 && e.days <= 366 },
        { t: 'Further ahead', f: (e) => e.days > 366 }
      ].map((g) => ({ ...g, items: list.filter(g.f) })).filter((g) => g.items.length);
      return html`<section class="page">
        <div class="page-head"><div><h1>Important dates</h1><p class="muted">Birthdays, anniversaries, document renewals and reminders - collected automatically.</p></div><button class="btn btn-primary" data-action="ev.add">${ic('plus', 18)} Add reminder</button></div>
        <div class="chips filter-chips">${Object.entries(KINDS).map(([k, l]) => html`<button class="chip chip-btn ${st.kind === k ? 'is-on' : ''}" data-action="ev.kind" data-k="${k}">${l}</button>`)}</div>
        ${groups.length ? groups.map((g) => html`<h3 class="group-title">${g.t} <small>${g.items.length}</small></h3><ul class="event-list">${g.items.map(row)}</ul>`) : M.ui.empty({ emoji: '📅', title: 'No dates yet', text: 'Add birth dates, marriage dates and document expiry dates, or create your own reminders.', action: 'ev.add', label: 'Add a reminder' })}
      </section>`;
    }
  };

  function eventForm(id) {
    const e = id ? M.store.get('events', id) : null;
    M.ui.form({
      title: e ? 'Edit reminder' : 'Add reminder', size: 'sm', values: e || { date: M.todayISO(), repeat: 'none' },
      fields: [
        { name: 'title', label: 'What is it?', required: true, maxlength: 120, autofocus: true, placeholder: 'e.g. Car insurance renewal' },
        { name: 'date', label: 'Date', type: 'date', required: true, half: true },
        { name: 'repeat', label: 'Repeats', type: 'select', half: true, options: [{ value: 'none', label: 'Once' }, { value: 'yearly', label: 'Every year' }] },
        { name: 'memberId', label: 'Related to (optional)', type: 'select', options: [{ value: '', label: 'Whole family' }, ...M.store.members().map((p) => ({ value: p.id, label: p.name }))] },
        { name: 'notes', label: 'Notes', type: 'textarea', rows: 2, max: 400 }
      ],
      onSubmit(v) { if (e) M.store.update('events', e.id, v); else M.store.add('events', v); }
    });
  }

  Object.assign(M.actions, {
    'ev.add': () => eventForm(),
    'ev.edit': (el) => eventForm(el.dataset.id),
    'ev.del': async (el) => { if (await M.ui.confirm({ title: 'Delete this reminder?', message: 'This cannot be undone.', confirmLabel: 'Delete', danger: true })) M.store.remove('events', el.dataset.id); },
    'ev.kind': (el) => { st.kind = el.dataset.k; M.app.refresh(); }
  });

  M.events = { gather, row };
  M.views = M.views || {};
  M.views.events = EventsView;
})();
