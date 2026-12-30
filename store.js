// 데이터 저장 계층: Firebase(실서비스) 또는 localStorage(데모)를 같은 방식으로 다룹니다.
import * as CFG from './config.js?v=20261230131854';
const { firebaseConfig } = CFG;
const TEACHER_EMAILS = CFG.TEACHER_EMAILS || [];
const TEACHER_NAMES = CFG.TEACHER_NAMES || [];
const TEACHER_GOOGLE = (CFG.TEACHER_GOOGLE_EMAILS || []).map(e => String(e).trim().toLowerCase());

// 예전 진도표(TEST·MBEST)가 쓰는 Firebase. 학생 명단을 가져올 때 읽기만 해요 (test/, mbest/ 의 설정값과 같아요)
const OLD_CONFIG = {
  apiKey: 'AIzaSyDnI33uhB-OzYSUyxoR1Je9BKShnxBPaqo', authDomain: 'mate-test-records.firebaseapp.com', projectId: 'mate-test-records',
  storageBucket: 'mate-test-records.firebasestorage.app', messagingSenderId: '31996003016', appId: '1:31996003016:web:18e6e43a24a8bee10edbfd',
};

const FB = 'https://www.gstatic.com/firebasejs/10.12.2/';
const PROFILE = 'mate-words-profile-', DATA = 'mate-words-data-', MOVED = 'mate-words-moved';
const local = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} }, del(k) { try { localStorage.removeItem(k); } catch {} },
  keys(p) { try { return Object.keys(localStorage).filter(k => k.startsWith(p)); } catch { return []; } } };
// 로그아웃했거나 로그인이 풀리면 이 기기에 남은 이름·단어 자료를 지워요
const dropDevice = () => { [...local.keys(PROFILE), ...local.keys(DATA), MOVED].forEach(local.del); };
// 이 기기에 로그인해 둔 사람 (한 명일 때만)
const lastUser = () => { const L = local.keys(PROFILE); if (L.length !== 1) return null; try { const u = JSON.parse(local.get(L[0])); return u && u.uid && PROFILE + u.uid === L[0] && ['teacher', 'student'].includes(u.role) ? u : null; } catch { return null; } };
const STUDENT_DOMAIN = '@student.mate-words.com';

// 학생 이름 → 로그인용 내부 이메일 (이름을 16진수로 바꿔서 사용)
// 비밀번호는 본인만 바꿀 수 있어서, 새 PIN을 줄 때는 .2 .3 을 붙인 새 계정을 만들어요
const LOGINS = 8;
export const SAME_PIN = '지금 쓰는 PIN과 같아요. 다른 번호를 적어 주세요.';
function studentEmail(name, n = 1) {
  const bytes = new TextEncoder().encode(name.trim());
  return 's' + Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('') + (n > 1 ? '.' + n : '') + STUDENT_DOMAIN;
}
// 선생님 이름 → 로그인용 내부 이메일
const TEACHER_DOMAIN = '@teacher.mate-words.com';
export function teacherEmail(name) {
  const bytes = new TextEncoder().encode(String(name).trim());
  return 't' + Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('') + TEACHER_DOMAIN;
}
function nameFromTeacherEmail(email) {
  const m = String(email || '').match(/^t([0-9a-f]+)@teacher\.mate-words\.com$/i);
  if (!m) return String(email || '').split('@')[0];
  try { return new TextDecoder().decode(new Uint8Array(m[1].match(/../g).map(h => parseInt(h, 16)))); } catch { return '선생님'; }
}
const withTitle = n => /선생님$|원장님$/.test(n) ? n : n + ' 선생님';
// Firebase 비밀번호는 6자 이상이어야 해서 PIN 앞에 고정 글자를 붙입니다.
const studentPassword = pin => 'mate' + String(pin).trim();
const isTeacherEmail = email => [...TEACHER_EMAILS, ...TEACHER_GOOGLE, ...TEACHER_NAMES.map(teacherEmail)].map(e => e.toLowerCase()).includes(String(email || '').toLowerCase());
const isTeacherName = name => TEACHER_NAMES.map(n => n.trim()).includes(String(name || '').trim());

function friendlyError(e) {
  const code = (e && e.code) || '';
  if (code.includes('operation-not-allowed')) return 'Firebase에서 이메일/비밀번호 로그인이 꺼져 있어요. 선생님이 Firebase 콘솔(mate-words-web) → Authentication → 로그인 방법에서 "이메일/비밀번호"를 켜고 저장한 뒤 다시 해 주세요.';
  if (code.includes('invalid-credential') || code.includes('wrong-password') || code.includes('user-not-found'))
    return '이름 또는 비밀번호(PIN)가 맞지 않아요.';
  if (code.includes('email-already-in-use')) return '이미 있는 계정이에요.';
  if (code.includes('too-many-requests')) return '시도가 너무 많아요. 잠시 후 다시 해 주세요.';
  if (code.includes('weak-password')) return '비밀번호는 6자 이상이어야 해요.';
  if (code.includes('permission-denied')) return '권한이 없어요. firestore.rules 설정을 확인해 주세요.';
  return (e && e.message) || String(e);
}

