/* Planner 2027 — web-slinger edition. Plain JS, data in localStorage. */
'use strict';

/* ================= helpers ================= */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = (n) => String(n).padStart(2, '0');
const keyOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const fromKey = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (d, n) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() + n); return x; };
const wd = (d) => (d.getDay() + 6) % 7; // Monday = 0
const mondayOf = (d) => addDays(d, -wd(d));
const diffDays = (a, b) => Math.round((fromKey(b) - fromKey(a)) / 864e5);
const uid = () => Math.random().toString(36).slice(2, 10);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const TK = () => keyOf(new Date());
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_FULL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const DAYS_FULL = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const MOODS = ['Rough', 'Low', 'Okay', 'Good', 'Great'];
const ENERGY = ['Empty', 'Low', 'Steady', 'High', 'Full'];
const MOOD_C = ['#3a1117', '#6b141d', '#a3192a', '#e3202d', '#ff6b70'];
const MARKS = [3, 7, 14, 21, 30, 60, 90, 180, 365, 500, 1000];
const AREAS = ['Body', 'Mind', 'Work', 'Money', 'Love', 'Family', 'Fun', 'Growth'];

const fmtTime = (m) => {
  m = ((m % 1440) + 1440) % 1440;
  const h = Math.floor(m / 60), mm = m % 60;
  return `${((h + 11) % 12) + 1}${mm ? ':' + pad(mm) : ''}${h >= 12 ? 'pm' : 'am'}`;
};
const fmtShort = (k) => { const d = fromKey(k); return `${MONTHS[d.getMonth()]} ${d.getDate()}`; };

