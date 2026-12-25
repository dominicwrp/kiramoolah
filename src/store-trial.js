// Trial data: kept in this browser only, seeded with made-up entries.
function trialStore() {
  const KEY = 'kiramoolah-trial-3', OLD = 'kiramoolah-trial-2';
  let s, emit, live;
  const day = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const base = () => ({ profile: { name: 'You', cycleDay: 25, budgets: {}, householdId: 'TRYITOUTHERE' }, household: { id: 'TRYITOUTHERE', members: ['me', 'p'], names: { me: 'You', p: 'Partner' }, budgets: {}, cycleDay: 25 }, entries: [], accounts: [], joint: [], saved: [], trips: [], htrips: [] });
  function seed() {
    const b = base();
    b.profile.budgets = { 'Eating out': 45000, Groceries: 25000, Transport: 15000, Shopping: 30000, Bills: 10000, Health: 15000 };
    b.household.budgets = { Groceries: 60000, Bills: 40000, Outings: 30000, 'Home items': 20000 };
    const A = (id, name, type, bal, color) => ({ id, name, type, bal, color, ts: 0, hidden: false });
    b.accounts = [A('adbs', 'DBS', 'bank', 415500, 0), A('agrab', 'GrabPay', 'wallet', 5080, 2), A('acash', 'Cash', 'cash', 5670, 3), A('aciti', 'Citi card', 'card', -46248, 5)];
    b.joint = [A('jposb', 'POSB joint', 'bank', 302130, 7), A('juob', 'UOB card', 'card', -38640, 1)];
    const add = (n, c, cat, note, scope = 'personal', by = 'me', kind = 'expense', acct = '', acct2 = '') => b.entries.push({ id: 'k' + (1000 + b.entries.length), date: day(n), cents: c, cat, note, scope, by, kind, acct: acct = acct || (by === 'me' && kind === 'expense' ? c < 2000 ? 'agrab' : n % 2 ? 'adbs' : 'aciti' : ''), acct2, shared: acct.startsWith('j') && (!acct2 || acct2.startsWith('j')), ts: Date.now() - n * 864e5 - b.entries.length });
    add(0, 480, 'Eating out', 'Kopi and toast', 'personal', 'me', 'expense', 'agrab'); add(0, 4630, 'Groceries', 'FairPrice', 'household', 'me', 'expense', 'aciti'); add(0, 238, 'Transport', 'MRT');
    add(1, 1450, 'Eating out', 'Dinner at Maxwell'); add(1, 520000, 'Salary', '', 'personal', 'me', 'income', 'adbs'); add(1, 30000, 'Transfer', 'Citi bill', 'personal', 'me', 'transfer', 'adbs', 'aciti'); add(2, 80000, 'Transfer', '', 'household', 'me', 'transfer', 'adbs', 'jposb'); add(2, 1120, 'Transport', 'Grab'); add(2, 12840, 'Bills', 'Electricity and water', 'household');
    add(3, 6000, 'Health', 'Gym'); add(4, 9640, 'Outings', 'Zoo day', 'household', 'p'); add(6, 7215, 'Groceries', 'Sheng Siong', 'household', 'p'); add(7, 8990, 'Shopping', 'Running shoes');
    add(9, 3000, 'Bills', 'Phone plan'); add(10, 3850, 'Eating out', 'Birthday lunch'); add(12, 8500, 'Bills', 'Town council', 'household', 'p', 'expense', 'jposb'); add(14, 3800, 'Home items', 'IKEA', 'household', 'p');
    add(16, 120000, 'Loans', 'Home loan'); add(18, 11860, 'Groceries', 'RedMart', 'household'); add(20, 2210, 'Eating out', ''); add(22, 5400, 'Groceries', 'Market'); add(25, 1798, 'Subscriptions', 'Netflix'); add(15, 1198, 'Subscriptions', 'Spotify');
    add(31, 520000, 'Salary', '', 'personal', 'me', 'income'); add(34, 13150, 'Groceries', 'FairPrice', 'household', 'p'); add(38, 4200, 'Shopping', 'Shopee');
    // Five earlier months, so Insights has something to compare with
    for (let n = 26; n < 190; n++) {
      const v = (k) => (n * 37 + k * 91) % 100;
      if (n % 7 !== 3) add(n, 160 + v(1) * 5, 'Eating out', v(1) > 40 ? 'Kopi and toast' : 'Cai png');
      if (n % 3 === 0) add(n, 1100 + v(2) * 14, 'Eating out', v(2) > 50 ? 'Dinner at Maxwell' : 'Lunch with team');
      if (n % 7 > 1) add(n, 190 + v(3), 'Transport', 'MRT');
      if (n % 9 === 0) add(n, 900 + v(4) * 8, 'Transport', 'Grab');
      if (n % 12 === 0) add(n, 1800 + v(5) * 22, 'Shopping', v(5) > 50 ? 'Shopee' : 'Uniqlo');
      if (n % 8 === 1) add(n, 4200 + v(6) * 40, 'Groceries', 'FairPrice', 'household', n % 16 > 8 ? 'me' : 'p');
      if (n % 21 === 5) add(n, 6000 + v(7) * 50, 'Outings', 'Family lunch', 'household', 'p');
      if (n % 30 === 16) add(n, 120000, 'Loans', 'Home loan');
      if (n % 30 === 9) { add(n, 3000, 'Bills', 'Phone plan'); add(n, 12000 + v(8) * 15, 'Bills', 'Electricity and water', 'household'); }
      if (n % 30 === 3) add(n, 6000, 'Health', 'Gym');
    }
    const later = (n) => day(-n), S = (id, type, cents, cat, note, acct, more = {}) => ({ id, type, kind: 'expense', scope: 'personal', cents, cat, note, acct, acct2: '', every: '', next: '', day: 0, on: true, ts: 0, ...more }), R = (n) => ({ every: 'month', next: later(n), day: Number(later(n).slice(8)) });
    b.saved = [S('q1', 'quick', 180, 'Eating out', 'Kopi', 'agrab'), S('q2', 'quick', 550, 'Eating out', 'Cai png', 'agrab'), S('q3', 'quick', 238, 'Transport', 'MRT', 'aciti'),
      S('s1', 'repeat', 1798, 'Subscriptions', 'Netflix', 'aciti', R(5)), S('s5', 'repeat', 1198, 'Subscriptions', 'Spotify', 'aciti', { ...R(12), cancel: true }), S('s2', 'repeat', 3000, 'Bills', 'Phone plan', 'adbs', R(9)), S('s3', 'repeat', 120000, 'Loans', 'Home loan', 'adbs', R(14)), S('s4', 'repeat', 8500, 'Bills', 'Town council', 'jposb', { ...R(11), scope: 'household' })];
    b.trips = [{ id: 'thk', name: 'Hong Kong', from: later(10), to: later(13), cur: 'HKD', rate: 5.8, budget: 80000, ts: 0 }];
    b.htrips = [{ id: 'tjb', name: 'Johor weekend', from: day(13), to: day(12), cur: 'MYR', rate: 3.2, budget: 40000, ts: 0 }];
    const T = (n, orig, cat, note, scope, by, trip, cur, rate) => { add(n, cur ? Math.round(orig / rate) : orig, cat, note, scope, by); Object.assign(b.entries.at(-1), { trip, ...(cur ? { cur, orig } : {}) }); };
    T(6, 24800, 'Travel', 'Flights', 'personal', 'me', 'thk');
    T(13, 42000, 'Travel', 'Hotel', 'household', 'p', 'tjb', 'MYR', 3.2); T(13, 11800, 'Eating out', 'Seafood dinner', 'household', 'me', 'tjb', 'MYR', 3.2); T(12, 9600, 'Shopping', 'Outlet', 'household', 'me', 'tjb', 'MYR', 3.2);
    b.household.splitFrom = day(24); b.household.net = b.entries.filter((e) => e.scope === 'household' && e.kind === 'expense' && !e.shared && e.date >= b.household.splitFrom).reduce((t, e) => (e.split = 50, t) + (e.by === 'me' ? 1 : -1) * (e.cents - Math.round(e.cents / 2)), 0);
    return b;
  }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {} };
  const pushData = () => live && live.cb(s.entries.filter((e) => e.date >= live.from && e.date <= live.to).map((e) => ({ ...e })));
  const pushAll = () => { save(); emit({ status: 'ready', uid: 'me', profile: { ...s.profile }, household: { ...s.household }, accounts: s.accounts.map((a) => ({ ...a })), joint: s.joint.map((a) => ({ ...a })), saved: s.saved.map((a) => ({ ...a })), trips: s.trips.map((a) => ({ ...a })), htrips: s.htrips.map((a) => ({ ...a })) }); pushData(); };
  return {
    mode: 'trial',
    init(cb) { emit = cb; try { s = JSON.parse(localStorage.getItem(KEY)); } catch {} if (!s?.entries) { s = seed(); try { const o = JSON.parse(localStorage.getItem(OLD)); for (const e of o?.entries || []) if (!/^k\d{4}$/.test(e.id)) s.entries.push(e); localStorage.removeItem(OLD); } catch {} } pushAll(); },
    watch(from, to, cb) { live = { from, to, cb }; pushData(); },
    async put(add, del, moves = []) { for (const m of moves) { if (m.net) { s.household.net = (s.household.net || 0) + m.net; continue; } const a = s[m.joint ? 'joint' : 'accounts'].find((x) => x.id === m.id); if (a) a.bal += m.cents; } const ids = new Set([...add, ...del].map((e) => e.id)); s.entries = s.entries.filter((e) => !ids.has(e.id)).concat(add); pushAll(); },
    async saveAccount(j, id, data) { const l = s[j ? 'joint' : 'accounts'], a = l.find((x) => x.id === id); if (a) Object.assign(a, data); else l.push({ id, ...data }); pushAll(); },
    async saveProfile(p) { Object.assign(s.profile, p); pushAll(); },
    async saveHousehold({ name, ...p }) { Object.assign(s.household, p); if (name) s.household.names.me = name; pushAll(); },
    async saveTrip(j, id, data) { const l = s[j ? 'htrips' : 'trips'], t = l.find((x) => x.id === id); if (t) Object.assign(t, data); else l.push({ id, ...data }); pushAll(); },
    async removeTrip(j, id) { const k = j ? 'htrips' : 'trips'; s[k] = s[k].filter((x) => x.id !== id); pushAll(); },
    async tripEntries(id) { return s.entries.filter((e) => e.trip === id).map((e) => ({ ...e })); },
    async saveSaved(id, data) { const x = s.saved.find((q) => q.id === id); if (x) Object.assign(x, data); else s.saved.push({ id, ...data }); pushAll(); },
    async removeSaved(id) { s.saved = s.saved.filter((q) => q.id !== id); pushAll(); },
    async postDue(x, add, next, moves) { const it = s.saved.find((q) => q.id === x.id); if (!it || it.next !== x.next) return false; it.next = next; await this.put(add, [], moves); return true; },
    async history(from) { return s.entries.filter((e) => e.date >= from).map((e) => ({ ...e })); },
    async all() { return s.entries.map((e) => ({ ...e })); },
    reset(examples) { s = examples ? seed() : base(); pushAll(); },
    async download(name, text) {
      const d = await window.claude?.use?.('downloads');
      if (!d) throw { friendly: 'Export isn’t available in this view.' };
      try { await d.save({ filename: name, data: text }); return true; } catch { return false; }
    },
  };
}
