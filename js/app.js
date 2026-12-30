/* App shell: routing, navigation, theme, sync indicators and start-up. */
(function () {
  'use strict';
  const M = window.MFV;
  const { html } = M;
  const $ = (s) => document.querySelector(s);

  const NAV = [
    { id: 'home', label: 'Home', icon: 'home' },
    { id: 'family', label: 'Family members', icon: 'users' },
    { id: 'tree', label: 'Family tree', icon: 'tree' },
    { id: 'vault', label: 'Documents', icon: 'folder' },
    { id: 'health', label: 'Health', icon: 'pulse' },
    { id: 'finance', label: 'Money & savings', icon: 'wallet' },
    { id: 'legacy', label: 'Mohite legacy', icon: 'book' },
    { id: 'events', label: 'Important dates', icon: 'calendar' },
    { id: 'settings', label: 'Settings', icon: 'sliders' }
  ];
  const TABBAR = ['home', 'family', 'vault', 'finance'];
  let lastRouteKey = '';
  let reconnectToastShown = false;

  function route() {
    const parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean).map((p) => { try { return decodeURIComponent(p); } catch (e) { return p; } });
    return { name: parts[0] || 'home', params: parts.slice(1) };
  }
  const navIdFor = (name) => (name === 'member' ? 'family' : name);

  function renderChrome() {
    $('#nav').innerHTML = String(html`${NAV.map((n) => html`<a class="nav-item" data-nav="${n.id}" href="#/${n.id}">${M.ui.icon(n.icon, 20)}<span>${n.label}</span></a>`)}`);
    $('#tabbar').innerHTML = String(html`${TABBAR.map((id) => { const n = NAV.find((x) => x.id === id); return html`<a class="tab-item" data-nav="${id}" href="#/${id}">${M.ui.icon(n.icon, 22)}<span>${n.label.split(' ')[0]}</span></a>`; })}<button class="tab-item" data-action="nav.open" type="button">${M.ui.icon('menu', 22)}<span>More</span></button>`);
    $('#btn-menu').innerHTML = String(M.ui.icon('menu', 22));
  }

  function render(routeChanged) {
    if (!M.security.isUnlocked) return;
    const r = route();
    const view = M.views[r.name] || M.views.home;
    const root = $('#view');
    const keepY = routeChanged ? 0 : window.scrollY;
    let out;
    try { out = view.render(r.params); }
    catch (e) {
      console.error(e);
      out = html`<section class="page"><div class="empty"><div class="empty-ic">🛠️</div><h4>Something went wrong showing this page</h4><p>${e && e.message}</p><a class="btn btn-primary" href="#/home">Go home</a></div></section>`;
    }
    root.innerHTML = String(out);
    if (routeChanged) { root.classList.remove('view-in'); void root.offsetWidth; root.classList.add('view-in'); }
    if (view.mount) { try { view.mount(root, r.params); } catch (e) { console.error(e); } }
    let title = view.title || 'Home';
    if (r.name === 'member') { const p = M.store.person(r.params[0]); title = p ? p.name : 'Portfolio'; }
    $('#page-title').textContent = title;
    document.title = `${title} · ${M.store.db.family.name}`;
    document.querySelectorAll('[data-nav]').forEach((a) => a.classList.toggle('is-active', a.dataset.nav === navIdFor(r.name)));
    window.scrollTo(0, keepY);
    if (routeChanged) { document.body.classList.remove('nav-open'); root.focus({ preventScroll: true }); }
  }

  const refresh = M.debounce(() => render(false), 40);

  /* ---------- theme ---------- */
  function applyTheme() {
    const t = M.settings.get('theme', 'auto');
    document.documentElement.dataset.theme = t;
    const dark = t === 'dark' || (t === 'auto' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    $('#btn-theme').innerHTML = String(M.ui.icon(dark ? 'sun' : 'moon', 20));
    const meta = document.querySelector('meta[name=theme-color]');
    if (meta) meta.content = dark ? '#16141f' : '#2b2a6f';
  }
  function updateBrand() { $('#brand-name').textContent = M.store.db.family.name; }

  /* ---------- sync indicators ---------- */
  function updateSyncUI() {
    const s = M.sync.state;
    const chip = $('#sync-chip');
    const txt = { off: 'Saved on this device', pending: 'Saving…', syncing: 'Syncing…', idle: 'Synced to Drive ✓', error: 'Drive sync problem', reconnect: 'Drive paused' }[s] || '';
    chip.textContent = txt;
    chip.className = 'sync-chip s-' + s;
    chip.title = M.sync.message || txt;
    const dc = $('#drive-chip');
    const cfg = M.drive.configured();
    dc.className = 'drive-chip s-' + s;
    dc.innerHTML = String(html`${M.ui.icon('cloud', 18)}<span><strong>${s === 'off' ? (cfg ? 'Connect Google Drive' : 'Set up Google Drive') : s === 'reconnect' ? 'Reconnect Drive' : 'Google Drive'}</strong><small>${{ off: cfg ? 'Tap to connect' : 'Open anywhere', idle: 'Connected · up to date', pending: 'Changes waiting…', syncing: 'Syncing…', error: 'Sync problem - tap to retry', reconnect: 'Session ended - tap' }[s]}</small></span>`);
  }

  Object.assign(M.actions, {
    'nav.open': () => document.body.classList.add('nav-open'),
    'nav.close': () => document.body.classList.remove('nav-open'),
    'theme.toggle': () => {
      const cur = M.settings.get('theme', 'auto');
      const dark = cur === 'dark' || (cur === 'auto' && window.matchMedia('(prefers-color-scheme: dark)').matches);
      M.settings.set('theme', dark ? 'light' : 'dark');
      applyTheme();
    },
    'app.lock': () => M.security.lock(),
    'app.print': () => window.print(),
    'app.print.modal': () => {
      document.body.classList.add('print-modal');
      window.addEventListener('afterprint', () => document.body.classList.remove('print-modal'), { once: true });
      window.print();
    }
  });

  M.app = { render: (c) => render(c !== false), refresh, applyTheme, updateBrand };

  /* ---------- start ---------- */
  async function boot() {
    renderChrome();
    applyTheme();
    M.security.init();
    await M.store.load();
    updateBrand();
    M.sync.refreshState();
    updateSyncUI();

    M.bus.on('change', () => { updateBrand(); refresh(); });
    M.bus.on('sync', () => { updateSyncUI(); if (route().name === 'settings') refresh(); });
    M.bus.on('dirty', () => {
      if (M.drive.linked() && !M.drive.isConnected() && !reconnectToastShown) {
        reconnectToastShown = true;
        M.ui.toast('Saved on this device. Reconnect Google Drive to sync.', { action: { label: 'Reconnect', fn: () => M.actions['drive.chip']() }, timeout: 9000 });
      }
    });
    M.bus.on('unlocked', () => render(true));
    window.addEventListener('hashchange', () => { const k = location.hash; if (k !== lastRouteKey) { lastRouteKey = k; render(true); } });
    if (window.matchMedia) window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);

    lastRouteKey = location.hash;
    M.security.lock();

    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    }
  }
  document.addEventListener('DOMContentLoaded', () => { boot().catch((e) => { console.error(e); document.body.insertAdjacentHTML('beforeend', '<p style="padding:2rem;font-family:sans-serif">The app could not start. Try reloading the page.</p>'); }); });
})();
