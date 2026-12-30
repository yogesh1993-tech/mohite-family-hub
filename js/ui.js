/* UI toolkit: icons, toasts, modals, declarative forms, avatars, tooltips, click delegation. */
(function () {
  'use strict';
  const M = window.MFV;
  const { html, raw, esc } = M;

  /* ---------- icons (24px stroke icons, inline SVG) ---------- */
  const PATHS = {
    home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><circle cx="17.5" cy="9" r="2.5"/><path d="M17 14c2.6 0 4.5 1.8 4.5 4.5"/>',
    tree: '<circle cx="12" cy="5" r="2.5"/><circle cx="5.5" cy="19" r="2.5"/><circle cx="18.5" cy="19" r="2.5"/><path d="M12 7.5V12M12 12H5.5v4.5M12 12h6.5v4.5"/>',
    folder: '<path d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z"/>',
    pulse: '<path d="M3 12h4l2-6 4 12 2-6h6"/>',
    wallet: '<path d="M3 7a2 2 0 012-2h13v3"/><path d="M3 7v11a2 2 0 002 2h15V8H5a2 2 0 01-2-1z"/><circle cx="16.5" cy="14" r="1.2"/>',
    book: '<path d="M4 4.5A2.5 2.5 0 016.5 2H20v17H6.5A2.5 2.5 0 004 21.5z"/><path d="M4 21.5V4.5"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    sliders: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
    download: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>',
    upload: '<path d="M12 16V5M7 9l5-5 5 5M5 20h14"/>',
    eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    cloud: '<path d="M7 18a4 4 0 010-8 5.5 5.5 0 0110.6 1.3A3.5 3.5 0 0117 18z"/>',
    lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>',
    print: '<path d="M7 9V3h10v6M7 17H5a2 2 0 01-2-2v-4a2 2 0 012-2h14a2 2 0 012 2v4a2 2 0 01-2 2h-2"/><rect x="7" y="14" width="10" height="7"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
    external: '<path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6"/>',
    check: '<path d="M5 12l5 5 9-10"/>',
    link: '<path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1"/>',
    phone: '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>',
    sync: '<path d="M20 11a8 8 0 00-14-4M4 5v4h4M4 13a8 8 0 0014 4M20 19v-4h-4"/>',
    shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>',
    chevron: '<path d="M9 6l6 6-6 6"/>',
    left: '<path d="M15 6l-6 6 6 6"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5"/>',
    moon: '<path d="M20 14.5A8 8 0 019.5 4 8 8 0 1020 14.5z"/>',
    more: '<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="M21 16l-5-5-8 9"/>',
    file: '<path d="M6 2h8l5 5v15H6z"/><path d="M14 2v5h5"/>',
    heart: '<path d="M12 20s-7-4.5-7-10a4 4 0 017-2.5A4 4 0 0119 10c0 5.5-7 10-7 10z"/>',
    star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
    zoomin: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5M11 8v6M8 11h6"/>',
    zoomout: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5M8 11h6"/>',
    fit: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
    drive: '<path d="M8 3h8l6 10-4 7H6l-4-7z"/><path d="M8 3l6 10M16 3L8 13M2 13h20"/>',
    flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
    alert: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.5"/>',
    gift: '<rect x="3" y="8" width="18" height="4"/><path d="M5 12v9h14v-9M12 8v13M12 8S9 8 8 6s1-3 2.5-2S12 8 12 8zm0 0s3 0 4-2-1-3-2.5-2S12 8 12 8z"/>'
  };
  const icon = (name, size = 20) =>
    raw(`<svg class="ic" viewBox="0 0 24 24" width="${Number(size) || 20}" height="${Number(size) || 20}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PATHS[name] || ''}</svg>`);

  /* ---------- toasts ---------- */
  function toast(msg, o = {}) {
    const root = document.getElementById('toast-root');
    const el = document.createElement('div');
    el.className = 'toast toast-' + (o.type || 'info');
    const span = document.createElement('span');
    span.textContent = msg;
    el.appendChild(span);
    if (o.action) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'toast-action'; b.textContent = o.action.label;
      b.addEventListener('click', () => { o.action.fn(); el.remove(); });
      el.appendChild(b);
    }
    root.appendChild(el);
    const t = o.timeout == null ? (o.type === 'error' ? 7000 : 3500) : o.timeout;
    if (t) setTimeout(() => el.remove(), t);
    return el;
  }

  /* ---------- modals ---------- */
  const stack = [];
  function syncBody() { document.body.classList.toggle('modal-open', stack.length > 0); }

  function modal(o) {
    const root = document.getElementById('modal-root');
    const back = document.createElement('div');
    back.className = 'modal-backdrop';
    const id = 'mt' + M.uid();
    const wrapTag = o.asForm ? 'form' : 'div';
    back.innerHTML = `<div class="modal modal-${esc(o.size || 'md')} ${esc(o.className || '')}" role="dialog" aria-modal="true" aria-labelledby="${id}">
      <div class="modal-head"><h3 id="${id}"></h3><button type="button" class="icon-btn" data-action="modal.close" aria-label="Close">${icon('x', 20)}</button></div>
      <${wrapTag} class="modal-inner" ${o.asForm ? 'novalidate' : ''}><div class="modal-body"></div>${o.footer !== undefined ? '<div class="modal-foot"></div>' : ''}</${wrapTag}>
    </div>`;
    back.querySelector('h3').textContent = o.title || '';
    const bodyEl = back.querySelector('.modal-body');
    bodyEl.innerHTML = String(o.body || '');
    const footEl = back.querySelector('.modal-foot');
    if (footEl) footEl.innerHTML = String(o.footer || '');
    const prevFocus = document.activeElement;
    const m = {
      el: back, body: bodyEl, foot: footEl, form: o.asForm ? back.querySelector('form') : null,
      sticky: !!o.sticky,
      close(result) {
        const i = stack.indexOf(m);
        if (i < 0) return;
        stack.splice(i, 1);
        back.remove();
        syncBody();
        if (o.onClose) { try { o.onClose(result); } catch (e) { console.error(e); } }
        if (prevFocus && prevFocus.focus && document.contains(prevFocus)) { try { prevFocus.focus(); } catch (e) { /* ignore */ } }
      }
    };
    back.addEventListener('mousedown', (ev) => { if (ev.target === back && !m.sticky) m.close(); });
    root.appendChild(back);
    stack.push(m);
    syncBody();
    const first = back.querySelector('input:not([type=hidden]):not([type=file]),select,textarea');
    setTimeout(() => (first || back.querySelector('.modal')).focus && (first || back.querySelector('.modal')).focus(), 30);
    if (!back.querySelector('.modal').hasAttribute('tabindex')) back.querySelector('.modal').setAttribute('tabindex', '-1');
    return m;
  }
  function closeAllModals() { [...stack].forEach((m) => m.close()); }
  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && stack.length) { const top = stack[stack.length - 1]; if (!top.sticky) top.close(); }
  });

  function confirm(o) {
    return new Promise((resolve) => {
      let done = false;
      const finish = (v) => { if (!done) { done = true; resolve(v); } };
      const m = modal({
        title: o.title || 'Are you sure?', size: 'sm',
        body: html`<p class="confirm-msg">${o.message || ''}</p>`,
        footer: html`<button type="button" class="btn btn-ghost" data-r="0">${o.cancelLabel || 'Cancel'}</button><button type="button" class="btn ${o.danger ? 'btn-danger' : 'btn-primary'}" data-r="1">${o.confirmLabel || 'Confirm'}</button>`,
        onClose: () => finish(false)
      });
      m.el.querySelectorAll('[data-r]').forEach((b) => b.addEventListener('click', () => { finish(b.dataset.r === '1'); m.close(); }));
      const cancel = m.el.querySelector('[data-r="0"]');
      if (o.danger && cancel) cancel.focus();
    });
  }

  function choose(o) {
    return new Promise((resolve) => {
      let done = false;
      const finish = (v) => { if (!done) { done = true; resolve(v); } };
      const m = modal({
        title: o.title, size: 'sm', sticky: true,
        body: html`<p class="confirm-msg">${o.message || ''}</p><div class="choice-list">${o.options.map((x) => html`<button type="button" class="choice ${x.primary ? 'is-primary' : ''}" data-v="${x.value}"><strong>${x.label}</strong><small>${x.desc || ''}</small></button>`)}</div>`,
        footer: html`<button type="button" class="btn btn-ghost" data-v="">Decide later</button>`,
        onClose: () => finish(null)
      });
      m.el.querySelectorAll('[data-v]').forEach((b) => b.addEventListener('click', () => { finish(b.dataset.v || null); m.close(); }));
    });
  }

  /* ---------- declarative forms ---------- */
  function optionsHtml(opts, cur) {
    return (opts || []).map((o) => {
      const v = typeof o === 'object' ? o.value : o;
      const l = typeof o === 'object' ? o.label : o;
      return html`<option value="${v}" ${String(v) === String(cur) ? raw('selected') : ''}>${l}</option>`;
    });
  }
  function fieldHtml(f, vals) {
    if (f.section) return html`<h4 class="form-section">${f.section}</h4>`;
    if (f.note) return html`<p class="form-note">${f.note}</p>`;
    const v = vals[f.name] != null ? vals[f.name] : (f.default != null ? f.default : '');
    const id = 'f_' + f.name;
    const req = f.required ? raw('required') : '';
    const t = f.type || 'text';
    let ctl;
    if (t === 'textarea') {
      ctl = html`<textarea id="${id}" name="${f.name}" rows="${f.rows || 3}" maxlength="${f.max || 4000}" placeholder="${f.placeholder || ''}" ${req}>${v}</textarea>`;
    } else if (t === 'select') {
      ctl = html`<select id="${id}" name="${f.name}" ${req}>${optionsHtml(f.options, v)}</select>`;
    } else if (t === 'checkbox') {
      return html`<label class="field check ${f.half ? 'half' : ''}"><input type="checkbox" id="${id}" name="${f.name}" ${v ? raw('checked') : ''}><span>${f.label}</span>${f.hint ? html`<small class="hint">${f.hint}</small>` : ''}</label>`;
    } else if (t === 'attachments') {
      ctl = M.files.pickerHtml(f);
    } else if (t === 'image') {
      ctl = html`<div class="img-field"><span class="img-preview" data-preview>${v ? html`<img src="${v}" alt="">` : icon('camera', 24)}</span><div><input type="file" id="${id}" name="${f.name}" accept="image/png,image/jpeg,image/webp"><label class="check inline"><input type="checkbox" name="${f.name}__remove"><span>Remove current photo</span></label></div></div>`;
    } else if (t === 'tags') {
      ctl = html`<input type="text" id="${id}" name="${f.name}" value="${Array.isArray(v) ? v.join(', ') : v}" placeholder="${f.placeholder || 'Separate with commas'}" maxlength="500">`;
    } else {
      const extra = [];
      if (f.step) extra.push(`step="${esc(f.step)}"`);
      if (f.min != null) extra.push(`min="${esc(f.min)}"`);
      if (f.max != null && t === 'number') extra.push(`max="${esc(f.max)}"`);
      if (f.list) extra.push(`list="dl_${esc(f.name)}"`);
      ctl = html`<input type="${t}" id="${id}" name="${f.name}" value="${v}" placeholder="${f.placeholder || ''}" maxlength="${f.maxlength || 300}" ${raw(extra.join(' '))} ${req} ${f.autofocus ? raw('autofocus') : ''}>${f.list ? html`<datalist id="dl_${f.name}">${f.list.map((x) => html`<option value="${x}"></option>`)}</datalist>` : ''}`;
    }
    return html`<div class="field ${f.half ? 'half' : ''}"><label for="${id}">${f.label}${f.required ? html`<em class="req" title="required">*</em>` : ''}</label>${ctl}${f.hint ? html`<small class="hint">${f.hint}</small>` : ''}</div>`;
  }
  function collect(form, fields, pickers) {
    const out = {};
    for (const f of fields) {
      if (f.section || f.note) continue;
      const t = f.type || 'text';
      if (t === 'attachments') { out[f.name] = pickers[f.name].getSelection(); continue; }
      const el = form.elements[f.name];
      if (!el) continue;
      if (t === 'checkbox') out[f.name] = !!el.checked;
      else if (t === 'number') out[f.name] = el.value === '' ? null : Number(el.value);
      else if (t === 'tags') out[f.name] = [...new Set(el.value.split(',').map((s) => s.trim()).filter(Boolean))].slice(0, 40);
      else if (t === 'image') out[f.name] = { file: el.files[0] || null, remove: !!(form.elements[f.name + '__remove'] && form.elements[f.name + '__remove'].checked) };
      else out[f.name] = String(el.value || '').trim();
    }
    return out;
  }

  /** M.ui.form({title, fields:[{name,label,type,...}], values, onSubmit(values, api)}) */
  function formModal(o) {
    const vals = o.values || {};
    const pickers = {};
    const m = modal({
      title: o.title, size: o.size || 'md', asForm: true, sticky: o.sticky,
      body: html`${o.intro ? html`<p class="form-intro">${o.intro}</p>` : ''}<div class="form-grid">${o.fields.map((f) => fieldHtml(f, vals))}</div>`,
      footer: html`<span class="form-error" role="alert" data-err></span><button type="button" class="btn btn-ghost" data-action="modal.close">Cancel</button><button type="submit" class="btn ${o.danger ? 'btn-danger' : 'btn-primary'}" data-submit>${o.submitLabel || 'Save'}</button>`
    });
    const form = m.form;
    const errEl = m.el.querySelector('[data-err]');
    const submit = m.el.querySelector('[data-submit]');
    const label = submit.textContent;
    const api = {
      close: () => m.close(), modal: m, form,
      busy(on, msg) { submit.disabled = !!on; submit.textContent = on ? (msg || 'Saving…') : label; form.classList.toggle('is-busy', !!on); },
      error(msg) { errEl.textContent = msg || ''; }
    };
    o.fields.filter((f) => f.type === 'attachments').forEach((f) => {
      pickers[f.name] = M.files.mountPicker(m.el.querySelector(`[data-picker="${f.name}"]`), f);
    });
    m.el.querySelectorAll('.img-field input[type=file]').forEach((inp) => {
      inp.addEventListener('change', () => {
        const prev = inp.closest('.img-field').querySelector('[data-preview]');
        const file = inp.files[0];
        if (file && /^image\//.test(file.type)) { const img = document.createElement('img'); img.alt = ''; img.src = URL.createObjectURL(file); prev.replaceChildren(img); }
      });
    });
    form.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      if (!form.reportValidity()) return;
      api.error('');
      api.busy(true);
      try {
        const r = await o.onSubmit(collect(form, o.fields, pickers), api);
        if (r !== false) m.close();
      } catch (e) {
        console.warn(e); // most are simple validation messages, shown inside the form
        api.error(e && e.message ? e.message : 'Something went wrong.');
      } finally { api.busy(false); }
    });
    if (o.onMount) o.onMount(m, api);
    return m;
  }

  /* ---------- avatars & small bits ---------- */
  function avatar(p, size, cls) {
    const c = M.safeColor(p && p.color);
    const inner = p && p.avatar ? html`<img src="${p.avatar}" alt="">` : html`<span>${M.initials(p && p.name)}</span>`;
    return html`<span class="avatar ${cls || ''}" style="--c:${c};--s:${Number(size) || 44}px">${inner}</span>`;
  }
  function empty(o) {
    return html`<div class="empty"><div class="empty-ic">${o.emoji || '✨'}</div><h4>${o.title}</h4>${o.text ? html`<p>${o.text}</p>` : ''}${o.action ? html`<button class="btn btn-primary" data-action="${o.action}" ${o.attrs ? raw(o.attrs) : ''}>${icon('plus', 16)} ${o.label}</button>` : ''}</div>`;
  }

  /* ---------- click delegation (all buttons use data-action; there is no inline JS) ---------- */
  M.actions = M.actions || {};
  M.actions['modal.close'] = (el) => {
    const back = el.closest('.modal-backdrop');
    const m = stack.find((x) => x.el === back);
    if (m) m.close();
  };
  document.addEventListener('click', (ev) => {
    const el = ev.target.closest('[data-action]');
    if (!el || el.disabled) return;
    const fn = M.actions[el.dataset.action];
    if (!fn) return;
    if (el.tagName === 'A' && !el.getAttribute('href')) ev.preventDefault();
    Promise.resolve().then(() => fn(el, ev)).catch((e) => { console.error(e); toast(e && e.message ? e.message : 'Something went wrong.', { type: 'error' }); });
  });

  /* ---------- chart tooltip (hover / keyboard focus / tap) ---------- */
  const tip = () => document.getElementById('tooltip');
  function showTip(el, x, y) {
    const t = tip();
    t.textContent = el.getAttribute('data-tip');
    t.hidden = false;
    const w = t.offsetWidth, h = t.offsetHeight;
    t.style.left = Math.max(8, Math.min(window.innerWidth - w - 8, x + 12)) + 'px';
    t.style.top = Math.max(8, y - h - 12 < 8 ? y + 16 : y - h - 12) + 'px';
  }
  document.addEventListener('mousemove', (ev) => {
    const el = ev.target.closest && ev.target.closest('[data-tip]');
    if (el) showTip(el, ev.clientX, ev.clientY); else if (tip()) tip().hidden = true;
  });
  document.addEventListener('focusin', (ev) => {
    const el = ev.target.closest && ev.target.closest('[data-tip]');
    if (el) { const r = el.getBoundingClientRect(); showTip(el, r.left + r.width / 2, r.top); }
  });
  document.addEventListener('focusout', () => { if (tip()) tip().hidden = true; });
  document.addEventListener('click', (ev) => {
    const el = ev.target.closest && ev.target.closest('[data-tip]');
    if (el && ev.pointerType === 'touch') { showTip(el, ev.clientX, ev.clientY); setTimeout(() => { tip().hidden = true; }, 2500); }
  });

  M.ui = { icon, toast, modal, closeAllModals, confirm, choose, form: formModal, avatar, empty };
})();