const svg = (d, extra = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${extra}>${d}</svg>`;
const IC = {
  sun: svg('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'),
  head: svg('<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>'),
  target: svg('<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>'),
  clock: svg('<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>'),
  drop: svg('<path d="M12 2.7s6 6.5 6 11.3a6 6 0 0 1-12 0C6 9.2 12 2.7 12 2.7Z"/>'),
  moon: svg('<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/>'),
  move: svg('<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>'),
  check: svg('<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>'),
  book: svg('<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z"/>'),
  dumbbell: svg('<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/>'),
  smile: svg('<circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01"/>'),
  flame: svg('<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.4-.5-2-1-3-1.1-2.1-.2-4 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.2.4-2.3 1-3.3.5 1.5 1.3 2.8 2.5 2.8Z"/>'),
  pen: svg('<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>'),
  star: svg('<path d="M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1Z"/>'),
  cal: svg('<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>'),
  chart: svg('<path d="M3 3v18h18"/><path d="M7 16v-5M12 16V8M17 16v-9"/>'),
  web: svg('<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="7"/><path d="M12 2v20M2 12h20M4.9 4.9l14.2 14.2M19.1 4.9 4.9 19.1"/>'),
  grid: svg('<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>'),
  note: svg('<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6M8 13h8M8 17h5"/>'),
  user: svg('<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'),
  gear: svg('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/>'),
  data: svg('<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.7-4 3-9 3s-9-1.3-9-3M3 5v14c0 1.7 4 3 9 3s9-1.3 9-3V5"/>'),
  x: svg('<path d="M18 6 6 18M6 6l12 12"/>'),
  up: svg('<path d="M12 19V5M5 12l7-7 7 7"/>'),
  reset: svg('<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>'),
  tick: svg('<path d="M20 6 9 17l-5-5"/>', 'stroke-width="3"'),
  left: svg('<path d="m15 18-6-6 6-6"/>'),
  right: svg('<path d="m9 18 6-6-6-6"/>'),
};

/* ================= the web (drawn, not borrowed) ================= */
function webSVG(size = 400, spokes = 8, rings = 9) {
  const angles = Array.from({ length: spokes }, (_, i) => (i / (spokes - 1)) * (Math.PI / 2));
  let p = '';
  angles.forEach((a) => { p += `M0 0L${(Math.cos(a) * size * 1.02).toFixed(1)} ${(Math.sin(a) * size * 1.02).toFixed(1)}`; });
  for (let r = 1; r <= rings; r++) {
    const rad = (size / rings) * r * (0.92 + ((r * 37) % 10) / 100);
    for (let i = 0; i < spokes - 1; i++) {
      const a1 = angles[i], a2 = angles[i + 1];
      const x1 = Math.cos(a1) * rad, y1 = Math.sin(a1) * rad, x2 = Math.cos(a2) * rad, y2 = Math.sin(a2) * rad;
      const mx = Math.cos((a1 + a2) / 2) * rad * 0.86, my = Math.sin((a1 + a2) / 2) * rad * 0.86;
      p += `M${x1.toFixed(1)} ${y1.toFixed(1)}Q${mx.toFixed(1)} ${my.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
    }
  }
  const s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}"><path d="${p}" fill="none" stroke="white" stroke-width="1.4"/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(s)}")`;
}
document.documentElement.style.setProperty('--web', webSVG());

/* ================= state ================= */
const LS_KEY = 'webPlanner.v1';
const day0 = () => ({ water: 0, sleep: null, move: [], pages: 0, mood: null, energy: null, top3: [{ text: '', done: false }, { text: '', done: false }, { text: '', done: false }], line: '', habits: {} });
function blank() {
  return {
    version: 1, name: 'Kumar', word: 'STEADY',
    goal: { title: '', milestones: [] }, goals: [],
    settings: { waterGoal: 8, moveGoal: 30, readGoal: 20 },
    habits: [], days: {}, events: [], todos: [], brainDump: '', lastSorted: [],
    streaks: [], book: '', wheel: Object.fromEntries(AREAS.map((a) => [a, 5])),
    specialDates: [], notes: [],
  };
}
function normalize(o) {
  const b = blank();
  const s = Object.assign(b, o && typeof o === 'object' ? o : {});
  s.settings = Object.assign(blank().settings, s.settings || {});
  s.wheel = Object.assign(blank().wheel, s.wheel || {});
  s.goal = Object.assign({ title: '', milestones: [] }, s.goal || {});
  if (!Array.isArray(s.goal.milestones)) s.goal.milestones = [];
  ['goals', 'habits', 'events', 'todos', 'lastSorted', 'streaks', 'specialDates', 'notes'].forEach((k) => { if (!Array.isArray(s[k])) s[k] = []; });
  if (!s.days || typeof s.days !== 'object') s.days = {};
  return s;
}
function rng(seed) { return () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; }; }

function sample() {
  const now = new Date(), T = keyOf(now), r = rng(2027), mon = mondayOf(now);
  const s = blank();
  s.sample = true;
  s.goal = { title: 'Run a half marathon', milestones: [
    { text: 'Run 5K without stopping', done: true },
    { text: 'Sign up for a spring race', done: true },
    { text: 'Long run past 10 miles', done: false },
    { text: 'Taper week', done: false },
    { text: 'Race day — 13.1 miles', done: false },
  ] };
  s.goals = [
    { id: uid(), text: 'Read 24 books', done: false },
    { id: uid(), text: 'Save 20% of every paycheck', done: false },
    { id: uid(), text: 'Learn to cook 10 new dishes', done: false },
    { id: uid(), text: 'Visit one new country', done: false },
    { id: uid(), text: 'Call family every Sunday', done: true },
  ];
  s.habits = [
    { id: 'h1', name: 'Move for 30 minutes' },
    { id: 'h2', name: 'Read before bed' },
    { id: 'h3', name: 'Phone down by 10' },
    { id: 'h4', name: 'Plan tomorrow' },
  ];
  const lines = ['Found a great new coffee spot near work.', 'First 8-mile run. Legs are jelly.', 'Mom called just to say hi.', 'Long walk, no podcast. Loved the quiet.', 'Finally fixed the leaky tap.'];
  for (let i = 75; i >= 1; i--) {
    const k = keyOf(addDays(now, -i));
    const d = day0();
    d.water = 4 + Math.floor(r() * 5);
    d.sleep = 6.5 + Math.round(r() * 4) / 2;
    d.move = r() < 0.75 ? [15, r() < 0.6 ? 15 : 5] : [5];
    d.pages = Math.floor(r() * 30);
    if (r() < 0.8) { d.mood = 2 + Math.floor(r() * 4); d.energy = 2 + Math.floor(r() * 4); }
    s.habits.forEach((h) => { d.habits[h.id] = r() < 0.62; });
    if (i <= 6) d.habits.h2 = true;
    if (i <= 3) d.habits.h1 = true;
    if (i <= 5) d.line = lines[i - 1];
    s.days[k] = d;
  }
  const t = day0();
  t.water = 4; t.sleep = 7.5; t.move = [10, 5]; t.mood = 4; t.energy = 3; t.habits = { h1: true };
  t.top3 = [{ text: 'Finish the quarterly report', done: true }, { text: 'Book dentist follow-up', done: false }, { text: '30-minute easy run', done: false }];
  s.days[T] = t;

  const since = keyOf(addDays(mon, -35));
  const ev = (title, start, dur, o = {}) => ({ id: uid(), title, start, dur, important: false, date: since, repeat: null, ...o });
  s.events = [
    ev('Morning pages', 6 * 60 + 15, 30, { repeat: [0, 1, 2, 3, 4] }),
    ev('Gym', 7 * 60, 60, { repeat: [0, 2, 4] }),
    ev('Deep work', 9 * 60, 120, { repeat: [0, 1, 2, 3], important: true }),
    ev('Walk', 12 * 60 + 30, 30, { repeat: [1, 3] }),
    ev('Long run', 8 * 60, 90, { repeat: [6] }),
    ev('Zoom w/ Pam', 14 * 60, 60, { date: keyOf(addDays(mon, 1)) }),
    ev('Dentist', 16 * 60, 45, { date: keyOf(addDays(mon, 2)), important: true }),
    ev('Dinner with friends', 19 * 60 + 30, 120, { date: keyOf(addDays(mon, 4)) }),
    ev('Call Mom', 10 * 60, 30, { date: keyOf(addDays(mon, 5)) }),
    ev('Grocery run', 18 * 60, 45, { date: T }),
  ];
  s.todos = [
    { id: uid(), text: 'Renew passport', done: false },
    { id: uid(), text: 'Return library book', done: false },
    { id: uid(), text: 'Pick up dry cleaning', done: true },
  ];
  s.brainDump = 'haircut fri 11am\nyoga every tue thu 6pm\nbuy flowers\nemail landlord about the heater';
  s.streaks = [
    { id: uid(), name: 'No scrolling in bed', start: keyOf(addDays(now, -5)) },
    { id: uid(), name: 'No sugar on weekdays', start: keyOf(addDays(now, -12)) },
    { id: uid(), name: 'No snooze button', start: keyOf(addDays(now, -2)) },
  ];
  s.book = 'Atomic Habits';
  s.wheel = { Body: 7, Mind: 6, Work: 8, Money: 5, Love: 7, Family: 8, Fun: 4, Growth: 6 };
  const nextSat = addDays(now, ((5 - wd(now)) + 7) % 7 || 7);
  const jan = (m, d) => { let x = new Date(now.getFullYear(), m, d); if (keyOf(x) < T) x = new Date(now.getFullYear() + 1, m, d); return keyOf(x); };
  s.specialDates = [
    { id: uid(), text: 'date night', date: keyOf(nextSat), time: 19 * 60 + 30 },
    { id: uid(), text: "mom's birthday", date: jan(0, 20), time: null },
    { id: uid(), text: 'New Year', date: jan(0, 1), time: null },
  ];
  const ago = (h) => Date.now() - h * 3600e3;
  s.notes = [
    { id: uid(), title: 'Half marathon plan', body: 'Weeks 1–4: build to 20 mi/week\nWeeks 5–8: long run +1 mile each week\nWeeks 9–10: speed work on Tuesdays\nWeek 11: taper\nWeek 12: race!\n\nShoes: replace after 400 miles.', updated: ago(3) },
    { id: uid(), title: 'Gift ideas', body: "Mom — that ceramic teapot from the market\nSam — climbing gym day pass\nPam — a good notebook", updated: ago(28) },
    { id: uid(), title: 'Books queue', body: 'Atomic Habits (reading)\nDeep Work\nThe Midnight Library\nBorn to Run', updated: ago(80) },
  ];
  return s;
}

let S;
try {
  const raw = localStorage.getItem(LS_KEY);
  S = raw ? normalize(JSON.parse(raw)) : sample();
} catch (e) { S = sample(); }

let saveTimer;
function flush() { try { localStorage.setItem(LS_KEY, JSON.stringify(S)); } catch (e) { toast('Could not save — browser storage is full or blocked.'); } }
function save() { S._ts = Date.now(); clearTimeout(saveTimer); saveTimer = setTimeout(flush, 120); window.Sync?.queue(); }
window.addEventListener('beforeunload', flush);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });
flush();

const day = (k) => {
  if (!S.days[k]) S.days[k] = day0();
  const d = S.days[k], z = day0();
  for (const p in z) if (d[p] === undefined || d[p] === null && Array.isArray(z[p])) d[p] = z[p];
  return d;
};
const peek = (k) => S.days[k];

function occ(k) {
  const w = wd(fromKey(k));
  return S.events.filter((e) => (e.repeat && e.repeat.length ? e.repeat.includes(w) && k >= e.date : e.date === k)).sort((a, b) => a.start - b.start);
}

/* ================= natural-language parsing ================= */
const WDN = { mon: 0, monday: 0, tue: 1, tues: 1, tuesday: 1, wed: 2, weds: 2, wednesday: 2, thu: 3, thur: 3, thurs: 3, thursday: 3, fri: 4, friday: 4, sat: 5, saturday: 5, sun: 6, sunday: 6 };
const WD_RE = '(monday|tuesday|wednesday|thursday|friday|saturday|sunday|mon|tues|tue|weds|wed|thurs|thur|thu|fri|sat|sun)';
const MON_IDX = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, sept: 8, oct: 9, nov: 10, dec: 11 };
const MON_RE = '(january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sept|sep|oct|nov|dec)';

function parseNL(raw, ref = new Date()) {
  let s = ' ' + raw.trim() + ' ';
  const out = { title: '', date: null, time: null, repeat: null, dur: null };
  const cut = (re) => { const m = s.match(re); if (m) s = s.slice(0, m.index) + ' ' + s.slice(m.index + m[0].length); return m; };
  const refK = keyOf(ref);
  let m;

  // repeats
  if ((m = cut(/\b(every\s*day|daily)\b/i))) out.repeat = [0, 1, 2, 3, 4, 5, 6];
  else if ((m = cut(/\b(every\s+weekday|weekdays)\b/i))) out.repeat = [0, 1, 2, 3, 4];
  else if ((m = cut(/\b(every\s+weekend|weekends)\b/i))) out.repeat = [5, 6];
  else if ((m = cut(new RegExp(`\\bevery\\s+((?:${WD_RE}s?\\b(?:\\s*(?:,|and|&)?\\s*))+)`, 'i')))) {
    out.repeat = [...new Set([...m[1].matchAll(new RegExp(WD_RE, 'gi'))].map((x) => WDN[x[1].toLowerCase()]))].sort();
  }

  // duration
  if ((m = cut(/\bfor\s+(\d+(?:\.\d+)?)\s*(hours?|hrs?|h|minutes?|mins?|m)\b/i))) {
    const n = parseFloat(m[1]);
    out.dur = Math.round(/^h/i.test(m[2]) ? n * 60 : n);
  }

  // time
  if ((m = cut(/(?:\bat\s+|@\s*)?\b(\d{1,2})(?:[:.](\d{2}))?\s*(a\.?m\.?|p\.?m\.?)(?![a-z])/i))) {
    const h = +m[1];
    if (h >= 1 && h <= 12) out.time = (h % 12 + (/^p/i.test(m[3]) ? 12 : 0)) * 60 + (+m[2] || 0);
  } else if ((m = cut(/\b(?:at\s+)?(noon|midday)\b/i))) out.time = 720;
  else if ((m = cut(/\b(?:at\s+)?([01]?\d|2[0-3]):([0-5]\d)\b/))) out.time = +m[1] * 60 + +m[2];
  else if ((m = cut(/\bat\s+(\d{1,2})\b/i))) {
    const h = +m[1];
    if (h <= 23) out.time = (h >= 1 && h <= 7 ? h + 12 : h) * 60;
  }

  // date
  if (!out.repeat) {
    if ((m = cut(new RegExp(`\\b(?:on\\s+)?${MON_RE}\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b`, 'i'))) ||
        (m = cut(new RegExp(`\\b(?:on\\s+)?(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?${MON_RE}\\b`, 'i')))) {
      const isMonFirst = isNaN(+m[1]);
      const mi = MON_IDX[(isMonFirst ? m[1] : m[2]).toLowerCase().slice(0, 3)];
      const dd = +(isMonFirst ? m[2] : m[1]);
      let d = new Date(ref.getFullYear(), mi, dd);
      if (d.getMonth() === mi && d.getDate() === dd) {
        if (keyOf(d) < refK) d = new Date(ref.getFullYear() + 1, mi, dd);
        out.date = keyOf(d);
      }
    } else if ((m = cut(/\b(today|tonight|tomorrow|tmrw|tmr)\b/i))) {
      const w = m[1].toLowerCase();
      out.date = keyOf(addDays(ref, w.startsWith('t') && w !== 'today' && w !== 'tonight' ? 1 : 0));
      if (w === 'tonight' && out.time == null) out.time = 19 * 60;
    } else if ((m = cut(new RegExp(`\\b(?:on\\s+|this\\s+|(next)\\s+)?${WD_RE}\\b`, 'i')))) {
      let delta = (WDN[m[2].toLowerCase()] - wd(ref) + 7) % 7;
      if (m[1] && delta === 0) delta = 7;
      out.date = keyOf(addDays(ref, delta));
    }
  }

  let t = s.replace(/\s+/g, ' ').trim();
  t = t.replace(/\s+(at|on|@|from|,|-|–)$/i, '').replace(/^(on|at)\s+/i, '').replace(/[,\-–:]+$/, '').trim();
  out.title = cap(t);
  return out;
}

/* ================= animation memory ================= */
const animMem = {};
function runAnims(root) {
  const els = $$('[data-anim]', root);
  if (!els.length) return;
  els.forEach((el) => {
    el.style.transition = 'none';
    el.style[el.dataset.prop] = animMem[el.dataset.anim] ?? el.dataset.from;
  });
  void root.getBoundingClientRect();
  els.forEach((el) => {
    el.style.transition = '';
    el.style[el.dataset.prop] = el.dataset.to;
    animMem[el.dataset.anim] = el.dataset.to;
  });
}
function ring(pct, key, size, stroke, grad = 'gRed', label = '') {
  const r = (size - stroke) / 2, C = 2 * Math.PI * r, c = size / 2;
  const off = C * (1 - clamp(pct, 0, 1));
  return `<div class="ring-box" style="width:${size}px;height:${size}px">
    <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
      <circle class="ring-bg" cx="${c}" cy="${c}" r="${r}" fill="none" stroke-width="${stroke}"/>
      <circle class="ring-fg" cx="${c}" cy="${c}" r="${r}" fill="none" stroke="url(#${grad})" stroke-width="${stroke}" stroke-linecap="round"
        stroke-dasharray="${C.toFixed(2)}" transform="rotate(-90 ${c} ${c})" style="filter:drop-shadow(0 0 6px rgba(227,32,45,.45))"
        data-anim="${key}" data-prop="strokeDashoffset" data-from="${C.toFixed(2)}px" data-to="${off.toFixed(2)}px"/>
    </svg><div class="ring-lbl">${label}</div></div>`;
}

/* ================= UI state ================= */
const ui = { tab: 'today', editHabits: false, editTop3: false, editStreaks: false, editBook: false, pop: null, weekOffset: 0, sel: null, pixYear: new Date().getFullYear(), noteId: null, noteQ: '', drag: null };
let toastT;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('on');
  clearTimeout(toastT);
  toastT = setTimeout(() => t.classList.remove('on'), 2600);
}
const head = (icon, label, right = '') => `<div class="ch">${IC[icon]}<span>${label}</span>${right ? `<span class="ch-r">${right}</span>` : ''}</div>`;
const chk = (on, act, attrs = '', round = false, popKey = '') =>
  `<button class="chk ${round ? 'round' : ''} ${on ? 'on' : ''} ${popKey && ui.pop === popKey ? 'pop' : ''}" data-act="${act}" ${attrs} aria-pressed="${on}" aria-label="Toggle">${IC.tick}</button>`;

/* ================= TODAY ================= */
const CARDS = ['hero', 'dump', 'top3', 'plan', 'water', 'sleep', 'move', 'reading', 'habits', 'checkin', 'streaks', 'line', 'year'];
const R = {
  hero() {
    const n = new Date(), h = n.getHours();
    const g = h < 5 ? 'Still swinging' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : h < 21 ? 'Good evening' : 'Good night';
    const dayPct = (h * 60 + n.getMinutes()) / 1440;
    const dim = new Date(n.getFullYear(), n.getMonth() + 1, 0).getDate();
    const mPct = (n.getDate() - 1 + dayPct) / dim;
    const y0 = new Date(n.getFullYear(), 0, 1), y1 = new Date(n.getFullYear() + 1, 0, 1);
    const yPct = (n - y0) / (y1 - y0);
    const pb = (lbl, p, k) => `<div class="pb-row"><span>${lbl}</span><div class="pbar"><i data-anim="${k}" data-prop="width" data-from="0%" data-to="${(p * 100).toFixed(1)}%"></i></div><span>${Math.floor(p * 100)}%</span></div>`;
    return `<div class="hero-wrap"><div class="hero-l">
      <div class="hero-date big">${MONTHS[n.getMonth()].toUpperCase()} <em>${n.getDate()}</em></div>
      <div class="hero-greet">${g}, ${esc(S.name || 'friend')}.</div>
      <div class="hero-tag">${DAYS_FULL[wd(n)]} · your friendly neighborhood planner</div>
      <div class="pbars">${pb(MONTHS_FULL[n.getMonth()], mPct, 'pbm')}${pb(n.getFullYear(), yPct, 'pby')}</div>
    </div>${ring(dayPct, 'dayring', 132, 11, 'gRed', `<span class="big">${Math.floor(dayPct * 100)}%</span><small>of today</small>`)}</div>`;
  },

  dump() {
    const chips = S.lastSorted.map((c, i) => `<span class="chip ${c.kind === 'event' ? 'c-ev' : c.kind === 'repeat' ? 'c-rep' : ''}" style="animation-delay:${i * 40}ms">${c.kind === 'event' ? '📅' : c.kind === 'repeat' ? '↻' : '☐'} <b>${esc(c.title)}</b>${c.when ? ' · ' + esc(c.when) : ''}</span>`).join('');
    return head('head', 'Clear your head') +
      `<textarea class="in dump-ta" data-in="dump" placeholder="one thought per line&#10;dentist tue 4pm&#10;gym every mon wed fri 7am&#10;buy flowers">${esc(S.brainDump)}</textarea>
      <div class="dump-row"><span class="sub">Days + times → calendar · “every …” → repeats · rest → to-dos</span><button class="btn primary" data-act="sort">Sort it →</button></div>
      <div class="chips dump-chips">${chips}</div>`;
  },

  top3() {
    const d = day(TK());
    const filled = d.top3.filter((x) => x.text.trim()).length, done = d.top3.filter((x) => x.done && x.text.trim()).length;
    const rows = d.top3.map((x, i) => ui.editTop3
      ? `<div class="t3-row"><span class="t3-num">${i + 1}</span><input class="in" data-in="t3" data-enter="t3-done" data-i="${i}" value="${esc(x.text)}" placeholder="Most important thing…" maxlength="120">
         <button class="icon-btn" data-act="t3-move" data-i="${i}" data-v="-1" title="Move up" ${i === 0 ? 'disabled' : ''}>${IC.up}</button><button class="icon-btn" data-act="t3-move" data-i="${i}" data-v="1" title="Move down" ${i === 2 ? 'disabled' : ''} style="transform:rotate(180deg)">${IC.up}</button><button class="icon-btn" data-act="t3-clear" data-i="${i}" title="Clear slot">${IC.x}</button></div>`
      : `<div class="t3-row"><span class="t3-num">${i + 1}</span>${chk(x.done, 't3', `data-i="${i}"`, false, 't3' + i)}${x.text.trim()
        ? `<span class="t3-text ${x.done ? 'done-text' : ''}">${esc(x.text)}</span>`
        : `<button class="t3-text t3-empty" data-act="t3-edit" data-i="${i}">Empty — tap to add</button>`}</div>`).join('');
    const todos = S.todos.map((t) => `<div class="todo">${chk(t.done, 'todo', `data-id="${t.id}"`, false, 'td' + t.id)}<span class="${t.done ? 'done-text' : ''}" title="${esc(t.text)}">${esc(t.text)}</span>
      ${t.done ? '' : `<button class="icon-btn" data-act="todo-up" data-id="${t.id}" title="Move to Top 3">${IC.up}</button>`}<button class="icon-btn" data-act="todo-del" data-id="${t.id}" title="Delete">${IC.x}</button></div>`).join('');
    const nDone = S.todos.filter((t) => t.done).length;
    return head('target', 'Top 3', `<span id="t3count" class="big" style="font-size:20px">${done}/${filled || 3}</span><button class="icon-btn edit-btn ${ui.editTop3 ? 'on' : ''}" data-act="t3-edit" title="${ui.editTop3 ? 'Done editing' : 'Edit Top 3'}">${ui.editTop3 ? IC.tick : IC.pen}</button>`) + rows +
      `<div class="inbox-h"><span>To-dos · ${S.todos.length - nDone}</span>${nDone ? `<button class="btn ghost sm" data-act="todo-clear">Clear done</button>` : ''}</div>
      <div class="todo-list">${todos || '<div class="empty">Inbox zero.</div>'}</div>
      <div class="add-row"><input class="in" data-enter="todo-add" placeholder="Add a to-do + Enter" maxlength="140"></div>`;
  },

  plan() {
    const k = TK(), list = occ(k), n = new Date(), nowM = n.getHours() * 60 + n.getMinutes();
    let html = '', nowShown = false;
    list.forEach((e) => {
      const end = e.start + e.dur;
      if (!nowShown && e.start > nowM) { html += `<div class="tl-now">Now · ${fmtTime(nowM)}</div>`; nowShown = true; }
      const cls = end <= nowM ? 'past' : e.start <= nowM ? 'now' : '';
      html += `<div class="tl-i ${e.important ? 'imp' : ''} ${cls}" data-act="goto-ev" data-id="${e.id}"><div class="tl-t">${fmtTime(e.start)}</div><div class="tl-n">${esc(e.title)}${e.repeat ? ' <span class="muted">↻</span>' : ''}</div><div class="tl-d">${fmtTime(e.start)} – ${fmtTime(end)} · ${e.dur} min</div></div>`;
    });
    if (list.length && !nowShown) html += `<div class="tl-now">Now · ${fmtTime(nowM)}</div>`;
    return head('clock', "Today's plan", `<span class="sub">${list.length} events</span>`) +
      (list.length ? `<div class="tl">${html}</div>` : `<div class="empty">Nothing scheduled. Type “lunch 1pm” in Clear your head, or open the Week tab.</div>`);
  },

  water() {
    const d = day(TK()), g = S.settings.waterGoal, pct = clamp(d.water / g, 0, 1);
    return head('drop', 'Water') + `<div class="water-body">
      <div class="glass"><div class="fill" data-anim="water" data-prop="height" data-from="0%" data-to="${(pct * 100).toFixed(1)}%"></div></div>
      <div class="water-num"><div class="big">${d.water} <small>/ ${g}</small></div><div class="sub">glasses</div>
      <div class="ctrls"><button class="btn round" data-act="water" data-v="-1" aria-label="Remove a glass">−</button><button class="btn round blue-btn" data-act="water" data-v="1" aria-label="Add a glass">+</button></div></div></div>
      <div class="dots">${Array.from({ length: g }, (_, i) => `<i class="${i < d.water ? 'on' : ''}"></i>`).join('')}</div>`;
  },

  sleep() {
    const now = new Date(), d = day(TK());
    const nights = Array.from({ length: 7 }, (_, i) => { const k = keyOf(addDays(now, i - 6)); return { k, v: peek(k)?.sleep ?? null, d: fromKey(k) }; });
    const logged = nights.filter((x) => x.v != null);
    const avg = logged.length ? logged.reduce((a, x) => a + x.v, 0) / logged.length : null;
    const bars = nights.map((x, i) => `<div class="bar ${i === 6 ? 'today' : ''} ${x.v == null ? 'none' : ''}" title="${fmtShort(x.k)}: ${x.v == null ? 'not logged' : x.v + 'h'}"><i data-anim="sb${i}" data-prop="height" data-from="0%" data-to="${x.v == null ? 0 : clamp(x.v / 10, 0.04, 1) * 100}%"></i><span>${DAYS[wd(x.d)][0]}</span></div>`).join('');
    return head('moon', 'Sleep', '<span class="sub">last night</span>') + `<div class="sleep-top">
      <div class="big">${d.sleep == null ? '—' : d.sleep}<small>h</small></div>
      <button class="btn round" data-act="sleep" data-v="-0.5" aria-label="Less sleep">−</button><button class="btn round" data-act="sleep" data-v="0.5" aria-label="More sleep">+</button></div>
      <div class="bars">${bars}</div>
      <div class="sleep-avg">7 night avg <b>${avg == null ? '—' : avg.toFixed(1) + 'h'}</b></div>`;
  },

  move() {
    const d = day(TK()), total = d.move.reduce((a, b) => a + b, 0), g = S.settings.moveGoal;
    return head('dumbbell', 'Workout') + `<div class="move-body">
      ${ring(total / g, 'movering', 112, 10, 'gRed', `<span class="big">${total}</span><small>/ ${g} min</small>`)}
      <div class="move-btns"><button class="btn sm" data-act="move" data-v="-5" ${total ? '' : 'disabled'} aria-label="Remove 5 minutes">−5</button><button class="btn sm primary" data-act="move" data-v="5" aria-label="Add 5 minutes">+5</button><button class="btn sm ghost" data-act="move-undo" ${d.move.length ? '' : 'disabled'}>Undo</button></div>
      <div class="move-custom"><input class="in" id="moveCustom" type="number" min="-600" max="600" step="1" inputmode="numeric" placeholder="Custom min" data-enter="move-custom" aria-label="Custom minutes"><button class="btn sm" data-act="move-custom">Add</button></div></div>`;
  },

  reading() {
    const d = day(TK()), g = S.settings.readGoal;
    const title = ui.editBook
      ? `<input class="in bare book" data-in="book" data-enter="book-done" value="${esc(S.book)}" placeholder="Book title" maxlength="80">`
      : `<div class="book" style="margin-left:0;cursor:pointer" data-act="book-edit" title="Change book">${esc(S.book || 'Pick a book →')}</div>`;
    return head('book', 'Reading') + title + `<div class="read-num"><div class="big">${d.pages} <small>/ ${g}</small></div><div class="sub">pages today</div></div>
      <div class="pbar" style="margin:10px 0"><i data-anim="read" data-prop="width" data-from="0%" data-to="${clamp(d.pages / g, 0, 1) * 100}%"></i></div>
      <div class="ctrls"><button class="btn round" data-act="pages" data-v="-1" aria-label="Fewer pages">−</button><button class="btn round primary" data-act="pages" data-v="1" aria-label="More pages">+</button><button class="btn sm ghost" data-act="pages" data-v="5">+5</button></div>`;
  },

  habits() {
    const k = TK(), d = day(k), mon = mondayOf(new Date());
    const doneN = S.habits.filter((h) => d.habits[h.id]).length;
    const right = `<span class="big" style="font-size:20px">${doneN}/${S.habits.length}</span><span class="sub">today</span><button class="icon-btn" data-act="hab-edit" title="Edit habits">${ui.editHabits ? IC.tick : IC.pen}</button>`;
    if (ui.editHabits) {
      return head('check', 'Habits', right) + S.habits.map((h) => `<div class="hab-edit"><input class="in" data-in="hab-name" data-id="${h.id}" value="${esc(h.name)}" maxlength="60"><button class="icon-btn" data-act="hab-del" data-id="${h.id}" title="Delete">${IC.x}</button></div>`).join('') +
        `<div class="add-row"><input class="in" data-enter="hab-add" placeholder="New habit + Enter" maxlength="60"></div>`;
    }
    const rows = S.habits.map((h) => {
      const dots = Array.from({ length: 7 }, (_, i) => { const dk = keyOf(addDays(mon, i)); return `<i class="${peek(dk)?.habits?.[h.id] ? 'on' : ''} ${dk === k ? 't' : ''} ${dk > k ? 'f' : ''}"></i>`; }).join('');
      return `<div class="hab">${chk(!!d.habits[h.id], 'hab', `data-id="${h.id}"`, true, 'h' + h.id)}<span class="hab-name ${d.habits[h.id] ? 'muted' : ''}">${esc(h.name)}</span><span class="hab-dots" title="This week">${dots}</span><span class="hab-streak" title="Day streak">${IC.flame}${habitStreak(h.id)}</span></div>`;
    }).join('');
    return head('check', 'Habits', right) + (rows || `<div class="empty">No habits yet — tap the pencil to add one.</div>`);
  },

  checkin() {
    const d = day(TK());
    const seg = (arr, act, cur, cls) => `<div class="seg ${cls}">${arr.map((x, i) => `<button class="${cur === i + 1 ? 'on' : ''}" data-act="${act}" data-v="${i + 1}" aria-pressed="${cur === i + 1}">${x}</button>`).join('')}</div>`;
    return head('smile', 'Check-in', `<span class="sub">${d.mood || d.energy ? 'saved for today' : 'how are you?'}</span>`) +
      `<div class="ci-row"><div class="ci-lbl">Mood</div>${seg(MOODS, 'mood', d.mood, '')}</div>
       <div class="ci-row"><div class="ci-lbl">Energy</div>${seg(ENERGY, 'energy', d.energy, 'en')}</div>`;
  },


  streaks() {
    const k = TK();
    const rows = S.streaks.map((s) => {
      const n = Math.max(0, diffDays(s.start, k)), next = MARKS.find((m) => m > n) || n + 100;
      if (ui.editStreaks) {
        return `<div class="stk-edit"><input class="in" data-in="stk-name" data-enter="stk-done" data-id="${s.id}" value="${esc(s.name)}" maxlength="60" aria-label="Streak name">
          <label class="stk-days"><input class="in" type="number" min="0" max="9999" data-in="stk-days" data-enter="stk-done" data-id="${s.id}" value="${n}" aria-label="Days so far"><span>days</span></label>
          <button class="icon-btn" data-act="stk-del" data-id="${s.id}" title="Delete">${IC.x}</button></div>`;
      }
      return `<div class="stk"><div class="big">${n}</div><div><div class="stk-n">${esc(s.name)}</div><div class="stk-m">${n === 1 ? '1 day' : n + ' days'} · next mark at ${next}</div></div>
        <div class="stk-a"><button class="icon-btn" data-act="stk-reset" data-id="${s.id}" title="I slipped — reset">${IC.reset}</button></div></div>`;
    }).join('');
    return head('flame', 'Streaks', `<span class="sub">days without</span><button class="icon-btn edit-btn ${ui.editStreaks ? 'on' : ''}" data-act="stk-edit" title="${ui.editStreaks ? 'Done editing' : 'Edit streaks'}">${ui.editStreaks ? IC.tick : IC.pen}</button>`) + (rows || '<div class="empty">Add something you’re quitting.</div>') +
      `<div class="add-row"><input class="in" data-enter="stk-add" placeholder="Quitting something? + Enter" maxlength="60"></div>`;
  },

  line() {
    const k = TK(), d = day(k);
    const past = Object.keys(S.days).filter((x) => x < k && S.days[x].line).sort().reverse().slice(0, 4);
    return head('pen', 'One line a day') +
      `<input class="in" data-in="line" value="${esc(d.line)}" placeholder="What is worth remembering about today?" maxlength="200">
      <div class="lines">${past.map((x) => `<div class="ln"><b>${fmtShort(x).toUpperCase()}</b><span>${esc(S.days[x].line)}</span></div>`).join('') || '<div class="empty">Your past lines show up here.</div>'}</div>`;
  },

  year() {
    const ms = S.goal.milestones, i = ms.findIndex((m) => !m.done), done = ms.filter((m) => m.done).length;
    return head('star', '2027', `<span class="sub">${done}/${ms.length} milestones</span>`) +
      `<div class="word big">${esc(S.word || 'WORD')}</div>
      <div class="goal-t"><small>Main goal</small>${esc(S.goal.title || 'Set one in the 2027 tab')}</div>
      ${i >= 0 ? `<div class="ms">${chk(false, 'ms', `data-i="${i}"`, true)}<div><small>Next milestone</small>${esc(ms[i].text)}</div></div>`
        : ms.length ? `<div class="ms"><span class="chk round on">${IC.tick}</span><div><small>All milestones done</small>Go celebrate.</div></div>` : ''}
      <div class="pbar" style="margin-top:10px"><i data-anim="msbar" data-prop="width" data-from="0%" data-to="${ms.length ? (done / ms.length) * 100 : 0}%"></i></div>`;
  },
};

function habitStreak(id) {
  let d = new Date(), n = 0;
  if (!peek(keyOf(d))?.habits?.[id]) d = addDays(d, -1);
  while (peek(keyOf(d))?.habits?.[id]) { n++; d = addDays(d, -1); }
  return n;
}

function buildToday() {
  $('#tab-today').innerHTML = `<div class="grid today-grid">${CARDS.map((c) => `<section class="card c-${c}" id="card-${c}"></section>`).join('')}</div>`;
  CARDS.forEach(renderCard);
}
function renderCard(c) {
  const el = $('#card-' + c);
  if (!el) return;
  el.innerHTML = R[c]();
  runAnims(el);
}
function rc(...cards) { cards.forEach(renderCard); ui.pop = null; }

/* ================= WEEK ================= */
const HP = 44, H0 = 6, H1 = 24;
const weekStart = () => addDays(mondayOf(new Date()), ui.weekOffset * 7);

function weekStats(ws) {
  let events = 0, deep = 0, habits = 0, sl = [];
  for (let i = 0; i < 7; i++) {
    const k = keyOf(addDays(ws, i)), o = occ(k), d = peek(k);
    events += o.length;
    o.forEach((e) => { if (/deep\s*work/i.test(e.title)) deep += e.dur; });
    if (d) { habits += S.habits.filter((h) => d.habits?.[h.id]).length; if (d.sleep != null) sl.push(d.sleep); }
  }
  return { events, deep: deep / 60, habits, sleep: sl.length ? sl.reduce((a, b) => a + b, 0) / sl.length : null };
}

function upcomingSpecial() {
  const T = TK();
  return S.specialDates.filter((x) => x.date >= T).sort((a, b) => a.date.localeCompare(b.date) || (a.time ?? 0) - (b.time ?? 0));
}
function specialLabel(x) {
  const n = diffDays(TK(), x.date), d = fromKey(x.date);
  const when = n === 0 ? 'today' : n === 1 ? 'tomorrow' : n < 7 ? DAYS[wd(d)].toLowerCase() : `${MONTHS[d.getMonth()].toLowerCase()} ${d.getDate()}`;
  return `${when}${x.time != null ? ' ' + fmtTime(x.time) : ''}`;
}

function buildWeek() {
  const ws = weekStart(), we = addDays(ws, 6);
  const title = ui.weekOffset === 0 ? 'This week' : `${MONTHS[ws.getMonth()]} ${ws.getDate()} – ${ws.getMonth() !== we.getMonth() ? MONTHS[we.getMonth()] + ' ' : ''}${we.getDate()}`;
  const chips = upcomingSpecial().slice(0, 6).map((x) => `<button class="chip ${diffDays(TK(), x.date) < 7 ? 'hot' : ''}" data-act="goto-date" data-k="${x.date}">♥ <b>${esc(x.text)}</b> ${esc(specialLabel(x))}</button>`).join('');
  $('#tab-week').innerHTML = `
    <div class="wk-top"><div class="chips">${chips || '<span class="sub">Add special dates in the Me tab.</span>'}</div>
      <div class="wk-nav"><button class="btn round" data-act="wk" data-v="-1" aria-label="Previous week">${IC.left}</button><div class="wk-title">${title}</div><button class="btn round" data-act="wk" data-v="1" aria-label="Next week">${IC.right}</button>${ui.weekOffset ? '<button class="btn sm" data-act="wk" data-v="0">Today</button>' : ''}</div></div>
    <div class="wk-grid">
      <div>
        <section class="card cal-card"><div class="cal-scroll" id="calScroll"><div class="cal" id="cal"></div></div></section>
        <section class="card nl-card">${head('web', 'Type it like you’d say it')}
          <div class="nl-row"><input class="in" id="nlIn" data-enter="nl" placeholder="Movie Thursday at 7pm" maxlength="140"><button class="btn primary" data-act="nl">Add</button></div>
          <div class="sub nl-hint">Try “lunch with Sam tomorrow 1pm for 90 min”, “yoga every tue thu 6pm”, “haircut jan 8 at 11am”.</div></section>
      </div>
      <div class="wk-side"><section class="card" id="wkNums"></section><section class="card sel-card" id="wkSel"></section></div>
    </div>`;
  renderCal();
  renderWeekSide();
  const sc = $('#calScroll');
  if (sc && !ui.calScrolled) { sc.scrollTop = HP * 1; ui.calScrolled = true; }
}

function renderCal() {
  const ws = weekStart(), T = TK(), n = new Date();
  let headH = '<div></div>', cols = '';
  for (let i = 0; i < 7; i++) {
    const d = addDays(ws, i), k = keyOf(d), isT = k === T;
    headH += `<div class="${isT ? 't' : ''}">${DAYS[i]}<b>${d.getDate()}</b></div>`;
    let evs = occ(k).map((e) => {
      const top = (clamp(e.start, H0 * 60, H1 * 60 - 15) - H0 * 60) / 60 * HP;
      const h = Math.max(18, e.dur / 60 * HP - 2);
      return `<div class="ev ${e.important ? 'imp' : ''} ${ui.sel === e.id ? 'sel' : ''}" data-ev="${e.id}" data-day="${i}" style="top:${top}px;height:${h}px" title="${esc(e.title)} · ${fmtTime(e.start)}–${fmtTime(e.start + e.dur)}">
        <b>${esc(e.title)}${e.repeat ? '<span class="rep">↻</span>' : ''}</b><span>${fmtTime(e.start)}${e.dur >= 60 ? ' – ' + fmtTime(e.start + e.dur) : ''}</span><i class="rs" data-rs="1"></i></div>`;
    }).join('');
    if (isT) {
      const m = n.getHours() * 60 + n.getMinutes();
      if (m >= H0 * 60) evs += `<div class="now-line" style="top:${(m - H0 * 60) / 60 * HP}px"></div>`;
    }
    cols += `<div class="col ${isT ? 't' : ''}" data-col="${i}" style="height:${(H1 - H0) * HP}px">${evs}</div>`;
  }
  const hours = Array.from({ length: H1 - H0 }, (_, i) => `<div>${i ? fmtTime((H0 + i) * 60) : ''}</div>`).join('');
  $('#cal').innerHTML = `<div class="cal-head">${headH}</div><div class="cal-body" style="--hp:${HP}px"><div class="hours">${hours}</div>${cols}</div>`;
}

function renderWeekSide() {
  const st = weekStats(weekStart());
  $('#wkNums').innerHTML = head('chart', 'The week in numbers') + `<div class="nums">
    <div class="num"><span class="big">${st.events}</span><span>events</span></div>
    <div class="num"><span class="big">${+st.deep.toFixed(1)}<small>h</small></span><span>deep work</span></div>
    <div class="num"><span class="big">${st.habits}</span><span>habits done</span></div>
    <div class="num"><span class="big">${st.sleep == null ? '—' : st.sleep.toFixed(1)}<small>${st.sleep == null ? '' : 'h'}</small></span><span>avg sleep</span></div></div>`;
  const e = S.events.find((x) => x.id === ui.sel);
  if (!e) {
    $('#wkSel').innerHTML = head('cal', 'Selected') + `<div class="empty">Tap an event to edit it. Drag to move, drag its bottom edge to resize. Double-click an empty slot to add one.</div>`;
    return;
  }
  const when = e.repeat ? `${e.repeat.map((d) => DAYS[d]).join(' · ')}` : `${DAYS[wd(fromKey(e.date))]} ${fmtShort(e.date)}`;
  $('#wkSel').innerHTML = head('cal', 'Selected', e.repeat ? '<span class="sub">↻ repeats</span>' : '') +
    `<div class="field"><input class="in" id="selTitle" data-in="ev-title" value="${esc(e.title)}" maxlength="80"></div>
     <div class="sel-when">${when}</div><div class="sub">${fmtTime(e.start)} – ${fmtTime(e.start + e.dur)} · ${e.dur} min</div>
     <div class="row"><button class="btn sm ${e.important ? 'primary' : ''}" data-act="ev-imp">${IC.star.replace('<svg', '<svg width="13" height="13"')} ${e.important ? 'Important' : 'Mark important'}</button>
     <button class="btn sm" data-act="ev-dur" data-v="-15">−15m</button><button class="btn sm" data-act="ev-dur" data-v="15">+15m</button>
     <button class="btn sm danger" data-act="ev-del">${e.repeat ? 'Delete series' : 'Delete'}</button></div>`;
}

/* drag & resize */
document.addEventListener('pointerdown', (ev) => {
  const el = ev.target.closest('.ev');
  if (!el || ev.button > 0) return;
  const e = S.events.find((x) => x.id === el.dataset.ev);
  if (!e) return;
  const col = el.parentElement;
  ui.drag = {
    el, e, resize: !!ev.target.dataset.rs, x0: ev.clientX, y0: ev.clientY, moved: false,
    day0: +el.dataset.day, start0: e.start, dur0: e.dur, colW: col.getBoundingClientRect().width,
    top0: parseFloat(el.style.top), h0: parseFloat(el.style.height), nStart: e.start, nDur: e.dur, dDay: 0,
  };
  el.setPointerCapture(ev.pointerId);
  ev.preventDefault();
});
document.addEventListener('pointermove', (ev) => {
  const g = ui.drag;
  if (!g) return;
  const dx = ev.clientX - g.x0, dy = ev.clientY - g.y0;
  if (!g.moved && Math.hypot(dx, dy) < 5) return;
  g.moved = true;
  g.el.classList.add('drag');
  const dm = Math.round((dy / HP) * 60 / 15) * 15;
  if (g.resize) {
    g.nDur = clamp(g.dur0 + dm, 15, 24 * 60 - g.start0);
    g.el.style.height = Math.max(18, g.nDur / 60 * HP - 2) + 'px';
    g.el.querySelector('span').textContent = `${fmtTime(g.start0)} – ${fmtTime(g.start0 + g.nDur)}`;
  } else {
    g.nStart = clamp(g.start0 + dm, 0, 24 * 60 - g.dur0);
    g.dDay = clamp(g.day0 + Math.round(dx / g.colW), 0, 6) - g.day0;
    g.el.style.top = (clamp(g.nStart, H0 * 60, H1 * 60 - 15) - H0 * 60) / 60 * HP + 'px';
    g.el.style.transform = `translateX(${g.dDay * g.colW}px)`;
    g.el.querySelector('span').textContent = `${DAYS[g.day0 + g.dDay]} ${fmtTime(g.nStart)}`;
  }
});
function endDrag() {
  const g = ui.drag;
  if (!g) return;
  ui.drag = null;
  const e = g.e;
  if (!g.moved) { ui.sel = ui.sel === e.id ? null : e.id; renderCal(); renderWeekSide(); return; }
  if (g.resize) e.dur = g.nDur;
  else {
    e.start = g.nStart;
    if (g.dDay) {
      if (e.repeat) e.repeat = [...new Set(e.repeat.map((d) => (d + g.dDay + 7) % 7))].sort();
      else e.date = keyOf(addDays(weekStart(), g.day0 + g.dDay));
    }
  }
  ui.sel = e.id;
  save();
  renderCal(); renderWeekSide();
}
document.addEventListener('pointerup', endDrag);
document.addEventListener('pointercancel', endDrag);
document.addEventListener('dblclick', (ev) => {
  const col = ev.target.closest('.col');
  if (!col || ev.target.closest('.ev')) return;
  const y = ev.clientY - col.getBoundingClientRect().top;
  const start = clamp(H0 * 60 + Math.floor((y / HP) * 60 / 15) * 15, 0, 23 * 60);
  const e = { id: uid(), title: 'New event', date: keyOf(addDays(weekStart(), +col.dataset.col)), start, dur: 60, important: false, repeat: null };
  S.events.push(e);
  ui.sel = e.id;
  save(); renderCal(); renderWeekSide();
  const t = $('#selTitle'); if (t) { t.focus(); t.select(); }
});

/* ================= 2027 ================= */
function radarSVG() {
  const cx = 160, cy = 150, Rr = 104, n = AREAS.length;
  const pt = (i, v) => { const a = -Math.PI / 2 + (i * 2 * Math.PI) / n; return [cx + Math.cos(a) * Rr * v / 10, cy + Math.sin(a) * Rr * v / 10]; };
  const poly = (v) => AREAS.map((_, i) => pt(i, typeof v === 'number' ? v : v[i]).map((x) => x.toFixed(1)).join(',')).join(' ');
  let g = '';
  [2, 4, 6, 8, 10].forEach((v) => { g += `<polygon points="${poly(v)}" fill="none" stroke="rgba(255,255,255,${v === 10 ? .14 : .07})"/>`; });
  AREAS.forEach((_, i) => { const [x, y] = pt(i, 10); g += `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="rgba(255,255,255,.07)"/>`; });
  const vals = AREAS.map((a) => S.wheel[a]);
  g += `<polygon points="${poly(vals)}" fill="rgba(227,32,45,.28)" stroke="url(#gRed)" stroke-width="2.5" stroke-linejoin="round" style="filter:drop-shadow(0 0 10px rgba(227,32,45,.5))"/>`;
  AREAS.forEach((a, i) => {
    const [x, y] = pt(i, vals[i]); g += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.5" fill="#fff"/>`;
    const [lx, ly] = pt(i, 12.2); const c = Math.cos(-Math.PI / 2 + (i * 2 * Math.PI) / n);
    g += `<text x="${lx.toFixed(1)}" y="${(ly + 4).toFixed(1)}" text-anchor="${Math.abs(c) < .2 ? 'middle' : c > 0 ? 'start' : 'end'}">${a} · ${vals[i]}</text>`;
  });
  return `<svg viewBox="0 0 320 300" role="img" aria-label="Life wheel radar chart">${g}</svg>`;
}
function lowestText() {
  const min = Math.min(...AREAS.map((a) => S.wheel[a]));
  const low = AREAS.filter((a) => S.wheel[a] === min);
  return `Lowest right now: <b>${low.join(' & ')}</b>. Start there.`;
}
function buildYear() {
  const y = ui.pixYear, T = TK();
  let rows = '', logged = 0;
  for (let m = 0; m < 12; m++) {
    const dim = new Date(y, m + 1, 0).getDate();
    rows += `<div class="px-row"><span class="px-m">${MONTHS[m][0]}</span>`;
    for (let d = 1; d <= 31; d++) {
      if (d > dim) { rows += '<i class="px none"></i>'; continue; }
      const k = `${y}-${pad(m + 1)}-${pad(d)}`, mood = S.days[k]?.mood;
      if (mood) logged++;
      rows += `<i class="px ${k === T ? 'today' : ''} ${k > T ? 'fut' : ''}" ${mood ? `style="background:${MOOD_C[mood - 1]}"` : ''} title="${MONTHS[m]} ${d}${mood ? ' · ' + MOODS[mood - 1] : ''}"></i>`;
    }
    rows += '</div>';
  }
  const sliders = AREAS.map((a) => `<label class="sl"><span>${a}</span><input type="range" min="1" max="10" value="${S.wheel[a]}" data-in="wheel" data-k="${a}" style="--p:${(S.wheel[a] - 1) / 9 * 100}%"><output>${S.wheel[a]}</output></label>`).join('');
  const ms = S.goal.milestones;
  const goalsDone = S.goals.filter((g) => g.done).length;
  $('#tab-year').innerHTML = `<div class="grid">
    <section class="card c-wheel">${head('web', 'Life wheel', '<span class="sub">drag to score 1–10</span>')}
      <div class="wheel"><div>${sliders}<div class="lowest" id="lowest">${lowestText()}</div></div><div class="radar" id="radar">${radarSVG()}</div></div></section>
    <section class="card c-pix">${head('grid', 'Year in pixels', `<button class="icon-btn" data-act="pix" data-v="-1" aria-label="Previous year">${IC.left}</button><span class="big" style="font-size:20px">${y}</span><button class="icon-btn" data-act="pix" data-v="1" aria-label="Next year">${IC.right}</button>`)}
      <div class="px-grid">${rows}</div>
      <div class="px-legend"><span><b class="big" style="font-size:22px;color:var(--text)">${logged}</b> logged</span><span style="margin-left:auto">Rough</span>${MOOD_C.map((c) => `<i style="background:${c}"></i>`).join('')}<span>Great</span></div></section>
    <section class="card c-goal">${head('star', 'Word & main goal', `<span class="sub">${ms.filter((m) => m.done).length}/${ms.length} milestones</span>`)}
      <input class="in bare word-in big" data-in="word" value="${esc(S.word)}" maxlength="16" aria-label="Word of the year" style="width:100%;font-size:72px;padding:0">
      <input class="in" data-in="goal-title" value="${esc(S.goal.title)}" placeholder="Main goal for the year" maxlength="80" style="font-weight:600;margin:6px 0 10px">
      ${ms.map((m, i) => `<div class="list-i">${chk(m.done, 'ms', `data-i="${i}"`, true, 'ms' + i)}<span class="${m.done ? 'done-text' : ''}">${esc(m.text)}</span><button class="icon-btn" data-act="ms-del" data-i="${i}" title="Delete">${IC.x}</button></div>`).join('')}
      <div class="add-row"><input class="in" data-enter="ms-add" placeholder="Add a milestone + Enter" maxlength="80"></div></section>
    <section class="card c-goals">${head('target', 'Other goals for the year', `<span class="sub">${goalsDone}/${S.goals.length} done</span>`)}
      ${S.goals.map((g) => `<div class="list-i">${chk(g.done, 'goal', `data-id="${g.id}"`, true, 'g' + g.id)}<span class="${g.done ? 'done-text' : ''}">${esc(g.text)}</span><button class="icon-btn" data-act="goal-del" data-id="${g.id}" title="Delete">${IC.x}</button></div>`).join('') || '<div class="empty">No goals yet.</div>'}
      <div class="add-row"><input class="in" data-enter="goal-add" placeholder="Add a goal + Enter" maxlength="80"></div></section>
  </div>`;
  ui.pop = null;
}