/* ───────────── 데모 백엔드 (localStorage) ───────────── */
function demoBackend() {
  const KEY = 'mate-words-demo-v1';
  const AUTH = 'mate-words-demo-auth';
  let db;
  try { db = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { db = {}; }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch {} };
  const col = c => (db[c] = db[c] || {});
  const newId = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
  const match = (doc, where) => !where || where.every(([f, op, v]) =>
    op === '==' ? doc[f] === v : op === 'array-contains' ? Array.isArray(doc[f]) && doc[f].includes(v) : true);
  const ls = (fn) => { try { return fn(); } catch { return null; } };
  let listener = () => {};
  let user = null;

  function restore() {
    try {
      const a = JSON.parse(localStorage.getItem(AUTH));
      if (a && a.role === 'teacher') user = { ...a, name: (col('teachers')[a.uid] || {}).name || a.name };
      if (a && a.role === 'student') {
        const s = col('students')[a.uid];
        if (s) user = { uid: a.uid, role: 'student', name: s.name, classId: s.classId };
      }
    } catch {}
  }

  return {
    mode: 'demo',
    get user() { return user; },
    onAuth(cb) { listener = cb; restore(); cb(user); },
    async loginTeacher(name) {
      const n = String(name || '').trim() || '선생님';
      const uid = 'teacher-' + n, custom = (col('teachers')[uid] || {}).name;
      user = { uid, role: 'teacher', name: custom || withTitle(n) };
      ls(() => localStorage.setItem(AUTH, JSON.stringify(user))); listener(user);
    },
    async signupTeacher(name, pw) { return this.loginTeacher(name, pw); },
    async loginTeacherGoogle() { return this.loginTeacher('김민지'); },
    // 선생님 이름 바꾸기 (적은 그대로 보여요)
    async setTeacherName(n) {
      col('teachers')[user.uid] = { name: n }; save();
      user.name = n; ls(() => localStorage.setItem(AUTH, JSON.stringify(user)));
    },
    async loginStudent(name, pin) {
      const s = Object.entries(col('students')).find(([, v]) => v.name === name.trim() && v.pin === String(pin).trim());
      if (!s) throw new Error('이름 또는 PIN이 맞지 않아요.');
      user = { uid: s[0], role: 'student', name: s[1].name, classId: s[1].classId };
      ls(() => localStorage.setItem(AUTH, JSON.stringify(user))); listener(user);
    },
    async logout() { user = null; ls(() => localStorage.removeItem(AUTH)); listener(null); },
    async list(c, where) {
      return Object.entries(col(c)).map(([id, v]) => ({ id, ...v })).filter(d => match(d, where));
    },
    async get(c, id) { const v = col(c)[id]; return v ? { id, ...v } : null; },
    async set(c, id, data) { col(c)[id] = JSON.parse(JSON.stringify(data)); save(); },
    async update(c, id, data) { col(c)[id] = { ...(col(c)[id] || {}), ...JSON.parse(JSON.stringify(data)) }; save(); },
    async add(c, data) { const id = newId(); col(c)[id] = JSON.parse(JSON.stringify(data)); save(); return id; },
    async remove(c, id) { delete col(c)[id]; save(); },
    async createStudent({ name, pin, classId, grade = '', gradeYear = null }) {
      if (Object.values(col('students')).some(s => s.name === name.trim())) throw new Error('같은 이름의 학생이 이미 있어요. 이름 뒤에 숫자를 붙여 주세요.');
      const id = newId();
      col('students')[id] = { name: name.trim(), pin: String(pin).trim(), classId, grade, gradeYear, createdAt: Date.now() }; save();
      return id;
    },
    async deleteStudent(uid) { delete col('students')[uid]; save(); },
    // 로그인 없이 넣어 둔 학생에게 PIN을 만들어 줘요. 새 학생 id를 돌려줘요
    async giveLogin(id, data, pin) {
      if (Object.entries(col('students')).some(([k, s]) => k !== id && s.name === data.name && s.pin)) throw Object.assign(new Error('같은 이름으로 로그인하는 학생이 이미 있어요. 이름 뒤에 숫자를 붙여 주세요.'), { same: true });
      col('students')[id] = JSON.parse(JSON.stringify({ ...data, pin: String(pin) })); save();
      return id;
    },
    async renewPin(id, data, pin) {
      if (String((col('students')[id] || {}).pin) === String(pin)) throw new Error(SAME_PIN);
      col('students')[id] = JSON.parse(JSON.stringify({ ...data, pin: String(pin) })); save();
      return id;
    },
    async dropOld() {},
    async pins() { return {}; }, async keepPin() {}, // 데모는 학생 자료에 PIN이 들어 있어요
    // 데모용 예전 진도표: 모두 지어낸 학생이에요
    old: { async ready() { return 'demo'; }, async login() { return 'demo'; } },
    async resetDemo() { ls(() => localStorage.removeItem(KEY)); ls(() => localStorage.removeItem(AUTH)); db = {}; user = null; listener(null); },
  };
}

