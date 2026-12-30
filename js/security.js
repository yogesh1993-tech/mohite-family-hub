/*
 * App lock (PIN).
 * HONEST NOTE: this is a privacy screen for the app UI, not encryption. It keeps family members
 * and passers-by out. Real protection of your files comes from your Google account (2-step
 * verification) and from keeping your device locked. The PIN is never stored - only a salted
 * PBKDF2 hash (310,000 iterations) on this device.
 */
(function () {
  'use strict';
  const M = window.MFV;
  const KEY = 'mfv.lock', OUT = 'mfv.lockout';
  const ITER = 310000;
  const enc = new TextEncoder();
  let idleTimer = null;
  let unlocked = false;

  const b64 = (buf) => { let s = ''; new Uint8Array(buf).forEach((b) => { s += String.fromCharCode(b); }); return btoa(s); };
  const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  const supported = () => !!(window.crypto && crypto.subtle);

  async function derive(pin, salt, iter) {
    const key = await crypto.subtle.importKey('raw', enc.encode(pin), 'PBKDF2', false, ['deriveBits']);
    return crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iter }, key, 256);
  }
  function readLock() { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } }
  function readOut() { try { return JSON.parse(localStorage.getItem(OUT) || '{}') || {}; } catch (e) { return {}; } }
  function same(a, b) { // constant-time compare
    if (a.length !== b.length) return false;
    let r = 0;
    for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
    return r === 0;
  }

  const Sec = (M.security = {
    supported,
    hasPin() { const l = readLock(); return !!(l && l.hash && l.salt); },
    async setPin(pin) {
      if (!supported()) throw new Error('This browser cannot create a secure PIN. Use https:// or localhost.');
      if (!/^\d{6,12}$/.test(pin)) throw new Error('Use 6 to 12 digits.');
      if (/^(\d)\1+$/.test(pin) || '0123456789012345'.includes(pin) || '9876543210987654'.includes(pin)) throw new Error('That PIN is too easy to guess. Pick a less obvious one.');
      const salt = crypto.getRandomValues(new Uint8Array(16));
      const hash = b64(await derive(pin, salt, ITER));
      localStorage.setItem(KEY, JSON.stringify({ salt: b64(salt), hash, iter: ITER }));
      localStorage.removeItem(OUT);
      Sec.bump();
    },
    async verify(pin) {
      const o = readOut();
      if (o.until && Date.now() < o.until) return { ok: false, wait: Math.ceil((o.until - Date.now()) / 1000) };
      const l = readLock();
      if (!l) return { ok: true };
      const hash = b64(await derive(pin, unb64(l.salt), l.iter || ITER));
      if (same(hash, l.hash)) { localStorage.removeItem(OUT); return { ok: true }; }
      const fails = (o.fails || 0) + 1;
      const wait = fails >= 5 ? Math.min(900, 30 * 2 ** (fails - 5)) : 0; // 30s, 60s, 2m ... capped at 15 min
      localStorage.setItem(OUT, JSON.stringify({ fails, until: wait ? Date.now() + wait * 1000 : 0 }));
      return { ok: false, wait };
    },
    get isUnlocked() { return unlocked; },
    minutes() { return M.settings.get('autolock', 5); },

    /* ---- lock screen ---- */
    lock() {
      // A PIN is required: with none saved yet, this same screen asks the user to create one.
      const setup = !Sec.hasPin();
      unlocked = false;
      clearTimeout(idleTimer);
      document.body.classList.add('locked');
      M.ui && M.ui.closeAllModals();
      const app = document.getElementById('app');
      app.hidden = true;
      document.getElementById('view').innerHTML = '';
      M.files && M.files.releaseUrls();
      const lock = document.getElementById('lock');
      lock.hidden = false;
      document.getElementById('lock-pin').value = '';
      document.getElementById('lock-error').textContent = supported() ? '' : 'Open the app with its https:// address to use a PIN.';
      const pin2 = document.getElementById('lock-pin2');
      pin2.value = '';
      pin2.hidden = !setup;
      pin2.required = setup;
      document.getElementById('lock-msg').textContent = setup ? 'Create a PIN (6 to 12 digits) to protect this device' : 'Enter your family PIN to open the vault';
      document.querySelector('#lock-form button[type=submit]').textContent = setup ? 'Save PIN' : 'Unlock';
      document.getElementById('lock-forgot').hidden = setup;
      setTimeout(() => document.getElementById('lock-pin').focus(), 50);
    },
    unlock() {
      unlocked = true;
      document.body.classList.remove('locked');
      document.getElementById('lock').hidden = true;
      document.getElementById('app').hidden = false;
      Sec.bump();
      M.bus.emit('unlocked');
    },
    bump() {
      clearTimeout(idleTimer);
      const m = Sec.minutes();
      if (!unlocked || !m) return;
      idleTimer = setTimeout(() => Sec.lock(), m * 60000);
    },
    init() {
      const form = document.getElementById('lock-form');
      const err = document.getElementById('lock-error');
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        err.textContent = '';
        const btn = form.querySelector('button[type=submit]');
        btn.disabled = true;
        const pin = document.getElementById('lock-pin').value;
        const setup = !Sec.hasPin();
        try {
          if (setup) {
            if (pin !== document.getElementById('lock-pin2').value) throw new Error('The two PINs do not match.');
            await Sec.setPin(pin);
            Sec.unlock();
          } else {
            const r = await Sec.verify(pin);
            if (r.ok) Sec.unlock();
            else {
              err.textContent = r.wait ? `Too many attempts. Try again in ${r.wait} seconds.` : 'Incorrect PIN.';
              document.getElementById('lock-pin').value = '';
            }
          }
        } catch (ex) { err.textContent = setup ? ex.message : 'Could not verify PIN.'; }
        btn.disabled = false;
      });
      document.getElementById('lock-forgot').addEventListener('click', async () => {
        const ok = await M.ui.confirm({
          title: 'Reset the app lock?',
          message: 'For safety there is no bypass. To reset, this device\'s saved data (including files saved ONLY on this device) is erased, Google Drive is disconnected and you create a new PIN. If you use Drive sync, connect again and choose your account to get your data back.',
          confirmLabel: 'Erase this device & reset', danger: true
        });
        if (!ok) return;
        M.drive.disconnect();
        M.settings.set('askAccount', true); // next Google sign-in must show the account chooser
        await M.store.eraseAll();
        // remove the PIN only after the data is gone, so an interrupted reset stays locked
        localStorage.removeItem(KEY);
        localStorage.removeItem(OUT);
        Sec.lock();
      });
      ['pointerdown', 'keydown', 'touchstart'].forEach((ev) => document.addEventListener(ev, () => { if (unlocked) Sec.bump(); }, { passive: true }));
    }
  });
})();
