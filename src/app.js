// KiraMoolah: screens and money rules. Data comes from `store` (trial or cloud).
function startApp(store) {
  // ---------- constants ----------
  const CATS = {
    personal: ['Eating out', 'Groceries', 'Transport', 'Shopping', 'Bills', 'Subscriptions', 'Health', 'Family', 'Travel', 'Loans', 'Others'],
    household: ['Groceries', 'Bills', 'Subscriptions', 'Eating out', 'Outings', 'Home items', 'Travel', 'Loans', 'Others'],
    income: ['Salary', 'Bonus', 'Other income'],
  };
  const ICON = {
    'Eating out': 'M7 3v18M4 3v5a3 3 0 006 0V3M17 21V3c-2 2-3 5-3 9h3',
    Groceries: 'M3 4h3l2 11h10l2-8H7M9 20h.01M17 20h.01',
    Transport: 'M6 4h12v13H6zM6 11h12M8 17v3M16 17v3',
    Shopping: 'M5 8h14l-1 12H6zM9 8a3 3 0 016 0',
    Bills: 'M13 3L5 14h6l-1 7 8-11h-6z',
    Subscriptions: 'M4 11a8 8 0 0114-5l2 2M20 3v5h-5M20 13a8 8 0 01-14 5l-2-2M4 21v-5h5',
    Travel: 'M3 13l18-7-6 15-3-6zM12 15l4-4',
    Settle: 'M4 9h13l-3-3M20 15H7l3 3',
    Health: 'M12 20l-7-7a4.5 4.5 0 017-6 4.5 4.5 0 017 6z',
    Family: 'M9 11a3 3 0 100-6 3 3 0 000 6zM3 20c0-4 2-6 6-6s6 2 6 6M16 11a2.500 2.500 0 100-5M17 14c3 0 4 2 4 5',
    Loans: 'M4 10l8-6 8 6M6 10v8M10 10v8M14 10v8M18 10v8M4 20h16',
    Outings: 'M12 3a4 4 0 014 4c2 1 3 2 3 4a4 4 0 01-4 4H9a4 4 0 01-4-4c0-2 1-3 3-4a4 4 0 014-4zM12 11v10',
    'Home items': 'M5 11V7a3 3 0 013-3h8a3 3 0 013 3v4M3 11h3v4h12v-4h3v7H3zM6 18v2M18 18v2',
    Others: 'M6 12h.01M12 12h.01M18 12h.01',
    Transfer: 'M4 9h15l-4-4M20 15H5l4 4',
    Income: 'M4 8h16v11H4zM9 8V5h6v3M4 13h16',
  };
  const ONCE_A_MONTH = ['Bills', 'Subscriptions', 'Loans']; // not split into weekly amounts
  // One fixed colour per category, everywhere it appears. 0 is grey.
  const HUE = { 'Eating out': 2, Groceries: 6, Transport: 1, Shopping: 5, Bills: 4, Subscriptions: 4, Travel: 1, Health: 8, Family: 3, Loans: 7, Outings: 5, 'Home items': 1 };
  const hue = (c) => `var(--c${HUE[c] || 0})`;
  const EVERY = { week: 'Every week', month: 'Every month', year: 'Every year' };
  const NAV = {
    home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z', activity: 'M4 6h16M4 12h16M4 18h10', add: 'M12 5v14M5 12h14',
    insights: 'M5 20v-8M12 20V5M19 20v-5', plan: 'M12 4a8 8 0 108 8h-8z', setup: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.500v5M9 14.500v5',
  };
  const VIEWS = ['home', 'activity', 'add', 'plan', 'setup', 'account', 'card', 'insights', 'trip', 'tripform'];
  const SERVICE = 0.10, GST = 0.09; // restaurant "++": service charge first, then GST on both
  const CURRENCIES = ['SGD', 'HKD', 'CNY', 'TWD', 'JPY', 'KRW', 'MYR', 'THB', 'IDR', 'VND', 'PHP', 'USD', 'EUR', 'GBP', 'AUD', 'NZD'], WHOLE = ['JPY', 'KRW', 'IDR', 'VND'];
  const unit = (cur) => WHOLE.includes(cur) ? 1 : 100;
  const TYPES = { bank: 'Bank or debit card', card: 'Credit card', wallet: 'E-wallet', cash: 'Cash' };
  const TAG = { bank: 'Debit', card: 'Credit', wallet: 'E-wallet', cash: 'Cash' };
  const TICON = { bank: 'M4 10l8-6 8 6M6 10v8M10 10v8M14 10v8M18 10v8M4 20h16', card: 'M3 6h18v12H3zM3 10h18M7 15h3', wallet: 'M7 3h10v18H7zM11 18h2', cash: 'M3 7h18v10H3zM12 14a2 2 0 100-4 2 2 0 000 4z' };
  const COLORS = [['#F2A7A0', '#4A1512', 'Coral'], ['#9BBCF0', '#0E2C5C', 'Blue'], ['#A5D3A0', '#173D16', 'Green'], ['#C9B6EE', '#33215E', 'Purple'], ['#F4C36B', '#4A2F00', 'Gold'], ['#C9CED8', '#272C36', 'Silver'], ['#8FD3CD', '#083B37', 'Teal'], ['#F3B48C', '#4F2408', 'Orange']];

  // ---------- helpers ----------
  const $ = (s) => document.querySelector(s);
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = (n) => String(n).padStart(2, '0');
  const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parse = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const money = (c, full) => {
    const a = Math.abs(c) / 100, whole = !full && Math.abs(c) % 100 === 0;
    return (c < 0 ? '−' : '') + 'S$' + a.toLocaleString('en-SG', { minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: 2 });
  };
  const bigMoney = (c) => money(c).replace('S$', '<span class="cur">S$</span>');
  const foreign = (n, cur) => `${cur} ${(n / unit(cur)).toLocaleString('en-SG', { minimumFractionDigits: unit(cur) === 1 ? 0 : 2, maximumFractionDigits: 2 })}`;
  const dshort = (d) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  const dlong = (s) => s === iso(new Date()) ? 'Today' : parse(s).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  const sum = (a) => a.reduce((t, e) => t + e.cents, 0);
  const svg = (d, s = 22, w = 2) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" stroke-width="${w}" aria-hidden="true"><path d="${d}"></path></svg>`;
  const newId = () => 'k' + Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => (b % 36).toString(36)).join('');
  const dayGap = (a, b) => Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 864e5);
  const toCents = (t) => { const s = String(t).replace(/[S$,\s]/g, ''); return /^\d+(\.\d{1,2})?$/.test(s) ? Math.round(Number(s) * 100) : null; };

  // ---------- state ----------
  let db = { status: 'loading', uid: null, profile: null, household: null, accounts: null, joint: null, saved: null, trips: null, htrips: null };
  let entries = [];
  const ui = { view: 'home', scope: 'personal', offset: 0, range: 'month', from: '', to: '', menu: false, filter: 'all', q: '', editBudget: false, auth: 'in', err: '', join: false };
  let hist = null, histFrom = '', histBusy = false, dueBusy = false, draft = null, acct = null, trip = null, tripId = '', tripList = null, cardId = '', back = 'home', watchKey = '', today = iso(new Date()), toastTimer;
  const own = () => (db.accounts || []).filter((a) => !a.hidden), joint = () => (db.joint || []).filter((a) => !a.hidden);
  const isJoint = (id) => !!id && (db.joint || []).some((a) => a.id === id);
  const account = (id) => [...(db.accounts || []), ...(db.joint || [])].find((a) => a.id === id);
  const LAST = 'kiramoolah-last-account';
  const lastUsed = (kind, scope) => { let id = ''; try { id = JSON.parse(localStorage.getItem(LAST))?.[kind + scope] || ''; } catch {} return payable(kind, scope).some((a) => a.id === id) ? id : ''; };
  const rememberUsed = (e) => { try { localStorage.setItem(LAST, JSON.stringify({ ...JSON.parse(localStorage.getItem(LAST) || '{}'), [e.kind + e.scope]: e.acct })); } catch {} };
  // Joint accounts pay for household spending only; your own accounts can pay for either.
  const payable = (kind, scope) => kind === 'expense' && scope === 'household' ? [...own(), ...joint()] : own();
  const blank = () => ({ cents: 0, kind: 'expense', scope: ui.scope, cat: null, note: '', date: iso(new Date()), acct: lastUsed('expense', ui.scope), acct2: '', every: '', quick: false, base: 0, plus: false, people: 1, split: 50, ...onTrip(activeTrip()) });
  // Trips: yours, plus any shared with the household
  const trips = () => [...(db.trips || []), ...(db.htrips || []).map((t) => ({ ...t, joint: true }))].sort((a, b) => b.from.localeCompare(a.from));
  const tripOf = (id) => id ? trips().find((t) => t.id === id) : null;
  const activeTrip = () => { const n = iso(new Date()); return trips().find((t) => t.from <= n && t.to >= n) || null; };
  const onTrip = (t) => ({ trip: t?.id || '', cur: t && t.cur !== 'SGD' ? t.cur : '', fx: !!t && t.cur !== 'SGD', rate: t?.rate || 1, orig: 0 });
  // What was typed (base) becomes what's saved: add ++, share it out, then convert.
  function recalc() {
    const d = draft; let v = d.base;
    if (d.plus && !d.fx) { v += Math.round(v * SERVICE); v += Math.round(v * GST); }
    v = Math.round(v / d.people);
    d.orig = d.fx ? v : 0; d.cents = d.fx ? Math.round(v / unit(d.cur) / d.rate * 100) : v;
  }
  const amtText = () => draft.fx ? foreign(draft.base, draft.cur) : money(draft.cents, true);
  const amtNote = () => { const d = draft, share = d.people > 1 ? `your share of ${d.people}` : ''; return d.fx ? `about ${money(d.cents, true)}${share ? ', ' + share : ''}` : d.plus || share ? [d.plus ? `${money(d.base, true)} plus 10% service and 9% GST` : money(d.base, true), share].filter(Boolean).join(', ') : ''; };
  // Who owes whom: `net` is what the first member is owed, kept up to date with every entry.
  // An entry counts only if it carries a split, so older ones never do.
  const partner = () => db.household?.members.find((m) => m !== db.uid), splitOn = () => !!db.household?.splitFrom && !!partner();
  const owedToMe = () => (db.household.net || 0) * (db.household.members[0] === db.uid ? 1 : -1);
  function owes(e) {
    if (!db.household || e.scope !== 'household') return 0;
    const v = e.kind === 'expense' ? e.split == null ? 0 : e.cents - Math.round(e.cents * e.split / 100) : e.kind === 'settle' ? e.cents : e.kind === 'received' ? -e.cents : 0;
    return e.by === db.household.members[0] ? v : -v;
  }
  // The dates on screen: a calendar month (default), Monday-to-Sunday week, one day, or a custom range.
  function span() {
    const n = new Date(), y = n.getFullYear(), m = n.getMonth(), d = n.getDate(), o = ui.offset, kind = ui.range;
    let start, end, label;
    if (kind === 'today') { start = end = new Date(y, m, d + o); label = dlong(iso(start)); }
    else if (kind === 'week') { start = new Date(y, m, d - (n.getDay() + 6) % 7 + 7 * o); end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6); }
    else if (kind === 'custom') { start = parse(ui.from); end = parse(ui.to); }
    else { start = new Date(y, m + o, 1); end = new Date(y, m + o + 1, 0); label = start.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }); }
    const now = kind !== 'custom' && o === 0, yr = start.getFullYear() !== y || end.getFullYear() !== y ? ` ${end.getFullYear()}` : '';
    return { start, end, now, kind, days: dayGap(start, end) + 1, label: label || `${dshort(start)} – ${dshort(end)}${yr}` };
  }
  // A week's share of a monthly limit, to the nearest dollar. Weeks across two months use both month lengths.
  function weekShare(limit) {
    const { start } = span(); let t = 0;
    for (let i = 0; i < 7; i++) { const x = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i); t += limit / new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate(); }
    return Math.round(t / 100) * 100;
  }
  function rewatch() {
    if (db.status !== 'ready') return;
    const c = span(), key = [iso(c.start), iso(c.end), db.profile.householdId || '', db.uid].join();
    if (key === watchKey) return;
    watchKey = key; entries = [];
    store.watch(iso(c.start), iso(c.end), (list) => { entries = list; draw(true); });
  }

  // ---------- money rules ----------
  // Budget: only this tab's own spending. Money out: personal spending, household bills you paid from
  // your own accounts, and top-ups to a joint account. Spending from a joint account counts only under Household.
  // Balances move by the difference each entry makes, so fixing an old entry fixes the balance too.
  const effects = (e) => [[e.acct, e.kind === 'income' || e.kind === 'received' ? e.cents : -e.cents], [e.kind === 'transfer' ? e.acct2 : '', e.cents]].filter(([id]) => id && account(id));
  function balanceMoves(add, del) {
    const m = {};
    for (const e of add) for (const [id, c] of effects(e)) m[id] = (m[id] || 0) + c;
    for (const e of del) for (const [id, c] of effects(e)) m[id] = (m[id] || 0) - c;
    const out = Object.entries(m).filter(([, c]) => c).map(([id, cents]) => ({ id, cents, joint: isJoint(id) })), net = add.reduce((t, e) => t + owes(e), 0) - del.reduce((t, e) => t + owes(e), 0);
    if (net) out.push({ net });
    return out;
  }
  // Every save goes through here, so the longer history used by Insights stays in step.
  function commit(add, del = [], moves = []) {
    if (hist) { const gone = new Set([...add, ...del].map((e) => e.id)); hist = hist.filter((e) => !gone.has(e.id)).concat(add); }
    return store.put(add, del, moves);
  }
  function loadHistory() {
    if (hist || histBusy || db.status !== 'ready') return;
    histBusy = true; const n = new Date(); histFrom = iso(new Date(n.getFullYear(), n.getMonth() - 6, 1));
    store.history(histFrom).then((h) => { hist = h; histBusy = false; if (ui.view === 'plan' && ui.editBudget) return; if (ui.view === 'add') showSuggestions(); else draw(true); }, (e) => { console.warn(e); histBusy = false; });
  }
  // The last six months, using the live list for the dates on screen.
  function past() {
    if (!hist) return entries;
    const c = span(), a = iso(c.start), b = iso(c.end);
    return hist.filter((e) => e.date < a || e.date > b).concat(entries);
  }
  function suggestions(q) {
    if (!draft || draft.kind === 'transfer') return [];
    const by = {}; q = q.trim().toLowerCase();
    for (const e of past()) if (e.note && e.kind === draft.kind && e.scope === draft.scope && e.by === db.uid && (!q || e.note.toLowerCase().includes(q))) {
      const k = e.note.toLowerCase() + '|' + e.cat, x = by[k] ||= { n: 0, e }; x.n++; if (e.date > x.e.date) x.e = e;
    }
    const first = (x) => q && x.e.note.toLowerCase().startsWith(q) ? 1 : 0;
    return Object.values(by).filter((x) => x.e.note.toLowerCase() !== q || x.e.cents !== draft.cents).sort((a, b) => first(b) - first(a) || b.n - a.n || b.e.date.localeCompare(a.e.date)).slice(0, 6).map((x) => x.e);
  }
  let shown = [];
  const suggestHtml = () => { shown = suggestions(draft.note); return shown.map((e, i) => `<button type="button" data-act="fill" data-v="${i}">${esc(e.note)} <small>${money(e.cents)}</small></button>`).join(''); };
  const showSuggestions = () => { const el = $('#sugg'); if (el && draft) el.innerHTML = suggestHtml(); };

  // Repeating entries. `day` keeps the 31st as the 31st after a short month.
  function nextDate(from, every, day) {
    const d = parse(from);
    if (every === 'week') return iso(new Date(d.getFullYear(), d.getMonth(), d.getDate() + 7));
    const y = d.getFullYear() + (every === 'year' ? 1 : 0), m = d.getMonth() + (every === 'year' ? 0 : 1);
    return iso(new Date(y, m, Math.min(day, new Date(y, m + 1, 0).getDate())));
  }
  const repeats = () => (db.saved || []).filter((x) => x.type === 'repeat').sort((a, b) => a.next.localeCompare(b.next)), quicks = () => (db.saved || []).filter((x) => x.type === 'quick' && (x.scope === 'personal' || db.household));
  function entryFrom(x, id, date) {
    const acct = account(x.acct) ? x.acct : '', acct2 = account(x.acct2) ? x.acct2 : '', ids = [acct, acct2].filter(Boolean);
    const shared = ids.length > 0 && ids.every(isJoint);
    return { id, kind: x.kind, scope: x.scope, cents: x.cents, cat: x.cat, note: x.note, date, by: db.uid, ts: Date.now(), acct, acct2, shared, split: splitOn() && x.scope === 'household' && x.kind === 'expense' && !shared ? 50 : undefined };
  }
  // There is no server, so due entries are added when either of your devices opens the app.
  async function addDue() {
    if (dueBusy || !db.saved || !db.accounts || (db.profile.householdId && !db.joint) || !navigator.onLine) return;
    const now = iso(new Date()), due = repeats().filter((x) => x.on && x.next <= now && (x.scope === 'personal' || db.household));
    if (!due.length) return;
    dueBusy = true; let n = 0; const names = [];
    for (const x of due) {
      const add = []; let next = x.next;
      while (next <= now && add.length < 60) { add.push(entryFrom(x, `r${x.id}${next.replace(/-/g, '')}`, next)); next = nextDate(next, x.every, x.day); }
      try { if (await store.postDue(x, add, next, balanceMoves(add, []))) { n += add.length; names.push(x.note || x.cat); if (hist) hist = hist.concat(add); } } catch (e) { console.warn('repeat', e); break; }
    }
    dueBusy = false;
    if (n) toast(`Added ${n} repeating ${n === 1 ? 'entry' : 'entries'}: ${names.slice(0, 3).join(', ')}`);
  }
  const canEdit = (e) => e.scope === 'personal' || e.by === db.uid || !!e.shared;
  function totals(scope) {
    const ex = entries.filter((e) => e.kind === 'expense');
    const own = ex.filter((e) => e.scope === scope);
    const monthly = (scope === 'household' ? db.household?.budgets : db.profile?.budgets) || {};
    const budgets = ui.range === 'month' ? monthly : ui.range === 'week' ? Object.fromEntries(Object.entries(monthly).filter(([c]) => !ONCE_A_MONTH.includes(c)).map(([c, v]) => [c, weekShare(v)])) : {};
    const byCat = {};
    for (const e of own) if (!e.trip) byCat[e.cat] = (byCat[e.cat] || 0) + e.cents;
    const limit = Object.values(budgets).reduce((a, b) => a + b, 0);
    const used = Object.keys(budgets).reduce((t, c) => t + (byCat[c] || 0), 0);
    const mine = ex.filter((e) => e.scope === 'household' && e.by === db.uid && !e.shared);
    const moved = entries.filter((e) => e.kind === 'transfer' && e.scope === 'household' && e.by === db.uid && !e.shared);
    const topup = sum(moved.filter((e) => isJoint(e.acct2))), back = sum(moved.filter((e) => isJoint(e.acct)));
    const paidThem = sum(entries.filter((e) => e.kind === (e.by === db.uid ? 'settle' : 'received'))), paidMe = sum(entries.filter((e) => e.kind === (e.by === db.uid ? 'received' : 'settle')));
    const income = sum(entries.filter((e) => e.kind === 'income')) + back + paidMe, tripSpent = sum(own.filter((e) => e.trip));
    return { own, monthly, budgets, byCat, limit, used, left: limit - used, spent: sum(own), free: sum(own) - used - tripSpent, tripSpent, paidHH: sum(mine), topup, paidThem, income, out: sum(ex.filter((e) => e.scope === 'personal')) + sum(mine) + topup + paidThem };
  }

  // ---------- shared pieces ----------
  const seg = (act, val, opts) => `<div class="seg">${opts.map(([v, t, c]) => `<button type="button" class="${c || ''}" data-act="${act}" data-v="${v}" aria-pressed="${v === val}">${t}</button>`).join('')}</div>`;
  const scopeSeg = () => seg('scope', ui.scope, [['personal', 'Personal'], ['household', 'Household', 'h']]);
  const period = () => {
    const c = span(), plan = ui.view === 'plan', opts = [['today', 'Today'], ['week', 'This week'], ['month', 'This month'], ['custom', 'Custom']].filter(([v]) => !plan || v === 'week' || v === 'month');
    const arrow = (act, label, d, off) => c.kind === 'custom' ? '<span></span>' : `<button type="button" class="round" data-act="${act}" aria-label="${label}" ${off ? 'disabled' : ''}>${svg(d)}</button>`;
    const menu = ui.menu ? `<div class="card stack"><div class="chips">${opts.map(([v, t]) => `<button type="button" data-act="range" data-v="${v}" aria-pressed="${(ui.menu === 'custom' ? 'custom' : c.kind) === v}">${t}</button>`).join('')}</div>${ui.menu === 'custom' ? `<form data-form="dates" class="stack"><div class="two"><label class="field">From<input type="date" id="from" value="${ui.from || iso(c.start)}" required></label><label class="field">To<input type="date" id="to" value="${ui.to || iso(new Date())}" required></label></div><button class="btn">Show these dates</button></form>` : ''}</div>` : '';
    return `<div class="nav3">${arrow('prev', 'Earlier', 'M15 5l-7 7 7 7')}<button type="button" class="when" data-act="menu" aria-expanded="${!!ui.menu}">${c.label}${svg(ui.menu ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6', 18)}</button>${arrow('next', 'Later', 'M9 5l7 7-7 7', ui.offset >= 0)}</div>${menu}`;
  };
  const nameOf = (uid) => uid === db.uid ? 'You' : db.household?.names?.[uid] || 'Partner';
  const row = (e, seen) => {
    const h = e.scope === 'household', inc = e.kind === 'income', set = e.kind === 'settle' || e.kind === 'received', tr = e.kind === 'transfer' || set, from = account(e.acct)?.name, to = account(e.acct2)?.name, toMe = set && (e.kind === 'received') === (e.by === db.uid);
    const gain = inc || toMe || (tr && typeof seen === 'string' && e.acct2 === seen);
    const title = set ? toMe ? `${nameOf(partner())} paid you` : `You paid ${nameOf(partner())}` : tr ? e.note || `${from || nameOf(e.by)} to ${to || nameOf(e.by)}` : e.note || e.cat;
    const bits = [esc(set ? 'Settled up' + (from ? ` · ${from}` : '') : tr ? 'Transfer' : e.note ? e.cat : dlong(e.date))];
    if (tr && !set && e.note) bits.push(esc(`${from || nameOf(e.by)} to ${to || nameOf(e.by)}`));
    if (!tr && from) bits.push(esc(from));
    if (h) bits.push('<span class="tagh">Household</span>');
    if (h && !set && e.by !== db.uid) bits.push(esc(nameOf(e.by)));
    if (e.cur) bits.push(esc(foreign(e.orig, e.cur)));
    if (tripOf(e.trip)) bits.push(esc(tripOf(e.trip).name));
    if (h && splitOn() && e.kind === 'expense' && e.split != null && e.split !== 50) bits.push(`${esc(nameOf(e.by))} ${e.split}%`);
    const inner = `<span class="ic" style="--h:${tr ? 'var(--c0)' : inc ? 'var(--c6)' : hue(e.cat)}">${svg(ICON[set ? 'Settle' : tr ? 'Transfer' : inc ? 'Income' : e.cat] || ICON.Others, 20)}</span><span class="tx"><b>${esc(title)}</b><span class="tiny soft">${bits.join(' · ')}</span></span><span class="am ${gain ? 'plus' : tr ? 'soft' : ''}">${gain ? '+' : ''}${money(e.cents, true)}</span>`;
    return canEdit(e) ? `<button type="button" class="item" data-act="edit" data-v="${esc(e.id)}">${inner}</button>` : `<div class="item">${inner}</div>`;
  };
  const balance = (a) => a.type === 'card' ? a.bal < 0 ? `<b class="due">${money(-a.bal, true)} to pay</b>` : a.bal ? `<b>${money(a.bal, true)} credit</b>` : '<b>Nothing to pay</b>' : `<b class="${a.bal < 0 ? 'due' : ''}">${money(a.bal, true)}</b>`;
  const logo = (a) => `<span class="logo l-${a.type}">${svg(TICON[a.type] || TICON.bank, 18)}</span>`;
  const face = (a, act) => { const [bg, ink] = COLORS[a.color] || COLORS[5]; return `<button type="button" class="acard" style="background:${bg};color:${ink}" data-act="${act}" data-v="${esc(a.id)}">${logo(a)}<span class="nm">${esc(a.name)}<small>${TAG[a.type]}</small></span>${balance(a)}</button>`; };
  // What happened on one account in the dates shown.
  function cardStats(a) {
    const list = entries.filter((e) => e.acct === a.id || (e.kind === 'transfer' && e.acct2 === a.id)).sort(newest), ex = list.filter((e) => e.kind === 'expense'), by = {};
    for (const e of ex) by[e.cat] = (by[e.cat] || 0) + e.cents;
    return { list, spent: sum(ex), cats: Object.entries(by).sort((x, y) => y[1] - x[1]), into: sum(list.filter((e) => e.kind === 'income' || e.kind === 'received' || (e.kind === 'transfer' && e.acct2 === a.id))), out: sum(list.filter((e) => (e.kind === 'transfer' || e.kind === 'settle') && e.acct === a.id)) };
  }
  function accountsCard(j) {
    if (!(j ? db.joint : db.accounts)) return '';
    const list = j ? joint() : own(), total = list.reduce((t, a) => t + a.bal, 0);
    return `<section class="stack" style="gap:10px"><div class="row"><h2>${j ? 'Joint accounts' : 'My accounts'}</h2>${list.length ? '<button type="button" class="link" data-act="go" data-v="setup">Manage</button>' : `<button type="button" class="link" data-act="newacct" data-v="${j ? 'joint' : 'own'}">Add</button>`}</div>${list.length ? `<div class="wallet">${list.map((a) => face(a, 'openacct')).join('')}</div>
      <div class="row small soft"><span>${j ? 'Together' : 'Money you have'}${list.some((a) => a.type === 'card') ? ', minus card bills' : ''}</span><b>${money(total, true)}</b></div>` : `<div class="card soft">${j ? 'Add an account or card you both use. Both of you can see and edit it.' : 'Add your bank, cards, e-wallet or cash to track what you have. Only you can see these.'}</div>`}</section>`;
  }
  const newest = (a, b) => b.date.localeCompare(a.date) || (b.ts || 0) - (a.ts || 0);
  const dot = (c) => `<span class="ic s" style="--h:${hue(c)}">${svg(ICON[c] || ICON.Others, 16)}</span>`;
  const catRows = (t, scope) => {
    const names = [...new Set([...CATS[scope], ...Object.keys(t.byCat), ...Object.keys(t.budgets)])].filter((c) => t.budgets[c] || t.byCat[c]);
    return names.map((c) => {
      const s = t.byCat[c] || 0, b = t.budgets[c];
      if (!b) return `<div class="cat row"><b class="cn">${dot(c)}${esc(c)}</b><span><b>${money(s)}</b> <span class="soft">spent, no limit</span></span></div>`;
      const p = s / b;
      return `<div class="cat"><div class="row"><b class="cn">${dot(c)}${esc(c)}</b><span>${s > b ? `<b class="over">${money(s - b)} over</b>` : `<b>${money(b - s)}</b> <span class="soft">left</span>`} <span class="soft">of ${money(b)}</span></span></div><div class="bar"><i class="${p > 1 ? 'o' : ''}" style="--h:${hue(c)};width:${Math.min(100, p * 100)}%"></i></div></div>`;
    }).join('');
  };
  const noHousehold = () => `<div class="card stack"><h2>Share with your partner</h2><p class="soft">Both of you see everything under Household. Nobody else sees your Personal tab.</p>
    ${ui.join ? `<form data-form="join" class="stack"><label class="field">Household code<input id="code" autocomplete="off" autocapitalize="characters" placeholder="ABCD-EFGH-JKLM-NPQR" required></label><button class="btn">Join household</button><button type="button" class="link" data-act="joinoff">Back</button></form>`
    : `<button type="button" class="btn" data-act="mkhouse">Start a household</button><button type="button" class="btn alt" data-act="joinon">I have a code</button>`}</div>`;
  const codeText = () => (db.household?.id || '').replace(/(.{4})(?=.)/g, '$1-');
  const inviteCard = () => ui.join ? noHousehold() : `<div class="card stack"><h2>Invite your partner</h2><p class="soft">They sign up in the app, open Household, choose “I have a code” and enter this. It works once.</p><div class="code">${esc(codeText())}</div><button type="button" class="btn alt" data-act="copycode">Copy code</button><button type="button" class="link" data-act="switchon">Join your partner’s household instead</button></div>`;

  // ---------- screens ----------
  const when = (c) => c.now ? { today: 'Today', week: 'This week', month: 'This month' }[c.kind] : c.label;
  function cardView() {
    const a = account(cardId), c = span(), t = cardStats(a), card = a.type === 'card', [bg, ink] = COLORS[a.color] || COLORS[5];
    const three = card ? [['To pay now', Math.max(0, -a.bal), 'over'], ['Spent', t.spent], ['Paid off', t.into]] : [['Left now', a.bal, a.bal < 0 ? 'over' : ''], ['Spent', t.spent], ['Money in', t.into]];
    const left = `<section class="bigcard" style="background:${bg};color:${ink}"><div class="row">${logo(a)}<span class="kind">${TAG[a.type]}${isJoint(a.id) ? ' · Joint' : ''}</span></div><div class="big">${esc(a.name)}</div></section>
      <div class="card three">${three.map(([n, v, k]) => `<div><span class="tiny soft">${n}</span><b class="${k && v ? 'over' : ''}">${money(v, true)}</b></div>`).join('')}</div>
      ${t.out ? `<p class="small soft">${money(t.out, true)} was also moved out.</p>` : ''}
      ${t.cats.length ? `<h2>Where it went</h2><div class="list">${t.cats.map(([n, v]) => `<div class="cat"><div class="row"><b class="cn">${dot(n)}${esc(n)}</b><span><b>${money(v, true)}</b> <span class="soft">${Math.round(v / t.spent * 100)}%</span></span></div><div class="bar"><i style="--h:${hue(n)};width:${v / t.spent * 100}%"></i></div></div>`).join('')}</div>` : ''}`;
    const log = `<div class="stack"><div class="row"><h2>${esc(a.name)} · ${esc(when(c))}</h2><span class="small soft">${t.list.length} ${t.list.length === 1 ? 'entry' : 'entries'}</span></div>${t.list.length ? `<div class="list">${t.list.map((e) => row(e, a.id)).join('')}</div>` : '<div class="card soft">Nothing logged with this account in these dates.</div>'}</div>`;
    return `<div class="row"><button type="button" class="link backlink" data-act="go" data-v="home">${svg('M15 5l-7 7 7 7', 20)}Home</button></div>${period()}<div class="cols"><div class="stack">${left}</div>${log}</div>`;
  }

  // Budget dial: the arc is what's used, the tick is how far through the month (or week) today is.
  function dial(part, today, over, inner) {
    const R = 92, at = (f, r) => { const a = (135 + 270 * f) * Math.PI / 180; return [110 + r * Math.cos(a), 108 + r * Math.sin(a)].map((n) => n.toFixed(1)); };
    const arc = `M${at(0, R)} A${R} ${R} 0 1 1 ${at(1, R)}`, tick = today === null ? '' : `<path class="today" d="M${at(today, R - 13)} L${at(today, R + 13)}"></path>`;
    return `<div class="dial"><svg viewBox="0 0 220 186" aria-hidden="true"><path class="back" d="${arc}"></path>${part > 0 ? `<path class="use ${over ? 'o' : ''}" pathLength="100" stroke-dasharray="${Math.min(100, part * 100).toFixed(1)} 200" d="${arc}"></path>` : ''}${tick}</svg><div class="in">${inner}</div></div>`;
  }
  const quickRow = () => { const q = quicks().filter((x) => x.scope === ui.scope); return q.length ? `<section class="stack" style="gap:8px"><h2>Quick add</h2><div class="chips slide">${q.map((x) => `<button type="button" data-act="quick" data-v="${esc(x.id)}">${dot(x.cat)}${esc(x.note || x.cat)} <small>${money(x.cents)}</small></button>`).join('')}</div></section>` : ''; };
  const soon = (scope, days) => { const n = new Date(), end = iso(new Date(n.getFullYear(), n.getMonth(), n.getDate() + days)); return repeats().filter((x) => x.on && x.scope === scope && x.next <= end); };
  const soonRow = (x) => `<button type="button" class="item" data-act="editsaved" data-v="${esc(x.id)}"><span class="ic" style="--h:${x.kind === 'income' ? 'var(--c6)' : x.kind === 'transfer' ? 'var(--c0)' : hue(x.cat)}">${svg(ICON[x.kind === 'income' ? 'Income' : x.cat] || ICON.Others, 20)}</span><span class="tx"><b>${esc(x.note || x.cat)}</b><span class="tiny soft">${dlong(x.next)} · ${EVERY[x.every]}${x.on ? '' : ' · Paused'}${x.cancel ? ' · <b class="over">To cancel</b>' : ''}</span></span><span class="am">${money(x.cents, true)}</span></button>`;

  const tripSpent = (id) => sum(past().filter((e) => e.trip === id && e.kind === 'expense'));
  function tripCard(t) {
    const n = iso(new Date()), len = dayGap(parse(t.from), parse(t.to)) + 1, spent = tripSpent(t.id), p = t.budget ? spent / t.budget : 0;
    const state = n < t.from ? `Starts in ${dayGap(new Date(), parse(t.from))} day${dayGap(new Date(), parse(t.from)) === 1 ? '' : 's'}` : n > t.to ? `${dshort(parse(t.from))} – ${dshort(parse(t.to))} ${t.to.slice(0, 4)}` : `Day ${dayGap(parse(t.from), new Date()) + 1} of ${len}`;
    return `<button type="button" class="card trip" data-act="opentrip" data-v="${esc(t.id)}"><span class="row"><span class="cn">${dot('Travel').replace('ic s', 'ic')}<span class="tx"><b>${esc(t.name)}</b><small>${state}${t.joint ? ' · Shared' : ''}${t.cur !== 'SGD' ? ` · ${esc(t.cur)}` : ''}</small></span></span><span class="am">${money(spent)}${t.budget ? `<small>of ${money(t.budget)}</small>` : ''}</span></span>${t.budget ? `<span class="bar"><i class="${p > 1 ? 'o' : ''}" style="--h:var(--c1);width:${Math.min(100, p * 100)}%"></i></span>` : ''}</button>`;
  }
  function tripView() {
    const t = tripOf(tripId), list = (tripList || []).filter((e) => e.trip === tripId).sort(newest), ex = list.filter((e) => e.kind === 'expense'), total = sum(ex), len = dayGap(parse(t.from), parse(t.to)) + 1, on = ex.filter((e) => e.date >= t.from && e.date <= t.to), n = iso(new Date()), gone = n < t.from ? 0 : Math.min(len, dayGap(parse(t.from), new Date()) + 1);
    const by = {}; for (const e of ex) by[e.cat] = (by[e.cat] || 0) + e.cents;
    const cats = Object.entries(by).sort((x, y) => y[1] - x[1]), over = t.budget && total > t.budget;
    const three = [[t.budget ? over ? 'Over by' : 'Left' : 'Entries', t.budget ? money(Math.abs(t.budget - total)) : ex.length, over ? 'over' : ''], ['Other dates', money(total - sum(on))], ['Per day there', gone ? money(Math.round(sum(on) / gone / 100) * 100) : '–']];
    const left = `<section class="card"><span class="soft">${dshort(parse(t.from))} – ${dshort(parse(t.to))} ${t.to.slice(0, 4)} · ${len} day${len > 1 ? 's' : ''}</span><div class="big num">${bigMoney(total)}</div>${t.budget ? `<div class="bar"><i class="${over ? 'o' : ''}" style="--h:var(--c1);width:${Math.min(100, total / t.budget * 100)}%"></i></div><p class="small soft" style="margin-top:8px">of ${money(t.budget)}</p>` : ''}</section>
      <div class="card three">${three.map(([a, b, k]) => `<div><span class="tiny soft">${a}</span><b class="${k || ''}">${b}</b></div>`).join('')}</div>${t.cur !== 'SGD' ? `<p class="small soft">S$1 = ${esc(t.cur)} ${t.rate}. Each entry keeps the rate it was saved with.</p>` : ''}
      ${cats.length ? `<div class="card stack" style="gap:12px"><h2>Where it went</h2><div class="split tall" aria-hidden="true">${cats.map(([k, v]) => `<i style="flex:${v};background:${hue(k)}"></i>`).join('')}</div><div>${cats.map(([k, v]) => `<div class="crow">${dot(k)}<span>${esc(k)}</span><b>${money(v, true)}</b><span class="soft pc">${Math.round(v / total * 100)}%</span></div>`).join('')}</div></div>` : ''}`;
    return `<div class="row"><button type="button" class="link backlink" data-act="go" data-v="plan">${svg('M15 5l-7 7 7 7', 20)}Budget</button><button type="button" class="link" data-act="edittrip">Edit</button></div><h1>${esc(t.name)}</h1><div class="cols"><div class="stack">${left}</div><div class="stack"><button type="button" class="btn" data-act="addtrip">Add to this trip</button>${tripList === null ? '<p class="soft">Loading…</p>' : list.length ? `<div class="list">${list.map((e) => row({ ...e, trip: '' })).join('')}</div>` : '<div class="card soft">Nothing logged yet. Flights and hotels paid before you go can be added here too.</div>'}</div></div>`;
  }
  function tripForm() {
    const t = trip;
    return `<div class="row"><h1>${t.id ? 'Edit trip' : 'New trip'}</h1><button type="button" class="link" data-act="cancel">Cancel</button></div>
      <form data-form="trip" class="stack"><label class="field">Name<input id="tname" maxlength="40" autocomplete="off" placeholder="For example Shanghai" value="${esc(t.name)}" required></label>
      <div class="two"><label class="field">First day<input type="date" id="tfrom" value="${t.from}" required></label><label class="field">Last day<input type="date" id="tto" value="${t.to}" required></label></div>
      <label class="field">Currency<select id="tcur">${CURRENCIES.map((c) => `<option ${c === t.cur ? 'selected' : ''}>${c}</option>`).join('')}</select></label>
      <label class="field" id="tratebox" ${t.cur === 'SGD' ? 'hidden' : ''}><span>S$1 buys how many <span id="tcurname">${esc(t.cur)}</span>?</span><input id="trate" inputmode="decimal" autocomplete="off" placeholder="For example 5.8" value="${t.cur === 'SGD' ? '' : t.rate}"></label>
      <label class="field">Budget in S$ (optional)<input id="tbudget" inputmode="decimal" autocomplete="off" value="${t.budget ? t.budget / 100 : ''}"></label>
      ${!t.id && db.household && db.htrips ? `<label class="card row"><span><b>Share with ${esc(partner() ? nameOf(partner()) : 'your partner')}</b><br><span class="small soft">They see the trip and its Household entries. Your Personal entries stay hidden.</span></span><input type="checkbox" class="switch" id="tjoint" ${t.joint ? 'checked' : ''}></label>` : ''}
      <button class="btn">Save trip</button>${t.id ? '<button type="button" class="btn bad" data-act="rmtrip">Remove trip</button>' : ''}</form>`;
  }

  function home() {
    const c = span(), now = c.now && (c.kind === 'month' || c.kind === 'week'), hh = ui.scope === 'household';
    const at = activeTrip() || trips().find((x) => x.from > iso(new Date()) && dayGap(new Date(), parse(x.from)) <= 14);
    if (at) loadHistory();
    const head = `<div class="row"><h1>Home</h1><button type="button" class="round gear" data-act="go" data-v="setup" aria-label="Settings">${svg(NAV.setup)}</button></div>${scopeSeg()}`;
    if (hh && !db.household) return head + noHousehold();
    const t = totals(ui.scope), idx = dayGap(c.start, new Date()), remain = c.days - idx, wk = c.kind === 'week', hasBudget = Object.keys(t.monthly).length > 0;
    const num = t.limit ? Math.abs(t.left) : t.spent, cap = t.limit ? (t.left < 0 ? 'over budget' : hh ? 'left together' : 'left to spend') : c.kind === 'today' && c.now ? 'spent today' : 'spent';
    const each = now && t.limit && t.left > 0 ? `${money(Math.floor(t.left / remain / 100) * 100)} a day for ${remain} more day${remain > 1 ? 's' : ''}` : `Day ${idx + 1} of ${c.days}`;
    const pace = Math.round((t.limit * (idx + 1) / c.days - t.used) / 100) * 100;
    let who = '';
    if (hh && t.spent && db.household.members.length > 1) {
      const paid = db.household.members.map((m) => [nameOf(m), sum(t.own.filter((e) => e.by === m && !e.shared))]), fromJoint = sum(t.own.filter((e) => e.shared));
      if (fromJoint) paid.push(['Joint', fromJoint]);
      const col = ['var(--c1)', 'var(--c2)', 'var(--c3)'];
      who = `<div class="split" aria-hidden="true">${paid.filter(([, v]) => v).map(([n, v]) => `<i style="flex:${v};background:${col[paid.findIndex((x) => x[0] === n) % 3]}"></i>`).join('')}</div><div class="row small">${paid.map(([n, v], i) => `<span><i class="key" style="background:${col[i % 3]}"></i>${esc(n)}<br><b>${money(v)}</b></span>`).join('')}</div>`;
    }
    const inner = `<div class="big ${t.limit && t.left < 0 ? 'over' : ''}">${bigMoney(num)}</div><div class="soft">${cap}${wk && now && t.limit ? ' this week' : ''}</div>`;
    const words = t.limit ? `${now && t.left >= 0 ? `<b>${each}</b><br>` : ''}<span class="soft">${money(t.used)} used of ${money(t.limit)}${now && t.left >= 0 && pace ? `, ${money(Math.abs(pace))} ${pace > 0 ? 'under' : 'over'} the pace for today` : ''}.${wk ? ' Bills, subscriptions and loans aren’t counted.' : ''}${t.tripSpent ? ` Trips (${money(t.tripSpent)}) are kept separate.` : ''}</span>` : `<span class="soft">${hasBudget ? `${t.own.length} ${t.own.length === 1 ? 'entry' : 'entries'}${hh ? '' : ' of your own'}` : 'No budget set yet.'}</span>`;
    const hero = `<section class="card hero">${t.limit ? dial(t.used / t.limit, now ? (idx + 1) / c.days : null, t.left < 0, inner) : `<div class="plain">${inner}</div>`}<p class="words small">${words}</p>${who}</section>`;
    const three = hh ? '' : `<div class="card three"><div><span class="tiny soft">Money in</span><b>${money(t.income)}</b></div><div><span class="tiny soft">Money out</span><b>${money(t.out)}</b></div><div><span class="tiny soft">Kept</span><b>${money(t.income - t.out)}</b></div></div>
      ${t.paidHH || t.topup || t.paidThem ? `<p class="small soft">Money out includes ${[t.paidHH && `${money(t.paidHH)} you paid for the household`, t.topup && `${money(t.topup)} moved to a joint account`, t.paidThem && `${money(t.paidThem)} paid to ${esc(nameOf(partner()))}`].filter(Boolean).join(' and ')}.</p>` : ''}`;
    const net = hh && splitOn() ? owedToMe() : 0;
    const owe = hh && splitOn() ? `<section class="card row owe"><div><b>${net ? net > 0 ? `${esc(nameOf(partner()))} owes you ${money(net)}` : `You owe ${esc(nameOf(partner()))} ${money(-net)}` : 'All square'}</b><p class="small soft">${net ? 'For household things you each paid yourselves' : 'Neither of you owes the other'}</p></div>${net ? '<button type="button" class="pillbtn" data-act="settle">Settle up</button>' : ''}</section>` : '';
    const tripBox = at && (!hh || at.joint) && c.now ? tripCard(at) : '';
    const next = soon(ui.scope, 14).slice(0, 3), coming = next.length ? `<section class="stack" style="gap:10px"><h2>Coming up</h2><div class="list">${next.map(soonRow).join('')}</div></section>` : '';
    const setb = hasBudget ? '' : `<button type="button" class="btn" data-act="setbudget">Set a budget</button>`;
    const feed = entries.filter((e) => hh ? e.scope === 'household' : e.scope === 'personal' || (e.by === db.uid && !e.shared) || ['settle', 'received'].includes(e.kind)).sort(newest), few = feed.slice(0, 6);
    const recent = `<div class="stack"><div class="row"><h2>${esc(when(c))}</h2><button type="button" class="link" data-act="go" data-v="activity">${feed.length > few.length ? `See all ${feed.length}` : 'Activity'}</button></div>${few.length ? `<div class="list">${few.map(row).join('')}</div>` : `<div class="card soft">Nothing logged ${c.now ? 'yet. Tap + to add one.' : 'in these dates.'}</div>`}</div>`;
    const left = hero + owe + tripBox + three + setb + quickRow() + accountsCard(hh) + coming + (hh && db.household.members.length < 2 ? inviteCard() : '') + (hh && t.limit ? `<h2>Shared budgets</h2><div class="list">${catRows(t, 'household')}</div>` : '');
    return head + period() + `<div class="cols"><div class="stack">${left}</div>${recent}</div>`;
  }

  // Bars with an average line. Drag or use the arrow keys to read each one.
  function bars(data, { avg, unit, label }) {
    const max = Math.max(...data.map((d) => d.v), avg || 0, 1), top = Math.max(0, ...data.map((d) => d.v));
    return `<div class="chart" tabindex="0" role="img" aria-label="${esc(label)}. Highest ${money(top)}${avg ? `, average ${money(avg)} ${unit}` : ''}." data-chart="${esc(JSON.stringify(data.map((d) => [d.name, d.v])))}">
      <div class="read small"><span class="soft">Highest</span> <b>${money(top)}</b></div><div class="plot">${data.map((d) => `<i class="${d.off ? 'off' : ''}" style="height:${d.v ? Math.max(2, d.v / max * 100) : 0}%"></i>`).join('')}${avg ? `<em style="bottom:${avg / max * 100}%"><span>${money(Math.round(avg / 100) * 100)} ${unit}</span></em>` : ''}</div><div class="axis tiny soft">${data.map((d) => `<span>${d.tick ?? ''}</span>`).join('')}</div></div>`;
  }
  const median = (a) => { const b = [...a].sort((x, y) => x - y), m = b.length >> 1; return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2; };
  // Far above what's normal for its category: 2.5 times the usual, and outside the usual spread.
  function unusual(list, all) {
    const out = [];
    for (const e of list) {
      const same = all.filter((x) => x.cat === e.cat && x.id !== e.id && x.date <= e.date).map((x) => x.cents);
      if (same.length < 5) continue;
      const mid = median(same), wide = median(same.map((v) => Math.abs(v - mid))) * 1.4826;
      if (e.cents >= 2.5 * mid && e.cents > mid + 3 * wide) out.push({ e, mid, times: e.cents / mid });
    }
    return out.sort((a, b) => b.times - a.times).slice(0, 3);
  }
  function insights() {
    const hh = ui.scope === 'household', head = `<h1>Insights</h1>${scopeSeg()}`;
    if (hh && !db.household) return head + noHousehold();
    const c = span(), all = past().filter((e) => e.kind === 'expense' && e.scope === ui.scope), a = iso(c.start), b = iso(c.end), now = new Date(), list = all.filter((e) => e.date >= a && e.date <= b), total = sum(list), daily = list.filter((e) => !ONCE_A_MONTH.includes(e.cat) && !e.trip);
    const gone = c.now ? dayGap(c.start, now) + 1 : c.days, days = Array.from({ length: c.days }, (_, i) => new Date(c.start.getFullYear(), c.start.getMonth(), c.start.getDate() + i));
    // Same number of days in the period before
    const p0 = c.kind === 'month' ? new Date(c.start.getFullYear(), c.start.getMonth() - 1, 1) : new Date(c.start.getFullYear(), c.start.getMonth(), c.start.getDate() - c.days), lastDay = c.kind === 'month' ? new Date(p0.getFullYear(), p0.getMonth() + 1, 0).getDate() : c.days;
    const p1 = new Date(p0.getFullYear(), p0.getMonth(), p0.getDate() + (c.now && c.kind !== 'today' ? Math.min(gone, lastDay) : lastDay) - 1), was = sum(all.filter((e) => e.date >= iso(p0) && e.date <= iso(p1))), diff = total - was;
    const before = { today: 'the day before', week: 'the week before', month: p0.toLocaleDateString('en-GB', { month: 'long' }), custom: 'the same number of days before' }[c.kind];
    const compare = hist && iso(p0) >= histFrom && was ? `<p class="small"><b class="${diff > 0 ? 'over' : 'plus'}">${money(Math.abs(Math.round(diff / 100) * 100))} ${diff > 0 ? 'more' : 'less'}</b> <span class="soft">than ${c.now && c.kind !== 'today' ? `by this point in ${before}` : before}</span></p>` : '';
    let chart = '';
    if (c.days > 1 && daily.length) {
      const by = {}; for (const e of daily) by[e.date] = (by[e.date] || 0) + e.cents;
      let data;
      if (c.days <= 62) data = days.map((d, i) => ({ name: dlong(iso(d)), v: by[iso(d)] || 0, tick: c.days <= 7 ? d.toLocaleDateString('en-GB', { weekday: 'short' }) : i % 7 === 0 ? d.getDate() : '' }));
      else { const m = {}; for (const d of days) m[iso(d).slice(0, 7)] = 0; for (const e of daily) m[e.date.slice(0, 7)] += e.cents; data = Object.entries(m).map(([k, v]) => { const d = parse(k + '-01'); return { name: d.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }), v, tick: d.toLocaleDateString('en-GB', { month: 'short' }) }; }); }
      chart = `<div class="card stack" style="gap:10px"><h2>Day to day</h2>${bars(data, { avg: c.days <= 62 ? sum(daily) / gone : sum(daily) / data.length, unit: c.days <= 62 ? 'a day' : 'a month', label: 'Spending by ' + (c.days <= 62 ? 'day' : 'month') })}<p class="tiny soft">Bills, subscriptions, loans and trips are left out, so one big payment doesn’t hide the rest.</p></div>`;
    }
    const cat = {}; for (const e of list) cat[e.cat] = (cat[e.cat] || 0) + e.cents;
    const cats = Object.entries(cat).sort((x, y) => y[1] - x[1]);
    const where = cats.length ? `<div class="card stack" style="gap:12px"><h2>Where it went</h2><div class="split tall" aria-hidden="true">${cats.map(([n, v]) => `<i style="flex:${v};background:${hue(n)}"></i>`).join('')}</div><div>${cats.map(([n, v]) => `<div class="crow">${dot(n)}<span>${esc(n)}</span><b>${money(v, true)}</b><span class="soft pc">${Math.round(v / total * 100)}%</span></div>`).join('')}</div></div>` : '';
    const months = Array.from({ length: 6 }, (_, i) => new Date(now.getFullYear(), now.getMonth() - 5 + i, 1)).map((d) => ({ name: d.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }), tick: d.toLocaleDateString('en-GB', { month: 'short' }), v: sum(all.filter((e) => e.date.startsWith(iso(d).slice(0, 7)))) })), full = months.slice(0, 5).filter((m) => m.v);
    const trend = hist && full.length ? `<div class="card stack" style="gap:10px"><h2>Last 6 months</h2>${bars(months.map((m, i) => ({ ...m, off: i < 5 })), { avg: full.reduce((t, m) => t + m.v, 0) / full.length, unit: 'a month', label: 'Total spending by month' })}<p class="tiny soft">Everything included. The average leaves out this month, which isn’t finished.</p></div>` : '';
    const odd = hist ? unusual(list.filter((e) => !e.trip), all.filter((e) => !e.trip)) : [];
    const oddCard = odd.length ? `<section class="stack" style="gap:10px"><h2>Higher than usual</h2><div class="list">${odd.map(({ e, mid, times }) => `<div class="item">${dot(e.cat).replace('ic s', 'ic')}<span class="tx"><b>${esc(e.note || e.cat)}</b><span class="tiny soft">${dlong(e.date)} · about ${times.toFixed(times < 10 ? 1 : 0)}x your usual ${money(Math.round(mid / 100) * 100)} for ${esc(e.cat)}</span></span><span class="am">${money(e.cents, true)}</span></div>`).join('')}</div></section>` : '';
    const reps = repeats().filter((x) => x.on && x.scope === ui.scope && x.kind === 'expense'), per = reps.reduce((t, x) => t + x.cents * ({ week: 52 / 12, month: 1, year: 1 / 12 }[x.every]), 0);
    const quit = reps.filter((x) => x.cancel).reduce((t, x) => t + x.cents * ({ week: 52, month: 12, year: 1 }[x.every]), 0);
    const repCard = reps.length ? `<section class="stack" style="gap:10px"><div class="row"><h2>Repeating</h2><span class="small soft">${money(Math.round(per / 100) * 100)} a month</span></div><p class="small soft">That’s about ${money(Math.round(per * 12 / 100) * 100)} a year.${quit ? ` <b class="plus">Cancelling the ones you’ve marked would save ${money(quit)} a year.</b>` : ''}</p><div class="list">${reps.slice(0, 6).map(soonRow).join('')}</div></section>` : '';
    const top = `<section class="card"><span class="soft">${c.now ? { today: 'Spent today', week: 'Spent this week', month: 'Spent this month' }[c.kind] : 'Spent'}</span><div class="big num">${bigMoney(total)}</div>${compare}</section>`;
    return head + period() + (list.length ? '' : '<div class="card soft">Nothing spent in these dates.</div>') + `<div class="cols"><div class="stack">${list.length ? top : ''}${list.length ? chart : ''}${where}</div><div class="stack">${trend}${oddCard}${repCard}</div></div>${hist ? '' : '<p class="small soft">Loading earlier months…</p>'}`;
  }

  function activity() {
    const f = ui.filter, q = ui.q.trim().toLowerCase();
    const list = entries.filter((e) => (f === 'all' || (f === 'income' || f === 'transfer' ? e.kind === f || (f === 'transfer' && ['settle', 'received'].includes(e.kind)) : e.kind === 'expense' && e.scope === f)) && (!q || `${e.note} ${e.cat} ${account(e.acct)?.name || ''} ${account(e.acct2)?.name || ''}`.toLowerCase().includes(q))).sort(newest);
    const groups = {};
    for (const e of list) (groups[e.date] ||= []).push(e);
    const chips = [['all', 'All'], ['personal', 'Personal'], ['household', 'Household'], ['income', 'Income'], ['transfer', 'Transfers']];
    return `<h1>Activity</h1>${period()}<input id="search" type="search" aria-label="Search these dates" placeholder="Search these dates" value="${esc(ui.q)}">
      <div class="chips">${chips.map(([v, t]) => `<button type="button" data-act="filter" data-v="${v}" aria-pressed="${f === v}">${t}</button>`).join('')}</div>
      ${list.length ? Object.entries(groups).map(([d, es]) => { const out = sum(es.filter((e) => e.kind === 'expense')); return `<section class="stack" style="gap:8px"><div class="row small"><b>${dlong(d)}</b><span class="soft">${out ? money(out, true) : ''}</span></div><div class="list">${es.map(row).join('')}</div></section>`; }).join('') : `<div class="card soft">${q || f !== 'all' ? 'No matches in these dates.' : 'Nothing logged in these dates.'}</div>`}`;
  }

  function add() {
    const d = draft, inc = d.kind === 'income', tr = d.kind === 'transfer', set = d.kind === 'settle' || d.kind === 'received', which = inc ? 'income' : tr ? 'transfer' : d.scope, cats = CATS[which], spend = d.kind === 'expense' && !d.saved, theirs = d.prev && d.prev.by !== db.uid;
    const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '00', '0', 'del'];
    const pick = (field, label, list) => `<div class="pay"><span class="tiny soft">${label}</span><div class="chips">${list.map((a) => `<button type="button" data-act="${field}" data-v="${esc(a.id)}" aria-pressed="${d[field] === a.id}">${esc(a.name)}${isJoint(a.id) ? ' <small>joint</small>' : ''}</button>`).join('')}</div></div>`;
    const all = theirs ? joint() : [...own(), ...joint()], pay = set ? own() : theirs ? joint() : payable(d.kind, d.scope);
    const middle = tr ? all.length < 2 ? `<div class="card stack"><p class="soft">You need two accounts to move money between them.</p><button type="button" class="btn alt" data-act="newacct" data-v="own">Add an account</button></div>` : pick('acct', 'From', all) + pick('acct2', 'To', all)
      : set ? pay.length ? pick('acct', d.kind === 'settle' ? 'Paid from' : 'Goes into', pay) : '' : `<div class="chips cats">${cats.map((c) => `<button type="button" data-act="cat" data-v="${esc(c)}" aria-pressed="${d.cat === c}"><span class="tiny ic s" style="--h:${inc ? 'var(--c6)' : hue(c)}">${svg(ICON[inc ? 'Income' : c] || ICON.Others, 16)}</span>${c}</button>`).join('')}</div>${pay.length ? pick('acct', inc ? 'Goes into' : 'Paid with', pay) : ''}`;
    return `<div class="row"><h1>${set ? 'Settle up' : d.saved ? d.saved.type === 'repeat' ? 'Edit repeating' : 'Edit quick add' : d.id ? 'Edit' : inc ? 'Add income' : tr ? 'Move money' : 'Add expense'}</h1><button type="button" class="link" data-act="cancel">Cancel</button></div>
      ${set ? `<p class="soft">${d.kind === 'settle' ? `Record what you paid ${esc(nameOf(partner()))}.` : `Record what ${esc(nameOf(partner()))} paid you.`} The app doesn’t move any money.</p>` : theirs ? '<p class="small soft">From a joint account, so either of you can edit it.</p>' : seg('which', which, [['personal', 'Personal'], ['household', 'Household', 'h'], ['income', 'Income', 'i'], ...(db.accounts ? [['transfer', 'Transfer', 't']] : [])])}
      <div class="amtrow">${spend ? tripOf(d.trip) && tripOf(d.trip).cur !== 'SGD' ? `<button type="button" class="tool" data-act="fx" aria-label="Switch currency">${d.fx ? esc(d.cur) : 'S$'}</button>` : `<button type="button" class="tool" data-act="plus" aria-pressed="${d.plus}" aria-label="Add 10% service and 9% GST">++</button>` : '<span></span>'}<div class="big amt ${amtText().length > 8 ? 'long' : ''}" id="amt" aria-live="polite">${amtText()}</div>${spend ? `<label class="tool ${d.people > 1 ? 'on' : ''}"><span aria-hidden="true">÷${d.people > 1 ? d.people : ''}</span><select id="people" aria-label="Split the bill between">${Array.from({ length: 12 }, (_, i) => `<option value="${i + 1}" ${d.people === i + 1 ? 'selected' : ''}>${i ? `${i + 1} people, log my share` : 'Just me'}</option>`).join('')}</select></label>` : '<span></span>'}</div>
      <p class="small soft amtnote" id="amtnote">${amtNote()}</p>
      ${middle}
      ${tr || set || d.saved ? '' : `<div class="chips slide sugg" id="sugg" aria-label="Suggestions">${suggestHtml()}</div>`}
      <div class="two"><input id="note" aria-label="Note" placeholder="Note (optional)" maxlength="120" autocomplete="off" value="${esc(d.note)}">${d.saved?.type === 'quick' ? '' : `<input id="date" aria-label="${d.saved ? 'Next date' : 'Date'}" type="date" value="${d.date}">`}</div>${d.saved ? d.saved.type === 'repeat' ? '<p class="tiny soft">The date is when it’s next added.</p>' : '' : ''}
      <div class="keys">${keys.map((k) => `<button type="button" data-act="key" data-v="${k}" ${k === 'del' ? 'aria-label="Delete last digit"' : ''}>${k === 'del' ? svg('M9 6h12v12H9l-6-6zM12.500 9.500l5 5M17.500 9.500l-5 5', 26) : k}</button>`).join('')}</div>
      ${(() => {
        const rows = [], pickTrip = trips().filter((t) => t.id === d.trip || t.to >= iso(new Date(new Date().getFullYear(), new Date().getMonth() - 2, 1)));
        if (spend && !theirs && pickTrip.length) rows.push(`<label class="row"><span>Trip</span><select id="tripsel" aria-label="Trip"><option value="">None</option>${pickTrip.map((t) => `<option value="${esc(t.id)}" ${t.id === d.trip ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select></label>`);
        if (spend && !theirs && d.scope === 'household' && splitOn()) rows.push(`<label class="row"><span>Your share</span><select id="split" aria-label="Your share">${[...new Set([50, 0, 25, 33, 40, 60, 67, 75, 100, -1, d.split])].map((n) => `<option value="${n}" ${n === d.split ? 'selected' : ''}>${{ '-1': 'Not counted', 50: 'Half each', 0: `All ${nameOf(partner())}’s`, 100: 'All mine' }[n] || n + '%'}</option>`).map((o) => o.replace(/>([^<]*)</, (_, t) => `>${esc(t)}<`)).join('')}</select></label>`);
        if (db.saved && !theirs && !set && d.saved?.type !== 'quick') rows.push(`<label class="row"><span>Repeat</span><select id="every" aria-label="Repeat">${d.saved ? '' : '<option value="">Never</option>'}${Object.entries(EVERY).map(([v, t]) => `<option value="${v}" ${d.every === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`);
        if (d.saved?.type === 'repeat' && d.kind === 'expense') rows.push(`<label class="row"><span>Planning to cancel</span><input type="checkbox" id="cancelit" class="switch" ${d.cancel ? 'checked' : ''}></label>`);
        if (db.saved && !theirs && !set && !d.saved) rows.push(`<label class="row"><span>Save as quick add</span><input type="checkbox" id="quick" class="switch" ${d.quick ? 'checked' : ''}></label>`);
        return rows.length ? `<div class="card opts">${rows.join('')}</div>` : '';
      })()}
      ${d.saved ? `${d.saved.type === 'repeat' ? `<button type="button" class="btn alt" data-act="pause">${d.saved.on ? 'Pause' : 'Resume'}</button>` : ''}<button type="button" class="btn bad" data-act="rmsaved">Remove</button>` : d.id ? '<button type="button" class="btn bad" data-act="delete">Delete</button>' : ''}<div class="savebar"><button type="button" class="btn" data-act="save">Save</button></div>`;
  }

  function accountForm() {
    const a = acct, card = a.type === 'card';
    return `<div class="row"><h1>${a.id ? 'Edit account' : a.joint ? 'Add joint account' : 'Add account'}</h1><button type="button" class="link" data-act="cancel">Cancel</button></div>
      <p class="soft">${a.joint ? 'Both of you can see and edit this account.' : 'Only you can see this account.'}</p>
      <form data-form="account" class="stack"><label class="field">Nickname<input id="aname2" maxlength="30" autocomplete="off" placeholder="For example DBS" value="${esc(a.name)}" required></label><p class="small soft">Use a nickname, never the account or card number.</p>
      <label class="field">Type<select id="atype">${Object.entries(TYPES).map(([v, t]) => `<option value="${v}" ${v === a.type ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
      <label class="field"><span id="ballabel">${card ? 'Amount to pay now' : 'Balance now'}</span><input id="abal" inputmode="decimal" autocomplete="off" placeholder="0.00" value="${a.bal === null ? '' : ((card ? -a.bal : a.bal) / 100).toFixed(2)}"></label>
      <fieldset class="swatches"><legend class="field">Colour</legend>${COLORS.map(([bg, , n], i) => `<label style="background:${bg}"><input type="radio" name="acolor" value="${i}" aria-label="${n}" ${i === a.color ? 'checked' : ''}></label>`).join('')}</fieldset>
      <button class="btn">Save</button>${a.id ? '<button type="button" class="btn bad" data-act="rmacct">Remove account</button>' : ''}</form>`;
  }

  function plan() {
    const hh = ui.scope === 'household', head = `<h1>Budget</h1>${scopeSeg()}`;
    if (hh && !db.household) return head + noHousehold();
    const t = totals(ui.scope), week = ui.range === 'week';
    if (ui.editBudget) return head + `<form data-form="budget" class="stack"><p class="soft">Monthly limit for each category. Leave blank for no limit.</p><div class="list">${CATS[ui.scope].map((c, i) => `<div class="blim"><label for="b${i}">${c}</label><input id="b${i}" data-cat="${esc(c)}" inputmode="decimal" autocomplete="off" placeholder="No limit" value="${t.monthly[c] ? t.monthly[c] / 100 : ''}"></div>`).join('')}</div><button class="btn">Save budget</button><button type="button" class="link" data-act="budgetoff">Cancel</button></form>`;
    const rows = catRows(t, ui.scope);
    return head + period() + (week ? '<p class="small soft">Each week’s share of your monthly limits. Bills, subscriptions and loans aren’t split, because they come once a month.</p>' : '') + (t.limit ? `<div class="row" style="align-items:flex-end"><div><span class="small soft">${t.left < 0 ? 'Over by' : 'Left'}</span><div class="big ${t.left < 0 ? 'over' : ''}" style="font-size:36px">${money(Math.abs(t.left))}</div></div><span class="small soft" style="text-align:right">${money(t.used)} used<br>of ${money(t.limit)}</span></div>` : '')
      + (rows ? `<div class="list">${rows}</div>` : `<div class="card soft">No budget yet. Set a limit for the categories you care about.</div>`)
      + (!week && t.limit && t.free ? `<p class="small soft">Another ${money(t.free)} went to categories with no limit.</p>` : '')
      + `<button type="button" class="btn ${t.limit ? 'alt' : ''}" data-act="setbudget">${Object.keys(t.monthly).length ? 'Edit monthly budget' : 'Set a budget'}</button>`
      + (t.tripSpent ? `<p class="small soft">${money(t.tripSpent)} went to trips, which have their own budgets.</p>` : '')
      + (db.trips ? `<section class="stack" style="gap:10px"><div class="row"><h2>Trips</h2><button type="button" class="link" data-act="newtrip">New trip</button></div>${trips().filter((x) => !hh || x.joint).map(tripCard).join('') || `<div class="card soft">Give a trip its own budget and currency, so it doesn’t eat into your month.</div>`}</section>` : '');
  }

  const manage = (j) => `<div class="card stack"><h2>${j ? 'Joint accounts' : 'My accounts'}</h2><p class="soft">${j ? 'Both of you can see and edit these.' : 'Only you can see these.'} Tap one to change its name, balance or colour.</p>${(j ? joint() : own()).map((a) => `<button type="button" class="mrow" data-act="editacct" data-v="${esc(a.id)}"><i style="background:${(COLORS[a.color] || COLORS[5])[0]}"></i><span><b>${esc(a.name)}</b><small>${TAG[a.type]}</small></span>${balance(a)}<em>Edit</em></button>`).join('')}<button type="button" class="btn alt" data-act="newacct" data-v="${j ? 'joint' : 'own'}">Add ${j ? 'a joint' : 'an'} account</button></div>`;

  const savedCard = (title, words, list) => list.length ? `<div class="card stack"><h2>${title}</h2><p class="soft">${words}</p><div class="flush">${list.map((x) => x.type === 'repeat' ? soonRow(x) : `<button type="button" class="item" data-act="editsaved" data-v="${esc(x.id)}">${dot(x.cat).replace('ic s', 'ic')}<span class="tx"><b>${esc(x.note || x.cat)}</b><span class="tiny soft">${esc(x.cat)}${x.scope === 'household' ? ' · <span class="tagh">Household</span>' : ''}</span></span><span class="am">${money(x.cents, true)}</span></button>`).join('')}</div></div>` : '';

  function setup() {
    const h = db.household, trial = store.mode === 'trial';
    return `<h1>Settings</h1>
      <form class="card stack" data-form="profile"><label class="field">Your name<input id="pname" maxlength="40" autocomplete="name" value="${esc(db.profile.name)}" required></label>
      <button class="btn alt">Save</button></form>
      ${!h ? noHousehold() : h.members.length < 2 ? inviteCard() : `<div class="card"><h2>Household</h2><p class="soft" style="margin-top:6px">${h.members.map((m) => esc(m === db.uid ? 'You' : h.names[m] || 'Partner')).join(' and ')}</p></div>`}
      ${h && h.members.length > 1 ? `<label class="card row"><span><b>Keep track of who owes whom</b><br><span class="small soft">Household spending is shared half each unless you say otherwise. Joint accounts and earlier entries don’t count. This applies to both of you.</span></span><input type="checkbox" class="switch" id="splitonoff" ${h.splitFrom ? 'checked' : ''}></label>` : ''}
      <label class="card row"><span><b>Open on the Add screen</b><br><span class="small soft">For logging quickly, for example from a shortcut. Tap Cancel to reach Home. On this device only.</span></span><input type="checkbox" class="switch" id="startadd" ${startsOnAdd() ? 'checked' : ''}></label>
      <div class="card stack"><h2>Appearance</h2>${seg('look', look(), [['auto', 'Automatic'], ['light', 'Light'], ['dark', 'Dark']])}</div>
      ${savedCard('Repeating', 'These add themselves when you open the app on or after the date. Tap one to change, pause or remove it.', repeats())}${savedCard('Quick adds', 'One tap on Home logs these. Tap one here to change or remove it.', quicks())}
      ${db.accounts ? manage(false) : ''}${h && db.joint ? manage(true) : ''}
      <div class="card stack"><h2>Backup</h2><p class="soft">Save every entry as a file that opens in Excel. Do this about once a month. Restoring the same file never creates duplicates or changes your account balances.</p><button type="button" class="btn alt" data-act="export">Export entries</button><label class="btn alt" for="file" tabindex="0" id="filelabel">Restore from a file</label><input id="file" type="file" accept=".csv,text/csv" hidden></div>
      ${trial ? `<div class="card stack"><h2>Trial data</h2><p class="soft">Clear the examples to try it with your own spending.</p><button type="button" class="btn alt" data-act="wipe">Clear everything</button><button type="button" class="btn alt" data-act="reseed">Bring back the examples</button></div>`
      : `<div class="card stack"><h2>Put it on your phone</h2><p class="soft"><b>iPhone:</b> open this page in Safari, tap Share, then Add to Home Screen.<br><b>Android:</b> open it in Chrome, tap the menu, then Install app or Add to Home screen.<br><b>Laptop:</b> use the install icon in the Chrome or Edge address bar.</p></div><button type="button" class="btn bad" data-act="signout">Sign out</button>`}`;
  }

  function auth() {
    const up = ui.auth === 'up', reset = ui.auth === 'reset';
    return `<main class="auth"><div><h1 style="font-size:36px">KiraMoolah</h1><p class="soft">Count your money</p></div><form data-form="auth" class="stack">
      ${up ? '<label class="field">Your name<input id="aname" autocomplete="name" maxlength="40" required></label>' : ''}
      <label class="field">Email<input id="aemail" type="email" autocomplete="username" required></label>
      ${reset ? '' : `<label class="field">Password<input id="apass" type="password" minlength="${up ? 10 : 1}" autocomplete="${up ? 'new-password' : 'current-password'}" required></label>${up ? '<p class="small soft">At least 10 characters.</p>' : ''}`}
      ${ui.err ? `<p class="err" role="alert">${esc(ui.err)}</p>` : ''}<button class="btn">${reset ? 'Email me a reset link' : up ? 'Create account' : 'Sign in'}</button></form>
      <div class="row"><button type="button" class="link" data-act="auth" data-v="${up || reset ? 'in' : 'up'}">${up || reset ? 'I have an account' : 'Create an account'}</button>${up || reset ? '' : '<button type="button" class="link" data-act="auth" data-v="reset">Forgot password</button>'}</div></main>`;
  }

  // ---------- appearance ----------
  const LOOK = 'kiramoolah-look', html = document.documentElement, wantsDark = matchMedia('(prefers-color-scheme: dark)');
  const look = () => { try { return localStorage.getItem(LOOK) || 'auto'; } catch { return 'auto'; } };
  const START = 'kiramoolah-start', startsOnAdd = () => { try { return localStorage.getItem(START) === 'add'; } catch { return false; } };
  let hiddenAt = 0;
  function applyLook() {
    const l = look(), dark = l === 'dark' || (l === 'auto' && (html.dataset.theme ? html.dataset.theme === 'dark' : wantsDark.matches));
    html.classList.toggle('dark', dark); html.classList.toggle('light', !dark);
    document.querySelectorAll('meta[name=theme-color]').forEach((m) => { m.content = dark ? '#000000' : '#F2F2F7'; });
  }
  applyLook(); wantsDark.addEventListener('change', applyLook); new MutationObserver(applyLook).observe(html, { attributes: true, attributeFilter: ['data-theme'] });

  // ---------- drawing ----------
  const root = $('#root');
  function draw(fromData) {
    const a = document.activeElement;
    if (fromData && (ui.view === 'add' && draft || ui.view === 'account' && acct || ui.view === 'tripform' && trip || (a && /INPUT|SELECT/.test(a.tagName) && a.id !== 'search')) && db.status === 'ready' && root.querySelector('nav')) return;
    if (fromData && ui.editBudget) return;
    const key = a && root.contains(a) ? (a.id ? '#' + a.id : a.dataset.act ? `[data-act="${a.dataset.act}"]${a.dataset.v ? `[data-v="${CSS.escape(a.dataset.v)}"]` : ''}` : '') : '';
    const sel = a?.id === 'search' ? a.selectionStart : null;
    if (db.status === 'error') { root.innerHTML = `<main class="auth"><h1>Can't connect</h1><p class="soft">${esc(db.message || 'Check your internet connection and try again.')}</p><button type="button" class="btn" data-act="reload">Try again</button></main>`; return; }
    if (db.status === 'loading') { root.innerHTML = '<main class="auth"><p class="soft" role="status">Opening KiraMoolah…</p></main>'; return; }
    if (db.status === 'signedout') { if (!fromData || !root.querySelector('form[data-form=auth]')) root.innerHTML = auth(); return; }
    if (ui.view === 'add' && !draft) draft = blank();
    if ((ui.view === 'account' && !acct) || (ui.view === 'card' && !account(cardId)) || (ui.view === 'trip' && !tripOf(tripId)) || (ui.view === 'tripform' && !trip)) ui.view = 'home';
    const body = { home, activity, add, plan, setup, account: accountForm, card: cardView, insights, trip: tripView, tripform: tripForm }[ui.view]();
    const hh = (['home', 'plan', 'insights'].includes(ui.view) && ui.scope === 'household') || (ui.view === 'card' && isJoint(cardId));
    const tab = (v, t) => `<button type="button" data-act="go" data-v="${v}" class="${v === 'add' ? 'add' : v === 'setup' ? 'wide' : ''}" ${ui.view === v || (v === 'home' && ui.view === 'card') || (v === 'setup' && ui.view === 'account') || (v === 'plan' && ['trip', 'tripform'].includes(ui.view)) ? 'aria-current="page"' : ''} ${v === 'add' ? 'aria-label="Add entry"' : ''}>${svg(NAV[v], v === 'add' ? 28 : 24, v === 'add' ? 2.6 : 2)}<span>${t}</span></button>`;
    const status = store.mode === 'trial' ? '<div class="pill">Trial with made-up entries. Anything you add stays in this browser only.</div>' : navigator.onLine ? '' : '<div class="pill" role="status">Offline. New entries are saved here and sync later.</div>';
    root.innerHTML = `<div class="app in ${hh ? 'hh' : ''} ${['add', 'account', 'tripform'].includes(ui.view) ? 'adding' : ''}"><nav class="tabs" aria-label="Main"><div class="big brand">KiraMoolah</div>${tab('home', 'Home')}${tab('activity', 'Activity')}${tab('add', 'Add entry')}${tab('insights', 'Insights')}${tab('plan', 'Budget')}${tab('setup', 'Settings')}</nav><main class="${['home', 'card', 'insights', 'trip'].includes(ui.view) ? '' : 'narrow'} ${ui.view}v">${ui.view === 'add' ? '' : status}${body}</main></div>`;
    root.querySelectorAll('.pay [aria-pressed=true], .cats [aria-pressed=true]').forEach((b) => { b.parentNode.scrollLeft = b.offsetLeft - b.parentNode.offsetLeft - 20; });
    if (key) { const el = root.querySelector(key); el?.focus({ preventScroll: true }); if (sel !== null) el?.setSelectionRange(sel, sel); }
  }
  function toast(msg, undo) {
    const t = $('#toast'); clearTimeout(toastTimer);
    t.replaceChildren(Object.assign(document.createElement('span'), { textContent: msg }));
    if (undo) { const b = Object.assign(document.createElement('button'), { type: 'button', textContent: 'Undo' }); b.onclick = () => { undo(); t.replaceChildren(); }; t.append(b); }
    toastTimer = setTimeout(() => t.replaceChildren(), undo ? 7000 : 4000);
  }
  const fail = (e) => { console.error(e); toast(e?.friendly || 'That didn’t save. Please try again.'); };
  function go(v, keep) {
    if (!VIEWS.includes(v)) v = 'home';
    if (v !== 'add') draft = null; else {
      if (ui.view !== 'add') back = ['home', 'activity', 'card', 'trip'].includes(ui.view) ? ui.view : 'home';
      if (!keep) { draft = blank(); if (ui.view === 'card') { draft.scope = isJoint(cardId) ? 'household' : 'personal'; draft.acct = cardId; } }
    }
    if (v !== 'account') acct = null;
    if (v !== 'tripform') trip = null;
    if (v === 'trip') { tripList = null; const id = tripId; store.tripEntries(id).then((l) => { if (tripId === id) { tripList = l; if (ui.view === 'trip') draw(true); } }, fail); }
    if (v === 'plan' && ui.range !== 'week' && ui.range !== 'month') { ui.range = 'month'; ui.offset = 0; }
    if (v === 'add' || v === 'insights' || v === 'plan') loadHistory();
    ui.view = v; ui.menu = false; ui.editBudget = false; ui.join = false;
    if (location.hash !== '#' + v) location.hash = v;
    rewatch(); draw(); scrollTo(0, 0);
  }

  // ---------- actions ----------
  function saveDraft() {
    if (!draft.cents) return toast('Enter an amount first.');
    const tr = draft.kind === 'transfer';
    if (tr && (!draft.acct || !draft.acct2)) return toast('Pick both accounts.');
    if (tr && draft.acct === draft.acct2) return toast('Pick two different accounts.');
    const set = draft.kind === 'settle' || draft.kind === 'received';
    if (!tr && !set && !draft.cat) return toast('Pick a category.');
    if (!/^\d{4}-\d\d-\d\d$/.test(draft.date)) return toast('Pick a date.');
    if (!tr && draft.scope === 'household' && !db.household) return toast('Set up your household first, under Settings.');
    const prev = draft.prev, ids = [draft.acct, tr ? draft.acct2 : ''].filter(Boolean), shared = ids.length > 0 && ids.every(isJoint);
    if (prev && prev.by !== db.uid && !shared) return toast('Pick a joint account for this one.');
    const scope = tr ? ids.some(isJoint) ? 'household' : 'personal' : draft.scope;
    const keep = { kind: draft.kind, scope, cents: draft.cents, cat: tr ? 'Transfer' : draft.cat, note: draft.note.trim(), acct: draft.acct || '', acct2: tr ? draft.acct2 : '' }, day = Number(draft.date.slice(8));
    if (draft.saved) {
      store.saveSaved(draft.saved.id, { ...keep, ...(draft.saved.type === 'repeat' ? { every: draft.every, next: draft.date, day, cancel: !!draft.cancel } : {}) }).catch(fail);
      go('setup'); return toast('Saved');
    }
    const e = { id: draft.id || newId(), kind: draft.kind, scope, cents: draft.cents, cat: tr ? 'Transfer' : draft.cat, note: draft.note.trim(), date: draft.date, by: prev?.by || db.uid, ts: prev?.ts || Date.now(), acct: draft.acct || '', acct2: tr ? draft.acct2 : '', shared, trip: draft.kind === 'expense' ? draft.trip : '', cur: draft.fx ? draft.cur : '', orig: draft.fx ? draft.orig : 0, split: draft.kind !== 'expense' || draft.scope !== 'household' || shared ? undefined : !splitOn() ? prev?.split : draft.split < 0 ? undefined : draft.split };
    if (set) e.cat = 'Settle up';
    commit([e], prev && prev.scope !== e.scope ? [prev] : [], balanceMoves([e], prev ? [prev] : [])).catch(fail);
    if (!prev) rememberUsed(e);
    const every = draft.every, blankSaved = { every: '', next: '', day: 0, on: true, ts: Date.now() };
    if (every) store.saveSaved(newId(), { ...keep, ...blankSaved, type: 'repeat', every, day, next: nextDate(draft.date, every, day) }, true).catch(fail);
    if (draft.quick) store.saveSaved(newId(), { ...keep, ...blankSaved, type: 'quick' }, true).catch(fail);
    go(back);
    const c = span();
    toast(e.date < iso(c.start) || e.date > iso(c.end) ? `Saved under ${dlong(e.date)}, which isn’t in the dates shown.` : every ? `Saved. It will repeat ${EVERY[every].toLowerCase()}.` : 'Saved');
  }
  const tapKey = (k) => {
    const n = k === 'del' ? Math.floor(draft.base / 10) : draft.base * (k === '00' ? 100 : 10) + (k === '00' ? 0 : Number(k));
    if (n <= 99999999) draft.base = n;
    recalc(); $('#amt').textContent = amtText(); $('#amt').classList.toggle('long', amtText().length > 8); $('#amtnote').textContent = amtNote();
  };
  const pickAcct = (f, v) => { draft[f] = draft[f] === v ? '' : v; root.querySelectorAll(`[data-act="${f}"]`).forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === draft[f])); };
  const act = {
    go: (v) => go(v), scope: (v) => { ui.scope = v; ui.editBudget = false; draw(); },
    prev: () => { ui.offset--; rewatch(); draw(); }, next: () => { if (ui.offset < 0) { ui.offset++; rewatch(); draw(); } },
    menu: () => { ui.menu = !ui.menu; draw(); },
    range: (v) => { if (v === 'custom') ui.menu = 'custom'; else { ui.range = v; ui.offset = 0; ui.menu = false; rewatch(); } draw(); },
    filter: (v) => { ui.filter = v; draw(); },
    edit: (id) => { const e = [...entries, ...(ui.view === 'trip' && tripList || [])].find((x) => x.id === id); if (e) { draft = { acct: '', acct2: '', split: e.scope === 'household' && e.kind === 'expense' ? -1 : 50, trip: '', cur: '', orig: 0, ...e, base: e.orig || e.cents, fx: !!e.cur, plus: false, people: 1, rate: e.cur ? e.orig / unit(e.cur) / (e.cents / 100) : 1, prev: e }; go('add', true); } },
    which: (v) => {
      draft.kind = v === 'income' || v === 'transfer' ? v : 'expense'; draft.scope = v === 'household' ? v : 'personal'; draft.acct2 = '';
      if (draft.kind !== 'expense') Object.assign(draft, { plus: false, people: 1, fx: false }); recalc();
      if (v === 'transfer') draft.cat = null; else if (!CATS[v].includes(draft.cat)) draft.cat = v === 'income' ? 'Salary' : null;
      draft.acct = v === 'transfer' ? '' : lastUsed(draft.kind, draft.scope); draw();
    },
    acct: (v) => pickAcct('acct', v), acct2: (v) => pickAcct('acct2', v),
    newacct: (v) => { acct = { id: null, joint: v === 'joint', name: '', type: 'bank', bal: null, color: (v === 'joint' ? joint() : own()).length % COLORS.length }; go('account'); },
    plus: () => { draft.plus = !draft.plus; recalc(); draw(); },
    fx: () => { draft.fx = !draft.fx; draft.cur = tripOf(draft.trip).cur; if (draft.rate === 1) draft.rate = tripOf(draft.trip).rate; draft.plus = false; draft.base = 0; recalc(); draw(); },
    settle: () => { const n = owedToMe(); go('add'); Object.assign(draft, { kind: n < 0 ? 'settle' : 'received', scope: 'household', cat: 'Settle up', base: Math.abs(n), plus: false, people: 1, ...onTrip(null), acct: '' }); recalc(); draw(); },
    newtrip: () => { const n = iso(new Date()); trip = { id: null, name: '', from: n, to: n, cur: 'SGD', rate: 1, budget: 0, joint: ui.scope === 'household' }; go('tripform'); },
    opentrip: (id) => { tripId = id; go('trip'); }, edittrip: () => { trip = { ...tripOf(tripId) }; go('tripform'); },
    addtrip: () => { const t = tripOf(tripId); go('add'); Object.assign(draft, onTrip(t)); if (t.joint) { draft.scope = 'household'; draft.acct = lastUsed('expense', 'household'); } recalc(); draw(); },
    rmtrip: () => { const { id, joint: j, ...x } = trip; store.removeTrip(j, id).catch(fail); go('plan'); toast(`${x.name} removed. Its entries stay.`, () => store.saveTrip(j, id, x, true).catch(fail)); },
    look: (v) => { try { localStorage.setItem(LOOK, v); } catch {} applyLook(); draw(); },
    fill: (i) => { const e = shown[i]; if (!e) return; if (!draft.base) { draft.base = e.cents; draft.fx = false; recalc(); } Object.assign(draft, { cat: e.cat, note: e.note, acct: payable(draft.kind, draft.scope).some((a) => a.id === e.acct) ? e.acct : draft.acct }); draw(); },
    quick: (id) => { const x = quicks().find((q) => q.id === id); if (!x) return; const e = entryFrom(x, newId(), iso(new Date())); commit([e], [], balanceMoves([e], [])).catch(fail); toast(`${x.note || x.cat} ${money(x.cents)} logged`, () => commit([], [e], balanceMoves([], [e])).catch(fail)); },
    editsaved: (id) => { const x = db.saved.find((q) => q.id === id); if (x) { draft = { ...x, base: x.cents, people: 1, plus: false, fx: false, split: 50, trip: '', id: undefined, date: x.next || iso(new Date()), saved: x }; go('add', true); } },
    pause: () => { const x = draft.saved, now = iso(new Date()); let next = x.next; if (!x.on) while (next < now) next = nextDate(next, x.every, x.day); store.saveSaved(x.id, { on: !x.on, next }).catch(fail); go('setup'); toast(x.on ? 'Paused' : `Resumed. Next on ${dlong(next)}.`); },
    rmsaved: () => { const { id, ...x } = draft.saved; store.removeSaved(id).catch(fail); go('setup'); toast('Removed. Past entries stay.', () => store.saveSaved(id, x, true).catch(fail)); },
    openacct: (id) => { cardId = id; go('card'); },
    editacct: (id) => { const a = account(id); if (a) { acct = { ...a, joint: isJoint(id) }; go('account'); } },
    rmacct: () => { const a = acct; store.saveAccount(a.joint, a.id, { hidden: true }).catch(fail); go('setup'); toast(`${a.name} removed. Its entries stay.`, () => store.saveAccount(a.joint, a.id, { hidden: false }).catch(fail)); },
    cat: (v) => { draft.cat = v; root.querySelectorAll('.cats button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === v)); }, key: tapKey, save: saveDraft, cancel: () => go(ui.view === 'account' || draft?.saved ? 'setup' : ui.view === 'tripform' ? trip?.id ? 'trip' : 'plan' : back),
    delete: () => { const e = draft.prev; commit([], [e], balanceMoves([], [e])).catch(fail); go(back); toast('Deleted', () => commit([e], [], balanceMoves([e], [])).catch(fail)); },
    setbudget: () => { if (ui.view !== 'plan') go('plan'); ui.editBudget = true; draw(); }, budgetoff: () => { ui.editBudget = false; draw(); },
    switchon: () => { ui.join = true; draw(); toast('Entries already in your own household won’t move across.'); }, joinon: () => { ui.join = true; draw(); }, joinoff: () => { ui.join = false; draw(); },
    mkhouse: () => store.createHousehold().catch(fail),
    copycode: () => navigator.clipboard.writeText(codeText()).then(() => toast('Code copied'), () => toast('Press and hold the code to copy it.')),
    export: () => exportCsv().catch(fail), wipe: () => { hist = null; store.reset(false); toast('Cleared'); }, reseed: () => { hist = null; store.reset(true); toast('Examples restored'); },
    auth: (v) => { ui.auth = v; ui.err = ''; draw(); }, reload: () => location.reload(), signout: () => store.signOut().catch(fail),
  };
  root.addEventListener('click', (ev) => { const b = ev.target.closest('[data-act]'); if (b && !b.disabled) act[b.dataset.act](b.dataset.v); });
  root.addEventListener('input', (ev) => {
    const t = ev.target;
    if (t.id === 'search') { ui.q = t.value; draw(); } else if (t.id === 'note') { draft.note = t.value; showSuggestions(); } else if (t.id === 'every') draft.every = t.value; else if (t.id === 'cancelit') draft.cancel = t.checked; else if (t.id === 'split') draft.split = Number(t.value); else if (t.id === 'people') { draft.people = Number(t.value); recalc(); draw(); } else if (t.id === 'tripsel') { const was = draft.fx; Object.assign(draft, onTrip(tripOf(t.value))); if (was !== draft.fx) draft.base = 0; draft.plus = false; recalc(); draw(); } else if (t.id === 'quick') draft.quick = t.checked; else if (t.id === 'date') draft.date = t.value;
  });
  root.addEventListener('change', (ev) => {
    if (ev.target.id === 'tcur') { $('#tcurname').textContent = ev.target.value; $('#tratebox').hidden = ev.target.value === 'SGD'; $('#trate').value = ''; }
    if (ev.target.id === 'startadd') { try { localStorage.setItem(START, ev.target.checked ? 'add' : ''); } catch {} }
    if (ev.target.id === 'splitonoff') store.saveHousehold({ splitFrom: ev.target.checked ? iso(new Date()) : '' }).then(() => {}, fail);
    if (ev.target.id === 'atype') $('#ballabel').textContent = ev.target.value === 'card' ? 'Amount to pay now' : 'Balance now'; if (ev.target.id === 'file' && ev.target.files[0]) importCsv(ev.target.files[0]).catch(fail); });
  root.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const f = ev.target, v = (id) => f.querySelector('#' + id)?.value ?? '', btn = f.querySelector('.btn');
    btn.disabled = true;
    try {
      if (f.dataset.form === 'budget') {
        const b = {};
        for (const i of f.querySelectorAll('[data-cat]')) if (i.value.trim()) {
          const c = toCents(i.value);
          if (c === null || c > 99999999) { i.focus(); return toast(`Check the amount for ${i.dataset.cat}.`); }
          if (c) b[i.dataset.cat] = c;
        }
        (ui.scope === 'household' ? store.saveHousehold({ budgets: b }) : store.saveProfile({ budgets: b })).catch(fail);
        ui.editBudget = false; draw(); toast('Budget saved');
      } else if (f.dataset.form === 'profile') {
        const name = v('pname').trim();
        if (!name) return toast('Enter your name.');
        store.saveProfile({ name }).catch(fail);
        if (db.household) store.saveHousehold({ name }).catch(fail);
        document.activeElement?.blur(); toast('Settings saved');
      } else if (f.dataset.form === 'trip') {
        const [a, b] = [v('tfrom'), v('tto')].sort(), cur = v('tcur'), rate = cur === 'SGD' ? 1 : Number(v('trate').trim().replace(',', '.')), bud = v('tbudget').trim() ? toCents(v('tbudget')) : 0, name = v('tname').trim(), t = trip, j = t.id ? !!t.joint : !!f.querySelector('#tjoint')?.checked;
        if (!name) return toast('Enter a name.');
        if (!(rate > 0 && rate < 1e6)) { $('#trate').focus(); return toast(`Enter how many ${cur} S$1 buys.`); }
        if (bud === null || bud > 99999999) return toast('Check the budget.');
        const id = t.id || newId(); store.saveTrip(j, id, { name, from: a, to: b, cur, rate, budget: bud, ...(t.id ? {} : { ts: Date.now() }) }, !t.id).catch(fail);
        tripId = id; go('plan'); toast('Trip saved');
      } else if (f.dataset.form === 'account') {
        const name = v('aname2').trim(), type = v('atype'), raw = v('abal').trim(), neg = raw.startsWith('-'), n = raw ? toCents(raw.replace(/^-/, '')) : 0, a = acct;
        if (!name) return toast('Enter a nickname.');
        if (name.replace(/\D/g, '').length >= 8) return toast('Use a nickname, not the account or card number.');
        if (n === null || n > 9999999999) return toast('Check the amount.');
        const bal = (n === 0 ? 0 : (neg ? -n : n) * (type === 'card' ? -1 : 1)), data = { name, type, color: Number(f.querySelector('[name=acolor]:checked')?.value || 0) };
        // Only write the balance if it was changed here, so it can't undo entries saved meanwhile.
        if (!a.id || bal !== a.bal) data.bal = bal;
        store.saveAccount(a.joint, a.id || newId(), a.id ? data : { ...data, ts: Date.now(), hidden: false }, !a.id).catch(fail);
        go('setup'); toast('Account saved');
      } else if (f.dataset.form === 'dates') {
        const [a, b] = [v('from'), v('to')].sort();
        document.activeElement?.blur(); Object.assign(ui, { from: a, to: b, range: 'custom', offset: 0, menu: false }); rewatch(); draw();
      } else if (f.dataset.form === 'join') {
        await store.joinHousehold(v('code').toUpperCase().replace(/[^A-Z0-9]/g, '')); ui.join = false; ui.scope = 'household'; go('home'); toast('You’ve joined the household');
      } else if (f.dataset.form === 'auth') {
        ui.err = '';
        if (ui.auth === 'reset') { await store.resetPassword(v('aemail')); toast('If that email has an account, a reset link is on its way.'); }
        else await (ui.auth === 'up' ? store.signUp(v('aname').trim(), v('aemail'), v('apass')) : store.signIn(v('aemail'), v('apass')));
      }
    } catch (e) {
      if (f.dataset.form === 'auth') { const keep = v('aemail'), nm = v('aname'); ui.err = e.friendly || 'Something went wrong. Please try again.'; draw(); if ($('#aemail')) $('#aemail').value = keep; if ($('#aname')) $('#aname').value = nm; } else fail(e);
    } finally { btn.disabled = false; }
  });
  addEventListener('keydown', (ev) => {
    if (ev.target.id === 'filelabel' && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); $('#file').click(); return; }
    if (ui.view !== 'add' || !draft || ev.metaKey || ev.ctrlKey || ev.altKey || (/INPUT|SELECT/.test(ev.target.tagName) && ev.target.id !== 'note')) return;
    if (ev.target.id === 'note') { if (ev.key === 'Enter') saveDraft(); return; }
    if (/^\d$/.test(ev.key)) tapKey(ev.key); else if (ev.key === 'Backspace') tapKey('del'); else if (ev.key === 'Enter' && ev.target.tagName !== 'BUTTON') saveDraft();
  });
  // Reading a chart: touch, hover or arrow keys
  const readBar = (ch, i) => {
    const data = JSON.parse(ch.dataset.chart), n = Math.max(0, Math.min(data.length - 1, i)), [name, v] = data[n]; ch.dataset.i = n;
    ch.querySelector('.read').innerHTML = `<span class="soft">${esc(name)}</span> <b>${money(v, true)}</b>`;
    ch.querySelectorAll('.plot i').forEach((b, k) => b.classList.toggle('on', k === n)); ch.classList.add('reading');
  };
  for (const type of ['pointermove', 'pointerdown']) root.addEventListener(type, (ev) => { const pl = ev.target.closest('.plot'); if (pl) { const b = pl.getBoundingClientRect(), ch = pl.parentNode; readBar(ch, Math.floor((ev.clientX - b.left) / b.width * pl.querySelectorAll('i').length)); } });
  root.addEventListener('keydown', (ev) => { const ch = ev.target.closest('.chart'); if (ch && /^Arrow(Left|Right)$/.test(ev.key)) { ev.preventDefault(); readBar(ch, Number(ch.dataset.i ?? -1) + (ev.key === 'ArrowRight' ? 1 : -1)); } });
  // Links from a widget or shortcut: #add/household/Groceries opens Add with those chosen. It never saves by itself.
  function fromLink() {
    let p; try { p = decodeURIComponent(location.hash.slice(1)).split('/'); } catch { return; }
    if (p[0] !== 'add' || p.length < 2 || db.status !== 'ready' || (p[1] === 'household' && db.profile.householdId && !db.household)) return;
    const scope = p[1] === 'household' && db.household ? 'household' : 'personal';
    ui.view = 'home'; go('add');
    draft.scope = scope; draft.acct = lastUsed('expense', scope); if (CATS[scope].includes(p[2])) draft.cat = p[2];
    draw();
  }
  addEventListener('hashchange', () => { if (location.hash.startsWith('#add/')) return fromLink(); const v = location.hash.slice(1); if (v !== ui.view && VIEWS.includes(v)) go(v); });
  for (const e of ['online', 'offline']) addEventListener(e, () => draw(true));
  // Coming back after a minute away counts as opening the app again, unless something is half-typed.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { hiddenAt = Date.now(); return; }
    const busy = draft && (draft.base || draft.note || draft.prev || draft.saved) || acct || trip || ui.editBudget || /INPUT|SELECT/.test(document.activeElement?.tagName);
    if (startsOnAdd() && db.status === 'ready' && hiddenAt && Date.now() - hiddenAt > 60000 && !busy) go('add');
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && iso(new Date()) !== today) { today = iso(new Date()); watchKey = ''; hist = null; rewatch(); draw(true); if (db.status === 'ready') addDue(); } });

  // ---------- backup ----------
  const COLS = ['id', 'date', 'kind', 'scope', 'category', 'note', 'amount', 'paid_by', 'mine'], EXTRA = ['account', 'to_account', 'trip', 'currency', 'original', 'share'];
  // A leading apostrophe stops Excel from running a note such as "=1+1" as a formula.
  const cell = (s) => { s = String(s); if (/^[=+\-@\t\r']/.test(s)) s = "'" + s; return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  async function exportCsv() {
    const all = (await store.all()).sort((a, b) => a.date.localeCompare(b.date));
    if (!all.length) return toast('There’s nothing to export yet.');
    const payer = (e) => e.scope === 'household' ? db.household?.names?.[e.by] || '' : db.profile.name;
    const csv = '\ufeff' + [[...COLS, ...EXTRA], ...all.map((e) => [e.id, e.date, e.kind, e.scope, e.cat, e.note, (e.cents / 100).toFixed(2), payer(e), e.scope === 'personal' || e.by === db.uid ? 'yes' : 'no', account(e.acct)?.name || '', account(e.acct2)?.name || '', tripOf(e.trip)?.name || '', e.cur || '', e.cur ? (e.orig / unit(e.cur)).toFixed(unit(e.cur) === 1 ? 0 : 2) : '', e.split ?? ''])].map((r) => r.map(cell).join(',')).join('\r\n');
    if (await store.download(`kiramoolah-${iso(new Date())}.csv`, csv) !== false) toast(`Exported ${all.length} entries`);
  }
  function parseCsv(t) {
    const rows = [[]]; let cur = '', q = false;
    for (let i = 0; i < t.length; i++) {
      const c = t[i];
      if (q) { if (c === '"') { if (t[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
      else if (c === '"') q = true; else if (c === ',') { rows.at(-1).push(cur); cur = ''; }
      else if (c === '\n') { rows.at(-1).push(cur); cur = ''; rows.push([]); } else if (c !== '\r') cur += c;
    }
    rows.at(-1).push(cur);
    return rows.filter((r) => r.length > 1);
  }
  async function importCsv(file) {
    const rows = parseCsv((await file.text()).replace(/^\ufeff/, '')), head = rows.shift() || [];
    if (!COLS.every((c) => head.includes(c))) return toast('That isn’t a KiraMoolah backup file.');
    const good = [], find = (n) => n ? [...(db.accounts || []), ...(db.joint || [])].find((a) => a.name === n)?.id || '' : ''; let skipped = 0;
    for (const r of rows) {
      const g = (c) => (r[head.indexOf(c)] || '').replace(/^'/, '').trim(), dm = g('date').match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
      const date = dm ? `${dm[3]}-${pad(dm[2])}-${pad(dm[1])}` : g('date'), cents = toCents(g('amount')), scope = g('scope'), kind = g('kind'), from = find(g('account')), to = find(g('to_account')), ids = [from, kind === 'transfer' ? to : ''].filter(Boolean);
      const ok = /^[A-Za-z0-9]{4,40}$/.test(g('id')) && /^\d{4}-\d\d-\d\d$/.test(date) && iso(parse(date)) === date && cents > 0 && cents <= 99999999 && ['personal', 'household'].includes(scope) && ['expense', 'income', 'transfer', 'settle', 'received'].includes(kind) && (kind !== 'transfer' || (from && to && from !== to)) && g('category') && g('mine') === 'yes' && (scope === 'personal' || (db.household && kind !== 'income'));
      if (ok) good.push({ id: g('id'), date, kind, scope, cat: g('category').slice(0, 40), note: g('note').slice(0, 120), cents, by: db.uid, ts: parse(date).getTime(), acct: from, acct2: kind === 'transfer' ? to : '', shared: ids.length > 0 && ids.every(isJoint), trip: trips().find((t) => t.name === g('trip'))?.id || '', ...(CURRENCIES.includes(g('currency')) && Number(g('original')) > 0 ? { cur: g('currency'), orig: Math.round(Number(g('original')) * unit(g('currency'))) } : { cur: '', orig: 0 }), split: /^\d{1,3}$/.test(g('share')) && Number(g('share')) <= 100 && g('scope') === 'household' ? Number(g('share')) : undefined }); else skipped++;
    }
    if (store.mode === 'cloud' && !navigator.onLine) return toast('You’re offline. Connect and try again.');
    if (good.length) await commit(good, []);
    toast(`Restored ${good.length} entries${skipped ? `. Skipped ${skipped} that belong to your partner or couldn’t be read` : ''}.`);
  }

  // ---------- start ----------
  const h0 = location.hash.slice(1); if (VIEWS.includes(h0)) ui.view = h0; if (startsOnAdd()) ui.view = 'add';
  draw();
  let house = null;
  store.init((next) => { const was = db.status; db = next; if (db.status !== 'ready') { watchKey = ''; entries = []; hist = null; } else if (was && (next.profile.householdId || '') !== house) { house = next.profile.householdId || ''; hist = null; } rewatch(); if (db.status === 'ready') { addDue(); if (ui.view === 'insights' || ui.view === 'add') loadHistory(); } draw(was === db.status); if (db.status === 'ready' && location.hash.startsWith('#add/')) fromLink();
    // Opened straight to Add: accounts and trips arrive a moment later, so show them if nothing's been typed yet.
    else if (db.status === 'ready' && ui.view === 'add' && draft && !draft.prev && !draft.saved && !draft.base && !draft.note && !/INPUT|SELECT/.test(document.activeElement?.tagName)) {
      if (!draft.acct && draft.kind !== 'transfer') draft.acct = lastUsed(draft.kind, draft.scope);
      if (!draft.trip && activeTrip()) Object.assign(draft, onTrip(activeTrip()));
      draw();
    }
  });
}