/* ================= NOTES ================= */
const ago = (t) => { const s = (Date.now() - t) / 1000; if (s < 60) return 'just now'; if (s < 3600) return Math.floor(s / 60) + 'm ago'; if (s < 86400) return Math.floor(s / 3600) + 'h ago'; return Math.floor(s / 86400) + 'd ago'; };
function noteList() {
  const q = ui.noteQ.toLowerCase();
  return S.notes.filter((n) => !q || (n.title + ' ' + n.body).toLowerCase().includes(q)).sort((a, b) => b.updated - a.updated);
}
function renderNoteList() {
  const list = noteList();
  $('#nList').innerHTML = list.map((n) => `<button class="n-item ${n.id === ui.noteId ? 'on' : ''}" data-act="note-open" data-id="${n.id}"><b>${esc(n.title || 'Untitled')}</b><span>${esc(n.body.split('\n')[0] || 'No text')}</span><small>${ago(n.updated)}</small></button>`).join('') || `<div class="empty">${ui.noteQ ? 'No matches.' : 'No notes yet.'}</div>`;
}
function buildNotes() {
  if (!S.notes.find((n) => n.id === ui.noteId)) ui.noteId = noteList()[0]?.id ?? null;
  const n = S.notes.find((x) => x.id === ui.noteId);
  $('#tab-notes').innerHTML = `<div class="notes">
    <section class="card">${head('note', 'Notes', `<button class="btn sm primary" data-act="note-new">+ New</button>`)}
      <input class="in" data-in="note-q" value="${esc(ui.noteQ)}" placeholder="Search notes…" type="search"><div class="n-list" id="nList"></div></section>
    <section class="card n-ed">${n ? `<input class="n-title" id="nTitle" data-in="note-title" value="${esc(n.title)}" placeholder="Title" maxlength="100">
      <textarea id="nBody" data-in="note-body" placeholder="Start writing…">${esc(n.body)}</textarea>
      <div class="n-meta"><span class="saved" id="nSaved">Saved</span><span id="nWhen">edited ${ago(n.updated)}</span><span style="margin-left:auto"></span><button class="btn sm danger" data-act="note-del">Delete note</button></div>`
      : `<div class="empty" style="margin:auto;text-align:center">No note open.<br><br><button class="btn primary" data-act="note-new">Write a note</button></div>`}</section></div>`;
  renderNoteList();
}

