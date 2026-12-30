/* Tiny promise wrapper around IndexedDB (stores: kv = app data, files = locally saved documents). */
(function () {
  'use strict';
  const M = window.MFV;
  const NAME = 'mohite-family-vault';
  let dbp = null;
  let usingMem = false; // fallback if IndexedDB is blocked (some private-browsing modes)
  const mem = { kv: new Map(), files: new Map() };

  function open() {
    if (dbp) return dbp;
    dbp = new Promise((resolve, reject) => {
      if (!window.indexedDB) return reject(new Error('unavailable'));
      let r;
      try { r = indexedDB.open(NAME, 1); } catch (e) { return reject(new Error('unavailable')); }
      r.onupgradeneeded = () => {
        const d = r.result;
        if (!d.objectStoreNames.contains('kv')) d.createObjectStore('kv');
        if (!d.objectStoreNames.contains('files')) d.createObjectStore('files');
      };
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => reject(new Error('unavailable'));
      r.onblocked = () => reject(new Error('unavailable'));
    });
    return dbp;
  }

  function tx(db, store, mode, fn) {
    return new Promise((resolve, reject) => {
      const t = db.transaction(store, mode);
      let out;
      const rq = fn(t.objectStore(store));
      if (rq) rq.onsuccess = () => { out = rq.result; };
      t.oncomplete = () => resolve(out);
      t.onerror = () => reject(t.error);
      t.onabort = () => reject(t.error || new Error('Storage transaction aborted'));
    });
  }

  async function op(store, mode, idbFn, memFn) {
    if (!usingMem) {
      let db;
      try { db = await open(); } catch (e) { usingMem = true; }
      if (db) return tx(db, store, mode, idbFn);
    }
    return memFn(mem[store]);
  }

  M.idb = {
    get: (s, k) => op(s, 'readonly', (o) => o.get(k), (m) => m.get(k)),
    put: (s, k, v) => op(s, 'readwrite', (o) => o.put(v, k), (m) => { m.set(k, v); }),
    del: (s, k) => op(s, 'readwrite', (o) => o.delete(k), (m) => { m.delete(k); }),
    keys: (s) => op(s, 'readonly', (o) => o.getAllKeys(), (m) => [...m.keys()]),
    clear: (s) => op(s, 'readwrite', (o) => o.clear(), (m) => { m.clear(); }),
    get volatile() { return usingMem; }
  };
})();
