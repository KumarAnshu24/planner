/* Cloud sync through Supabase.
   The whole planner is one JSON document per user (table `planner`).
   Every local change stamps S._ts; the newer copy wins. Changes from other
   devices arrive instantly over Supabase Realtime, with a pull on focus as a fallback. */
'use strict';
(() => {
  const CFG = window.PLANNER_CONFIG || {};
  const META_KEY = 'webPlanner.syncMeta';
  const enabled = !!(CFG.supabaseUrl && CFG.supabaseAnonKey);
  const st = { client: null, user: null, status: enabled ? 'starting' : 'off', msg: '', last: null, pushT: null, channel: null, pending: null, pushing: false, again: false, sent: '', email: '', needRender: false };

  const meta = () => { try { return JSON.parse(localStorage.getItem(META_KEY)) || {}; } catch (e) { return {}; } };
  const setMeta = (m) => { try { localStorage.setItem(META_KEY, JSON.stringify({ ...meta(), ...m })); } catch (e) { /* ignore */ } };
  const set = (status, msg = '') => { st.status = status; st.msg = msg; render(); };

  /* ---------- UI ---------- */
  const BADGE = {
    starting: ['busy', 'Connecting'], 'signed-out': ['out', 'Sign in to sync'], syncing: ['busy', 'Saving…'],
    synced: ['ok', 'Synced'], offline: ['warn', 'Offline'], error: ['err', 'Sync error'],
  };
  function render() {
    const b = $('#syncBadge');
    if (b) {
      const m = BADGE[st.status];
      b.hidden = !m;
      if (m) {
        b.className = 'sync-badge ' + m[0];
        b.innerHTML = `<i></i><span>${m[1]}</span>`;
        b.title = st.user ? `Synced as ${st.user.email}` : 'Cloud sync — open the Me tab';
      }
    }
    const c = $('#syncCard');
    if (c) c.innerHTML = cardHTML();
  }
  function cardHTML() {
    const h = (right) => head('web', 'Sync across devices', right);
    if (!enabled) {
      return h('<span class="sub">not set up</span>') + `<p class="sub">Your data is only in this browser. To sync between devices, add your Supabase keys to <b>js/config.js</b> (see README).</p>`;
    }
    if (location.protocol === 'file:') {
      return h('<span class="sub">needs the web version</span>') + `<p class="sub">Sign-in links can’t open a file on disk. Use the online version (GitHub Pages) or a local server such as <b>http://localhost:8000</b>.</p>`;
    }
    if (!st.user) {
      return h(`<span class="sub">${st.status === 'starting' ? 'connecting…' : 'signed out'}</span>`) +
        `<p class="sub" style="margin:0 0 10px">Sign in with your email to keep this planner the same on your MacBook, phone and any other device. You’ll get a one-tap sign-in link — no password.</p>
        <div class="sync-row"><input class="in" id="syncEmail" type="email" autocomplete="email" placeholder="you@example.com" value="${esc(st.email)}" data-in="sync-email" data-enter="sync-send">
        <button class="btn primary" data-act="sync-send">Send link</button></div>
        ${st.sent ? `<p class="sub sync-sent">Link sent to <b>${esc(st.sent)}</b>. Open it on this device (check spam too).</p>` : ''}
        ${st.msg ? `<p class="sub sync-err">${esc(st.msg)}</p>` : ''}`;
    }
    const line = {
      synced: `Synced${st.last ? ' · ' + ago(st.last) : ''}`, syncing: 'Saving…', starting: 'Connecting…',
      offline: 'Offline — changes are kept here and upload when you’re back online.', error: 'Sync error: ' + st.msg,
    }[st.status] || '';
    return h(`<span class="sync-dot ${BADGE[st.status]?.[0] || ''}"></span>`) +
      `<p style="margin:0 0 4px">Signed in as <b>${esc(st.user.email)}</b></p><p class="sub" style="margin:0 0 12px">${esc(line)}</p>
      <div class="sync-row"><button class="btn" data-act="sync-now">↻ Sync now</button><button class="btn ghost" data-act="sync-out">Sign out</button></div>`;
  }

  /* ---------- merge ---------- */
  // Three-way merge: `base` is the last copy this device synced. Whatever changed on only one side
  // is kept; edits to different days/items/fields combine; a true clash on one field goes to the newer side.
  const BASE_KEY = 'webPlanner.syncBase';
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
  const idArr = (a) => Array.isArray(a) && a.every((x) => isObj(x) && typeof x.id === 'string');
  function eq(a, b) {
    if (a === b) return true;
    if (typeof a !== typeof b || !a || !b || typeof a !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false;
    if (Array.isArray(a)) return a.length === b.length && a.every((x, i) => eq(x, b[i]));
    const ka = Object.keys(a), kb = Object.keys(b);
    return ka.length === kb.length && ka.every((k) => Object.prototype.hasOwnProperty.call(b, k) && eq(a[k], b[k]));
  }
  function merge3(base, local, remote, localWins) {
    if (eq(local, remote) || eq(local, base)) return remote;
    if (eq(remote, base)) return local;
    if (isObj(local) && isObj(remote)) {
      const b = isObj(base) ? base : {}, out = {};
      for (const k of new Set([...Object.keys(remote), ...Object.keys(local)])) {
        const inL = k in local, inR = k in remote, inB = k in b;
        if (inL && inR) out[k] = merge3(b[k], local[k], remote[k], localWins);
        else if (inL) { if (!(inB && eq(b[k], local[k]))) out[k] = local[k]; } // other side deleted an unchanged value → drop
        else if (!(inB && eq(b[k], remote[k]))) out[k] = remote[k];
      }
      return out;
    }
    if (idArr(local) && idArr(remote)) { // lists of items with ids (events, to-dos, notes, habits…)
      const bm = new Map((idArr(base) ? base : []).map((x) => [x.id, x]));
      const lm = new Map(local.map((x) => [x.id, x])), rm = new Map(remote.map((x) => [x.id, x]));
      const out = [], seen = new Set();
      const take = (id) => {
        if (seen.has(id)) return; seen.add(id);
        const bx = bm.get(id), l = lm.get(id), r = rm.get(id);
        if (l && r) out.push(merge3(bx, l, r, localWins));
        else if (l) { if (!(bx && eq(bx, l))) out.push(l); }
        else if (r && !(bx && eq(bx, r))) out.push(r);
      };
      local.forEach((x) => { if (!bm.has(x.id) && !rm.has(x.id)) take(x.id); }); // new here → keep at the top
      remote.forEach((x) => take(x.id));
      local.forEach((x) => take(x.id));
      return out;
    }
    return localWins ? local : remote;
  }
  const mergeDocs = (b, l, r) => { const m = merge3(b, l, r, (l._ts || 0) >= (r._ts || 0)); return { ...m, _ts: Math.max(l._ts || 0, r._ts || 0) }; };

  let base = null;
  try { base = JSON.parse(localStorage.getItem(BASE_KEY)); } catch (e) { base = null; }
  const saveBase = (d) => { base = d ? clone(d) : null; try { localStorage.setItem(BASE_KEY, JSON.stringify(base)); } catch (e) { /* ignore */ } };

  /* ---------- core ---------- */
  function fail(err) {
    const offline = !navigator.onLine || /fetch|network/i.test(err?.message || '');
    set(offline ? 'offline' : 'error', offline ? '' : (err?.message || 'unknown error'));
  }
  function markSynced() { st.last = Date.now(); set('synced'); }
  const dirty = () => !!st.pushT || st.pushing;

  function isTyping() {
    const a = document.activeElement;
    return !!(a && a.matches('input:not([type=range]):not([type=file]):not(#syncEmail), textarea'));
  }
  // Replace the in-memory planner, keep it on disk, and redraw — but never yank a field out from under the cursor.
  function setState(doc) {
    S = normalize(clone(doc));
    try { localStorage.setItem(LS_KEY, JSON.stringify(S)); } catch (e) { /* ignore */ }
    if (isTyping()) st.needRender = true; else show(ui.tab);
  }
  document.addEventListener('focusout', () => setTimeout(() => {
    if (st.needRender && !isTyping() && !ui.drag) { st.needRender = false; show(ui.tab); }
  }, 250));
  document.addEventListener('pointerup', () => setTimeout(() => {
    if (st.pending && !ui.drag) { const p = st.pending; st.pending = null; incorporate(p); }
  }, 0));

  // A newer copy arrived from the cloud: fold it into what's here.
  function incorporate(remote) {
    if (!remote || typeof remote !== 'object') return;
    if (ui.drag) { st.pending = remote; return; }
    const merged = base ? mergeDocs(base, S, remote) : remote;
    saveBase(remote);
    if (!eq(merged, S)) setState(merged);
    if (!eq(merged, remote)) queue();
    else if (!dirty()) markSynced();
  }

  const fetchRow = () => st.client.from('planner').select('data').eq('user_id', st.user.id).maybeSingle();

  async function push() {
    if (!st.user) return;
    if (st.pushing) { st.again = true; return; }
    clearTimeout(st.pushT); st.pushT = null;
    st.pushing = true; set('syncing');
    try {
      const snap = clone(S);
      const { data, error } = await fetchRow(); // read-merge-write so another device's latest isn't overwritten
      if (error) throw error;
      const remote = data?.data;
      const doc = remote && base && !eq(remote, base) ? mergeDocs(base, snap, remote) : snap;
      const { error: e2 } = await st.client.from('planner').upsert({ user_id: st.user.id, data: doc, updated_at: new Date().toISOString() });
      if (e2) throw e2;
      saveBase(doc);
      if (!eq(doc, snap)) setState(mergeDocs(snap, S, doc)); // keep edits made while the request was in flight
      if (eq(S, doc)) markSynced(); else queue();
    } catch (err) { fail(err); }
    finally {
      st.pushing = false;
      if (st.again) { st.again = false; push(); }
    }
  }
  function queue() {
    if (!st.user) return;
    if (st.status !== 'syncing') set('syncing');
    clearTimeout(st.pushT);
    st.pushT = setTimeout(push, 1200);
  }

  async function pull(first = false) {
    if (!st.user) return false;
    const { data, error } = await fetchRow();
    if (error) { fail(error); return false; }
    const remote = data?.data;
    if (!remote) { saveBase(null); await push(); if (first) toast('Sync is on. This planner is now saved to your account.'); return true; }
    if (first || !base) {
      if (!S._ts || eq(S, remote) || confirm('You already have a synced planner.\n\nOK = load your synced planner on this device (recommended).\nCancel = keep this device’s data and replace the synced copy with it.')) {
        saveBase(remote); setState(remote); markSynced();
        if (first) toast('Loaded your synced planner.');
      } else { saveBase(remote); S._ts = Date.now() + 1; await push(); }
      return true;
    }
    if (dirty()) { queue(); return true; } // a push is coming; it merges anyway
    incorporate(remote);
    return true;
  }

  function subscribe() {
    if (st.channel) st.client.removeChannel(st.channel);
    st.channel = st.client.channel('planner-' + st.user.id)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'planner', filter: `user_id=eq.${st.user.id}` }, (p) => {
        const d = p.new?.data;
        if (d && !eq(d, base)) incorporate(d);
      })
      .subscribe();
  }

  async function start() {
    const first = meta().user !== st.user.id;
    if (/access_token|error_description/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search + '#' + ui.tab);
    set('syncing');
    st.sent = '';
    if (await pull(first)) { setMeta({ user: st.user.id }); subscribe(); }
  }
  function stop() {
    if (st.channel) { st.client.removeChannel(st.channel); st.channel = null; }
    st.user = null;
    set('signed-out');
  }

  function init() {
    render();
    if (!enabled) return;
    if (!window.supabase?.createClient) { set('offline', ''); toast('Couldn’t load sync — working offline.'); return; }
    st.client = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'implicit', storageKey: 'webPlanner.auth' },
    });
    st.client.auth.onAuthStateChange((event, session) => {
      const u = session?.user || null;
      if (u && (!st.user || st.user.id !== u.id)) { st.user = u; setTimeout(start, 0); }
      else if (!u && st.user) stop();
      else if (!u) set('signed-out');
    });
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && st.user) pull(); });
    window.addEventListener('online', () => { if (st.user) pull(); });
    window.addEventListener('offline', () => { if (st.user) set('offline'); });
    setInterval(() => {
      if (!st.user || document.visibilityState !== 'visible') return;
      if (st.status === 'synced' || st.status === 'offline' || st.status === 'error') pull();
    }, 90 * 1000);
  }

  /* ---------- actions (plug into the app's delegated handlers) ---------- */
  IN['sync-email'] = (t) => { st.email = t.value; };
  A['sync-send'] = async () => {
    const email = ($('#syncEmail')?.value || '').trim();
    if (!/^\S+@\S+\.\S+$/.test(email)) { toast('Enter a valid email address.'); return; }
    st.msg = '';
    const { error } = await st.client.auth.signInWithOtp({ email, options: { emailRedirectTo: location.origin + location.pathname } });
    if (error) { st.msg = error.message; render(); return; }
    st.sent = email; render();
    toast('Sign-in link sent — check your email.');
  };
  ENTER['sync-send'] = () => A['sync-send']();
  A['sync-now'] = async () => { set('syncing'); if (await pull()) toast('Up to date.'); };
  A['sync-out'] = async () => {
    if (!confirm('Sign out? Your planner stays on this device but stops syncing.')) return;
    await st.client.auth.signOut();
    stop();
  };

  window.Sync = { queue, render, push };
  init();
})();