/* ================= ME ================= */
function buildMe() {
  const st = S.settings;
  $('#tab-me').innerHTML = `<div class="grid">
    <section class="card c-sync" id="syncCard"></section>
    <section class="card c-prof">${head('user', 'Me')}<div class="form">
      <label>Name<input class="in" data-in="name" value="${esc(S.name)}" maxlength="30"></label>
      <label>Word of the year<input class="in" data-in="word" value="${esc(S.word)}" maxlength="16"></label>
      <label>Main goal<input class="in" data-in="goal-title" value="${esc(S.goal.title)}" maxlength="80"></label>
      <label>Current book<input class="in" data-in="book" value="${esc(S.book)}" maxlength="80"></label></div></section>
    <section class="card c-goalsset">${head('gear', 'Daily goals')}<div class="form"><div class="two">
      <label>Water (glasses)<input class="in" type="number" min="1" max="20" data-in="set" data-k="waterGoal" value="${st.waterGoal}"></label>
      <label>Workout (min)<input class="in" type="number" min="5" max="300" data-in="set" data-k="moveGoal" value="${st.moveGoal}"></label>
      <label>Reading (pages)<input class="in" type="number" min="1" max="500" data-in="set" data-k="readGoal" value="${st.readGoal}"></label></div>
      <p class="sub" style="margin:4px 0 0">These drive the water dots, the move ring and the reading bar on the Today tab.</p></div></section>
    <section class="card c-habset">${head('check', 'Habit list')}
      ${S.habits.map((h) => `<div class="hab-edit"><input class="in" data-in="hab-name" data-id="${h.id}" value="${esc(h.name)}" maxlength="60"><button class="icon-btn" data-act="hab-del" data-id="${h.id}" title="Delete">${IC.x}</button></div>`).join('') || '<div class="empty">No habits.</div>'}
      <div class="add-row"><input class="in" data-enter="hab-add" placeholder="New habit + Enter" maxlength="60"></div></section>
    <section class="card c-dates">${head('cal', 'Special dates')}
      ${S.specialDates.slice().sort((a, b) => a.date.localeCompare(b.date)).map((x) => `<div class="list-i"><span><b>${esc(x.text)}</b> <span class="sub">· ${fmtShort(x.date)}${x.time != null ? ' ' + fmtTime(x.time) : ''}${x.date < TK() ? ' (past)' : ''}</span></span><button class="icon-btn" data-act="sd-del" data-id="${x.id}" title="Delete">${IC.x}</button></div>`).join('') || '<div class="empty">None yet.</div>'}
      <div class="add-row"><input class="in" data-enter="sd-add" placeholder="e.g. anniversary mar 3 + Enter" maxlength="80"></div></section>
    <section class="card c-data">${head('data', 'Your data', '<span class="sub">backups</span>')}<div class="data-btns">
      <button class="btn" data-act="export">⬇ Export all data (JSON)</button>
      <label class="btn">⬆ Import from JSON<input type="file" accept="application/json,.json" id="importFile" hidden></label>
      <button class="btn danger" data-act="clear-sample">Clear sample data</button>
      <button class="btn danger" data-act="reset">Reset everything</button></div></section>
  </div>`;
  window.Sync?.render();
}

