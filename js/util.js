/* Utilities: safe HTML templating, dates, money, constants. No dependencies. */
(function () {
  'use strict';
  const M = (window.MFV = window.MFV || {});

  /* ---------- Auto-escaping HTML templates ----------
     html`<b>${userText}</b>` escapes every interpolated value unless it is itself
     the result of html`` (SafeHtml). Event handlers use data-action (no inline JS). */
  class SafeHtml {
    constructor(s) { this.s = s; }
    toString() { return this.s; }
  }
  const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '`': '&#96;' };
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"'`]/g, (c) => ESC[c]);
  const raw = (s) => new SafeHtml(String(s));
  function part(v) {
    if (v instanceof SafeHtml) return v.s;
    if (Array.isArray(v)) return v.map(part).join('');
    if (v === null || v === undefined || v === false) return '';
    return esc(v);
  }
  function html(strings, ...vals) {
    let out = strings[0];
    for (let i = 0; i < vals.length; i++) out += part(vals[i]) + strings[i + 1];
    return new SafeHtml(out);
  }

  /* ---------- Validators for values that end up in href / style ---------- */
  function safeUrl(u) {
    try {
      const x = new URL(String(u || '').trim());
      return x.protocol === 'https:' || x.protocol === 'http:' ? x.href : '';
    } catch (e) { return ''; }
  }
  const safeColor = (c, fb = '#6366f1') => (/^#[0-9a-f]{6}$/i.test(c || '') ? c : fb);
  const safeNum = (n, fb = 0) => (Number.isFinite(Number(n)) ? Number(n) : fb);

  /* ---------- ids / strings ---------- */
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  function initials(name) {
    const p = String(name || '?').trim().split(/\s+/).filter(Boolean);
    return ((p[0] || '?')[0] + (p.length > 1 ? p[p.length - 1][0] : '')).toUpperCase();
  }
  const cleanFilename = (n) => String(n || 'file').replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').slice(0, 120) || 'file';
  const clip = (s, n) => String(s == null ? '' : s).slice(0, n);

  /* ---------- dates (all stored as YYYY-MM-DD, handled in local time) ---------- */
  const pad = (n) => String(n).padStart(2, '0');
  const isoOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const todayISO = () => isoOf(new Date());
  function parseISO(s) {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(typeof s === 'string' ? s : '');
    if (!m) return null;
    const d = new Date(+m[1], +m[2] - 1, +m[3]);
    return isNaN(d) ? null : d;
  }
  function fmtDate(s, style) {
    const d = parseISO(s);
    if (!d) return '';
    const o = style === 'long' ? { day: 'numeric', month: 'long', year: 'numeric' }
      : style === 'short' ? { day: 'numeric', month: 'short' }
      : style === 'month' ? { month: 'long', year: 'numeric' }
      : { day: 'numeric', month: 'short', year: 'numeric' };
    return d.toLocaleDateString('en-IN', o);
  }
  function ageOf(dob, dod) {
    const b = parseISO(dob);
    if (!b) return null;
    const e = parseISO(dod) || new Date();
    let y = e.getFullYear() - b.getFullYear();
    let m = e.getMonth() - b.getMonth();
    if (e.getDate() < b.getDate()) m--;
    if (m < 0) { y--; m += 12; }
    if (y < 0) return null;
    return { years: y, months: m };
  }
  function ageText(dob, dod) {
    const a = ageOf(dob, dod);
    if (!a) return '';
    if (a.years < 2) return `${a.years * 12 + a.months} months`;
    return `${a.years} years`;
  }
  function ageAt(dob, atISO) {
    const a = ageOf(dob, null), b = parseISO(dob), t = parseISO(atISO);
    if (!a || !b || !t || t < b) return '';
    let y = t.getFullYear() - b.getFullYear();
    let m = t.getMonth() - b.getMonth();
    if (t.getDate() < b.getDate()) m--;
    if (m < 0) { y--; m += 12; }
    if (y === 0 && m === 0) return 'newborn';
    return y === 0 ? `${m}m old` : m ? `${y}y ${m}m old` : `${y}y old`;
  }
  const startOfToday = () => { const t = new Date(); t.setHours(0, 0, 0, 0); return t; };
  function nextAnnual(s) {
    const d = parseISO(s);
    if (!d) return null;
    const t = startOfToday();
    let n = new Date(t.getFullYear(), d.getMonth(), d.getDate());
    if (n < t) n = new Date(t.getFullYear() + 1, d.getMonth(), d.getDate());
    return { date: n, days: Math.round((n - t) / 864e5), years: n.getFullYear() - d.getFullYear() };
  }
  function daysFromToday(s) {
    const d = parseISO(s);
    return d ? Math.round((d - startOfToday()) / 864e5) : null;
  }
  const daysLabel = (n) => (n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : n === -1 ? 'Yesterday' : n > 0 ? `in ${n} days` : `${-n} days ago`);
  const monthKey = (s) => String(s || '').slice(0, 7);
  function shiftMonth(key, delta) {
    const [y, m] = key.split('-').map(Number);
    const d = new Date(y, m - 1 + delta, 1);
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
  }
  const monthLabel = (key, short) => {
    const [y, m] = key.split('-').map(Number);
    return new Date(y, m - 1, 1).toLocaleDateString('en-IN', short ? { month: 'short' } : { month: 'long', year: 'numeric' });
  };

  /* ---------- money / sizes ---------- */
  const CURRENCIES = { INR: '₹ Indian Rupee (INR)', USD: '$ US Dollar (USD)', EUR: '€ Euro (EUR)', GBP: '£ Pound (GBP)', AED: 'AED Dirham', CAD: 'CAD Dollar', AUD: 'AUD Dollar' };
  function fmtMoney(n, decimals) {
    const cur = M.settings ? M.settings.get('currency', 'INR') : 'INR';
    try {
      return new Intl.NumberFormat(cur === 'INR' ? 'en-IN' : undefined, { style: 'currency', currency: cur, maximumFractionDigits: decimals == null ? 0 : decimals }).format(Number(n) || 0);
    } catch (e) { return String(Math.round(Number(n) || 0)); }
  }
  const fmtCompact = (n) => new Intl.NumberFormat('en-IN', { notation: 'compact', maximumFractionDigits: 1 }).format(Number(n) || 0);
  function fmtBytes(b) {
    b = Number(b) || 0;
    if (b < 1024) return `${b} B`;
    if (b < 1048576) return `${(b / 1024).toFixed(0)} KB`;
    return `${(b / 1048576).toFixed(1)} MB`;
  }

  /* ---------- misc ---------- */
  function debounce(fn, ms) {
    let t;
    return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); };
  }
  function saveBlob(blob, name) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = cleanFilename(name);
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }
  /* CSV cells that start with = + - @ are prefixed so spreadsheets don't run them as formulas. */
  function csvCell(v) {
    let s = String(v == null ? '' : v);
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  const toCSV = (rows) => rows.map((r) => r.map(csvCell).join(',')).join('\r\n');
  const sum = (arr, f) => arr.reduce((s, x) => s + (f ? f(x) : x), 0);
  const by = (f, dir = 1) => (a, b) => (f(a) > f(b) ? dir : f(a) < f(b) ? -dir : 0);

  /* ---------- device-local settings (never synced; no secrets stored except the PIN hash) ---------- */
  const SKEY = 'mfv.settings';
  let cache = null;
  function readSettings() {
    if (cache) return cache;
    try { cache = JSON.parse(localStorage.getItem(SKEY) || '{}') || {}; } catch (e) { cache = {}; }
    return cache;
  }
  M.settings = {
    get(k, d) { const v = readSettings()[k]; return v === undefined ? d : v; },
    set(k, v) {
      const s = readSettings();
      if (v === undefined) delete s[k]; else s[k] = v;
      try { localStorage.setItem(SKEY, JSON.stringify(s)); } catch (e) { /* storage disabled */ }
    }
  };

  /* ---------- constants ---------- */
  const C = {
    relations: ['Father', 'Mother', 'Son', 'Daughter', 'Husband', 'Wife', 'Grandfather', 'Grandmother', 'Brother', 'Sister', 'Uncle', 'Aunt', 'Cousin', 'Other'],
    bloodGroups: ['', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'Unknown'],
    colors: ['#6366f1', '#ec4899', '#f59e0b', '#10b981', '#0ea5e9', '#8b5cf6', '#ef4444', '#14b8a6'],
    docCategories: [
      { id: 'identity', label: 'Identity', icon: '🪪', hint: 'Aadhaar, PAN, Passport, Voter ID, Driving licence' },
      { id: 'education', label: 'Education', icon: '🎓', hint: 'Marksheets, degrees, certificates' },
      { id: 'financial', label: 'Bank & Financial', icon: '🏦', hint: 'Bank, FD, mutual funds, loans' },
      { id: 'insurance', label: 'Insurance', icon: '🛡️', hint: 'Health, life, vehicle policies' },
      { id: 'property', label: 'Property & Legal', icon: '🏠', hint: '7/12 extract, agreements, wills' },
      { id: 'vehicle', label: 'Vehicle', icon: '🚗', hint: 'RC book, PUC, service records' },
      { id: 'employment', label: 'Work & Tax', icon: '💼', hint: 'Offer letters, Form 16, ITR' },
      { id: 'travel', label: 'Travel & Visa', icon: '✈️', hint: 'Visas, tickets, permits' },
      { id: 'medical', label: 'Medical', icon: '🩺', hint: 'Also see the Health tab' },
      { id: 'other', label: 'Other', icon: '📄', hint: '' }
    ],
    recordTypes: ['Doctor visit', 'Lab report', 'Prescription', 'Vaccination', 'Scan / X-ray', 'Surgery / Procedure', 'Hospitalization', 'Dental', 'Eye check-up', 'Check-up / Vitals', 'Other'],
    milestoneCats: [
      { id: 'birth', label: 'Birth & Naming', icon: '👶' },
      { id: 'first', label: 'First time', icon: '🌟' },
      { id: 'birthday', label: 'Birthday', icon: '🎂' },
      { id: 'school', label: 'School & Learning', icon: '🎓' },
      { id: 'achievement', label: 'Achievement', icon: '🏆' },
      { id: 'talent', label: 'Hobby & Talent', icon: '🎨' },
      { id: 'festival', label: 'Festival & Ceremony', icon: '🪔' },
      { id: 'travel', label: 'Travel', icon: '✈️' },
      { id: 'health', label: 'Health', icon: '💉' },
      { id: 'memory', label: 'Special memory', icon: '💖' }
    ],
    milestoneIdeas: ['First smile', 'First time rolling over', 'First tooth', 'First word', 'First steps', 'Naming ceremony (Namkaran)', 'Annaprashan (first rice)', 'First haircut', 'First day at school', 'Learned to ride a cycle', 'Learned to swim', 'First prize', 'Stage performance'],
    albums: ['Birthdays', 'Festivals', 'School', 'Travel', 'Family time', 'Daily moments'],
    expenseCats: [
      { id: 'Groceries', icon: '🛒' }, { id: 'Rent / EMI', icon: '🏠' }, { id: 'Utilities', icon: '💡' },
      { id: 'Education', icon: '🎓' }, { id: 'Healthcare', icon: '🩺' }, { id: 'Transport & Fuel', icon: '⛽' },
      { id: 'Dining & Fun', icon: '🍽️' }, { id: 'Shopping', icon: '🛍️' }, { id: 'Insurance', icon: '🛡️' },
      { id: 'Travel', icon: '✈️' }, { id: 'Gifts & Donations', icon: '🎁' }, { id: 'Home & Maintenance', icon: '🔧' },
      { id: 'Other', icon: '🧾' }
    ],
    incomeCats: [
      { id: 'Salary', icon: '💼' }, { id: 'Business', icon: '🏪' }, { id: 'Rent received', icon: '🏘️' },
      { id: 'Interest & Dividends', icon: '📈' }, { id: 'Farming', icon: '🌾' }, { id: 'Other', icon: '💰' }
    ],
    savingCats: [
      { id: 'SIP / Mutual Funds', icon: '📊' }, { id: 'FD / RD', icon: '🏦' }, { id: 'PPF / EPF', icon: '🧓' },
      { id: 'Gold', icon: '🪙' }, { id: 'Emergency fund', icon: '🆘' }, { id: 'Child education fund', icon: '🎓' }, { id: 'Other', icon: '🐷' }
    ],
    goalIcons: ['🎯', '🏠', '🚗', '🎓', '✈️', '💍', '🆘', '🏥', '📱', '🪙']
  };
  const catIcon = (list, id) => (list.find((c) => c.id === id) || { icon: '•' }).icon;

  Object.assign(M, {
    VERSION: '2026.11.25-c', // shown at the bottom of Settings so you can tell which version is loaded
    SafeHtml, esc, raw, html, safeUrl, safeColor, safeNum, uid, initials, cleanFilename, clip,
    pad, isoOf, todayISO, parseISO, fmtDate, ageOf, ageText, ageAt, nextAnnual, daysFromToday, daysLabel,
    monthKey, shiftMonth, monthLabel, CURRENCIES, fmtMoney, fmtCompact, fmtBytes, debounce, saveBlob,
    toCSV, sum, by, C, catIcon
  });
})();
