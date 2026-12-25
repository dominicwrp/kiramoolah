// Live data: Firebase sign-in and Firestore, with an offline copy on the device.
import { initializeApp } from 'firebase/app';
import { initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, sendPasswordResetEmail, signOut } from 'firebase/auth';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager, doc, collection, query, where, onSnapshot, setDoc, updateDoc, deleteDoc, runTransaction, writeBatch, getDocs, getDocsFromCache, arrayUnion, increment, waitForPendingWrites, terminate, clearIndexedDbPersistence } from 'firebase/firestore';

const FRIENDLY = {
  'auth/invalid-credential': 'That email and password don’t match.', 'auth/wrong-password': 'That email and password don’t match.', 'auth/user-not-found': 'That email and password don’t match.',
  'auth/email-already-in-use': 'That email already has an account. Sign in instead.', 'auth/weak-password': 'Choose a longer password.', 'auth/invalid-email': 'Check the email address.',
  'auth/too-many-requests': 'Too many tries. Wait a few minutes, then try again.', 'auth/network-request-failed': 'You’re offline. Connect and try again.',
  'auth/admin-restricted-operation': 'New accounts are switched off for this app.', 'auth/operation-not-allowed': 'Email sign-in isn’t switched on yet in Firebase (or new accounts are switched off).',
  'auth/configuration-not-found': 'Sign-in isn’t set up yet in Firebase. Finish step 2 of the setup guide.',
};
const wrap = (p) => p.catch((e) => { throw Object.assign(e, { friendly: e.friendly || FRIENDLY[e.code] }); });
const needNet = () => { if (!navigator.onLine) throw { friendly: 'You’re offline. Connect and try again.' }; };

export async function loadConfig() {
  const KEY = 'kiramoolah-config';
  try {
    const r = await fetch('/__/firebase/init.json', { cache: 'no-store' });
    if (!r.ok) throw 0;
    const c = await r.json();
    if (!c.apiKey) throw 0;
    localStorage.setItem(KEY, JSON.stringify(c));
    return c;
  } catch {
    const saved = localStorage.getItem(KEY);
    return saved ? JSON.parse(saved) : null;
  }
}

