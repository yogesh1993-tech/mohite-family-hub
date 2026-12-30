/* Mohite family legacy: story, roots, timeline, traditions, values and heirlooms. */
(function () {
  'use strict';
  const M = window.MFV;
  const { html } = M;
  const ic = (n, s) => M.ui.icon(n, s);
  const L = () => M.store.db.legacy;
  const KEYS = ['timeline', 'traditions', 'values', 'heirlooms'];

  const FACTS = [
    { k: 'origin', label: 'Origin region', icon: '🧭', ph: 'e.g. Western Maharashtra' },
    { k: 'nativePlace', label: 'Native village / town (गाव)', icon: '🏡', ph: 'e.g. Village, Taluka, District' },
    { k: 'kuldaivat', label: 'Family deity (Kuldaivat)', icon: '🛕', ph: 'e.g. Khandoba, Bhavani…' },
    { k: 'gotra', label: 'Gotra / Kul', icon: '📜', ph: '' },
    { k: 'surnameNote', label: 'Surname & clan notes', icon: '🏰', ph: 'What you know about the Mohite name in your family' }
  ];
  const SECTIONS = {
    traditions: { title: 'Traditions & festivals', icon: '🪔', blurb: 'Rituals and celebrations that make us who we are.', ph: 'e.g. Ganesh Chaturthi at home', emojis: ['🪔', '🎏', '🎆', '🍛', '🙏', '🌾', '🎶', '🏵️'] },
    values: { title: 'Family values', icon: '💎', blurb: 'The principles we hand down to every generation.', ph: 'e.g. Respect for elders', emojis: ['🙏', '📚', '🤝', '💪', '❤️', '🌱', '⚖️', '🕊️'] },
    heirlooms: { title: 'Heirlooms & treasures', icon: '🏺', blurb: 'Objects with stories worth keeping.', ph: 'e.g. Grandmother\'s brass lamp', emojis: ['🏺', '🪔', '📿', '🕰️', '💍', '📖', '🪙', '🧵'] }
  };

  function achievements() {
    const out = [];
    M.store.db.people.forEach((p) => (p.achievements || []).forEach((a) => out.push({ ...a, who: p })));
    return out.sort(M.by((a) => a.year || '', -1)).slice(0, 12);
  }

  function cardSection(key) {
    const s = SECTIONS[key], items = L()[key];
    return html`<div class="section-head"><div><h2>${s.icon} ${s.title}</h2><p class="muted">${s.blurb}</p></div><button class="btn btn-ghost btn-sm no-print" data-action="lg.add" data-key="${key}">${ic('plus', 16)} Add</button></div>
      ${items.length ? html`<div class="legacy-cards">${items.map((i) => html`<article class="legacy-card"><span class="lc-emoji">${i.emoji || s.icon}</span><h4>${i.title}</h4>${i.desc ? html`<p>${i.desc}</p>` : ''}<span class="row-actions no-print"><button class="icon-btn" data-action="lg.edit" data-key="${key}" data-id="${i.id}" aria-label="Edit">${ic('edit', 15)}</button><button class="icon-btn" data-action="lg.del" data-key="${key}" data-id="${i.id}" aria-label="Delete">${ic('trash', 15)}</button></span></article>`)}</div>`
        : html`<p class="muted pad">Nothing here yet - <button class="link-btn" data-action="lg.add" data-key="${key}">add the first one</button>.</p>`}`;
  }

  const LegacyView = {
    title: 'Mohite legacy',
    render() {
      const l = L(), d = M.store.db;
      const gens = d.people.length ? M.treeLayout(d.people).generations : 0;
      const oldest = d.people.map((p) => p.dob && p.dob.slice(0, 4)).filter(Boolean).sort()[0];
      const tl = l.timeline.slice().sort(M.by((t) => Number(t.year) || 0));
      const ach = achievements();
      return html`<section class="page legacy-page">
        <div class="legacy-hero">
          <div class="lh-orn" aria-hidden="true">❖</div>
          <p class="lh-eyebrow">${d.family.name}</p>
          <h1>${l.motto || 'Our legacy'}</h1>
          <button class="btn btn-light btn-sm no-print" data-action="lg.story">${ic('edit', 16)} Edit story &amp; motto</button>
          <div class="lh-stats"><div><strong>${d.people.length}</strong><span>people</span></div><div><strong>${gens || '—'}</strong><span>generations</span></div><div><strong>${oldest || '—'}</strong><span>earliest birth year</span></div><div><strong>${l.timeline.length}</strong><span>milestones</span></div></div>
        </div>
        <div class="card story-card"><h3>📖 Our story</h3>${l.story ? html`<p class="prewrap story-text">${l.story}</p>` : html`<p class="muted">Write down how the family began, where you came from, and what you want your grandchildren to know. <button class="link-btn" data-action="lg.story">Write the story</button></p>`}</div>

        <div class="section-head"><div><h2>🌾 Our roots</h2><p class="muted">Where we come from.</p></div><button class="btn btn-ghost btn-sm no-print" data-action="lg.facts">${ic('edit', 16)} Edit</button></div>
        <div class="roots-grid">${FACTS.map((f) => html`<div class="root-item"><span class="ri-icon">${f.icon}</span><div><small>${f.label}</small><strong>${l.facts[f.k] || '—'}</strong></div></div>`)}</div>

        <div class="section-head"><div><h2>🕰️ Family timeline</h2><p class="muted">Births, marriages, moves and proud moments through the years.</p></div><button class="btn btn-ghost btn-sm no-print" data-action="lg.add" data-key="timeline">${ic('plus', 16)} Add event</button></div>
        ${tl.length ? html`<ol class="hist">${tl.map((t) => html`<li><span class="hist-year">${t.year}</span><div class="hist-body"><h4>${t.title}</h4>${t.desc ? html`<p>${t.desc}</p>` : ''}</div><span class="row-actions no-print"><button class="icon-btn" data-action="lg.edit" data-key="timeline" data-id="${t.id}" aria-label="Edit">${ic('edit', 15)}</button><button class="icon-btn" data-action="lg.del" data-key="timeline" data-id="${t.id}" aria-label="Delete">${ic('trash', 15)}</button></span></li>`)}</ol>` : html`<p class="muted pad">No events yet - <button class="link-btn" data-action="lg.add" data-key="timeline">add the first one</button>.</p>`}

        ${cardSection('traditions')}${cardSection('values')}${cardSection('heirlooms')}

        ${ach.length ? html`<div class="section-head"><div><h2>🏆 Family pride</h2><p class="muted">Achievements recorded in members' portfolios.</p></div></div><div class="card"><ul class="ach-list">${ach.map((a) => html`<li><span class="ach-year">${a.year || '—'}</span><div><strong>${a.title}</strong><p><a href="#/member/${a.who.id}/portfolio">${a.who.name}</a>${a.desc ? ' · ' + a.desc : ''}</p></div></li>`)}</ul></div>` : ''}

        <div class="card about-name"><h3>${ic('info', 18)} About the Mohite name</h3>
          <p>Mohite is a well-known Maratha surname from Maharashtra. A famous figure from history who bore the name is <strong>Hambirrao Mohite</strong>, <em>Sarsenapati</em> (commander-in-chief) of Chhatrapati Shivaji Maharaj's army, whose sister Soyarabai was one of Shivaji Maharaj's queens.</p>
          <p class="muted small">General background only - it does not claim that your family descends from any particular person. Every family's line is different; ask the elders and record what they remember above.</p></div>
      </section>`;
    }
  };

  /* ---------- forms ---------- */
  function storyForm() {
    const d = M.store.db;
    M.ui.form({
      title: 'Family story & motto', size: 'lg', values: { name: d.family.name, tagline: d.family.tagline, motto: L().motto, story: L().story },
      fields: [
        { name: 'name', label: 'Family name', required: true, half: true, maxlength: 80 },
        { name: 'tagline', label: 'Tagline', half: true, maxlength: 160 },
        { name: 'motto', label: 'Family motto', maxlength: 200, placeholder: 'e.g. Family first, always.' },
        { name: 'story', label: 'Our story', type: 'textarea', rows: 9, max: 8000 }
      ],
      onSubmit(v) { d.family.name = v.name; d.family.tagline = v.tagline; L().motto = v.motto; L().story = v.story; M.store.commit(); M.app.updateBrand(); }
    });
  }
  function factsForm() {
    M.ui.form({
      title: 'Our roots', values: L().facts,
      fields: FACTS.map((f) => ({ name: f.k, label: f.label, placeholder: f.ph, maxlength: 300, type: f.k === 'surnameNote' ? 'textarea' : 'text', rows: 2 })),
      onSubmit(v) { L().facts = v; M.store.commit(); }
    });
  }
  function itemForm(key, id) {
    const list = L()[key];
    const it = id ? list.find((x) => x.id === id) : null;
    const timeline = key === 'timeline';
    const s = SECTIONS[key];
    M.ui.form({
      title: it ? 'Edit' : timeline ? 'Add timeline event' : `Add to ${s.title.toLowerCase()}`, size: 'sm', values: it || { year: '', emoji: timeline ? '' : s.emojis[0] },
      fields: timeline
        ? [{ name: 'year', label: 'Year', required: true, maxlength: 4, half: true, placeholder: '1952' }, { name: 'title', label: 'What happened?', required: true, maxlength: 140, autofocus: true }, { name: 'desc', label: 'Details (optional)', type: 'textarea', rows: 3, max: 800 }]
        : [{ name: 'title', label: 'Title', required: true, maxlength: 100, placeholder: s.ph, autofocus: true }, { name: 'emoji', label: 'Icon', type: 'select', half: true, options: s.emojis }, { name: 'desc', label: 'Description', type: 'textarea', rows: 3, max: 600 }],
      onSubmit(v) {
        if (timeline && !/^\d{3,4}$/.test(v.year)) throw new Error('Enter a year like 1952.');
        if (it) Object.assign(it, v); else list.push({ id: M.uid(), ...v });
        M.store.commit();
      }
    });
  }

  Object.assign(M.actions, {
    'lg.story': storyForm,
    'lg.facts': factsForm,
    'lg.add': (el) => KEYS.includes(el.dataset.key) && itemForm(el.dataset.key),
    'lg.edit': (el) => KEYS.includes(el.dataset.key) && itemForm(el.dataset.key, el.dataset.id),
    'lg.del': async (el) => {
      if (!KEYS.includes(el.dataset.key)) return;
      if (!await M.ui.confirm({ title: 'Delete this entry?', message: 'This cannot be undone.', confirmLabel: 'Delete', danger: true })) return;
      L()[el.dataset.key] = L()[el.dataset.key].filter((x) => x.id !== el.dataset.id);
      M.store.commit();
    }
  });

  M.views = M.views || {};
  M.views.legacy = LegacyView;
})();