/* ───────────── Firebase 백엔드 ───────────── */
// 휴대폰과 사파리에서 Firebase는 구글 로그인 창 준비(다른 사이트에서 파일을 받음)가 끝나야 "로그인되어 있는지"를 알려 줘요.
// 학생에게는 필요 없는 일이라 기다리지 않게 하고, 선생님 로그인 화면을 열 때 따로 준비해요(warm)
function quickAuth(A, app) {
  try {
    const Base = A.browserPopupRedirectResolver, need = Object.getOwnPropertyDescriptor(Base.prototype, '_shouldInitProactively').get;
    class Popup extends Base { get _shouldInitProactively() { return false; } }
    const auth = A.initializeAuth(app, { persistence: [A.indexedDBLocalPersistence, A.browserLocalPersistence, A.browserSessionPersistence], popupRedirectResolver: Popup });
    const R = auth._popupRedirectResolver; auth.warm = () => (need.call(R) ? R._initialize(auth) : Promise.resolve());
    return auth;
  } catch (e) { return A.getAuth(app); }
}
async function firebaseBackend() {
  const [{ initializeApp, deleteApp }, A, F] = await Promise.all([
    import(FB + 'firebase-app.js'), import(FB + 'firebase-auth.js'), import(FB + 'firebase-firestore.js'),
  ]);
  const app = initializeApp(firebaseConfig);
  const auth = quickAuth(A, app);
  const fs = F.getFirestore(app);
  let user = null, warming = null, warmed = !auth.warm;
  const clean = d => JSON.parse(JSON.stringify(d));

  async function resolve(fbUser) {
    if (!fbUser) return null;
    if (isTeacherEmail(fbUser.email)) {
      const google = TEACHER_GOOGLE.includes(String(fbUser.email).toLowerCase());
      const t = await F.getDoc(F.doc(fs, 'teachers', fbUser.uid)).catch(() => null), custom = t && t.exists() ? t.data().name : '';
      return { uid: fbUser.uid, role: 'teacher', email: fbUser.email, name: custom || withTitle(google ? (fbUser.displayName || fbUser.email.split('@')[0]) : nameFromTeacherEmail(fbUser.email)) };
    }
    const snap = await F.getDoc(F.doc(fs, 'students', fbUser.uid)).catch(() => null);
    if (snap && snap.exists()) {
      const s = snap.data();
      return { uid: fbUser.uid, role: 'student', name: s.name, classId: s.classId };
    }
    if (auth.currentUser && auth.currentUser.uid === fbUser.uid) await A.signOut(auth);
    return null;
  }

  return {
    mode: 'firebase',
    get user() { return user; },
    // 선생님 로그인 화면을 열면 구글 로그인 창을 미리 준비해요
    warm() { if (auth.warm && !warming) warming = auth.warm().then(() => { warmed = true; }, () => { warming = null; }); },
    // 지난번 로그인 정보를 먼저 써서 바로 화면을 열고, 서버 확인은 뒤에서 해요
    onAuth(cb) {
      A.onAuthStateChanged(auth, async u => {
        if (!u) { user = null; dropDevice(); cb(null); return; }
        const key = PROFILE + u.uid; let cached = null;
        try { cached = JSON.parse(localStorage.getItem(key)); } catch {}
        if (cached && cached.uid === u.uid) {
          user = cached; cb(user);
          resolve(u).then(fresh => {
            if (!fresh) return;
            try { localStorage.setItem(key, JSON.stringify(fresh)); } catch {}
            if (user && user.uid === fresh.uid && (fresh.name !== user.name || fresh.classId !== user.classId || fresh.role !== user.role)) { user = fresh; cb(user); }
          }).catch(() => {});
          return;
        }
        const who = await resolve(u);
        if (!auth.currentUser || auth.currentUser.uid !== u.uid) return; // 그 사이에 다른 계정으로 바뀌었으면 그쪽이 알려요
        user = who;
        if (user) try { localStorage.setItem(key, JSON.stringify(user)); } catch {}
        cb(user);
      });
    },
    // 이름으로 로그인 (예전처럼 이메일을 적어도 돼요)
    async loginTeacher(id, pw) {
      const email = String(id).includes('@') ? String(id).trim() : teacherEmail(id);
      if (!isTeacherEmail(email)) throw new Error('선생님으로 등록된 이름이 아니에요. config.js의 TEACHER_NAMES를 확인해 주세요.');
      try { await A.signInWithEmailAndPassword(auth, email, pw); } catch (e) { throw new Error(friendlyError(e)); }
    },
    async signupTeacher(id, pw) {
      const email = String(id).includes('@') ? String(id).trim() : teacherEmail(id);
      if (!isTeacherEmail(email)) throw new Error('선생님으로 등록된 이름이 아니에요. config.js의 TEACHER_NAMES를 확인해 주세요.');
      try { await A.createUserWithEmailAndPassword(auth, email, pw); }
      catch (e) { if ((e.code || '').includes('email-already-in-use')) throw new Error('이미 만들어진 선생님 계정이에요. 비밀번호를 넣고 로그인해 주세요.'); throw new Error(friendlyError(e)); }
    },
    // 구글 계정으로 로그인 (config.js의 TEACHER_GOOGLE_EMAILS에 있는 계정만)
    async loginTeacherGoogle() {
      const provider = new A.GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      let cred; const ready = warmed;
      try { cred = await A.signInWithPopup(auth, provider); }
      catch (e) {
        const c = e.code || '';
        if (c.includes('popup-closed') || c.includes('cancelled-popup')) throw new Error('구글 로그인 창이 닫혔어요. 다시 눌러 주세요.');
        if (c.includes('popup-blocked')) throw new Error(ready ? '브라우저가 팝업을 막았어요. 주소창 옆의 팝업 차단을 풀고 다시 눌러 주세요.' : '구글 로그인 창을 준비하고 있었어요. 다시 한 번 눌러 주세요.');
        if (c.includes('operation-not-allowed') || c.includes('configuration-not-found')) throw new Error('Firebase에서 Google 로그인이 아직 켜져 있지 않아요. (Authentication → 로그인 방법 → Google)');
        if (c.includes('unauthorized-domain')) throw new Error('이 사이트 주소가 Firebase 승인된 도메인에 없어요. (Authentication → 설정 → 승인된 도메인)');
        throw new Error(friendlyError(e));
      }
      const email = String(cred.user.email || '').toLowerCase();
      if (!TEACHER_GOOGLE.includes(email)) {
        await A.signOut(auth);
        throw new Error(`${email} 은(는) 선생님으로 등록된 구글 계정이 아니에요. 원장님께 등록을 요청해 주세요.`);
      }
    },
    async setTeacherName(n) {
      await F.setDoc(F.doc(fs, 'teachers', user.uid), { name: n, email: user.email || '', updatedAt: Date.now() });
      user.name = n;
      try { localStorage.setItem(PROFILE + user.uid, JSON.stringify(user)); } catch {}
    },
    async loginStudent(name, pin) {
      let err = null;
      for (let n = 1; n <= LOGINS; n++) { // 새 PIN을 받은 학생은 .2 .3 계정에 있어요
        try {
          const cred = await A.signInWithEmailAndPassword(auth, studentEmail(name, n), studentPassword(pin));
          if ((await F.getDoc(F.doc(fs, 'students', cred.user.uid))).exists()) return;
          if (auth.currentUser && auth.currentUser.uid === cred.user.uid) await A.signOut(auth); // 예전 PIN으로 만든 계정
          err = err || { code: 'auth/invalid-credential' };
        } catch (e) { const c = e.code || ''; if (!err || c.includes('too-many')) err = e; if (!/credential|wrong-password|user-not-found|too-many/.test(c)) break; }
      }
      throw new Error(friendlyError(err));
    },
    async logout() { dropDevice(); await A.signOut(auth); },
    async list(c, where) {
      let q = F.collection(fs, c);
      if (where && where.length) q = F.query(q, ...where.map(([f, op, v]) => F.where(f, op, v)));
      const snap = await F.getDocs(q);
      return snap.docs.map(d => ({ id: d.id, ...d.data() }));
    },
    async get(c, id) {
      try { const s = await F.getDoc(F.doc(fs, c, id)); return s.exists() ? { id: s.id, ...s.data() } : null; }
      catch { return null; }
    },
    async set(c, id, data) { await F.setDoc(F.doc(fs, c, id), clean(data)); },
    async update(c, id, data) { await F.setDoc(F.doc(fs, c, id), clean(data), { merge: true }); },
    async add(c, data) { const r = await F.addDoc(F.collection(fs, c), clean(data)); return r.id; },
    async remove(c, id) { await F.deleteDoc(F.doc(fs, c, id)); },
    // 선생님 로그인이 풀리지 않도록 보조 앱 인스턴스로 학생 계정을 만듭니다.
    async createStudent({ name, pin, classId, grade = '', gradeYear = null }) {
      return this.makeAccount(name, pin, { name: name.trim(), classId, grade, gradeYear, createdAt: Date.now() });
    },
    // 로그인 없이 넣어 둔 학생에게 계정을 만들어 줘요. 학생 id가 계정 번호로 바뀌어요 (예전 문서는 app.js가 마지막에 지워요)
    async giveLogin(id, data, pin) { return this.makeAccount(data.name, pin, clean({ ...data, was: id }), id); }, // was: 중간에 끊겼을 때 같은 학생인지 알아보는 예전 번호
    async makeAccount(name, pin, doc, was) {
      const helper = initializeApp(firebaseConfig, 'student-maker-' + Date.now());
      const hAuth = A.getAuth(helper);
      try {
        let cred;
        try { cred = await A.createUserWithEmailAndPassword(hAuth, studentEmail(name), studentPassword(pin)); }
        catch (e) { // PIN 없는 학생의 계정만 만들어지고 저장이 끊겼던 경우에는 그 계정을 이어서 써요. 다른 학생이 쓰는 계정은 건드리지 않아요
          if (!was || !(e.code || '').includes('email-already-in-use')) throw e;
          const old = await A.signInWithEmailAndPassword(hAuth, studentEmail(name), studentPassword(pin)).catch(() => null); if (!old) throw e;
          const at = await F.getDoc(F.doc(fs, 'students', old.user.uid)); if (at.exists() && at.data().was !== was) throw e;
          if (at.exists()) return old.user.uid;
          cred = old;
        }
        await F.setDoc(F.doc(fs, 'students', cred.user.uid), doc);
        await A.signOut(hAuth);
        return cred.user.uid;
      } catch (e) {
        if ((e.code || '').includes('email-already-in-use'))
          throw Object.assign(new Error('같은 이름의 학생 계정이 이미 있어요. 이름 뒤에 숫자를 붙이거나, Firebase 콘솔 Authentication에서 예전 계정을 지워 주세요.'), { same: true });
        throw Object.assign(new Error(friendlyError(e)), { code: e.code });
      } finally { await deleteApp(helper).catch(() => {}); }
    },
    // 새 PIN: 새 계정을 만들고, 그 계정으로 진도·시험·연습 기록을 옮겨 적은 뒤 학생 문서를 만들어요. 새 학생 id를 돌려줘요
    // (기록은 본인만 쓸 수 있는 규칙이라 보조 앱이 새 학생으로 로그인해서 써요. 예전 것은 dropOld가 마지막에 지워요)
    async renewPin(id, data, pin, tests = []) {
      const helper = initializeApp(firebaseConfig, 'pin-maker-' + Date.now()), hAuth = A.getAuth(helper), hFs = F.getFirestore(helper), wrote = [];
      let cred = null, made = false;
      try {
        for (let n = 1; n <= LOGINS && !cred; n++) {
          const mail = studentEmail(data.name, n);
          try { cred = await A.createUserWithEmailAndPassword(hAuth, mail, studentPassword(pin)); made = true; }
          catch (e) {
            if (!(e.code || '').includes('email-already-in-use')) throw e;
            const old = await A.signInWithEmailAndPassword(hAuth, mail, studentPassword(pin)).catch(() => null); // 예전에 썼던 PIN이면 그 계정을 다시 써요
            if (!old) continue;
            if (old.user.uid === id) throw new Error(SAME_PIN);
            if ((await F.getDoc(F.doc(fs, 'students', old.user.uid))).exists()) throw new Error('같은 이름으로 이 PIN을 쓰는 학생이 있어요. 다른 번호를 적어 주세요.');
            cred = old;
          }
        }
        if (!cred) throw new Error('이 학생은 PIN을 너무 여러 번 바꿨어요. Firebase 콘솔 Authentication에서 예전 계정을 지워 주세요.');
        const uid = cred.user.uid, mine = [['uid', '==', id]];
        for (const c of ['progress', 'submissions', 'results']) for (const { id: k, ...d } of await this.list(c, mine)) {
          const to = k.includes(id) ? k.replace(id, uid) : uid + '_' + k;
          await F.setDoc(F.doc(hFs, c, to), clean({ ...d, uid })); wrote.push([c, to]);
        }
        for (const t of tests) await this.update('tests', t.id, { studentIds: [...t.studentIds, uid] }); // 이 학생에게만 낸 시험도 따라가게
        const { login, pin: _, ...doc } = data;
        await F.setDoc(F.doc(fs, 'students', uid), clean(doc));
        await A.signOut(hAuth).catch(() => {});
        return uid;
      } catch (e) {
        for (const [c, k] of wrote) await F.deleteDoc(F.doc(fs, c, k)).catch(() => {});
        if (made && cred) await cred.user.delete().catch(() => {});
        throw new Error(e.code ? friendlyError(e) : e.message);
      } finally { await deleteApp(helper).catch(() => {}); }
    },
    // 새 계정으로 옮긴 뒤 예전 학생 문서와 기록을 지워요
    async dropOld(id) {
      await F.deleteDoc(F.doc(fs, 'students', id));
      for (const c of ['progress', 'submissions', 'results']) for (const d of await this.list(c, [['uid', '==', id]])) await F.deleteDoc(F.doc(fs, c, d.id)).catch(() => {});
    },
    async deleteStudent(uid) { await F.deleteDoc(F.doc(fs, 'students', uid)); },
    // 선생님이 볼 PIN 모음 (mate/pins 문서 하나, 학생 번호 → PIN). /mate 규칙 덕분에 등록된 선생님 구글 계정만 읽고 써요
    async pins() { const s = await F.getDoc(F.doc(fs, 'mate', 'pins')); return s.exists() ? s.data() : {}; },
    async keepPin(id, pin, old) { const d = {}; if (old && old !== id) d[old] = F.deleteField(); d[id] = pin ? String(pin) : F.deleteField(); await F.setDoc(F.doc(fs, 'mate', 'pins'), d, { merge: true }); },
    // Test·Mbest 기록이 저장된 곳. 예전 Firebase(mate-test-records)에 있던 기록을 이 사이트의 mate/main 아래로 한 번 옮겨 와요(move).
    // 옮긴 뒤에는 이 사이트 로그인만으로 읽고 써요. 예전 기록은 지우지 않고 그대로 둬요
    old: (() => {
      let oApp, oAuth, oFs, moved = false;
      const PATHS = { students: 'students', records: 'records', dtests: 'dtests', classes: 'classes', events: 'events', mStudents: 'embest/main/students', logs: 'embest/main/logs', breaks: 'embest/main/breaks' };
      const MAIN = ['mate', 'main'], inNew = (...q) => [fs, ...MAIN, ...q];
      const cut = path => { const i = path.lastIndexOf('/'); return [Object.keys(PATHS).find(k => PATHS[k] === path.slice(0, i)), path.slice(i + 1)]; };
      const want = new Map(); // 방금 저장한 문서의 마지막 내용
      const dayOf = new Map(), rows = q => q.docs.map(d => ({ ...d.data(), id: d.data().id || d.id })); // dayOf: 시험 기록 → 담긴 날. 옮긴 곳에서는 시험 기록을 하루에 문서 하나로 모아 둬요(읽는 횟수를 아끼려고)
      const flat = docs => docs.flatMap(d => Object.entries(d.data().e || {}).map(([id, r]) => { dayOf.set(id, d.id); return { ...r, id }; }));
      const same = (a, b) => { const o = v => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map(k => [k, o(v[k])])) : Array.isArray(v) ? v.map(o) : v); return JSON.stringify(o(a)) === JSON.stringify(o(b)); };
      const why = e => { const c = e.code || ''; return new Error(c.includes('permission-denied') ? '이 계정은 기록을 고칠 수 없어요' : c.includes('resource-exhausted') ? '오늘 저장할 수 있는 횟수를 다 썼어요' : c ? '인터넷 연결을 확인해 주세요' : e.message); };
      const open = () => { if (!oApp) { oApp = initializeApp(OLD_CONFIG, 'mate-old'); oAuth = A.getAuth(oApp); oFs = F.getFirestore(oApp); } };
      return {
        // 기록이 지금 어디 있는지: new 이 사이트, empty 아직 옮기지 않음, locked 보안 규칙이 아직 없거나 볼 수 없는 계정
        async home() {
          if (!moved && user && local.get(MOVED) === user.uid) moved = true; // 한 번 옮긴 기록은 되돌아가지 않아서 다시 묻지 않아요
          if (moved) return 'new';
          try { const s = await F.getDocFromServer(F.doc(fs, ...MAIN)); moved = !!(s.exists() && s.data().at); if (moved) local.set(MOVED, user.uid); return moved ? 'new' : 'empty'; }
          catch (e) { if ((e.code || '').includes('permission-denied')) return 'locked'; throw why(e); }
        },
        // 예전 기록을 이 사이트로 옮겨 와요. 다시 읽어서 하나도 빠지지 않았을 때만 "옮김" 표시를 해요. 중간에 멈춰도 다시 하면 이어져요
        async move() {
          const me = String(Math.random()), mark = F.doc(fs, ...MAIN);
          try {
            await F.runTransaction(fs, async t => { const s = await t.get(mark), d = s.exists() ? s.data() : {};
              if (d.at) { moved = true; return; }
              if (d.moving && Date.now() - d.moving < 18e4) throw new Error('다른 화면에서 기록을 가져오는 중이에요. 3분 뒤에 새로고침해 주세요');
              t.set(mark, { moving: Date.now(), by: me }); });
            if (moved) return;
            const want = {}, names = Object.keys(PATHS);
            const src = await Promise.all(names.map(k => F.getDocsFromServer(F.collection(oFs, PATHS[k]))));
            names.forEach((k, i) => { if (k !== 'records') { want[k] = new Map(src[i].docs.map(d => [d.data().id || d.id, d.data()])); return; }
              want.days = new Map(); for (const d of src[i].docs) { const r = d.data(), id = r.id || d.id, day = String(r.date || 'x').replace(/\//g, '-'); if (!want.days.has(day)) want.days.set(day, { e: {} }); want.days.get(day).e[id] = r; } });
            const have = async k => new Map((await F.getDocsFromServer(F.collection(...inNew(k)))).docs.map(d => [d.id, d.data()])), cols = Object.keys(want);
            const todo = []; // 이미 옮긴 것은 건너뛰어요
            for (const [k, old] of await Promise.all(cols.map(async k => [k, await have(k)]))) {
              for (const [id, v] of want[k]) if (!old.has(id) || !same(old.get(id), v)) todo.push([k, id, v]);
              for (const id of old.keys()) if (!want[k].has(id)) todo.push([k, id, null]);
            }
            for (let i = 0; i < todo.length; i += 200) { const b = F.writeBatch(fs); for (const [k, id, v] of todo.slice(i, i + 200)) { const ref = F.doc(...inNew(k, id)); if (v) b.set(ref, v); else b.delete(ref); } await b.commit(); }
            for (const [k, got] of await Promise.all(cols.map(async k => [k, await have(k)]))) if (got.size !== want[k].size || [...want[k]].some(([id, v]) => !same(got.get(id), v))) throw new Error('가져온 기록이 예전 기록과 달라서 멈췄어요');
            await F.runTransaction(fs, async t => { const s = await t.get(mark); if (!s.exists() || s.data().by !== me) throw new Error('다른 화면에서 기록을 가져오는 중이에요. 3분 뒤에 새로고침해 주세요');
              t.set(mark, { at: Date.now(), n: Object.fromEntries(cols.map(k => [k, want[k].size])) }); });
            moved = true;
          } catch (e) {
            if (!moved) await F.runTransaction(fs, async t => { const s = await t.get(mark); if (s.exists() && s.data().by === me) t.delete(mark); }).catch(() => {});
            throw why(e);
          }
        },
        async ready() { if (moved || (await this.home().catch(() => '')) === 'new') return user ? user.email : ''; open(); await oAuth.authStateReady(); return oAuth.currentUser ? oAuth.currentUser.email : ''; },
        async login() {
          open();
          const p = new A.GoogleAuthProvider();
          p.setCustomParameters(user && user.email && !user.email.endsWith(TEACHER_DOMAIN) ? { login_hint: user.email } : { prompt: 'select_account' });
          try { return (await A.signInWithPopup(oAuth, p)).user.email; }
          catch (e) {
            const c = e.code || '';
            if (c.includes('popup-closed') || c.includes('cancelled-popup')) throw new Error('구글 로그인 창이 닫혔어요. 다시 눌러 주세요.');
            if (c.includes('popup-blocked')) throw new Error('브라우저가 팝업을 막았어요. 주소창 옆의 팝업 차단을 풀고 다시 눌러 주세요.');
            if (c.includes('unauthorized-domain')) throw new Error('이 사이트 주소가 예전 진도표 Firebase(mate-test-records)의 승인된 도메인에 없어요.');
            throw new Error(friendlyError(e));
          }
        },
        // 문서를 최신 내용으로 읽어서 고쳐요. fn이 null을 돌려주면 지워요. 같은 때 다른 사람이 적으면 다시 읽고 고쳐요
        async write(path, fn) { return this.writeAll([[path, fn]]); },
        async writeAll(ops) {
          if (typeof navigator !== 'undefined' && navigator.onLine === false) throw new Error('인터넷이 끊겼어요');
          if (!moved && (await this.home()) === 'new') { moved = false; throw new Error('기록이 새 자리로 옮겨졌어요. 새로고침해 주세요'); }
          const jobs = [], days = new Map();
          for (const [path, fn] of ops) {
            const [k, id] = cut(path);
            if (moved && k === 'records') { const n = dayOf.get(id) || (fn(null) || {}).date; if (!n) continue; if (!days.has(n)) days.set(n, []); days.get(n).push([id, fn]); continue; }
            const db = moved ? fs : oFs, ref = moved ? F.doc(...inNew(k, id)) : F.doc(oFs, ...path.split('/'));
            jobs.push(() => F.runTransaction(db, async t => { const s = await t.get(ref), was = s.exists() ? s.data() : null, v = fn(was); if (v) t.set(ref, v); else if (was) t.delete(ref); return v; }).then(v => want.set(k + '/' + id, [k, id, v])));
          }
          for (const [n, L] of days) jobs.push(async () => { const ref = F.doc(...inNew('days', n));
            const put = await F.runTransaction(fs, async t => { const s = await t.get(ref), out = [], e = { ...(s.exists() ? s.data().e : {}) };
              for (const [id, fn] of L) { const v = fn(e[id] || null); if (v) e[id] = v; else delete e[id]; out.push(['records', id, v]); }
              if (Object.keys(e).length) t.set(ref, { e }); else if (s.exists()) t.delete(ref); return out; });
            for (const [k, id, v] of put) want.set(k + '/' + id, [k, id, v]);
            L.forEach(([id]) => dayOf.set(id, n)); });
          let bad = null;
          for (let i = 0; i < jobs.length; i += 8) await Promise.all(jobs.slice(i, i + 8).map(f => f().catch(e => { console.error(e); bad = e; })));
          if (bad) throw why(bad);
        },
        // 저장한 것이 받아 온 기록에 다 들어왔는지. 들어온 것은 목록에서 빼요
        landed(raw) {
          const at = { students: raw.test.students, records: raw.test.records, dtests: raw.test.dtests, classes: raw.test.classes, events: raw.test.events, mStudents: raw.mbest.students, logs: raw.mbest.logs, breaks: raw.mbest.breaks };
          for (const [key, [k, id, v]] of want) { const x = (at[k] || []).find(x => x.id === (v && v.id && k !== 'records' ? v.id : id)); if (v ? x && same(x, { ...v, id: x.id }) : !x) want.delete(key); }
          return !want.size;
        },
        forget() { want.clear(); },
        async logout() { want.clear(); if (oApp) await A.signOut(oAuth).catch(() => {}); },
        // 기록까지 이어서 지켜봐요. 모두 한 번씩 서버에서 받은 뒤부터 next를 불러요. 돌려주는 함수를 부르면 멈춰요
        watch(next, bad) {
          const got = {}, names = Object.keys(PATHS); let t = 0, dead = false; const offs = [];
          const stop = () => { dead = true; clearTimeout(t); clearTimeout(slow); offs.forEach(f => { try { f(); } catch {} }); };
          const fail = m => { if (dead) return; stop(); bad(m); };
          const slow = setTimeout(() => fail('기록을 불러오지 못했어요. 인터넷을 확인하고 새로고침해 주세요.'), 25000);
          for (const k of names) offs.push(F.onSnapshot(moved ? F.collection(...inNew(k === 'records' ? 'days' : k)) : F.collection(oFs, PATHS[k]), { includeMetadataChanges: true }, s => {
            if (dead || (s.metadata.fromCache && !got[k])) return;
            if (got[k] && !s.docChanges().length) return;
            got[k] = moved && k === 'records' ? flat(s.docs) : rows(s);
            if (names.some(n => !got[n])) return;
            clearTimeout(slow); clearTimeout(t);
            t = setTimeout(() => { if (!dead) next({ test: { students: got.students, records: got.records, dtests: got.dtests, classes: got.classes, events: got.events }, mbest: { students: got.mStudents, logs: got.logs, breaks: got.breaks } }); }, 60);
          }, e => fail((e.code || '').includes('permission-denied') ? moved ? (local.del(MOVED), moved = false, 0) || '이 계정은 기록을 볼 수 없어요. 등록된 구글 계정으로 로그인해 주세요.' : `${oAuth.currentUser ? oAuth.currentUser.email : '이'} 계정은 기록을 볼 수 없어요. 진도표에 쓰는 구글 계정으로 다시 연결해 주세요.` : (e.code || '').includes('resource-exhausted') ? '오늘 기록을 읽을 수 있는 횟수를 다 썼어요. 내일 다시 볼 수 있어요.' : friendlyError(e))));
          return stop;
        },
        // 인터넷이 끊겼을 때 빈 명단으로 착각하지 않도록 꼭 서버에서 읽어요. 하나라도 못 읽으면 멈춰요
      };
    })(),
  };
}

/* Firebase 파일을 받고 로그인을 확인하는 동안(보통 1~2초) 지난번 화면이나 로그인 화면을 먼저 보여 줘요.
   그 사이에 부른 읽기·저장은 버리지 않고 기다렸다가, 서버가 같은 사람이라고 확인한 뒤에만 보내요. 다른 사람이거나 로그인이 풀렸으면 보내지 않아요 */
const CALLS = ['setTeacherName', 'list', 'get', 'set', 'update', 'add', 'remove', 'createStudent', 'giveLogin', 'renewPin', 'dropOld', 'deleteStudent', 'pins', 'keepPin'];
const LOGIN = ['loginTeacher', 'signupTeacher', 'loginTeacherGoogle', 'loginStudent'];
function quickBackend() {
  const first = lastUser(), quick = !!first || !local.keys(PROFILE).length, real = firebaseBackend(); let be = null, seen = false, sureOk, sureNo;
  const sure = new Promise((a, b) => { sureOk = a; sureNo = b; }); sure.catch(() => {});
  real.then(b => { be = b; if (!first) sureOk(); }, () => sureNo(new Error('인터넷 연결을 확인하고 새로고침해 주세요')));
  const q = {
    mode: 'firebase', sure,
    get user() { return be && be.user ? be.user : seen ? null : first; },
    get old() { return be ? be.old : null; },
    warm() { real.then(b => b.warm(), () => {}); },
    onAuth(cb) {
      if (quick) cb(first);
      real.then(b => b.onAuth(u => {
        if (u) local.keys(PROFILE).filter(k => k !== PROFILE + u.uid).forEach(local.del);
        if (seen) return cb(u);
        seen = true; const same = quick && (u && u.uid) === (first && first.uid);
        if (first && !same) sureNo(new Error('로그인이 풀렸어요. 다시 로그인해 주세요')); else sureOk();
        if (!same || (u && ['name', 'classId', 'role'].some(k => u[k] !== first[k]))) cb(u);
      }), e => { if (!quick) cb(null); console.error(e); });
    },
    async logout() { const b = await real; seen = true; await b.logout(); },
  };
  for (const m of CALLS) q[m] = (...a) => (be && seen ? be[m](...a) : sure.then(() => be[m](...a)));
  for (const m of LOGIN) q[m] = (...a) => (be ? be[m](...a) : real.then(b => b[m](...a), () => { throw new Error('인터넷 연결을 확인하고 새로고침해 주세요'); }));
  return q;
}

export async function createStore() {
  if (firebaseConfig && firebaseConfig.apiKey) return quickBackend();
  return demoBackend();
}