export function cloudStore(config) {
  const app = initializeApp(config);
  const auth = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence] });
  const db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });
  let uid = null, profile = null, household = null, accounts = null, joint = null, saved = null, trips = null, htrips = null, newName = '', emit, offProfile, offHouse, offOwn, offJoint, offSaved, offTrips, offHTrips, offData = [];
  const send = () => profile && emit({ status: 'ready', uid, profile, household, accounts, joint, saved, trips, htrips });
  const acctRef = (j, id) => j ? doc(db, 'households', profile.householdId, 'accounts', id) : doc(db, 'users', uid, 'accounts', id);
  // If the newer database rules aren't in place yet, accounts stay switched off and everything else keeps working.
  const listenAccounts = (col, set) => onSnapshot(col, (s) => { set(s.docs.map((d) => ({ ...d.data(), id: d.id })).sort((a, b) => a.ts - b.ts)); send(); }, (e) => { console.warn('accounts', e.code); set(null); send(); });
  const tripRef = (j, id) => j ? doc(db, 'households', profile.householdId, 'trips', id) : doc(db, 'users', uid, 'trips', id);
  // One balance change, or a change in what one member owes the other
  const move = (b, m) => m.net ? b.update(doc(db, 'households', profile.householdId), { net: increment(m.net) }) : b.update(acctRef(m.joint, m.id), { bal: increment(m.cents) });
  const pathOf = (e) => e.scope === 'household' ? doc(db, 'households', profile.householdId, 'entries', e.id) : doc(db, 'users', uid, 'entries', e.id);
  const pack = (e) => ({ kind: e.kind, cents: e.cents, cat: e.cat, note: e.note, date: e.date, ts: e.ts, ...(e.acct ? { acct: e.acct } : {}), ...(e.acct2 ? { acct2: e.acct2 } : {}), ...(e.scope === 'household' ? { by: e.by, ...(e.shared ? { shared: true } : {}), ...(e.split != null ? { split: e.split } : {}) } : {}), ...(e.trip ? { trip: e.trip } : {}), ...(e.cur ? { cur: e.cur, orig: e.orig } : {}) });
  const unpack = (scope) => (d) => ({ by: uid, ...d.data(), id: d.id, scope });
  const stop = () => { offProfile?.(); offHouse?.(); offOwn?.(); offJoint?.(); offSaved?.(); offTrips?.(); offHTrips?.(); offOwn = offJoint = offSaved = offTrips = offHTrips = null; offData.forEach((f) => f()); offProfile = offHouse = null; offData = []; };
  const lost = (e) => { console.error(e); emit({ status: 'error', message: e.code === 'permission-denied' ? 'The database refused access. Check that the rules were deployed (step 5 of the setup guide).' : 'Couldn’t load your data. Check your connection and try again.' }); };

  function listenHouse(id) {
    offHouse?.(); offJoint?.(); offHTrips?.(); offHouse = offJoint = offHTrips = null; household = joint = htrips = null;
    if (!id) return send();
    offHouse = onSnapshot(doc(db, 'households', id), (s) => { household = s.exists() ? { ...s.data(), id } : null; send(); }, lost);
    offJoint = listenAccounts(collection(db, 'households', id, 'accounts'), (l) => { joint = l; });
    offHTrips = listenAccounts(collection(db, 'households', id, 'trips'), (l) => { htrips = l; });
  }
  return {
    mode: 'cloud',
    init(cb) {
      emit = cb;
      onAuthStateChanged(auth, (u) => {
        stop(); uid = u?.uid || null; profile = household = accounts = joint = saved = trips = htrips = null;
        if (!u) return emit({ status: 'signedout' });
        emit({ status: 'loading' });
        const ref = doc(db, 'users', uid);
        let had;
        offOwn = listenAccounts(collection(db, 'users', uid, 'accounts'), (l) => { accounts = l; });
        offSaved = listenAccounts(collection(db, 'users', uid, 'saved'), (l) => { saved = l; });
        offTrips = listenAccounts(collection(db, 'users', uid, 'trips'), (l) => { trips = l; });
        offProfile = onSnapshot(ref, (s) => {
          if (!s.exists()) { if (!s.metadata.fromCache) setDoc(ref, { name: (newName || u.email.split('@')[0]).slice(0, 40), cycleDay: 1, budgets: {}, householdId: null }).catch(lost); return; }
          profile = s.data();
          if (had !== profile.householdId) { had = profile.householdId; listenHouse(had); } else send();
        }, lost);
      });
    },
    watch(from, to, cb) {
      offData.forEach((f) => f()); offData = [];
      const parts = { p: [], h: [] }, range = (col) => query(col, where('date', '>=', from), where('date', '<=', to));
      const listen = (k, col, scope) => offData.push(onSnapshot(range(col), (s) => { parts[k] = s.docs.map(unpack(scope)); cb([...parts.p, ...parts.h]); }, lost));
      listen('p', collection(db, 'users', uid, 'entries'), 'personal');
      if (profile.householdId) listen('h', collection(db, 'households', profile.householdId, 'entries'), 'household');
    },
    async put(add, del, moves = []) {
      const ops = [...del.map((e) => [e]), ...add.map((e) => [e, 1])];
      const jobs = [];
      for (let i = 0; i < ops.length; i += 400) { const b = writeBatch(db); for (const [e, set] of ops.slice(i, i + 400)) set ? b.set(pathOf(e), pack(e)) : b.delete(pathOf(e)); if (i === 0) for (const m of moves) move(b, m); jobs.push(b.commit()); }
      await Promise.all(jobs);
    },
    saveAccount: (j, id, data, isNew) => isNew ? setDoc(acctRef(j, id), data) : updateDoc(acctRef(j, id), data),
    saveProfile: (p) => updateDoc(doc(db, 'users', uid), p),
    saveHousehold: ({ name, ...p }) => updateDoc(doc(db, 'households', profile.householdId), { ...p, ...(name ? { [`names.${uid}`]: name } : {}) }),
    async createHousehold() {
      needNet();
      const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', id = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => abc[b % 32]).join('');
      await setDoc(doc(db, 'households', id), { members: [uid], names: { [uid]: profile.name }, budgets: {}, cycleDay: 1, open: true });
      await updateDoc(doc(db, 'users', uid), { householdId: id });
    },
    async joinHousehold(id) {
      needNet();
      if (id.length !== 16) throw { friendly: 'That code should have 16 letters and numbers.' };
      try { await updateDoc(doc(db, 'households', id), { members: arrayUnion(uid), [`names.${uid}`]: profile.name, open: false }); } catch { throw { friendly: 'That code didn’t work. Check it, or ask whether it’s already been used.' }; }
      await updateDoc(doc(db, 'users', uid), { householdId: id });
    },
    saveTrip: (j, id, data, isNew) => isNew ? setDoc(tripRef(j, id), data) : updateDoc(tripRef(j, id), data),
    removeTrip: (j, id) => deleteDoc(tripRef(j, id)),
    async tripEntries(id) {
      const get = navigator.onLine ? getDocs : getDocsFromCache, q = (c) => query(c, where('trip', '==', id));
      const out = (await get(q(collection(db, 'users', uid, 'entries')))).docs.map(unpack('personal'));
      if (profile.householdId) out.push(...(await get(q(collection(db, 'households', profile.householdId, 'entries')))).docs.map(unpack('household')));
      return out;
    },
    saveSaved: (id, data, isNew) => isNew ? setDoc(doc(db, 'users', uid, 'saved', id), data) : updateDoc(doc(db, 'users', uid, 'saved', id), data),
    removeSaved: (id) => deleteDoc(doc(db, 'users', uid, 'saved', id)),
    // Adds due entries once, even if two devices open at the same moment.
    postDue: (x, add, next, moves) => runTransaction(db, async (t) => {
      const ref = doc(db, 'users', uid, 'saved', x.id), now = await t.get(ref);
      if (!now.exists() || !now.data().on || now.data().next !== x.next) return false;
      for (const e of add) t.set(pathOf(e), pack(e));
      for (const m of moves) move(t, m);
      t.update(ref, { next });
      return true;
    }),
    // Six months of entries: from the server once a day, then from this device's own copy.
    async history(from) {
      const d = new Date(), stamp = [uid, profile.householdId, from, d.toDateString()].join(), H = 'kiramoolah-history';
      const cols = [[collection(db, 'users', uid, 'entries'), 'personal']];
      if (profile.householdId) cols.push([collection(db, 'households', profile.householdId, 'entries'), 'household']);
      const read = async (get) => (await Promise.all(cols.map(async ([c, scope]) => (await get(query(c, where('date', '>=', from)))).docs.map(unpack(scope))))).flat();
      if (localStorage.getItem(H) === stamp || !navigator.onLine) return read(getDocsFromCache);
      const out = await read(getDocs); localStorage.setItem(H, stamp); return out;
    },
    async all() {
      needNet();
      const out = (await getDocs(collection(db, 'users', uid, 'entries'))).docs.map(unpack('personal'));
      if (profile.householdId) out.push(...(await getDocs(collection(db, 'households', profile.householdId, 'entries'))).docs.map(unpack('household')));
      return out;
    },
    async download(name, text) {
      const file = new File([text], name, { type: 'text/csv' });
      if (/iPhone|iPad|Android/.test(navigator.userAgent) && navigator.canShare?.({ files: [file] })) {
        try { await navigator.share({ files: [file] }); return true; } catch (e) { if (e.name === 'AbortError') return false; }
      }
      const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(file), download: name });
      document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    },
    signUp(name, email, pass) { newName = name; return wrap(createUserWithEmailAndPassword(auth, email, pass)); },
    signIn: (email, pass) => wrap(signInWithEmailAndPassword(auth, email, pass)),
    resetPassword: (email) => wrap(sendPasswordResetEmail(auth, email)),
    async signOut() { // send anything unsynced first, then remove the copy on this device
      needNet(); await waitForPendingWrites(db); stop(); localStorage.removeItem('kiramoolah-history'); await signOut(auth); await terminate(db); await clearIndexedDbPersistence(db).catch(() => {}); location.reload();
    },
  };
}
