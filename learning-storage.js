/* Shark Academy's journal and Chinese practice share a database, not a quota
   with the small preferences and rewards kept in Web Storage. */
(function(root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory;
  else root.SharkStorage = factory(root);
})(globalThis, function createLearningStorage(win) {
  'use strict';
  const KEY = 'pokemath_learning_v1', CHINESE = 'family.huawen.v1.jonah';
  const DB = 'shark-academy-learning', BOOK = 'sessions', STATE = 'state';
  let db, opening, legacyInvalid = false, readFailed = false;
  const known = new Map();
  const clone = typeof structuredClone === 'function' ? structuredClone : x=>JSON.parse(JSON.stringify(x));
  let lastMeta = '';
  function connect() {
    if (db) return Promise.resolve(db);
    if (opening) return opening;
    opening = new Promise((resolve, reject) => {
      const req = win.indexedDB.open(DB, 1);
      let closed = false;
      const fail = () => { closed = true; clearTimeout(timer); reject(Error('Cannot open learning database')); };
      const timer = setTimeout(fail, 5000);
      req.onblocked = req.onerror = fail;
      req.onupgradeneeded = () => {
        req.result.createObjectStore(BOOK, {keyPath:'id'});
        req.result.createObjectStore(STATE);
      };
      req.onsuccess = () => {
        clearTimeout(timer);
        if (closed) { req.result.close(); return; }
        db = req.result;
        const connection = db;
        db.onversionchange = db.onclose = () => {
          connection.close();
          if (db === connection) { db = null; known.clear(); lastMeta = ''; }
        };
        resolve(db);
      };
    }).finally(() => { opening = null; });
    return opening;
  }
  // Only a completed transaction is a save. A successful put can still be rolled back.
  function transaction(names, mode, work) {
    return new Promise((resolve, reject) => {
      const tx = db.transaction(names, mode);
      let result;
      // Opening can succeed even if a subsequent read stalls. A timeout must
      // leave the original records in place and must never acknowledge a write.
      const timer=setTimeout(()=>{
        try{tx.abort();}catch(_){}
        reject(Error('The learning database took too long to respond'));
      },mode==='readonly'?5000:20000);
      tx.oncomplete = () => {clearTimeout(timer);resolve(result);};
      tx.onabort = () => {clearTimeout(timer);reject(tx.error || Error('Learning transaction aborted'));};
      try { result = work(tx); } catch (e) { clearTimeout(timer);tx.abort();reject(e); }
    });
  }

  function metadata(data) {
    return {lastSync:data.lastSync||0,goalShown:data.goalShown||{},breakShown:data.breakShown||{},bonusDay:data.bonusDay||null};
  }
  function combineMeta(a, b) {
    return {lastSync:Math.max(a?.lastSync||0,b.lastSync||0),
      goalShown:{...a?.goalShown,...b.goalShown},breakShown:{...a?.breakShown,...b.breakShown},
      bonusDay:[a?.bonusDay,b.bonusDay].filter(Boolean).sort().pop()||null};
  }
  function parseLegacy(raw) {
    const data = JSON.parse(raw);
    if (!data?.sessions || typeof data.sessions !== 'object' || Array.isArray(data.sessions) ||
        (data.dirty != null && !Array.isArray(data.dirty)) ||
        Object.entries(data.sessions).some(([id,s]) => !s || s.id !== id || !Number.isFinite(s.rev) || !s.days))
      throw Error('Unrecognized journal');
    return data;
  }
  const tag = (s, pending) => s.rev + ':' + !!pending;
  async function readJournal(ids) {
    const result = await transaction([BOOK,STATE], 'readonly', tx => {
      const store = tx.objectStore(BOOK);
      return {rows:ids ? ids.map(id=>store.get(id)) : store.getAll(), meta:tx.objectStore(STATE).get('journal')};
    });
    const rows = ids ? result.rows.map(r=>r.result).filter(Boolean) : result.rows.result;
    const data = {...metadata(result.meta.result||{}), sessions:{}, dirty:[]};
    for (const row of rows) {
      data.sessions[row.id] = row.session;
      if (row.pending) data.dirty.push(row.id);
      known.set(row.id,tag(row.session,row.pending));
    }
    lastMeta = JSON.stringify(metadata(data));
    return data;
  }
  // Compare revisions in the transaction, so a sleeping tab cannot roll back a
  // session. Pending uploads are independent of whether a local save succeeded.
  function putJournal(data, migrating=false) {
    const dirty = new Set(data.dirty), meta = metadata(data), stamp = JSON.stringify(meta);
    const rows = [];
    for (const [id,s] of Object.entries(data.sessions)) {
      const pending = dirty.has(id);
      if (migrating || known.get(id) !== tag(s,pending))
        rows.push({id,session:clone(s),pending});
    }
    if (!rows.length && stamp === lastMeta && !migrating) return Promise.resolve([]);
    const changed = [];
    return transaction([BOOK,STATE], 'readwrite', tx => {
      const book = tx.objectStore(BOOK), state = tx.objectStore(STATE);
      for (const row of rows) {
        const req = book.get(row.id);
        req.onsuccess = () => {
          const old = req.result;
          if (old && old.session.rev > row.session.rev) return;
          if (old && old.session.rev === row.session.rev) {
            // Only a tab which saw the pending revision can acknowledge it.
            if (migrating || known.get(row.id) !== tag(old.session,true))
              row.pending ||= old.pending;
            row.session = old.session;
            if (old.pending === row.pending) return;
          }
          book.put(row);
          changed.push(row.id);
        };
      }
      const prev = state.get('journal');
      prev.onsuccess = () => state.put(combineMeta(prev.result,meta),'journal');
      return changed;
    }).then(ids => {
      for (const r of rows) known.set(r.id,tag(r.session,r.pending));
      lastMeta = stamp;
      return ids;
    });
  }
  // Also used by the standalone recovery page. Never touch the lesson in
  // the other tab. Do not remove a legacy copy that changed during migration.
  async function migrate(raw) {
    if (raw === undefined) raw = win.localStorage.getItem(KEY);
    const old = raw == null ? null : parseLegacy(raw);
    await connect();
    if (old) await putJournal(old,true);
    const data = await readJournal();
    let moved = false;
    if (old) {
      const pending = new Set(data.dirty), dirty = new Set(old.dirty);
      const verified = Object.entries(old.sessions).every(([id,s]) => {
        const copy = data.sessions[id];
        return copy && (copy.rev > s.rev || (copy.rev === s.rev &&
          JSON.stringify(copy) === JSON.stringify(s) && (!dirty.has(id) || pending.has(id))));
      });
      const flagsSaved = ['goalShown','breakShown'].every(key =>
        Object.keys(old[key]||{}).every(k=>!old[key][k] || data[key][k]));
      if (verified && flagsSaved && data.lastSync >= (old.lastSync||0) && win.localStorage.getItem(KEY) === raw) {
        win.localStorage.removeItem(KEY);
        moved = true;
      }
    }
    if (Object.keys(data.sessions).length) {
      try { win.localStorage.setItem('pokemath_journal_database','1'); } catch (_) {}
    }
    return {data,moved,hadLegacy:!!old};
  }
  async function loadJournal() {
    let raw = null, old;
    try { raw = win.localStorage.getItem(KEY); } catch (_) {}
    if (raw != null) {
      try { old = parseLegacy(raw); } catch (_) { legacyInvalid = true; }
    }
    try { return (await migrate(old ? raw : null)).data; }
    catch (_) {
      // Local-only browsers can still use the original save format. If the
      // database opened but its migration failed, preserve both histories.
      if (db) {
        readFailed = true;
        try {
          const data = await readJournal();
          for (const [id,s] of Object.entries(old?.sessions||{}))
            if (!data.sessions[id] || data.sessions[id].rev < s.rev) data.sessions[id]=s;
          return {...data,...combineMeta(data,old||{}),dirty:[...new Set([...data.dirty,...(old?.dirty||[])])]};
        } catch (_) {}
      }
      try { if (win.localStorage.getItem('pokemath_journal_database')) readFailed = true; } catch (_) {}
      return old || {};
    }
  }
  let channel;
  function listen(callback) {
    if (!win.BroadcastChannel) return;
    try {
      channel = new win.BroadcastChannel(DB);
      channel.onmessage = async ({data}) => {
        if (db && Array.isArray(data)) {
          try { callback(await readJournal(data)); } catch (_) {}
        }
      };
    } catch (_) {}
  }
  function saveJournal(data) {
    function fallback() {
      if (legacyInvalid || readFailed) throw Error('Existing journal needs recovery');
      win.localStorage.setItem(KEY,JSON.stringify(data));
      return 'local';
    }
    if (!db) {
      try { return Promise.resolve(fallback()); } catch (e) { return Promise.reject(e); }
    }
    return putJournal(data).then(ids => {
      if (ids.length) {
        try {
          if (!win.localStorage.getItem('pokemath_journal_database')) win.localStorage.setItem('pokemath_journal_database','1');
        } catch (_) {}
        try { channel?.postMessage(ids); } catch (_) {}
      }
      return 'database';
    },fallback);
  }

  // Keep a synchronous copy for immediate tab closes and older versions.
  // The database remains usable even when another app has filled localStorage.
  const newer = (a,b) => (a?.at||0) > (b?.at||0) ||
    ((a?.at||0)===(b?.at||0) && (a?.savedAt||0) > (b?.savedAt||0));
  async function loadChinese(local) {
    try {
      await connect();
      const req = await transaction([STATE],'readonly',tx => tx.objectStore(STATE).get(CHINESE));
      const copy = req.result;
      if (copy?.v===1 && (!local || newer(copy,local))) return copy;
    } catch (_) {}
    return local;
  }
  async function saveChinese(state) {
    const copy = JSON.parse(JSON.stringify(state));
    let local = false;
    try { win.localStorage.setItem(CHINESE,JSON.stringify(copy)); local = true; } catch (_) {}
    try {
      if (!db) await connect();
      await transaction([STATE],'readwrite',tx => {
        const store = tx.objectStore(STATE), prev = store.get(CHINESE);
        prev.onsuccess = () => { if (!newer(prev.result,copy)) store.put(copy,CHINESE); };
      });
      return 'database';
    } catch (e) {
      if (local) return 'local';
      throw e;
    }
  }
  return {loadJournal,saveJournal,loadChinese,saveChinese,listen,migrate,parseLegacy,newer,
    get damaged(){return legacyInvalid||readFailed;}};
});
