// Trial data: kept in this browser only, seeded with made-up entries.
function trialStore() {
  const KEY = 'kiramoolah-trial-1';
  let s, emit, live;
  const day = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const base = () => ({ profile: { name: 'You', cycleDay: 25, budgets: {}, householdId: 'TRYITOUTHERE' }, household: { id: 'TRYITOUTHERE', members: ['me', 'p'], names: { me: 'You', p: 'Partner' }, budgets: {}, cycleDay: 25 }, entries: [] });
  function seed() {
    const b = base();
    b.profile.budgets = { 'Eating out': 45000, Groceries: 25000, Transport: 15000, Shopping: 30000, Bills: 10000, Health: 15000 };
    b.household.budgets = { Groceries: 60000, Bills: 40000, Outings: 30000, 'Home items': 20000 };
    const add = (n, c, cat, note, scope = 'personal', by = 'me', kind = 'expense') => b.entries.push({ id: 'k' + (1000 + b.entries.length), date: day(n), cents: c, cat, note, scope, by, kind, ts: Date.now() - n * 864e5 - b.entries.length });
    add(0, 480, 'Eating out', 'Kopi and toast'); add(0, 4630, 'Groceries', 'FairPrice', 'household'); add(0, 238, 'Transport', 'MRT');
    add(1, 1450, 'Eating out', 'Dinner at Maxwell'); add(1, 520000, 'Salary', '', 'personal', 'me', 'income'); add(2, 1120, 'Transport', 'Grab'); add(2, 12840, 'Bills', 'Electricity and water', 'household');
    add(3, 6000, 'Health', 'Gym'); add(4, 9640, 'Outings', 'Zoo day', 'household', 'p'); add(6, 7215, 'Groceries', 'Sheng Siong', 'household', 'p'); add(7, 8990, 'Shopping', 'Running shoes');
    add(9, 3000, 'Bills', 'Phone plan'); add(10, 3850, 'Eating out', 'Birthday lunch'); add(12, 8500, 'Bills', 'Town council', 'household', 'p'); add(14, 3800, 'Home items', 'IKEA', 'household', 'p');
    add(16, 120000, 'Loans', 'Home loan'); add(18, 11860, 'Groceries', 'RedMart', 'household'); add(20, 2210, 'Eating out', ''); add(22, 5400, 'Groceries', 'Market'); add(25, 1798, 'Bills', 'Netflix');
    add(31, 520000, 'Salary', '', 'personal', 'me', 'income'); add(34, 13150, 'Groceries', 'FairPrice', 'household', 'p'); add(38, 4200, 'Shopping', 'Shopee');
    return b;
  }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {} };
  const pushData = () => live && live.cb(s.entries.filter((e) => e.date >= live.from && e.date <= live.to).map((e) => ({ ...e })));
  const pushAll = () => { save(); emit({ status: 'ready', uid: 'me', profile: { ...s.profile }, household: { ...s.household } }); pushData(); };
  return {
    mode: 'trial',
    init(cb) { emit = cb; try { s = JSON.parse(localStorage.getItem(KEY)); } catch {} if (!s?.entries) s = seed(); pushAll(); },
    watch(from, to, cb) { live = { from, to, cb }; pushData(); },
    async put(add, del) { const ids = new Set([...add, ...del].map((e) => e.id)); s.entries = s.entries.filter((e) => !ids.has(e.id)).concat(add); save(); pushData(); },
    async saveProfile(p) { Object.assign(s.profile, p); pushAll(); },
    async saveHousehold({ name, ...p }) { Object.assign(s.household, p); if (name) s.household.names.me = name; pushAll(); },
    async all() { return s.entries.map((e) => ({ ...e })); },
    reset(examples) { s = examples ? seed() : base(); pushAll(); },
    async download(name, text) {
      const d = await window.claude?.use?.('downloads');
      if (!d) throw { friendly: 'Export isn’t available in this view.' };
      try { await d.save({ filename: name, data: text }); return true; } catch { return false; }
    },
  };
}
