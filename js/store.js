/* App data store: one JSON document, kept in IndexedDB on this device and (optionally) synced to Google Drive. */
(function () {
  'use strict';
  const M = window.MFV;

  /* ---- tiny event bus ---- */
  const handlers = {};
  M.bus = {
    on(evt, fn) { (handlers[evt] = handlers[evt] || []).push(fn); },
    emit(evt, data) { (handlers[evt] || []).forEach((f) => { try { f(data); } catch (e) { console.error(e); } }); }
  };

  const emptyDB = () => ({
    v: 1,
    updatedAt: null,
    family: { name: 'Mohite Family', tagline: 'Together we grow, together we glow' },
    people: [], documents: [], records: [], milestones: [], photos: [], growth: [], events: [],
    finance: { txns: [], goals: [], budget: 0 },
    legacy: { motto: '', story: '', facts: {}, timeline: [], traditions: [], values: [], heirlooms: [] }
  });

  /* ---- validation / normalisation (also used for imported + Drive data, which is untrusted input) ---- */
  const DATA_IMG = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;
  const str = (v, n = 500) => (typeof v === 'string' ? v.slice(0, n) : '');
  const strArr = (v, n = 60) => (Array.isArray(v) ? v.map((x) => str(x, n)).filter(Boolean).slice(0, 60) : []);
  /** A https/http link on google.com (Drive folder links), or '' */
  const googleLink = (u) => { const s = M.safeUrl(u); try { return s && /(^|\.)google\.com$/.test(new URL(s).hostname) ? s : ''; } catch (e) { return ''; } };
  const withId = (arr) => (Array.isArray(arr) ? arr.filter((x) => x && typeof x === 'object' && x.id != null).map((x) => ({ ...x, id: String(x.id).slice(0, 64) })) : []);

  function cleanAtt(a) {
    if (!a || typeof a !== 'object') return null;
    const storage = ['drive', 'local', 'link'].includes(a.storage) ? a.storage : null;
    if (!storage) return null;
    return {
      id: str(a.id, 64) || M.uid(),
      name: str(a.name, 160) || 'file',
      mime: str(a.mime, 100) || 'application/octet-stream',
      size: M.safeNum(a.size),
      storage,
      driveId: storage === 'drive' && /^[\w-]{5,100}$/.test(a.driveId || '') ? a.driveId : undefined,
      acct: (storage === 'drive' || storage === 'link') && /^[^\s@]{1,64}@[^\s@]{1,100}$/.test(a.acct || '') ? a.acct.toLowerCase() : undefined,
      url: storage === 'link' ? M.safeUrl(a.url) : undefined,
      thumb: DATA_IMG.test(a.thumb || '') ? a.thumb : undefined
    };
  }
  const cleanAtts = (arr) => (Array.isArray(arr) ? arr.map(cleanAtt).filter(Boolean).slice(0, 30) : []);

  function normalize(raw) {
    const d = emptyDB();
    if (!raw || typeof raw !== 'object') return d;
    d.updatedAt = typeof raw.updatedAt === 'string' ? raw.updatedAt : null;
    if (raw.family && typeof raw.family === 'object') {
      d.family.name = str(raw.family.name, 80) || d.family.name;
      d.family.tagline = str(raw.family.tagline, 160);
    }
    d.people = withId(raw.people).map((p) => ({
      ...p,
      avatar: DATA_IMG.test(p.avatar || '') ? p.avatar : null,
      gmail: /^[^\s@]{1,64}@[^\s@]{1,100}$/.test(p.gmail || '') ? p.gmail.toLowerCase() : '',
      driveFolder: googleLink(p.driveFolder),
      skills: strArr(p.skills), hobbies: strArr(p.hobbies), languages: strArr(p.languages),
      achievements: withId(p.achievements),
      health: p.health && typeof p.health === 'object' ? p.health : {}
    }));
    d.documents = withId(raw.documents).map((x) => ({ ...x, files: cleanAtts(x.files) }));
    d.records = withId(raw.records).map((x) => ({ ...x, files: cleanAtts(x.files) }));
    d.milestones = withId(raw.milestones).map((x) => ({ ...x, photo: cleanAtt(x.photo) }));
    d.photos = withId(raw.photos).map((x) => ({ ...x, file: cleanAtt(x.file) })).filter((x) => x.file);
    d.growth = withId(raw.growth);
    d.events = withId(raw.events);
    if (raw.finance && typeof raw.finance === 'object') {
      d.finance.txns = withId(raw.finance.txns).map((t) => ({ ...t, amount: M.safeNum(t.amount) }));
      d.finance.goals = withId(raw.finance.goals);
      d.finance.budget = M.safeNum(raw.finance.budget);
    }
    if (raw.legacy && typeof raw.legacy === 'object') {
      const l = raw.legacy;
      d.legacy.motto = str(l.motto, 200);
      d.legacy.story = str(l.story, 8000);
      d.legacy.facts = l.facts && typeof l.facts === 'object' ? Object.fromEntries(Object.entries(l.facts).slice(0, 20).map(([k, v]) => [str(k, 40), str(v, 300)])) : {};
      ['timeline', 'traditions', 'values', 'heirlooms'].forEach((k) => { d.legacy[k] = withId(l[k]); });
    }
    return d;
  }

  async function persist() {
    try {
      await M.idb.put('kv', 'db', S.db);
    } catch (e) {
      console.error(e);
      if (M.ui) M.ui.toast('Could not save on this device (storage full or blocked).', { type: 'error' });
    }
  }

  function resolve(path) {
    const parts = path.split('.');
    let o = S.db;
    for (let i = 0; i < parts.length - 1; i++) o = o[parts[i]];
    return [o, parts[parts.length - 1]];
  }

  const S = (M.store = {
    db: emptyDB(),
    emptyDB,
    normalize,

    async load() {
      try { S.db = normalize(await M.idb.get('kv', 'db')); } catch (e) { S.db = emptyDB(); }
    },
    /** Call after mutating S.db directly. */
    commit(silent) {
      S.db.updatedAt = new Date().toISOString();
      persist();
      if (!silent) M.bus.emit('change');
      M.bus.emit('dirty');
    },
    replace(newDb) { // used when adopting Drive / imported data (keeps its own updatedAt)
      S.db = normalize(newDb);
      persist();
      M.bus.emit('change');
    },
    list(path) { const [o, k] = resolve(path); return o[k]; },
    get(path, id) { return S.list(path).find((x) => x.id === id) || null; },
    add(path, item) {
      item.id = item.id || M.uid();
      item.createdAt = item.createdAt || new Date().toISOString();
      S.list(path).push(item);
      S.commit();
      return item;
    },
    update(path, id, patch) {
      const it = S.get(path, id);
      if (!it) return null;
      Object.assign(it, patch, { updatedAt: new Date().toISOString() });
      S.commit();
      return it;
    },
    remove(path, id) {
      const l = S.list(path);
      const i = l.findIndex((x) => x.id === id);
      if (i < 0) return null;
      const [it] = l.splice(i, 1);
      S.commit();
      return it;
    },
    person(id) { return S.db.people.find((p) => p.id === id) || null; },
    members() { return S.db.people.filter((p) => p.core); },
    isEmpty() { const d = S.db; return !d.people.length && !d.documents.length && !d.finance.txns.length && !d.records.length; },

    /** Remove a person and everything that belongs to them. Returns the attachments that must be purged. */
    removePerson(id) {
      const d = S.db;
      const atts = [];
      d.documents.filter((x) => x.memberId === id).forEach((x) => atts.push(...x.files));
      d.records.filter((x) => x.memberId === id).forEach((x) => atts.push(...x.files));
      d.milestones.filter((x) => x.memberId === id && x.photo).forEach((x) => atts.push(x.photo));
      d.photos.filter((x) => x.memberId === id).forEach((x) => atts.push(x.file));
      ['documents', 'records', 'milestones', 'photos', 'growth'].forEach((k) => { d[k] = d[k].filter((x) => x.memberId !== id); });
      d.events.forEach((e) => { if (e.memberId === id) e.memberId = ''; });
      d.people = d.people.filter((p) => p.id !== id);
      d.people.forEach((p) => {
        if (p.fatherId === id) p.fatherId = '';
        if (p.motherId === id) p.motherId = '';
        if (p.spouseId === id) p.spouseId = '';
      });
      S.commit();
      return atts;
    },
    /** Every attachment currently referenced by the data (used by "move local files to Drive"). */
    allAttachments() {
      const d = S.db, out = [];
      d.documents.forEach((x) => x.files.forEach((a) => out.push({ att: a, owner: x.memberId })));
      d.records.forEach((x) => x.files.forEach((a) => out.push({ att: a, owner: x.memberId })));
      d.milestones.forEach((x) => { if (x.photo) out.push({ att: x.photo, owner: x.memberId }); });
      d.photos.forEach((x) => out.push({ att: x.file, owner: x.memberId }));
      return out;
    },

    exportJSON() { return JSON.stringify({ ...S.db, exportedAt: new Date().toISOString(), app: 'mohite-family-hub' }, null, 2); },
    importJSON(text) {
      let raw;
      try { raw = JSON.parse(text); } catch (e) { throw new Error('That file is not valid JSON.'); }
      if (!raw || typeof raw !== 'object' || !Array.isArray(raw.people)) throw new Error('This does not look like a Mohite Family Hub backup.');
      S.replace(raw);
      S.commit();
    },
    async eraseAll() {
      await M.idb.clear('kv');
      await M.idb.clear('files');
      S.db = emptyDB();
      M.bus.emit('change');
    }
  });
})();
