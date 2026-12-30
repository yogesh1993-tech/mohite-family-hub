/* Interactive family tree: auto-layout of generations, couples and in-law branches, with zoom + pan. */
(function () {
  'use strict';
  const M = window.MFV;
  const { html, raw, esc } = M;
  const ic = (n, s) => M.ui.icon(n, s);
  const CW = 208, CH = 88, GX = 28, CG = 20, GY = 80, PAD = 40, ROOT_GAP = 70;
  let zoom = null;
  let focusId = null;

  /* ---------- layout ---------- */
  function layout(people) {
    const byId = new Map(people.map((p) => [p.id, p]));
    const unitOf = new Map();
    const units = [];
    for (const p of people) {
      if (unitOf.has(p.id)) continue;
      const sp = p.spouseId ? byId.get(p.spouseId) : null;
      const members = sp && !unitOf.has(sp.id) ? [p, sp] : [p];
      if (members.length === 2 && members[0].gender !== 'M' && members[1].gender === 'M') members.reverse();
      const u = { members, children: [], parent: null, blood: null, depth: 0 };
      members.forEach((m) => unitOf.set(m.id, u));
      units.push(u);
    }
    const isAncestorOrSelf = (a, b) => { for (let x = b; x; x = x.parent) if (x === a) return true; return false; };
    const parentsOf = (m) => [m.fatherId, m.motherId].map((id) => byId.get(id)).filter(Boolean);

    for (const u of units) {
      outer: for (const m of u.members) {
        for (const par of parentsOf(m)) {
          const pu = unitOf.get(par.id);
          if (pu && pu !== u && !isAncestorOrSelf(u, pu)) { u.parent = pu; u.blood = m; pu.children.push(u); break outer; }
        }
      }
    }
    const bd = (u) => (u.blood || u.members[0]).dob || '9999';
    units.forEach((u) => u.children.sort(M.by(bd)));

    // links for a spouse who "married in" and whose own parents are elsewhere in the tree
    const links = [];
    for (const u of units) {
      if (!u.parent) continue;
      for (const m of u.members) {
        if (m === u.blood) continue;
        for (const par of parentsOf(m)) {
          const pu = unitOf.get(par.id);
          if (pu && pu !== u.parent && pu !== u) { links.push({ from: pu, to: m, unit: u }); break; }
        }
      }
    }
    const roots = units.filter((u) => !u.parent);
    const inlawRoots = roots.filter((r) => links.some((l) => l.from === r));
    const mainRoots = roots.filter((r) => !inlawRoots.includes(r)).sort(M.by(bd));

    const setDepth = (u, d) => { u.depth = d; u.children.forEach((c) => setDepth(c, d + 1)); };
    mainRoots.forEach((r) => setDepth(r, 0));
    const rootOf = (u) => { let x = u; while (x.parent) x = x.parent; return x; };
    const pending = inlawRoots.slice();
    for (let guard = 0; pending.length && guard < 20; guard++) {
      for (let i = pending.length - 1; i >= 0; i--) {
        const r = pending[i];
        const l = links.find((x) => x.from === r && (mainRoots.includes(rootOf(x.unit)) || !pending.includes(rootOf(x.unit))));
        if (l) { setDepth(r, Math.max(0, l.unit.depth - 1)); r.linkRoot = rootOf(l.unit); pending.splice(i, 1); }
      }
    }
    pending.forEach((r) => { setDepth(r, 0); r.linkRoot = null; });

    // order roots: each main root followed by the in-law branches attached to it
    const order = [];
    const emitted = new Set();
    const emit = (r) => {
      if (emitted.has(r)) return;
      emitted.add(r); order.push(r);
      inlawRoots.filter((x) => x.linkRoot === r).forEach(emit);
    };
    mainRoots.forEach(emit);
    inlawRoots.forEach(emit);

    const unitW = (u) => u.members.length * CW + (u.members.length - 1) * CG;
    const measure = (u) => {
      const kids = u.children.reduce((s, c) => s + measure(c), 0) + Math.max(0, u.children.length - 1) * GX;
      u._w = Math.max(unitW(u), kids);
      return u._w;
    };
    const place = (u, left) => {
      u.x = left + (u._w - unitW(u)) / 2;
      u.y = PAD + u.depth * (CH + GY);
      const span = u.children.reduce((s, c) => s + c._w, 0) + Math.max(0, u.children.length - 1) * GX;
      let x = left + (u._w - span) / 2;
      for (const c of u.children) { place(c, x); x += c._w + GX; }
    };
    let cursor = PAD;
    order.forEach((r) => { measure(r); place(r, cursor); cursor += r._w + ROOT_GAP; });

    const cardPos = new Map();
    let maxDepth = 0;
    units.forEach((u) => {
      maxDepth = Math.max(maxDepth, u.depth);
      u.members.forEach((m, i) => cardPos.set(m.id, { x: u.x + i * (CW + CG), y: u.y }));
    });
    const width = Math.max(cursor - ROOT_GAP + PAD, 400);
    const height = PAD * 2 + (maxDepth + 1) * CH + maxDepth * GY;

    // connectors
    const paths = [];
    const hearts = [];
    const srcOf = (u) => ({ x: u.x + unitW(u) / 2, y: u.members.length > 1 ? u.y + CH / 2 : u.y + CH });
    for (const u of units) {
      if (u.members.length > 1) hearts.push({ x: u.x + CW + CG / 2, y: u.y + CH / 2, x1: u.x + CW, x2: u.x + CW + CG });
      if (!u.children.length) continue;
      const s = srcOf(u);
      const busY = u.y + CH + GY / 2;
      const xs = u.children.map((c) => cardPos.get(c.blood.id).x + CW / 2);
      paths.push(`M${s.x},${s.y}V${busY}`);
      if (xs.length) paths.push(`M${Math.min(s.x, ...xs)},${busY}H${Math.max(s.x, ...xs)}`);
      u.children.forEach((c, i) => paths.push(`M${xs[i]},${busY}V${c.y}`));
    }
    for (const l of links) {
      const s = srcOf(l.from);
      const t = cardPos.get(l.to.id);
      const tx = t.x + CW / 2;
      const busY = t.y - GY / 2;
      paths.push(`M${s.x},${s.y}V${busY}H${tx}V${t.y}`);
    }
    return { cardPos, paths, hearts, width, height, generations: maxDepth + 1 };
  }

  /* ---------- rendering ---------- */
  function nodeHtml(p, pos) {
    const gone = !!p.dod;
    const yr = (d) => (d ? d.slice(0, 4) : '?');
    const sub = gone ? `${yr(p.dob)} – ${yr(p.dod)}` : p.dob ? `b. ${yr(p.dob)} · ${M.ageText(p.dob)}` : p.relation || '';
    return html`<button class="tree-node ${p.core ? 'is-core' : ''} ${gone ? 'is-late' : ''} ${focusId === p.id ? 'is-focus' : ''}" style="left:${pos.x}px;top:${pos.y}px;width:${CW}px;height:${CH}px;--c:${M.safeColor(p.color, '#8b8aa6')}" data-action="tree.open" data-id="${p.id}" id="tn-${p.id}" aria-label="${p.name}">
      ${M.ui.avatar(p, 40)}<span class="tn-text"><strong>${p.name}</strong><small>${p.relation && p.dob ? p.relation : sub}</small>${p.relation && p.dob ? html`<small>${sub}</small>` : ''}</span>${p.core ? html`<span class="tn-star" title="Has a full portfolio">${ic('star', 12)}</span>` : ''}</button>`;
  }

  const TreeView = {
    title: 'Family tree',
    render() {
      const people = M.store.db.people;
      if (!people.length) {
        return html`<section class="page"><div class="page-head"><div><h1>Family tree</h1><p class="muted">See how the Mohite family is connected across generations.</p></div></div>${M.ui.empty({ emoji: '🌳', title: 'Plant your family tree', text: 'Start with any person, then add their parents, spouse and children.', action: 'tree.add', label: 'Add first person' })}</section>`;
      }
      const L = layout(people);
      TreeView._L = L;
      const coreN = people.filter((p) => p.core).length;
      return html`<section class="page tree-page">
        <div class="page-head"><div><h1>Family tree</h1><p class="muted">${people.length} people · ${L.generations} generation${L.generations === 1 ? '' : 's'} · ${coreN} with full portfolios. Tap anyone to see details or add relatives.</p></div>
          <div class="inline-actions no-print"><button class="btn btn-primary" data-action="tree.add">${ic('plus', 18)} Add relative</button><button class="btn btn-ghost" data-action="app.print">${ic('print', 18)} Print</button></div></div>
        <div class="tree-wrap"><div class="tree-controls no-print"><button class="icon-btn" data-action="tree.zoom" data-d="0.15" aria-label="Zoom in">${ic('zoomin', 18)}</button><button class="icon-btn" data-action="tree.zoom" data-d="-0.15" aria-label="Zoom out">${ic('zoomout', 18)}</button><button class="icon-btn" data-action="tree.fit" aria-label="Fit to screen">${ic('fit', 18)}</button></div>
          <div class="tree-viewport" id="tree-vp"><div class="tree-sizer" id="tree-sizer"><div class="tree-stage" id="tree-stage" style="width:${L.width}px;height:${L.height}px">
            <svg class="tree-lines" width="${L.width}" height="${L.height}" aria-hidden="true">${raw(L.paths.map((d) => `<path d="${d}"/>`).join(''))}${raw(L.hearts.map((h) => `<line class="couple" x1="${h.x1}" x2="${h.x2}" y1="${h.y}" y2="${h.y}"/><circle class="heart" cx="${h.x}" cy="${h.y}" r="4.5"/>`).join(''))}</svg>
            ${people.map((p) => nodeHtml(p, L.cardPos.get(p.id)))}
          </div></div></div></div>
        <p class="muted small mt">${ic('star', 12)} = has a full portfolio · faded = in loving memory · a dot between two cards = married couple</p>
      </section>`;
    },
    mount(root) {
      const vp = root.querySelector('#tree-vp');
      if (!vp) return;
      const L = TreeView._L;
      if (zoom == null) zoom = Math.min(1, Math.max(0.4, (vp.clientWidth - 8) / L.width));
      applyZoom();
      if (focusId) {
        const n = root.querySelector('#tn-' + CSS.escape(focusId));
        if (n) n.scrollIntoView({ block: 'center', inline: 'center' });
        setTimeout(() => { focusId = null; n && n.classList.remove('is-focus'); }, 2500);
      }
      let drag = null;
      vp.addEventListener('pointerdown', (e) => {
        if (e.pointerType !== 'mouse' || e.button !== 0 || e.target.closest('.tree-node')) return;
        drag = { x: e.clientX, y: e.clientY, sl: vp.scrollLeft, st: vp.scrollTop };
        vp.classList.add('is-drag');
      });
      window.addEventListener('pointermove', (e) => { if (drag) { vp.scrollLeft = drag.sl - (e.clientX - drag.x); vp.scrollTop = drag.st - (e.clientY - drag.y); } });
      window.addEventListener('pointerup', () => { drag = null; vp.classList.remove('is-drag'); });
    }
  };
  function applyZoom() {
    const L = TreeView._L, sizer = document.getElementById('tree-sizer'), stage = document.getElementById('tree-stage');
    if (!L || !sizer || !stage) return;
    sizer.style.width = Math.round(L.width * zoom) + 'px';
    sizer.style.height = Math.round(L.height * zoom) + 'px';
    stage.style.transform = `scale(${zoom})`;
  }

  /* ---------- person detail + quick add ---------- */
  function detail(id) {
    const p = M.store.person(id);
    if (!p) return;
    const sp = p.spouseId && M.store.person(p.spouseId);
    const kids = M.store.db.people.filter((c) => c.fatherId === p.id || c.motherId === p.id);
    const par = [p.fatherId, p.motherId].map((x) => M.store.person(x)).filter(Boolean);
    const chip = (x) => html`<button class="chip chip-btn" data-action="tree.open" data-id="${x.id}">${x.name}</button>`;
    const rel = (label, list) => (list.length ? html`<div class="kv"><dt>${label}</dt><dd class="chips">${list.map(chip)}</dd></div>` : '');
    const m = M.ui.modal({
      title: p.name, size: 'md',
      body: html`<div class="detail-head" style="--c:${M.safeColor(p.color)}">${M.ui.avatar(p, 72, 'ring')}<div><h3>${p.name}</h3><p class="muted">${p.relation || ''}</p>
        <p>${p.dob ? html`Born ${M.fmtDate(p.dob, 'long')}${p.birthplace ? ' · ' + p.birthplace : ''}` : ''}${p.dod ? html`<br>Passed away ${M.fmtDate(p.dod, 'long')} (aged ${M.ageText(p.dob, p.dod)})` : p.dob ? html` · ${M.ageText(p.dob)}` : ''}</p></div></div>
        <dl class="kv-list">${rel('Spouse', sp ? [sp] : [])}${p.marriageDate ? html`<div class="kv"><dt>Married</dt><dd>${M.fmtDate(p.marriageDate, 'long')}</dd></div>` : ''}${rel('Parents', par)}${rel('Children', kids)}</dl>
        ${p.bio ? html`<p class="prewrap">${p.bio}</p>` : ''}
        <h4 class="sub">Add a relative</h4><div class="chips"><button class="chip chip-btn" data-action="tree.addchild" data-id="${p.id}">＋ Child</button><button class="chip chip-btn" data-action="tree.addspouse" data-id="${p.id}">＋ Spouse</button><button class="chip chip-btn" data-action="tree.addparent" data-id="${p.id}">＋ Parent</button></div>`,
      footer: html`<button class="btn btn-ghost danger-hover" data-action="tree.del" data-id="${p.id}">${ic('trash', 16)} Delete</button><span class="spacer"></span><button class="btn btn-ghost" data-action="tree.edit" data-id="${p.id}">${ic('edit', 16)} Edit</button>${p.core ? html`<a class="btn btn-primary" href="#/member/${p.id}" data-action="modal.close">Open portfolio</a>` : html`<button class="btn btn-primary" data-action="tree.promote" data-id="${p.id}">${ic('star', 16)} Create portfolio</button>`}`
    });
    return m;
  }
  const closeTop = (el) => M.actions['modal.close'](el);
  const done = () => {};

  Object.assign(M.actions, {
    'tree.add': () => M.personForm({ core: false, onSaved: done }),
    'tree.open': (el) => { closeTop(el); detail(el.dataset.id); },
    'tree.edit': (el) => { closeTop(el); M.personForm({ id: el.dataset.id, onSaved: done }); },
    'tree.promote': (el) => { M.store.update('people', el.dataset.id, { core: true }); closeTop(el); M.ui.toast('Portfolio created - find it under Family.', { type: 'ok' }); },
    'tree.addchild': (el) => {
      const p = M.store.person(el.dataset.id);
      closeTop(el);
      const pre = p.gender === 'F' ? { motherId: p.id, fatherId: p.spouseId || '' } : { fatherId: p.id, motherId: p.spouseId || '' };
      M.personForm({ core: false, prefill: { ...pre, gender: 'M' }, onSaved: done });
    },
    'tree.addspouse': (el) => {
      const p = M.store.person(el.dataset.id);
      closeTop(el);
      M.personForm({ core: false, prefill: { spouseId: p.id, gender: p.gender === 'M' ? 'F' : p.gender === 'F' ? 'M' : 'O' }, onSaved: done });
    },
    'tree.addparent': (el) => {
      const p = M.store.person(el.dataset.id);
      closeTop(el);
      const other = [p.fatherId, p.motherId].map((x) => M.store.person(x)).find((x) => x && !x.spouseId);
      M.personForm({
        core: false, prefill: { spouseId: other ? other.id : '', gender: other ? (other.gender === 'M' ? 'F' : 'M') : 'M' },
        onSaved(np) {
          const child = M.store.person(p.id);
          if (np.gender === 'F' && !child.motherId) child.motherId = np.id;
          else if (np.gender !== 'F' && !child.fatherId) child.fatherId = np.id;
          else if (!child.fatherId) child.fatherId = np.id;
          else if (!child.motherId) child.motherId = np.id;
          M.store.commit();
        }
      });
    },
    'tree.del': async (el) => {
      const p = M.store.person(el.dataset.id);
      if (!p) return;
      const ok = await M.ui.confirm({ title: `Delete ${p.name}?`, message: p.core ? 'Their whole portfolio (documents, health records, photos) is deleted too. Google Drive copies are moved to the Drive trash.' : 'They are removed from the tree. Links to them are cleared.', confirmLabel: 'Delete', danger: true });
      if (!ok) return;
      closeTop(el);
      const atts = M.store.removePerson(p.id);
      await M.files.removeMany(atts);
    },
    'tree.zoom': (el) => { zoom = Math.min(1.6, Math.max(0.3, (zoom || 1) + Number(el.dataset.d))); applyZoom(); },
    'tree.fit': () => { const vp = document.getElementById('tree-vp'); if (vp && TreeView._L) { zoom = Math.min(1, Math.max(0.3, (vp.clientWidth - 8) / TreeView._L.width)); applyZoom(); } },
    'tree.focus': (el) => { focusId = el.dataset.id; }
  });

  M.views = M.views || {};
  M.views.tree = TreeView;
  M.treeLayout = layout;
})();