/* ================= header / tabs ================= */
function renderHeader() {
  const n = new Date();
  $('#hdrDate').innerHTML = `${DAYS[wd(n)]} ${MONTHS[n.getMonth()]} <em>${n.getDate()}</em>`;
  $('#brandName').textContent = (S.name || 'My') + '’s';
  $$('.tab-btn').forEach((b) => { const on = b.dataset.tab === ui.tab; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
}
const BUILD = { today: buildToday, week: buildWeek, year: buildYear, notes: buildNotes, me: buildMe };
function show(tab) {
  if (!BUILD[tab]) tab = 'today';
  ui.tab = tab;
  $$('.tab').forEach((t) => t.classList.toggle('on', t.id === 'tab-' + tab));
  renderHeader();
  BUILD[tab]();
}
window.addEventListener('hashchange', () => show(location.hash.slice(1)));

/* ================= actions ================= */
const T0 = () => day(TK());
function addMove(n, custom = false) {
  const d = T0(), before = d.move.reduce((a, b) => a + b, 0), g = S.settings.moveGoal;
  if (!Number.isFinite(n) || n === 0 || Math.abs(n) > 600) { if (custom) toast('Enter minutes between -600 and 600.'); return; }
  n = Math.max(n, -before); // never below 0
  if (n === 0) return;
  d.move.push(n); save(); rc('move');
  const after = before + n;
  if (after >= g && before < g) toast('Workout goal hit. Nice swing!');
  if (custom) $('#moveCustom')?.focus();
}
function sortDump() {
  const lines = S.brainDump.split('\n').map((l) => l.trim()).filter(Boolean);
  if (!lines.length) { toast('Nothing to sort — write one thought per line.'); return; }
  const chips = [];
  let ne = 0, nt = 0;
  lines.forEach((line) => {
    const p = parseNL(line);
    if (p.repeat) {
      const start = p.time ?? 8 * 60;
      S.events.push({ id: uid(), title: p.title || 'Event', date: TK(), start, dur: p.dur || 60, important: false, repeat: p.repeat });
      chips.push({ kind: 'repeat', title: p.title, when: `${p.repeat.length === 7 ? 'daily' : p.repeat.map((d) => DAYS[d]).join(' ')} ${fmtTime(start)}` }); ne++;
    } else if (p.time != null) {
      const date = p.date || TK();
      S.events.push({ id: uid(), title: p.title || 'Event', date, start: p.time, dur: p.dur || 60, important: false, repeat: null });
      const dd = diffDays(TK(), date);
      chips.push({ kind: 'event', title: p.title, when: `${dd === 0 ? 'today' : dd > 0 && dd < 7 ? DAYS[wd(fromKey(date))] : fmtShort(date)} ${fmtTime(p.time)}` }); ne++;
    } else {
      const text = cap(line);
      S.todos.unshift({ id: uid(), text, done: false });
      chips.push({ kind: 'todo', title: text, when: '' }); nt++;
    }
  });
  S.lastSorted = chips;
  S.brainDump = '';
  save();
  rc('dump', 'top3', 'plan');
  toast(`Sorted: ${ne} to the calendar, ${nt} to-do${nt === 1 ? '' : 's'}.`);
}
function addNL(text) {
  const p = parseNL(text);
  if (p.time == null) { toast('Add a time, like “at 7pm” or “9:30am”.'); return false; }
  const date = p.date || TK();
  const e = { id: uid(), title: p.title || 'Event', date: p.repeat ? TK() : date, start: p.time, dur: p.dur || 60, important: false, repeat: p.repeat };
  S.events.push(e);
  ui.sel = e.id;
  if (!p.repeat) ui.weekOffset = Math.round(diffDays(keyOf(mondayOf(new Date())), keyOf(mondayOf(fromKey(date)))) / 7);
  save();
  toast(`Added ${e.title} · ${p.repeat ? p.repeat.map((d) => DAYS[d]).join(' ') : DAYS[wd(fromKey(date))] + ' ' + fmtShort(date)} ${fmtTime(p.time)}`);
  return true;
}
function refreshAfterHabitChange() { if (ui.tab === 'today') rc('habits'); else BUILD[ui.tab](); }

const A = {
  tab: (t) => { if (location.hash.slice(1) === t.dataset.tab) show(t.dataset.tab); else location.hash = t.dataset.tab; },
  sort: sortDump,
  t3: (t) => {
    const x = T0().top3[+t.dataset.i];
    if (!x.text.trim()) { A['t3-edit'](t); return; }
    x.done = !x.done; ui.pop = x.done ? 't3' + t.dataset.i : null; save(); rc('top3');
  },
  't3-edit': (t) => {
    const open = t.dataset.i != null || !ui.editTop3;
    ui.editTop3 = open;
    if (!open) T0().top3.forEach((x) => { x.text = x.text.trim(); if (!x.text) x.done = false; });
    save(); rc('top3');
    if (open) { const i = $(`[data-in="t3"][data-i="${t.dataset.i ?? 0}"]`); i?.focus(); i?.select(); }
  },
  't3-move': (t) => {
    const a = T0().top3, i = +t.dataset.i, j = i + +t.dataset.v;
    if (j < 0 || j > 2) return;
    [a[i], a[j]] = [a[j], a[i]]; save(); rc('top3');
  },
  't3-clear': (t) => { T0().top3[+t.dataset.i] = { text: '', done: false }; save(); rc('top3'); $(`[data-in="t3"][data-i="${t.dataset.i}"]`)?.focus(); },
  'stk-edit': () => {
    ui.editStreaks = !ui.editStreaks;
    if (!ui.editStreaks) S.streaks.forEach((s) => { s.name = s.name.trim() || 'Untitled streak'; });
    save(); rc('streaks');
  },
  todo: (t) => { const x = S.todos.find((y) => y.id === t.dataset.id); if (!x) return; x.done = !x.done; ui.pop = x.done ? 'td' + x.id : null; save(); rc('top3'); },
  'todo-del': (t) => { S.todos = S.todos.filter((y) => y.id !== t.dataset.id); save(); rc('top3'); },
  'todo-clear': () => { S.todos = S.todos.filter((y) => !y.done); save(); rc('top3'); },
  'todo-up': (t) => {
    const d = T0(), empty = d.top3.findIndex((x) => !x.text.trim());
    if (empty < 0) { toast('Top 3 is full — clear a slot first.'); return; }
    const x = S.todos.find((y) => y.id === t.dataset.id);
    if (!x) return;
    d.top3[empty] = { text: x.text, done: false };
    S.todos = S.todos.filter((y) => y !== x);
    save(); rc('top3');
  },
  'goto-ev': (t) => { const e = S.events.find((x) => x.id === t.dataset.id); ui.sel = e?.id || null; ui.weekOffset = 0; location.hash = 'week'; },
  'goto-date': (t) => { ui.weekOffset = Math.round(diffDays(keyOf(mondayOf(new Date())), keyOf(mondayOf(fromKey(t.dataset.k)))) / 7); buildWeek(); },
  water: (t) => { const d = T0(); d.water = clamp(d.water + +t.dataset.v, 0, 30); save(); rc('water'); },
  sleep: (t) => { const d = T0(); d.sleep = clamp((d.sleep ?? 7.5 - +t.dataset.v) + +t.dataset.v, 0, 14); save(); rc('sleep'); },
  move: (t) => addMove(+t.dataset.v),
  'move-custom': () => addMove(Math.round(+($('#moveCustom')?.value || 0)), true),
  'move-undo': () => { T0().move.pop(); save(); rc('move'); },
  pages: (t) => { const d = T0(); d.pages = clamp(d.pages + +t.dataset.v, 0, 5000); save(); rc('reading'); },
  'book-edit': () => { ui.editBook = true; rc('reading'); const i = $('[data-in="book"]'); i?.focus(); i?.select(); },
  hab: (t) => { const d = T0(); d.habits[t.dataset.id] = !d.habits[t.dataset.id]; ui.pop = d.habits[t.dataset.id] ? 'h' + t.dataset.id : null; save(); rc('habits'); },
  'hab-edit': () => { ui.editHabits = !ui.editHabits; rc('habits'); },
  'hab-del': (t) => { const h = S.habits.find((x) => x.id === t.dataset.id); if (h && confirm(`Delete habit “${h.name}”? Its history is kept in your data but won’t show.`)) { S.habits = S.habits.filter((x) => x !== h); save(); refreshAfterHabitChange(); } },
  mood: (t) => { const d = T0(), v = +t.dataset.v; d.mood = d.mood === v ? null : v; save(); rc('checkin'); },
  energy: (t) => { const d = T0(), v = +t.dataset.v; d.energy = d.energy === v ? null : v; save(); rc('checkin'); },

  'stk-reset': (t) => { const s = S.streaks.find((x) => x.id === t.dataset.id); if (s && confirm(`Reset “${s.name}” to 0 days?`)) { s.start = TK(); save(); rc('streaks'); toast('Reset. Day 0 — you’ve got this.'); } },
  'stk-del': (t) => { const s = S.streaks.find((x) => x.id === t.dataset.id); if (s && confirm(`Remove the streak “${s.name}”?`)) { S.streaks = S.streaks.filter((x) => x !== s); save(); rc('streaks'); } },
  ms: (t) => {
    const m = S.goal.milestones[+t.dataset.i]; if (!m) return;
    m.done = !m.done; ui.pop = 'ms' + t.dataset.i; save();
    if (ui.tab === 'today') { rc('year'); if (m.done) toast(`Milestone done: ${m.text}`); } else buildYear();
  },
  'ms-del': (t) => { S.goal.milestones.splice(+t.dataset.i, 1); save(); buildYear(); },
  goal: (t) => { const g = S.goals.find((x) => x.id === t.dataset.id); if (g) { g.done = !g.done; ui.pop = 'g' + g.id; save(); buildYear(); } },
  'goal-del': (t) => { S.goals = S.goals.filter((x) => x.id !== t.dataset.id); save(); buildYear(); },
  pix: (t) => { ui.pixYear += +t.dataset.v; buildYear(); },
  wk: (t) => { const v = +t.dataset.v; ui.weekOffset = v === 0 ? 0 : ui.weekOffset + v; buildWeek(); },
  nl: () => { const i = $('#nlIn'); if (i && i.value.trim() && addNL(i.value)) { buildWeek(); } },
  'ev-imp': () => { const e = S.events.find((x) => x.id === ui.sel); if (e) { e.important = !e.important; save(); renderCal(); renderWeekSide(); } },
  'ev-dur': (t) => { const e = S.events.find((x) => x.id === ui.sel); if (e) { e.dur = clamp(e.dur + +t.dataset.v, 15, 1440 - e.start); save(); renderCal(); renderWeekSide(); } },
  'ev-del': () => { const e = S.events.find((x) => x.id === ui.sel); if (e && (!e.repeat || confirm(`Delete every “${e.title}” in the series?`))) { S.events = S.events.filter((x) => x !== e); ui.sel = null; save(); renderCal(); renderWeekSide(); toast('Event deleted.'); } },
  'note-new': () => { const n = { id: uid(), title: '', body: '', updated: Date.now() }; S.notes.push(n); ui.noteId = n.id; ui.noteQ = ''; save(); buildNotes(); $('#nTitle')?.focus(); },
  'note-open': (t) => { ui.noteId = t.dataset.id; buildNotes(); },
  'note-del': () => { const n = S.notes.find((x) => x.id === ui.noteId); if (n && confirm(`Delete “${n.title || 'Untitled'}”?`)) { S.notes = S.notes.filter((x) => x !== n); ui.noteId = null; save(); buildNotes(); } },
  'sd-del': (t) => { S.specialDates = S.specialDates.filter((x) => x.id !== t.dataset.id); save(); buildMe(); },
  export: () => {
    flush();
    const blob = new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `planner-backup-${TK()}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast('Exported your data.');
  },
  'clear-sample': () => {
    if (!confirm('Clear all entries (events, habits, notes, logs…)? Your name, word of the year and daily goals stay.')) return;
    const keep = { name: S.name, word: S.word, settings: S.settings };
    S = normalize(keep); ui.sel = null; ui.noteId = null; save(); show(ui.tab); toast('Clean slate. Make it yours.');
  },
  reset: () => {
    if (!confirm('Erase EVERYTHING in this planner and start fresh? Export first if you want a backup.')) return;
    S = normalize({}); ui.sel = null; ui.noteId = null; save(); flush(); show('today'); toast('Planner reset.');
  },
};

const IN = {
  dump: (t) => { S.brainDump = t.value; save(); },
  t3: (t) => {
    const d = T0(); d.top3[+t.dataset.i].text = t.value; save();
    const c = $('#t3count'); if (c) c.textContent = `${d.top3.filter((x) => x.done && x.text.trim()).length}/${d.top3.filter((x) => x.text.trim()).length || 3}`;
  },
  line: (t) => { T0().line = t.value; save(); },
  book: (t) => { S.book = t.value; save(); },
  'stk-name': (t) => { const x = S.streaks.find((y) => y.id === t.dataset.id); if (x) { x.name = t.value; save(); } },
  'stk-days': (t) => {
    const x = S.streaks.find((y) => y.id === t.dataset.id), n = Math.round(+t.value);
    if (x && t.value !== '' && n >= 0 && n <= 9999) { x.start = keyOf(addDays(new Date(), -n)); save(); }
  },
  'hab-name': (t) => { const h = S.habits.find((x) => x.id === t.dataset.id); if (h) { h.name = t.value; save(); } },
  wheel: (t) => {
    const v = +t.value; S.wheel[t.dataset.k] = v; save();
    t.style.setProperty('--p', (v - 1) / 9 * 100 + '%');
    t.nextElementSibling.textContent = v;
    $('#radar').innerHTML = radarSVG(); $('#lowest').innerHTML = lowestText();
  },
  word: (t) => { S.word = t.value.toUpperCase(); save(); },
  'goal-title': (t) => { S.goal.title = t.value; save(); },
  name: (t) => { S.name = t.value; save(); renderHeader(); },
  set: (t) => { const v = Math.round(+t.value); if (v > 0) { S.settings[t.dataset.k] = clamp(v, 1, 1000); save(); } },
  'ev-title': (t) => { const e = S.events.find((x) => x.id === ui.sel); if (e) { e.title = t.value; save(); const b = $(`.ev[data-ev="${e.id}"] b`); if (b) b.firstChild.textContent = t.value; } },
  'note-q': (t) => { ui.noteQ = t.value; renderNoteList(); },
  'note-title': (t) => noteEdit('title', t.value),
  'note-body': (t) => noteEdit('body', t.value),
};
let noteT;
function noteEdit(field, v) {
  const n = S.notes.find((x) => x.id === ui.noteId); if (!n) return;
  n[field] = v; n.updated = Date.now(); S._ts = Date.now();
  $('#nSaved').textContent = 'Saving…';
  clearTimeout(noteT);
  noteT = setTimeout(() => { save(); flush(); const s = $('#nSaved'); if (s) s.textContent = 'Saved'; const w = $('#nWhen'); if (w) w.textContent = 'edited just now'; renderNoteList(); }, 400);
}

const ENTER = {
  'move-custom': () => A['move-custom'](),
  'todo-add': (t) => { const v = t.value.trim(); if (!v) return; S.todos.unshift({ id: uid(), text: cap(v), done: false }); save(); rc('top3'); $('[data-enter="todo-add"]')?.focus(); },
  'hab-add': (t) => { const v = t.value.trim(); if (!v) return; S.habits.push({ id: uid(), name: cap(v) }); save(); refreshAfterHabitChange(); $('[data-enter="hab-add"]')?.focus(); },
  'stk-add': (t) => { const v = t.value.trim(); if (!v) return; S.streaks.push({ id: uid(), name: cap(v), start: TK() }); save(); rc('streaks'); $('[data-enter="stk-add"]')?.focus(); },
  't3-done': () => A['t3-edit']({ dataset: {} }),
  'stk-done': () => A['stk-edit'](),
  'book-done': () => { ui.editBook = false; rc('reading'); },
  'ms-add': (t) => { const v = t.value.trim(); if (!v) return; S.goal.milestones.push({ text: cap(v), done: false }); save(); buildYear(); $('[data-enter="ms-add"]')?.focus(); },
  'goal-add': (t) => { const v = t.value.trim(); if (!v) return; S.goals.push({ id: uid(), text: cap(v), done: false }); save(); buildYear(); $('[data-enter="goal-add"]')?.focus(); },
  nl: (t) => { if (t.value.trim() && addNL(t.value)) { buildWeek(); $('#nlIn')?.focus(); } },
  'sd-add': (t) => {
    const p = parseNL(t.value);
    if (!p.date) { toast('Include a date, like “jan 20” or “sat”.'); return; }
    S.specialDates.push({ id: uid(), text: p.title.toLowerCase() || 'special day', date: p.date, time: p.time });
    save(); buildMe(); $('[data-enter="sd-add"]')?.focus();
  },
};

document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-act]');
  if (t && A[t.dataset.act] && !t.disabled) A[t.dataset.act](t, e);
});
document.addEventListener('input', (e) => {
  const t = e.target.closest('[data-in]');
  if (t && IN[t.dataset.in]) IN[t.dataset.in](t, e);
});
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' || e.shiftKey || e.isComposing) return;
  const t = e.target.closest('[data-enter]');
  if (t && ENTER[t.dataset.enter]) { e.preventDefault(); ENTER[t.dataset.enter](t, e); }
});
document.addEventListener('focusout', (e) => {
  const t = e.target;
  if (t.dataset?.in === 'book' && ui.editBook) setTimeout(() => { ui.editBook = false; if (ui.tab === 'today') rc('reading'); }, 0);
  if (t.dataset?.in === 'hab-name' && !t.value.trim()) { const h = S.habits.find((x) => x.id === t.dataset.id); if (h) { h.name = 'Untitled habit'; t.value = h.name; save(); } }
  if (t.dataset?.in === 'ev-title' && ui.tab === 'week') renderCal();
  if (t.dataset?.in === 'set' && ui.tab === 'me') t.value = S.settings[t.dataset.k];
  if (t.dataset?.in === 'name' || t.dataset?.in === 'word') renderHeader();
});
document.addEventListener('change', (e) => {
  if (e.target.id !== 'importFile') return;
  const f = e.target.files[0];
  if (!f) return;
  const r = new FileReader();
  r.onload = () => {
    try {
      const o = JSON.parse(r.result);
      if (!o || typeof o !== 'object' || typeof o.days !== 'object') throw new Error('not a planner file');
      if (!confirm('Replace everything in this planner with the imported file?')) return;
      S = normalize(o); ui.sel = null; ui.noteId = null; save(); flush(); show(ui.tab); toast('Imported.');
    } catch (err) { toast('That file isn’t a planner backup.'); }
  };
  r.readAsText(f);
  e.target.value = '';
});

/* ================= clock ================= */
let lastDay = TK();
setInterval(() => {
  if (ui.drag) return;
  const k = TK();
  if (k !== lastDay) { lastDay = k; show(ui.tab); return; }
  renderHeader();
  if (ui.tab === 'today') { const a = document.activeElement; if (!a || !a.closest('#card-hero, #card-plan')) rc('hero', 'plan'); }
  if (ui.tab === 'week' && !document.activeElement?.closest('#wkSel')) renderCal();
}, 60 * 1000);

show(location.hash.slice(1) || 'today');
