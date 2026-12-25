// KiraMoolah: screens and money rules. Data comes from `store` (trial or cloud).
function startApp(store) {
  // ---------- constants ----------
  const CATS = {
    personal: ['Eating out', 'Groceries', 'Transport', 'Shopping', 'Bills', 'Health', 'Family', 'Loans', 'Others'],
    household: ['Groceries', 'Bills', 'Eating out', 'Outings', 'Home items', 'Loans', 'Others'],
    income: ['Salary', 'Bonus', 'Other income'],
  };
  const ICON = {
    'Eating out': 'M7 3v18M4 3v5a3 3 0 006 0V3M17 21V3c-2 2-3 5-3 9h3',
    Groceries: 'M3 4h3l2 11h10l2-8H7M9 20h.01M17 20h.01',
    Transport: 'M6 4h12v13H6zM6 11h12M8 17v3M16 17v3',
    Shopping: 'M5 8h14l-1 12H6zM9 8a3 3 0 016 0',
    Bills: 'M13 3L5 14h6l-1 7 8-11h-6z',
    Health: 'M12 20l-7-7a4.5 4.5 0 017-6 4.5 4.5 0 017 6z',
    Family: 'M9 11a3 3 0 100-6 3 3 0 000 6zM3 20c0-4 2-6 6-6s6 2 6 6M16 11a2.500 2.500 0 100-5M17 14c3 0 4 2 4 5',
    Loans: 'M4 10l8-6 8 6M6 10v8M10 10v8M14 10v8M18 10v8M4 20h16',
    Outings: 'M12 3a4 4 0 014 4c2 1 3 2 3 4a4 4 0 01-4 4H9a4 4 0 01-4-4c0-2 1-3 3-4a4 4 0 014-4zM12 11v10',
    'Home items': 'M5 11V7a3 3 0 013-3h8a3 3 0 013 3v4M3 11h3v4h12v-4h3v7H3zM6 18v2M18 18v2',
    Others: 'M6 12h.01M12 12h.01M18 12h.01',
    Income: 'M4 8h16v11H4zM9 8V5h6v3M4 13h16',
  };
  const ONCE_A_MONTH = ['Bills', 'Loans']; // not split into weekly amounts
  const NAV = {
    home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z', activity: 'M4 6h16M4 12h16M4 18h10', add: 'M12 5v14M5 12h14',
    plan: 'M12 4a8 8 0 108 8h-8z', setup: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.500v5M9 14.500v5',
  };
  const VIEWS = ['home', 'activity', 'add', 'plan', 'setup'];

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
  const dshort = (d) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  const dlong = (s) => s === iso(new Date()) ? 'Today' : parse(s).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  const sum = (a) => a.reduce((t, e) => t + e.cents, 0);
  const svg = (d, s = 22, w = 2) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" stroke-width="${w}" aria-hidden="true"><path d="${d}"></path></svg>`;
  const newId = () => 'k' + Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => (b % 36).toString(36)).join('');
  const dayGap = (a, b) => Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 864e5);
  const toCents = (t) => { const s = String(t).replace(/[S$,\s]/g, ''); return /^\d+(\.\d{1,2})?$/.test(s) ? Math.round(Number(s) * 100) : null; };

  // ---------- state ----------
  let db = { status: 'loading', uid: null, profile: null, household: null };
  let entries = [];
  const ui = { view: 'home', scope: 'personal', offset: 0, range: 'month', from: '', to: '', menu: false, filter: 'all', q: '', editBudget: false, auth: 'in', err: '', join: false };
  let draft = null, watchKey = '', today = iso(new Date()), toastTimer;
  const blank = () => ({ cents: 0, kind: 'expense', scope: ui.scope, cat: null, note: '', date: iso(new Date()) });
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
  // Budget: only this tab's own spending. Money out: personal spending plus household bills you paid.
  function totals(scope) {
    const ex = entries.filter((e) => e.kind === 'expense');
    const own = ex.filter((e) => e.scope === scope);
    const monthly = (scope === 'household' ? db.household?.budgets : db.profile?.budgets) || {};
    const budgets = ui.range === 'month' ? monthly : ui.range === 'week' ? Object.fromEntries(Object.entries(monthly).filter(([c]) => !ONCE_A_MONTH.includes(c)).map(([c, v]) => [c, weekShare(v)])) : {};
    const byCat = {};
    for (const e of own) byCat[e.cat] = (byCat[e.cat] || 0) + e.cents;
    const limit = Object.values(budgets).reduce((a, b) => a + b, 0);
    const used = Object.keys(budgets).reduce((t, c) => t + (byCat[c] || 0), 0);
    const mine = ex.filter((e) => e.scope === 'household' && e.by === db.uid);
    const income = sum(entries.filter((e) => e.kind === 'income'));
    return { own, monthly, budgets, byCat, limit, used, left: limit - used, spent: sum(own), free: sum(own) - used, paidHH: sum(mine), income, out: sum(ex.filter((e) => e.scope === 'personal')) + sum(mine) };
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
  const row = (e) => {
    const h = e.scope === 'household', inc = e.kind === 'income', me = e.by === db.uid || !h;
    const who = h ? ` · <span class="tagh">Household</span>${me ? '' : ' · ' + esc(db.household?.names?.[e.by] || 'Partner')}` : '';
    const inner = `<span class="ic ${h ? 'h' : inc ? 'i' : ''}">${svg(ICON[inc ? 'Income' : e.cat] || ICON.Others, 20)}</span><span class="tx"><b>${esc(e.note || e.cat)}</b><span class="tiny soft">${esc(e.note ? e.cat : dlong(e.date))}${who}</span></span><span class="am ${inc ? 'plus' : ''}">${inc ? '+' : ''}${money(e.cents, true)}</span>`;
    return me ? `<button type="button" class="item" data-act="edit" data-v="${esc(e.id)}">${inner}</button>` : `<div class="item">${inner}</div>`;
  };
  const newest = (a, b) => b.date.localeCompare(a.date) || (b.ts || 0) - (a.ts || 0);
  const catRows = (t, scope) => {
    const names = [...new Set([...CATS[scope], ...Object.keys(t.byCat), ...Object.keys(t.budgets)])].filter((c) => t.budgets[c] || t.byCat[c]);
    return names.map((c) => {
      const s = t.byCat[c] || 0, b = t.budgets[c];
      if (!b) return `<div class="cat row"><b>${esc(c)}</b><span><b>${money(s)}</b> <span class="soft">spent, no limit</span></span></div>`;
      const p = s / b;
      return `<div class="cat"><div class="row"><b>${esc(c)}</b><span>${s > b ? `<b class="over">${money(s - b)} over</b>` : `<b>${money(b - s)}</b> <span class="soft">left</span>`} <span class="soft">of ${money(b)}</span></span></div><div class="bar"><i class="${p > 1 ? 'o' : p > 0.8 ? 'w' : ''}" style="width:${Math.min(100, p * 100)}%"></i></div></div>`;
    }).join('');
  };
  const noHousehold = () => `<div class="card stack"><h2>Share with your partner</h2><p class="soft">Both of you see everything under Household. Nobody else sees your Personal tab.</p>
    ${ui.join ? `<form data-form="join" class="stack"><label class="field">Household code<input id="code" autocomplete="off" autocapitalize="characters" placeholder="ABCD-EFGH-JKLM-NPQR" required></label><button class="btn">Join household</button><button type="button" class="link" data-act="joinoff">Back</button></form>`
    : `<button type="button" class="btn" data-act="mkhouse">Start a household</button><button type="button" class="btn alt" data-act="joinon">I have a code</button>`}</div>`;
  const codeText = () => (db.household?.id || '').replace(/(.{4})(?=.)/g, '$1-');
  const inviteCard = () => ui.join ? noHousehold() : `<div class="card stack"><h2>Invite your partner</h2><p class="soft">They sign up in the app, open Household, choose “I have a code” and enter this. It works once.</p><div class="code">${esc(codeText())}</div><button type="button" class="btn alt" data-act="copycode">Copy code</button><button type="button" class="link" data-act="switchon">Join your partner’s household instead</button></div>`;

  // ---------- screens ----------
  function home() {
    const c = span(), now = c.now && (c.kind === 'month' || c.kind === 'week'), hh = ui.scope === 'household';
    const head = `<div class="row"><h1>Home</h1><span class="small soft">${new Date().toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}</span></div>${scopeSeg()}`;
    if (hh && !db.household) return head + noHousehold();
    const t = totals(ui.scope), idx = dayGap(c.start, new Date()), remain = c.days - idx;
    const pace = now && t.limit && t.left > 0 ? `About <b>${money(Math.floor(t.left / remain / 100) * 100)} a day</b> for ${remain} more day${remain > 1 ? 's' : ''}. ` : '';
    const num = t.limit ? money(Math.abs(t.left)) : money(t.spent);
    const wk = c.kind === 'week' ? ' this week' : '', hasBudget = Object.keys(t.monthly).length > 0;
    const cap = t.limit ? (t.left < 0 ? 'Over budget' : hh ? 'Left to spend together' : 'Left to spend') + (now ? wk : '') : c.kind === 'today' && c.now ? 'Spent today' : 'Spent';
    const ticks = now ? `<div class="ticks" role="img" aria-label="Day ${idx + 1} of ${c.days}">${Array.from({ length: c.days }, (_, i) => `<i class="${i === idx ? 't' : i < idx ? 'p' : ''}"></i>`).join('')}</div>` : '';
    let who = '';
    if (hh && t.spent && db.household.members.length > 1) {
      const paid = db.household.members.map((m) => [m === db.uid ? 'You' : db.household.names[m] || 'Partner', sum(t.own.filter((e) => e.by === m))]);
      const col = ['#FFB81C', '#F3A47C'];
      who = `<div class="who" aria-hidden="true">${paid.map(([, v], i) => `<i style="flex:${v || 0.01};background:${col[i % 2]}"></i>`).join('')}</div><div class="row">${paid.map(([n, v]) => `<span>${esc(n)} paid <b>${money(v)}</b></span>`).join('')}</div>`;
    }
    const hero = `<section class="hero"><div class="row soft"><span>${cap}</span><span class="small">${now ? `Day ${idx + 1} of ${c.days}` : ""}</span></div><div class="big">${num}</div>${ticks}
      <div>${t.limit ? `${pace}You've used ${money(t.used)} of ${money(t.limit)}.${c.kind === 'week' ? ' Bills and loans aren’t counted here.' : ''}` : hasBudget ? `${t.own.length} ${t.own.length === 1 ? 'entry' : 'entries'}${hh ? '' : ' of your own'}` : 'No budget set yet.'}</div>${who}</section>`;
    const three = hh ? '' : `<div class="card three"><div><span class="tiny soft">Money in</span><b>${money(t.income)}</b></div><div><span class="tiny soft">Money out</span><b>${money(t.out)}</b></div><div><span class="tiny soft">Kept</span><b>${money(t.income - t.out)}</b></div></div>
      ${t.paidHH ? `<p class="small soft">Money out includes ${money(t.paidHH)} you paid for the household.</p>` : ''}`;
    const setb = hasBudget ? '' : `<button type="button" class="btn" data-act="setbudget">Set a budget</button>`;
    const feed = entries.filter((e) => hh ? e.scope === 'household' : e.scope === 'personal' || e.by === db.uid).sort(newest).slice(0, 6);
    const recent = `<div class="stack"><div class="row"><h2>Recent</h2><button type="button" class="link" data-act="go" data-v="activity">See all</button></div>${feed.length ? `<div class="list">${feed.map(row).join('')}</div>` : `<div class="card soft">Nothing logged ${now ? 'yet. Tap + to add one.' : 'in these dates.'}</div>`}</div>`;
    const left = hero + three + setb + (hh && db.household.members.length < 2 ? inviteCard() : '') + (hh && t.limit ? `<h2>Shared budgets</h2><div class="list">${catRows(t, 'household')}</div>` : '');
    return head + period() + `<div class="cols"><div class="stack">${left}</div>${recent}</div>`;
  }

  function activity() {
    const f = ui.filter, q = ui.q.trim().toLowerCase();
    const list = entries.filter((e) => (f === 'all' || (f === 'income' ? e.kind === 'income' : e.kind === 'expense' && e.scope === f)) && (!q || `${e.note} ${e.cat}`.toLowerCase().includes(q))).sort(newest);
    const groups = {};
    for (const e of list) (groups[e.date] ||= []).push(e);
    const chips = [['all', 'All'], ['personal', 'Personal'], ['household', 'Household'], ['income', 'Income']];
    return `<h1>Activity</h1>${period()}<input id="search" type="search" aria-label="Search these dates" placeholder="Search these dates" value="${esc(ui.q)}">
      <div class="chips">${chips.map(([v, t]) => `<button type="button" data-act="filter" data-v="${v}" aria-pressed="${f === v}">${t}</button>`).join('')}</div>
      ${list.length ? Object.entries(groups).map(([d, es]) => { const out = sum(es.filter((e) => e.kind === 'expense')); return `<section class="stack" style="gap:8px"><div class="row small"><b>${dlong(d)}</b><span class="soft">${out ? money(out, true) : ''}</span></div><div class="list">${es.map(row).join('')}</div></section>`; }).join('') : `<div class="card soft">${q || f !== 'all' ? 'No matches in these dates.' : 'Nothing logged in these dates.'}</div>`}`;
  }

  function add() {
    const d = draft, inc = d.kind === 'income', cats = CATS[inc ? 'income' : d.scope], which = inc ? 'income' : d.scope;
    const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '00', '0', 'del'];
    return `<div class="row"><h1>${d.id ? 'Edit' : inc ? 'Add income' : 'Add expense'}</h1><button type="button" class="link" data-act="cancel">Cancel</button></div>
      ${seg('which', which, [['personal', 'Personal'], ['household', 'Household', 'h'], ['income', 'Income', 'i']])}
      <div class="big amt" id="amt" aria-live="polite">${money(d.cents, true)}</div>
      <div class="chips cats">${cats.map((c) => `<button type="button" data-act="cat" data-v="${esc(c)}" aria-pressed="${d.cat === c}">${c}</button>`).join('')}</div>
      <div class="two"><input id="note" aria-label="Note" placeholder="Note (optional)" maxlength="120" autocomplete="off" value="${esc(d.note)}"><input id="date" aria-label="Date" type="date" value="${d.date}"></div>
      <div class="keys">${keys.map((k) => `<button type="button" data-act="key" data-v="${k}" ${k === 'del' ? 'aria-label="Delete last digit"' : ''}>${k === 'del' ? svg('M9 6h12v12H9l-6-6zM12.500 9.500l5 5M17.500 9.500l-5 5', 26) : k}</button>`).join('')}</div>
      <button type="button" class="btn" data-act="save">Save</button>${d.id ? '<button type="button" class="btn bad" data-act="delete">Delete</button>' : ''}`;
  }

  function plan() {
    const hh = ui.scope === 'household', head = `<h1>Budget</h1>${scopeSeg()}`;
    if (hh && !db.household) return head + noHousehold();
    const t = totals(ui.scope), week = ui.range === 'week';
    if (ui.editBudget) return head + `<form data-form="budget" class="stack"><p class="soft">Monthly limit for each category. Leave blank for no limit.</p><div class="list">${CATS[ui.scope].map((c, i) => `<div class="blim"><label for="b${i}">${c}</label><input id="b${i}" data-cat="${esc(c)}" inputmode="decimal" autocomplete="off" placeholder="No limit" value="${t.monthly[c] ? t.monthly[c] / 100 : ''}"></div>`).join('')}</div><button class="btn">Save budget</button><button type="button" class="link" data-act="budgetoff">Cancel</button></form>`;
    const rows = catRows(t, ui.scope);
    return head + period() + (week ? '<p class="small soft">Each week’s share of your monthly limits. Bills and loans aren’t split, because they come once a month.</p>' : '') + (t.limit ? `<div class="row" style="align-items:flex-end"><div><span class="small soft">${t.left < 0 ? 'Over by' : 'Left'}</span><div class="big ${t.left < 0 ? 'over' : ''}" style="font-size:36px">${money(Math.abs(t.left))}</div></div><span class="small soft" style="text-align:right">${money(t.used)} used<br>of ${money(t.limit)}</span></div>` : '')
      + (rows ? `<div class="list">${rows}</div>` : `<div class="card soft">No budget yet. Set a limit for the categories you care about.</div>`)
      + (!week && t.limit && t.free ? `<p class="small soft">Another ${money(t.free)} went to categories with no limit.</p>` : '')
      + `<button type="button" class="btn ${t.limit ? 'alt' : ''}" data-act="setbudget">${Object.keys(t.monthly).length ? 'Edit monthly budget' : 'Set a budget'}</button>`;
  }

  function setup() {
    const h = db.household, trial = store.mode === 'trial';
    return `<h1>Settings</h1>
      <form class="card stack" data-form="profile"><label class="field">Your name<input id="pname" maxlength="40" autocomplete="name" value="${esc(db.profile.name)}" required></label>
      <button class="btn alt">Save</button></form>
      ${!h ? noHousehold() : h.members.length < 2 ? inviteCard() : `<div class="card"><h2>Household</h2><p class="soft" style="margin-top:6px">${h.members.map((m) => esc(m === db.uid ? 'You' : h.names[m] || 'Partner')).join(' and ')}</p></div>`}
      <div class="card stack"><h2>Backup</h2><p class="soft">Save every entry as a file that opens in Excel. Do this about once a month. Restoring the same file never creates duplicates.</p><button type="button" class="btn alt" data-act="export">Export entries</button><label class="btn alt" for="file" tabindex="0" id="filelabel">Restore from a file</label><input id="file" type="file" accept=".csv,text/csv" hidden></div>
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

  // ---------- drawing ----------
  const root = $('#root');
  function draw(fromData) {
    const a = document.activeElement;
    if (fromData && (ui.view === 'add' && draft || (a && /INPUT|SELECT/.test(a.tagName) && a.id !== 'search')) && db.status === 'ready' && root.querySelector('nav')) return;
    if (fromData && ui.editBudget) return;
    const key = a && root.contains(a) ? (a.id ? '#' + a.id : a.dataset.act ? `[data-act="${a.dataset.act}"]${a.dataset.v ? `[data-v="${CSS.escape(a.dataset.v)}"]` : ''}` : '') : '';
    const sel = a?.id === 'search' ? a.selectionStart : null;
    if (db.status === 'error') { root.innerHTML = `<main class="auth"><h1>Can't connect</h1><p class="soft">${esc(db.message || 'Check your internet connection and try again.')}</p><button type="button" class="btn" data-act="reload">Try again</button></main>`; return; }
    if (db.status === 'loading') { root.innerHTML = '<main class="auth"><p class="soft" role="status">Opening KiraMoolah…</p></main>'; return; }
    if (db.status === 'signedout') { if (!fromData || !root.querySelector('form[data-form=auth]')) root.innerHTML = auth(); return; }
    if (ui.view === 'add' && !draft) draft = blank();
    const body = { home, activity, add, plan, setup }[ui.view]();
    const hh = (ui.view === 'home' || ui.view === 'plan') && ui.scope === 'household';
    const tab = (v, t) => `<button type="button" data-act="go" data-v="${v}" class="${v === 'add' ? 'add' : ''}" ${ui.view === v ? 'aria-current="page"' : ''} ${v === 'add' ? 'aria-label="Add entry"' : ''}>${svg(NAV[v], v === 'add' ? 28 : 24, v === 'add' ? 2.6 : 2)}<span>${t}</span></button>`;
    const status = store.mode === 'trial' ? '<div class="pill">Trial with made-up entries. Anything you add stays in this browser only.</div>' : navigator.onLine ? '' : '<div class="pill" role="status">Offline. New entries are saved here and sync later.</div>';
    root.innerHTML = `<div class="app in ${hh ? 'hh' : ''} ${ui.view === 'add' ? 'adding' : ''}"><nav class="tabs" aria-label="Main"><div class="big brand">KiraMoolah</div>${tab('home', 'Home')}${tab('activity', 'Activity')}${tab('add', 'Add entry')}${tab('plan', 'Budget')}${tab('setup', 'Settings')}</nav><main class="${ui.view === 'home' ? '' : 'narrow'} ${ui.view}v">${ui.view === 'add' ? '' : status}${body}</main></div>`;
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
    if (v !== 'add') draft = null; else if (!keep) draft = blank();
    if (v === 'plan' && ui.range !== 'week' && ui.range !== 'month') { ui.range = 'month'; ui.offset = 0; }
    ui.view = v; ui.menu = false; ui.editBudget = false; ui.join = false;
    if (location.hash !== '#' + v) location.hash = v;
    rewatch(); draw(); scrollTo(0, 0);
  }

  // ---------- actions ----------
  function saveDraft() {
    if (!draft.cents) return toast('Enter an amount first.');
    if (!draft.cat) return toast('Pick a category.');
    if (!/^\d{4}-\d\d-\d\d$/.test(draft.date)) return toast('Pick a date.');
    if (draft.scope === 'household' && !db.household) return toast('Set up your household first, under Settings.');
    const prev = draft.prev, e = { id: draft.id || newId(), kind: draft.kind, scope: draft.scope, cents: draft.cents, cat: draft.cat, note: draft.note.trim(), date: draft.date, by: db.uid, ts: prev?.ts || Date.now() };
    store.put([e], prev && prev.scope !== e.scope ? [prev] : []).catch(fail);
    go('home');
    const c = span();
    toast(e.date < iso(c.start) || e.date > iso(c.end) ? `Saved under ${dlong(e.date)}, which isn’t in the dates shown.` : 'Saved');
  }
  const tapKey = (k) => {
    const n = k === 'del' ? Math.floor(draft.cents / 10) : draft.cents * (k === '00' ? 100 : 10) + (k === '00' ? 0 : Number(k));
    if (n <= 99999999) draft.cents = n;
    $('#amt').textContent = money(draft.cents, true);
  };
  const act = {
    go: (v) => go(v), scope: (v) => { ui.scope = v; ui.editBudget = false; draw(); },
    prev: () => { ui.offset--; rewatch(); draw(); }, next: () => { if (ui.offset < 0) { ui.offset++; rewatch(); draw(); } },
    menu: () => { ui.menu = !ui.menu; draw(); },
    range: (v) => { if (v === 'custom') ui.menu = 'custom'; else { ui.range = v; ui.offset = 0; ui.menu = false; rewatch(); } draw(); },
    filter: (v) => { ui.filter = v; draw(); },
    edit: (id) => { const e = entries.find((x) => x.id === id); if (e) { draft = { ...e, prev: e }; go('add', true); } },
    which: (v) => { draft.kind = v === 'income' ? 'income' : 'expense'; draft.scope = v === 'household' ? v : 'personal'; if (!CATS[v].includes(draft.cat)) draft.cat = v === 'income' ? 'Salary' : null; draw(); },
    cat: (v) => { draft.cat = v; root.querySelectorAll('.cats button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === v)); }, key: tapKey, save: saveDraft, cancel: () => go('home'),
    delete: () => { const e = draft.prev; store.put([], [e]).catch(fail); go('home'); toast('Deleted', () => store.put([e], []).catch(fail)); },
    setbudget: () => { if (ui.view !== 'plan') go('plan'); ui.editBudget = true; draw(); }, budgetoff: () => { ui.editBudget = false; draw(); },
    switchon: () => { ui.join = true; draw(); toast('Entries already in your own household won’t move across.'); }, joinon: () => { ui.join = true; draw(); }, joinoff: () => { ui.join = false; draw(); },
    mkhouse: () => store.createHousehold().catch(fail),
    copycode: () => navigator.clipboard.writeText(codeText()).then(() => toast('Code copied'), () => toast('Press and hold the code to copy it.')),
    export: () => exportCsv().catch(fail), wipe: () => { store.reset(false); toast('Cleared'); }, reseed: () => { store.reset(true); toast('Examples restored'); },
    auth: (v) => { ui.auth = v; ui.err = ''; draw(); }, reload: () => location.reload(), signout: () => store.signOut().catch(fail),
  };
  root.addEventListener('click', (ev) => { const b = ev.target.closest('[data-act]'); if (b && !b.disabled) act[b.dataset.act](b.dataset.v); });
  root.addEventListener('input', (ev) => {
    const t = ev.target;
    if (t.id === 'search') { ui.q = t.value; draw(); } else if (t.id === 'note') draft.note = t.value; else if (t.id === 'date') draft.date = t.value;
  });
  root.addEventListener('change', (ev) => { if (ev.target.id === 'file' && ev.target.files[0]) importCsv(ev.target.files[0]).catch(fail); });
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
    if (ui.view !== 'add' || !draft || ev.metaKey || ev.ctrlKey || ev.altKey || ev.target.id === 'date') return;
    if (ev.target.id === 'note') { if (ev.key === 'Enter') saveDraft(); return; }
    if (/^\d$/.test(ev.key)) tapKey(ev.key); else if (ev.key === 'Backspace') tapKey('del'); else if (ev.key === 'Enter' && ev.target.tagName !== 'BUTTON') saveDraft();
  });
  addEventListener('hashchange', () => { const v = location.hash.slice(1); if (v !== ui.view && VIEWS.includes(v)) go(v); });
  for (const e of ['online', 'offline']) addEventListener(e, () => draw(true));
  document.addEventListener('visibilitychange', () => { if (!document.hidden && iso(new Date()) !== today) { today = iso(new Date()); watchKey = ''; rewatch(); draw(true); } });

  // ---------- backup ----------
  const COLS = ['id', 'date', 'kind', 'scope', 'category', 'note', 'amount', 'paid_by', 'mine'];
  // A leading apostrophe stops Excel from running a note such as "=1+1" as a formula.
  const cell = (s) => { s = String(s); if (/^[=+\-@\t\r']/.test(s)) s = "'" + s; return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  async function exportCsv() {
    const all = (await store.all()).sort((a, b) => a.date.localeCompare(b.date));
    if (!all.length) return toast('There’s nothing to export yet.');
    const nameOf = (e) => e.scope === 'household' ? db.household?.names?.[e.by] || '' : db.profile.name;
    const csv = '\ufeff' + [COLS, ...all.map((e) => [e.id, e.date, e.kind, e.scope, e.cat, e.note, (e.cents / 100).toFixed(2), nameOf(e), e.scope === 'personal' || e.by === db.uid ? 'yes' : 'no'])].map((r) => r.map(cell).join(',')).join('\r\n');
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
    const good = []; let skipped = 0;
    for (const r of rows) {
      const g = (c) => (r[head.indexOf(c)] || '').replace(/^'/, '').trim(), dm = g('date').match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
      const date = dm ? `${dm[3]}-${pad(dm[2])}-${pad(dm[1])}` : g('date'), cents = toCents(g('amount')), scope = g('scope'), kind = g('kind');
      const ok = /^[A-Za-z0-9]{4,40}$/.test(g('id')) && /^\d{4}-\d\d-\d\d$/.test(date) && iso(parse(date)) === date && cents > 0 && cents <= 99999999 && ['personal', 'household'].includes(scope) && ['expense', 'income'].includes(kind) && g('category') && g('mine') === 'yes' && (scope === 'personal' || (db.household && kind === 'expense'));
      if (ok) good.push({ id: g('id'), date, kind, scope, cat: g('category').slice(0, 40), note: g('note').slice(0, 120), cents, by: db.uid, ts: parse(date).getTime() }); else skipped++;
    }
    if (store.mode === 'cloud' && !navigator.onLine) return toast('You’re offline. Connect and try again.');
    if (good.length) await store.put(good, []);
    toast(`Restored ${good.length} entries${skipped ? `. Skipped ${skipped} that belong to your partner or couldn’t be read` : ''}.`);
  }

  // ---------- start ----------
  const h0 = location.hash.slice(1); if (VIEWS.includes(h0)) ui.view = h0;
  draw();
  store.init((next) => { const was = db.status; db = next; if (db.status !== 'ready') { watchKey = ''; entries = []; } rewatch(); draw(was === db.status); });
}
