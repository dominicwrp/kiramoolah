// Live data: Firebase sign-in and Firestore, with an offline copy on the device.
import { initializeApp } from 'firebase/app';
import { initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, sendPasswordResetEmail, signOut } from 'firebase/auth';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager, doc, collection, query, where, onSnapshot, setDoc, updateDoc, writeBatch, getDocs, arrayUnion, waitForPendingWrites, terminate, clearIndexedDbPersistence } from 'firebase/firestore';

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
  let uid = null, profile = null, household = null, newName = '', emit, offProfile, offHouse, offData = [];
  const send = () => emit({ status: 'ready', uid, profile, household });
  const pathOf = (e) => e.scope === 'household' ? doc(db, 'households', profile.householdId, 'entries', e.id) : doc(db, 'users', uid, 'entries', e.id);
  const pack = (e) => ({ kind: e.kind, cents: e.cents, cat: e.cat, note: e.note, date: e.date, ts: e.ts, ...(e.scope === 'household' ? { by: uid } : {}) });
  const unpack = (scope) => (d) => ({ by: uid, ...d.data(), id: d.id, scope });
  const stop = () => { offProfile?.(); offHouse?.(); offData.forEach((f) => f()); offProfile = offHouse = null; offData = []; };
  const lost = (e) => { console.error(e); emit({ status: 'error', message: e.code === 'permission-denied' ? 'The database refused access. Check that the rules were deployed (step 5 of the setup guide).' : 'Couldn’t load your data. Check your connection and try again.' }); };

  function listenHouse(id) {
    offHouse?.(); offHouse = null; household = null;
    if (!id) return send();
    offHouse = onSnapshot(doc(db, 'households', id), (s) => { household = s.exists() ? { ...s.data(), id } : null; send(); }, lost);
  }
  return {
    mode: 'cloud',
    init(cb) {
      emit = cb;
      onAuthStateChanged(auth, (u) => {
        stop(); uid = u?.uid || null; profile = household = null;
        if (!u) return emit({ status: 'signedout' });
        emit({ status: 'loading' });
        const ref = doc(db, 'users', uid);
        let had;
        offProfile = onSnapshot(ref, (s) => {
          if (!s.exists()) { if (!s.metadata.fromCache) setDoc(ref, { name: (newName || u.email.split('@')[0]).slice(0, 40), cycleDay: 25, budgets: {}, householdId: null }).catch(lost); return; }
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
    async put(add, del) {
      const ops = [...del.map((e) => [e]), ...add.map((e) => [e, 1])];
      const jobs = [];
      for (let i = 0; i < ops.length; i += 400) { const b = writeBatch(db); for (const [e, set] of ops.slice(i, i + 400)) set ? b.set(pathOf(e), pack(e)) : b.delete(pathOf(e)); jobs.push(b.commit()); }
      await Promise.all(jobs);
    },
    saveProfile: (p) => updateDoc(doc(db, 'users', uid), p),
    saveHousehold: ({ name, ...p }) => updateDoc(doc(db, 'households', profile.householdId), { ...p, ...(name ? { [`names.${uid}`]: name } : {}) }),
    async createHousehold(cycleDay) {
      needNet();
      const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', id = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => abc[b % 32]).join('');
      await setDoc(doc(db, 'households', id), { members: [uid], names: { [uid]: profile.name }, budgets: {}, cycleDay, open: true });
      await updateDoc(doc(db, 'users', uid), { householdId: id });
    },
    async joinHousehold(id) {
      needNet();
      if (id.length !== 16) throw { friendly: 'That code should have 16 letters and numbers.' };
      try { await updateDoc(doc(db, 'households', id), { members: arrayUnion(uid), [`names.${uid}`]: profile.name, open: false }); } catch { throw { friendly: 'That code didn’t work. Check it, or ask whether it’s already been used.' }; }
      await updateDoc(doc(db, 'users', uid), { householdId: id });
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
      needNet(); await waitForPendingWrites(db); stop(); await signOut(auth); await terminate(db); await clearIndexedDbPersistence(db).catch(() => {}); location.reload();
    },
  };
}
