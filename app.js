// MATE WORDS — 화면과 기능
import { createStore, teacherEmail, SAME_PIN } from './store.js?v=20261230133509';
import { groupsOf, readGroups, writeGroups } from './order.js?v=20261230133509';
import { toBoard, snap, changes } from './records.js?v=20261230133509';

let brd = null; // Today·Test·Mbest 새 화면 (demo.js의 board). 실제 사이트에서는 예전 진도표 기록을 채워서 봐요
let store, demo = null; // demo: 데모에서만 불러오는 예시 화면 (demo.js)
const D = { papers: [], cats: [], books: [], sets: [], classes: [], students: [], prog: {}, allProg: [], results: [], tests: [], subs: [], holidays: [] };
const S = {
  view: 'sets',            // sets | classes
  open: {},                // 펼친 분류
  bookId: null, setId: null,
  screen: 'list',          // list | detail | editor | study
  editorSetId: null, editorBookId: null,
  edit: false,             // 목록 편집
  classId: null,
  opt: { range: -1, dir: 'en', scope: 'all', count: '50', qtype: 'sub', scount: '10', sshape: '1', shape: '2', pv: 2 },
  study: null,
  loginTab: 'student', loginErr: '', formErr: '',
};

/* ───────── 도우미 ───────── */
const $app = () => document.getElementById('app');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = () => ymd(new Date());
const plusDays = n => { const d = new Date(); d.setDate(d.getDate() + n); return ymd(d); };
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const byOrder = (a, b) => (a.order ?? 0) - (b.order ?? 0) ||
  String(a.name ?? a.title ?? '').localeCompare(String(b.name ?? b.title ?? ''), 'ko', { numeric: true });
const wkey = w => String(w.en).trim().toLowerCase();
const isTeacher = () => store.user && store.user.role === 'teacher';
const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
const fmtDate = ts => { if (!ts) return '—'; const d = new Date(ts); return `${d.getMonth() + 1}/${d.getDate()} ${pad(d.getHours())}:${pad(d.getMinutes())}`; };

function toast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), msg.length > 45 ? 6500 : 2400);
}
/* ───────── 발음 ─────────
   1) 한 단어면 사전의 실제 원어민 녹음(미국식)을 먼저 틀어요.
   2) 녹음이 없거나(구·문장 포함) 못 불러오면 기기의 가장 좋은 영어 음성으로 또박또박 읽어요. */
const audioCache = {};
let curAudio = null;
const VOICE_PREF = ['Samantha', 'Google US English', 'Microsoft Aria Online', 'Microsoft Jenny Online', 'Microsoft Guy Online', 'Microsoft Zira', 'Alex', 'Ava', 'Allison', 'Karen', 'Daniel'];
function bestVoice() {
  const vs = (window.speechSynthesis && speechSynthesis.getVoices()) || [];
  const en = vs.filter(v => /^en[-_]/i.test(v.lang));
  for (const name of VOICE_PREF) { const v = en.find(x => x.name.includes(name)); if (v) return v; }
  return en.find(v => /en[-_]US/i.test(v.lang) && /natural|premium|enhanced|neural/i.test(v.name))
    || en.find(v => /en[-_]US/i.test(v.lang)) || en[0] || null;
}
if (window.speechSynthesis) { speechSynthesis.getVoices(); speechSynthesis.addEventListener && speechSynthesis.addEventListener('voiceschanged', () => speechSynthesis.getVoices()); }
function ttsSpeak(text) {
  if (!('speechSynthesis' in window)) { toast('이 브라우저는 발음 듣기를 지원하지 않아요'); return; }
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  const v = bestVoice(); if (v) u.voice = v;
  u.lang = v ? v.lang : 'en-US';
  u.rate = /\s/.test(text.trim()) ? 0.85 : 0.75; // 단어는 더 천천히, 또박또박
  u.pitch = 1; u.volume = 1;
  setTimeout(() => speechSynthesis.speak(u), 60); // 크롬에서 cancel 직후 바로 말하면 씹히는 문제 방지
}
async function dictAudio(word) {
  const key = word.toLowerCase();
  if (key in audioCache) return audioCache[key];
  audioCache[key] = null;
  try {
    const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), 2500);
    const r = await fetch('https://api.dictionaryapi.dev/api/v2/entries/en/' + encodeURIComponent(key), { signal: ctl.signal });
    clearTimeout(tm);
    if (!r.ok) return null;
    const data = await r.json();
    const urls = data.flatMap(e => (e.phonetics || []).map(p => p.audio)).filter(Boolean);
    audioCache[key] = urls.find(u => /-us\.mp3$/i.test(u)) || urls.find(u => /-uk\.mp3$/i.test(u)) || urls[0] || null;
  } catch { audioCache[key] = null; }
  return audioCache[key];
}
async function speak(text) {
  const t = String(text || '').trim(); if (!t) return;
  try {
    if (curAudio) { curAudio.pause(); curAudio = null; }
    if (window.speechSynthesis) speechSynthesis.cancel();
    if (/^[a-z][a-z'-]*$/i.test(t)) {
      const url = await dictAudio(t);
      if (url) {
        const au = new Audio(url); curAudio = au;
        try { await au.play(); return; } catch { curAudio = null; }
      }
    }
    ttsSpeak(t);
  } catch { try { ttsSpeak(t); } catch {} }
}
const ICON = {
  chev: '<svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>',
  speaker: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#222" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/></svg>',
  star: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#222" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z"/></svg>',
};

/* ───────── 데이터 ───────── */
async function loadAll() {
  const u = store.user, T = u.role === 'teacher';
  // 모든 목록을 한 번에 같이 불러와요 (차례로 기다리지 않게)
  const [cats, books, sets, classes, students, prog, results, tests, subs, holidays] = await Promise.all(T ? [
    store.list('categories'), store.list('books'),
    store.list('sets'), store.list('classes'), store.list('students'), store.list('progress'), store.list('results'),
    store.list('tests'), store.list('submissions'), store.list('holidays').catch(() => []),
  ] : [
    store.list('categories'), store.list('books'),
    store.list('sets', [['classIds', 'array-contains', u.classId]]),
    store.get('classes', u.classId), Promise.resolve([]), store.list('progress', [['uid', '==', u.uid]]), Promise.resolve([]),
    store.list('tests', [['classIds', 'array-contains', u.classId]]), store.list('submissions', [['uid', '==', u.uid]]), store.list('holidays').catch(() => []),
  ]);
  const N = { cats: cats.sort(byOrder), books: books.sort(byOrder) };
  // 데모: 비어 있는 모의고사 목록에 고1~고3 예시 책을 한 번 채워 줘요
  if (store.mode === 'demo' && T) {
    const mock = N.cats.find(c => /^(20)?24년 모의고사$/.test(c.name) && !N.books.some(b => b.categoryId === c.id));
    if (mock) for (let i = 0; i < MOCK_BOOKS.length; i++) { const doc = { categoryId: mock.id, ...MOCK_BOOKS[i], order: i }; N.books.push({ id: await store.add('books', doc), ...doc }); }
  }
  N.papers = T ? tests.filter(t => t.paper) : []; // 만든 종이 시험지: tests에 반 없이(classIds: []) 넣어서 학생에게는 안 보여요
  N.tests = (T ? tests.filter(t => !t.paper) : tests.filter(t => !(t.studentIds || []).length || t.studentIds.includes(u.uid))).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)); // 지정된 학생에게만 보여요
  N.subs = subs; N.sets = sets; N.holidays = holidays || [];
  N.classes = T ? classes.sort(byOrder) : (classes ? [classes] : []);
  N.students = T ? students.sort(byOrder) : [];
  N.allProg = T ? prog : []; N.results = T ? results.sort((a, b) => (b.at || 0) - (a.at || 0)) : [];
  N.prog = {}; (T ? prog.filter(p => p.uid === u.uid) : prog).forEach(p => (N.prog[p.setId] = p));
  N.sets.forEach(s => { s.words = s.words || []; s.stu = s.stu || []; s.off = s.off || []; s.part = s.part || []; s.classIds = (s.classIds || []).filter(c => !s.part.includes(c)); });
  if (!T) N.sets = N.sets.filter(s => sees(s, { id: u.uid, classId: u.classId })); // 반에 배정됐거나 나에게 따로 배정된 세트만
  N.sets.sort(byOrder);
  return N;
}
/* 지난번에 불러온 자료를 기기에 저장해 두고, 새로고침하면 그걸로 먼저 화면을 보여줘요 */
const DATA_KEYS = ['cats', 'books', 'sets', 'classes', 'students', 'prog', 'allProg', 'results', 'tests', 'papers', 'subs', 'holidays'];
const dataKey = uid => 'mate-words-data-' + uid;
function readDataCache(uid) {
  if (store.mode !== 'firebase') return null;
  try { const o = JSON.parse(localStorage.getItem(dataKey(uid))); return o && o.v === 1 && DATA_KEYS.every(k => k in o.d) ? o.d : null; } catch { return null; }
}
function writeDataCache(uid, d) {
  if (store.mode !== 'firebase') return;
  try { const o = {}; DATA_KEYS.forEach(k => (o[k] = d[k])); localStorage.setItem(dataKey(uid), JSON.stringify({ v: 1, at: Date.now(), d: o })); }
  catch { try { localStorage.removeItem(dataKey(uid)); } catch {} }
}
const catOf = id => D.cats.find(c => c.id === id);
const bookOf = id => D.books.find(b => b.id === id);
const setOf = id => D.sets.find(s => s.id === id);
const setsOfBook = bookId => D.sets.filter(s => s.bookId === bookId);
/* 세트 배정. classIds: 반 전체에 배정된 반, stu: 따로 배정한 학생, off: 반 세트지만 이 학생에게는 뺀 것('반/학생')
   학생은 자기 반이 classIds에 든 세트만 읽을 수 있어서(firestore.rules), 저장할 때는 따로 배정한 학생의 반(part)도 classIds에 넣고 불러오면 다시 빼요 */
const sees = (x, s) => (x.classIds.includes(s.classId) && !(x.off || []).includes(`${s.classId}/${s.id}`)) || (!!s.classId && (x.stu || []).includes(s.id));
const partOf = (x, students = D.students) => [...new Set(students.filter(s => s.classId && (x.stu || []).includes(s.id)).map(s => s.classId))].filter(c => !x.classIds.includes(c)).sort();
async function saveSet(x, up = {}) {
  const n = { classIds: x.classIds, stu: x.stu || [], off: x.off || [], ...up }; n.part = partOf(n);
  await store.update('sets', x.id, { ...n, classIds: [...n.classIds, ...n.part] }); Object.assign(x, n);
}
const setCls = (x, cid, on) => ({ classIds: on ? [...new Set([...x.classIds, cid])] : x.classIds.filter(c => c !== cid), off: (x.off || []).filter(k => !k.startsWith(cid + '/')) });
const setStu = (x, s, on) => { const k = `${s.classId}/${s.id}`, whole = x.classIds.includes(s.classId), off = (x.off || []).filter(y => y !== k), stu = (x.stu || []).filter(y => y !== s.id);
  return on ? { off, stu: whole && !(x.stu || []).includes(s.id) ? stu : [...stu, s.id] } : { off: whole ? [...off, k] : off, stu }; };
// 학생이 반을 옮기면 따로 배정한 세트가 따라가게 고쳐요. 중간에 끊겨도 다음에 열 때 다시 맞춰요
async function fixParts() {
  const L = D.sets.filter(x => (x.stu || []).length || (x.part || []).length).filter(x => partOf(x).join() !== [...(x.part || [])].sort().join());
  await Promise.all(L.map(x => saveSet(x).catch(e => console.error(e))));
}
// 학생 번호가 바뀌거나(PIN) 학생을 지울 때
async function swapStu(id, nid) {
  const hit = x => (x.stu || []).includes(id) || (x.off || []).some(k => k.endsWith('/' + id));
  for (const x of D.sets.filter(hit)) await saveSet(x, { stu: (x.stu || []).map(i => (i === id ? nid : i)).filter(Boolean), off: (x.off || []).map(k => (k.endsWith('/' + id) ? (nid ? k.slice(0, -id.length) + nid : '') : k)).filter(Boolean) });
}
const booksOfCat = catId => D.books.filter(b => b.categoryId === catId);
const visibleBooks = catId => booksOfCat(catId).filter(b => isTeacher() || setsOfBook(b.id).length);

function prog(setId) {
  if (!D.prog[setId]) D.prog[setId] = { uid: store.user.uid, setId, known: {}, star: {}, review: {} };
  const p = D.prog[setId]; p.known = p.known || {}; p.star = p.star || {}; p.review = p.review || {};
  return p;
}
const saveTimers = {};
async function writeProg(setId) {
  delete saveTimers[setId];
  if (!store.user) return;
  const p = prog(setId);
  p.name = store.user.name; p.classId = store.user.classId || null; p.updatedAt = Date.now();
  try { await store.set('progress', `${store.user.uid}_${setId}`, p); }
  catch (e) { toast('진도를 저장하지 못했어요: ' + e.message); }
}
function saveProg(setId) {
  clearTimeout(saveTimers[setId]);
  saveTimers[setId] = setTimeout(() => writeProg(setId), 250);
}
// 새로고침·창 닫기 직전에 남은 진도를 바로 저장
function flushProg() { Object.keys(saveTimers).forEach(id => { clearTimeout(saveTimers[id]); writeProg(id); }); }
window.addEventListener('pagehide', flushProg);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushProg(); });

/* ───────── 화면 상태 기억 (새로고침해도 이어서) ───────── */
const SNAP_FIELDS = ['tab', 'psub', 'view', 'open', 'bookId', 'setId', 'screen', 'opt', 'study', 'quiz', 'paper', 'classId', 'unitKind', 'stuFilter', 'editorSetId', 'editorBookId', 'editorType', 'draft', 'assign', 'reportTestId', 'testFilter', 'progKind', 'ct', 'wr', 'resView', 'paperPart'];
const snapKey = () => 'mate-words-ui-' + (store.user ? store.user.uid : '');
function saveSnap() {
  if (!store || !store.user) return;
  if (S.screen === 'study') keepStudy();
  try { const o = { at: Date.now() }; SNAP_FIELDS.forEach(k => (o[k] = S[k])); localStorage.setItem(snapKey(), JSON.stringify(o)); } catch {}
}
function restoreSnap() {
  let o; try { o = JSON.parse(localStorage.getItem(snapKey())); } catch { return false; }
  if (!o || Date.now() - (o.at || 0) > 12 * 3600 * 1000) return false;
  SNAP_FIELDS.forEach(k => { if (o[k] !== undefined) S[k] = o[k]; });
  S.opt = Object.assign({ range: -1, dir: 'en', scope: 'all', count: '50', qtype: 'sub', scount: '10', sshape: '1', shape: '2' }, o.opt || {});
  if (!PARTS.includes(S.opt.parts)) S.opt.range = -1; // 예전 10개씩 구간은 전체로
  if (S.opt.pv !== 2) Object.assign(S.opt, { pv: 2, sshape: '1', shape: '2' }); // 시험지 모양이 바뀌어서 단 나누기를 한 번만 새 기본값으로
  if (!isTeacher() && S.view !== 'sets' && S.view !== 'tests') S.view = 'sets';
  if (S.bookId && !bookOf(S.bookId)) S.bookId = null;
  if (S.setId && !setOf(S.setId)) { S.setId = null; if (S.screen === 'detail') S.screen = 'list'; }
  if (S.study && S.study.setId === '__test' && !D.tests.some(t => t.id === S.study.testId)) S.study = null;
  if (S.study && S.study.setId !== '__mix' && S.study.setId !== '__test' && S.study.setId !== '__review' && !setOf(S.study.setId)) S.study = null;
  if (S.study && !settle(S.study)) S.study = null;
  if (S.screen === 'study' && !S.study) S.screen = S.setId ? 'detail' : 'list';
  if (S.screen === 'quiz' && !(S.quiz && bookOf(S.quiz.bookId))) S.screen = 'list';
  if (S.screen === 'paper' && !S.paper) S.screen = S.setId ? 'detail' : 'list';
  if (S.screen === 'editor' && !isTeacher()) S.screen = 'list';
  if (S.classId && !D.classes.some(c => c.id === S.classId)) S.classId = D.classes[0] ? D.classes[0].id : null;
  return true;
}
const knownCount = (set, p = D.prog[set.id]) => (p ? set.words.filter(w => p.known && p.known[wkey(w)]).length : 0);
function dueWords(set, p = D.prog[set.id]) {
  if (!p || !p.review) return [];
  const t = today();
  return set.words.filter(w => { const r = p.review[wkey(w)]; return r && r.due <= t; });
}
const totalDue = () => D.sets.reduce((n, s) => n + dueWords(s).length, 0);

// 맞음/틀림을 진도에 반영 (틀리면 내일 복습, 복습에서 맞히면 1→3→7→14일 뒤)
function record(setId, w, ok, test) {
  const p = prog(setId), k = wkey(w), r = p.review[k];
  if (ok) {
    p.known[k] = true;
    if (r && r.due <= today()) {
      const st = (r.stage || 0) + 1;
      if (st >= 4) delete p.review[k]; else p.review[k] = { due: plusDays([1, 3, 7, 14][st]), stage: st };
    }
  } else {
    delete p.known[k];
    p.review[k] = { due: plusDays(1), stage: 0 };
    // 혼자 공부하다 모른 단어(암기 "몰라요", 연습에서 틀림)는 따로 세어 둬요. 선생님이 낸 시험은 답이 따로 남아요
    if (!test) { p.miss = p.miss || {}; p.miss[k] = { n: ((p.miss[k] || {}).n || 0) + 1, at: Date.now() }; }
  }
  saveProg(setId);
}

/* ───────── 단어 범위 ───────── */
// 구간: 전체, 3구간, 5구간 중에서 골라요(Haley). S.opt.parts = 몇 구간으로 나눌지(0이면 전체), S.opt.range = 그중 몇 번째. 단어 수는 구간마다 거의 같게
const PARTS = [3, 5], partsOf = set => (S.opt.range >= 0 && PARTS.includes(S.opt.parts) && set.words.length >= S.opt.parts ? S.opt.parts : 0);
const segments = (set, k) => { const n = set.words.length, at = i => Math.ceil(n * i / k); return Array.from({ length: k }, (_, i) => set.words.slice(at(i), at(i + 1))); };
function rangeWords(set) { const k = partsOf(set); return k ? segments(set, k)[S.opt.range] || set.words : set.words; }
function scopeFilter(set, ws, scope) {
  const p = D.prog[set.id], t = today();
  if (scope === 'unknown') return ws.filter(w => !(p && p.known && p.known[wkey(w)]));
  if (scope === 'star') return ws.filter(w => p && p.star && p.star[wkey(w)]);
  if (scope === 'review') return ws.filter(w => { const r = p && p.review && p.review[wkey(w)]; return r && r.due <= t; });
  return ws;
}
const pool = set => scopeFilter(set, rangeWords(set), S.opt.scope);

function normKo(s) { return String(s).replace(/\(.*?\)|\[.*?\]/g, '').replace(/[\s~.·…]/g, '').toLowerCase(); }
function normEn(s) { return String(s).toLowerCase().replace(/[’‘]/g, "'").replace(/[“”"]/g, '').replace(/[.,!?;:]/g, '').replace(/\s+/g, ' ').trim(); }
// 묶음은 순서대로 두고, 묶음 안에서만 섞어요 (나누는 방법은 order.js)
function scrambleGroups(w) {
  const mix = g => { if (g.length < 2) return [...g]; for (let k = 0; k < 12; k++) { const r = shuffle(g); if (r.join('\u0001') !== g.join('\u0001')) return r; } return [...g].reverse(); };
  return groupsOf(w).map(g => mix(g.t));
}
const scrambleItem = w => { const gs = groupsOf(w), g = scrambleGroups(w); return { tokens: g.flat(), groups: g.map(x => x.length), puncts: gs.map(x => x.p) }; };
const orderPart = w => ({ ...(w.chunks ? { chunks: w.chunks } : {}), ...(w.gs ? { gs: w.gs } : {}) }); // 시험에 같이 넣는 묶음 정보
// 문장 세트에 적은 한 줄: 괄호(묶음)나 /(덩어리)를 읽어요
function sentenceOf(w) {
  const g = readGroups(w.en); if (g) return { ...g, ko: w.ko };
  if (!w.en.includes('/')) return w;
  const chunks = w.en.split('/').map(x => x.trim()).filter(Boolean); return { en: chunks.join(' '), ko: w.ko, chunks };
}
function meaningOk(input, ko) {
  const a = normKo(input); if (!a) return false;
  return normKo(ko) === a || String(ko).split(/[,;/]/).some(p => normKo(p) === a);
}
// 뜻 쓰기: 조사 앞 물결(~)은 써도 안 써도 정답이에요 (~에게 ~을 주다 = 에게 을 주다). 조사를 빼고 쓰면(주다) 틀려요.
// 답지에 '에 관심이 있다'처럼 물결 없이 조사로 시작해도 '~에 관심이 있다'와 똑같이 봐요.
const PARTICLE_START = /(^|[,;/]\s*)(으로|에게서|에게|한테|에서|부터|까지|보다|처럼|만큼|을\/를|이\/가|은\/는|와\/과|로|을|를|에|와|과)\s/g;
const addTilde = ko => String(ko).replace(PARTICLE_START, (m, pre, pt) => `${pre}~${pt} `);
const gradeMeaning = (input, ko) => meaningOk(input, ko) || meaningOk(input, addTilde(ko));
function makeOptions(w, set, dir) {
  const ans = dir === 'en' ? w.ko : w.en;
  const textOf = x => (dir === 'en' ? x.ko : x.en);
  let cands = set.words.filter(x => wkey(x) !== wkey(w)).map(textOf);
  if (cands.length < 3) cands = cands.concat(D.sets.flatMap(s => s.words).filter(x => wkey(x) !== wkey(w)).map(textOf));
  const uniq = [...new Set(cands.filter(c => c && c !== ans))];
  return shuffle([ans, ...shuffle(uniq).slice(0, 3)]);
}

/* ───────── 화면 ───────── */
// 시험지 글꼴(Pretendard)이 늦게 오면 배치를 다시 계산해요.
let nsrLoading = null;
// 글꼴은 글자 묶음으로 나뉘어 있어서(tools/split-fonts.py), 인쇄·PDF처럼 폭을 미리 재는 곳에서는 쓰는 굵기의 묶음을 모두 받아 둬요
const allFonts = (fam, weights) => Promise.all([...document.fonts].filter(f => f.family.replace(/["']/g, '') === fam && weights.includes(+f.weight)).map(f => f.load()));
function loadPaperFonts() {
  if (!nsrLoading) nsrLoading = (async () => { try { await Promise.all([allFonts('Pretendard', [400, 500, 600]), document.fonts.load('800 12px MateLogo', 'Mate')]);
    window.__nsrReady = true; if (S.paper) { papersOf(S.paper).forEach(p => { p._layouts = {}; }); if (S.screen === 'paper') render(); } } catch {} })();
  return nsrLoading;
}
/* ───────── 뒤로 가기 ─────────
   화면을 옮길 때마다 브라우저 기록에 남겨서, 뒤로 가기를 누르면 앞 화면으로 가요.
   창·공부·세트 수정처럼 다시 열 수 없는 화면(temp)은 기록에 남기지 않고 지나가요. */
const NAV = ['tab', 'psub', 'view', 'screen', 'bookId', 'setId', 'unitKind', 'classId', 'reportTestId', 'testFilter', 'resView'];
let navCur = null, navWait = 0, navY = 0;
function navNow() {
  const uid = store.user.uid, t = isTeacher(), w = !t || S.tab === 'words', deep = w && S.screen !== 'list';
  const base = [uid, t ? S.tab : '', t && S.tab === 'people' ? S.psub : '', brd && t ? brd.subOf(S.tab) : '', w ? S.view : '', deep && !['study', 'editor', 'assign', 'paper'].includes(S.screen) ? S.screen + (S.screen === 'detail' ? S.setId : '') : '', w && S.reportTestId ? 'r' + S.reportTestId : ''].join('|');
  const temp = [deep && ['study', 'editor', 'assign', 'paper'].includes(S.screen) ? S.screen : '', w && S.ct ? 'ct' : '', $app().querySelector('.dlg') ? 'dlg' : ''].filter(Boolean).join('+');
  return { mw: 1, uid, base, temp, key: base + '#' + temp, sub: brd && t ? brd.subOf(S.tab) : 0, s: Object.fromEntries(NAV.map(k => [k, S[k] ?? null])) };
}
function navSync() {
  if (!store || !store.user || navWait) return;
  try {
    const n = navNow(), c = navCur;
    if (c && c.uid === n.uid && c.key !== n.key) {
      if (c.prev === n.key) { navWait = setTimeout(() => { navWait = 0; }, 800); navCur = n; history.back(); return; } // 앞 화면으로 돌아온 것이면 기록도 하나 되돌려요
      n.prev = c.temp ? c.prev : c.key;
      if (c.temp) { navCur = n; history.replaceState(n, ''); return; }
      history.replaceState({ ...c, y: navY }, ''); navCur = n; history.pushState(n, ''); return;
    }
    const h = history.state; n.prev = c && c.uid === n.uid ? c.prev : h && h.mw && h.key === n.key ? h.prev : null;
    navCur = n; history.replaceState(n, '');
  } catch {} // 기록을 못 쓰는 곳에서는 예전처럼 그냥 써요
}
document.addEventListener('click', () => { navY = window.scrollY; }, true);
const dlgClose = () => (brd && brd.isOpen() ? 'bd-close' : S.gv && S.gv.ed ? 'gv-close' : S.sa ? 'sa-close' : S.resStu ? 'res-close' : S.pStu ? 'p-close' : 'h-close');
addEventListener('popstate', e => {
  const st = e.state, c = navCur;
  if (navWait) { clearTimeout(navWait); navWait = 0; if (st && st.mw) navCur = { ...navCur, prev: st.prev }; navSync(); return; }
  if (!st || !st.mw || !store || !store.user || !c) return;
  const box = document.querySelector('.modal-back');
  if (box) { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); history.pushState(c, ''); return; } // 확인 창만 닫아요
  if (st.uid !== store.user.uid) { navCur = null; navSync(); return; }
  if (st.temp) { history.back(); return; }
  navCur = st;
  if (c.temp && c.base === st.base && c.temp === 'dlg') { act(dlgClose(), {}); return; }
  if (pauseTest() && S.study && S.study.testId && !S.study.done) toast('나중에 이어서 볼 수 있어요');
  if (brd && isTeacher()) { if (S.tab !== st.s.tab) brd.reset(); brd.setSub(st.s.tab, st.sub); }
  Object.assign(S, st.s, { study: null, ct: null, assign: null, edit: false, formErr: '', pStu: null, pCls: null, sa: null, resStu: null });
  if (S.gv) S.gv.ed = null; if (S.hol) S.hol.open = false;
  if (S.bookId && !bookOf(S.bookId)) S.bookId = null;
  if (S.setId && !setOf(S.setId)) S.setId = null;
  if ((S.screen === 'detail' && !S.setId) || (S.screen === 'quiz' && !(S.quiz && bookOf(S.quiz.bookId)))) S.screen = 'list';
  if (S.classId && !clsOf(S.classId)) S.classId = D.classes[0] ? D.classes[0].id : null;
  render(); window.scrollTo(0, st.y || 0); requestAnimationFrame(() => window.scrollTo(0, st.y || 0));
});
function render() {
  if (S.paper && S.screen === 'paper') loadPaperFonts();
  // 다시 그려도 스크롤 위치와 누르던 버튼의 포커스가 유지되도록
  const sy = window.scrollY, sx = window.scrollX;
  const act = document.activeElement && document.activeElement.closest && document.activeElement.closest('[data-a]');
  const focusKey = act ? `[data-a="${act.dataset.a}"]${act.dataset.i != null ? `[data-i="${act.dataset.i}"]` : ''}${act.dataset.id ? `[data-id="${act.dataset.id}"]` : ''}${act.dataset.v ? `[data-v="${CSS.escape(act.dataset.v)}"]` : ''}` : null;
  const cb = document.activeElement && document.activeElement.matches && document.activeElement.matches('.dd.keep input') ? document.activeElement.dataset : null;
  const openDd = [...document.querySelectorAll('.dd.keep[open]')].map(d => d.id), ddTop = openDd.map(id => { const l = document.querySelector(`#${id} .ddl`); return l ? l.scrollTop : 0; });
  renderInner(); fillDraft(); nameNote(); if (S.sa) saSync();
  saveSnap(); navSync();
  openDd.forEach((id, i) => { const d = document.getElementById(id); if (!d) return; d.open = true; const l = d.querySelector('.ddl'); if (l) l.scrollTop = ddTop[i]; });
  $app().querySelectorAll('input[data-some]').forEach(x => { x.indeterminate = true; });
  if (cb) { const el = $app().querySelector(`.dd.keep [data-ch="${cb.ch}"][data-id="${cb.id}"]`); if (el) el.focus({ preventScroll: true }); }
  if (!$app().querySelector('[data-autofocus]')) {
    window.scrollTo(sx, sy);
    if (focusKey) { const el = $app().querySelector(focusKey); if (el) el.focus({ preventScroll: true }); }
  }
}
function renderInner() {
  const app = $app();
  if (!store.user) { app.innerHTML = `<main class="lwrap"><div class="lhead"><h1>${LOGO}</h1><p>메이트 국영수 학원</p></div>${loginView()}</main>`; afterRender(); return; }
  if (isTeacher()) { app.innerHTML = teacherShell(); commaLines(app); afterRender(); return; }
  app.innerHTML = studentShell();
  afterRender();
}
// 표와 목록의 글이 두 줄이 되면 쉼표(,)나 빗금(/) 바로 뒤에서만 줄이 바뀌어요
// 28/30, Day 9/10, 12 / 30강처럼 숫자 사이의 빗금은 나누지 않아요. 한 토막이 칸보다 길 때만 그 안에서 띄어쓰기로 나눠요
const splitLines = t => t.split(/(?<=,)\s+|(?<=,)(?=[^\s\d])|(?<=\/)(?<!\d\s*\/)\s*(?=\S)|(?<=\/)\s*(?=[^\s\d])/).filter(Boolean);
function commaLines(root) {
  const L = [];
  for (const c of root.querySelectorAll('td,th,.bk1 .bkn,.tsw h2,.tsw b,.calrow span,.gvc li,.ddl label')) {
    const w = document.createTreeWalker(c, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) { const n = w.currentNode; if (/[,/]\s*\S/.test(n.data)) L.push(n); }
  }
  for (const n of new Set(L)) {
    const p = n.parentElement; if (!p || p.closest('x-l,option,textarea,.sr,.again') || getComputedStyle(p).whiteSpace === 'nowrap') continue;
    const box = document.createElement('x-l'), t = n.data;
    if (/^\s/.test(t)) box.append(' ');
    let rest = t.trim();
    for (const part of splitLines(rest)) { const x = document.createElement('x-s'); x.textContent = part.trim(); rest = rest.slice(rest.indexOf(part) + part.length); box.append(x); if (/^\s/.test(rest)) box.append(' '); }
    if (/\s$/.test(t)) box.append(' ');
    n.replaceWith(box);
  }
}
// 미리보기: A4 시험지 전체가 화면 폭 안에 들어오도록 축소해서 보여 줘요
function fitPaperPreview() {
  const pv = $app().querySelector('.paper-preview'); if (!pv) return;
  const cs = getComputedStyle(pv), w = pv.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  const A4 = 210 * 96 / 25.4, z = Math.min(1, w / A4);
  pv.style.setProperty('--pz', z.toFixed(4));
}
window.addEventListener('resize', fitPaperPreview);
// 글자를 쓰는 문제: 카드를 자판 바로 위까지 채워요. 자판이 내려가도 카드 크기는 그대로예요
// 자판 높이를 알 수 없는 곳(다른 화면 안에 열린 데모)에서는 보통 자판 높이로 어림해요
let keyTop = null, fullH = 0, fullW = 0;
function spreadTyping() {
  const box = $app().querySelector('.typing .qcard'), inp = box && box.querySelector('#ans'); if (!box || !inp || !matchMedia('(pointer:coarse)').matches) return;
  const h = window.visualViewport ? window.visualViewport.height * window.visualViewport.scale : innerHeight;
  if (fullW !== innerWidth) { fullW = innerWidth; fullH = 0; keyTop = null; }
  fullH = Math.max(fullH, h, innerHeight);
  if (fullH - h > 120) keyTop = h;
  const tall = Math.max(screen.height, screen.width), up = innerHeight > innerWidth;
  const low = keyTop || (up ? (fullH > tall * .7 ? fullH - tall * .39 : fullH) : 0);
  const room = low - (box.getBoundingClientRect().top + scrollY) - 12;
  $app().style.setProperty('--ch', Math.round(Math.max(190, Math.min(420, room))) + 'px');
}
if (window.visualViewport) window.visualViewport.addEventListener('resize', spreadTyping);
// 휴대폰 자판이 올라와도 문제 단어가 늘 자판 위에 보이게: 단어가 가려지면 그만큼만 옮겨요
function keepWord() {
  const inp = document.activeElement, box = inp && inp.id === 'ans' && inp.closest('.qcard'), vv = window.visualViewport; if (!box || !vv) return;
  const top = (box.querySelector('.q') || box.firstElementChild).getBoundingClientRect().top - vv.offsetTop - 10, low = inp.getBoundingClientRect().bottom - vv.offsetTop - vv.height + 10;
  const move = top < 0 ? top : low > 0 ? Math.min(low, top) : 0;
  if (Math.abs(move) > 1) window.scrollBy(0, move);
}
if (window.visualViewport) window.visualViewport.addEventListener('resize', keepWord);
document.addEventListener('focusin', () => setTimeout(keepWord, 350));
function afterRender() {
  fitPaperPreview();
  spreadTyping();
  const f = $app().querySelector('[data-autofocus]');
  if (f) f.focus({ preventScroll: true });
  const st = S.study;
  if (st && S.screen === 'study' && st.mode === 'listen' && !st.done && st.spokenFor !== st.i) {
    st.spokenFor = st.i; speak(st.items[st.i].w.en);
  }
}
function loginView() {
  const t = S.loginTab;
  const demo = store.mode === 'demo';
  // 주소 뒤에 #teacher-email 을 붙이면 firestore.rules에 적을 선생님 내부 이메일을 계산해 줘요.
  if (location.hash === '#teacher-email') return `<div class="login"><form class="form" data-form="teacher-email">
    <label>선생님 이름<input class="input" name="tname" value="${esc(S.tname || '')}" required data-autofocus></label>
    <button class="primary" type="submit">내부 이메일 보기</button>
    ${S.tname ? `<div class="help" style="user-select:all;word-break:break-all;font-size:14px;color:#111">'${esc(teacherEmail(S.tname))}'  // ${esc(S.tname)}</div><div class="help">위 줄을 firestore.rules의 선생님 목록에 붙여 넣고, config.js의 TEACHER_NAMES에도 "${esc(S.tname)}"을 적어 주세요.</div>` : ''}
  </form></div>`;
  return `<div class="login">
  <div class="ltabs" role="group" aria-label="누가 로그인하나요">
    <button class="ltab" data-a="login-tab" data-v="student" aria-pressed="${t === 'student'}">학생</button>
    <button class="ltab" data-a="login-tab" data-v="teacher" aria-pressed="${t === 'teacher'}">선생님</button>
  </div>
  <div class="lbox"><div class="lsheet">
  ${t === 'student' ? `
  <form class="form" data-form="login-student">
    <label>이름<input class="input" name="name" autocomplete="username" required ${demo ? 'value="노은결"' : 'data-autofocus'}></label>
    <label>PIN (4자리)<input class="input" name="pin" ${demo ? 'value="0000"' : ''} inputmode="numeric" pattern="[0-9]{4}" maxlength="4" autocomplete="current-password" required></label>
    <div class="err">${esc(S.loginErr)}</div>
    <button class="primary" type="submit">들어가기</button>
    <div class="help">${demo ? '데모라서 예시 학생 노은결의 이름과 PIN을 미리 넣어 두었어요.' : '이름과 PIN은 선생님께 받으세요.'}</div>
  </form>` : `
  <div class="form">
    <button class="google-btn" type="button" data-a="login-google"><svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.7 13.3l7.9 6.2C12.5 13.6 17.8 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.7 6c4.5-4.2 6.9-10.3 6.9-17.7z"/><path fill="#FBBC05" d="M10.6 28.5c-.5-1.4-.8-2.9-.8-4.5s.3-3.1.8-4.5l-7.9-6.2C1 16.6 0 20.2 0 24s1 7.4 2.7 10.7l7.9-6.2z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.7-6c-2.1 1.4-4.9 2.3-8.2 2.3-6.2 0-11.5-4.2-13.4-9.9l-7.9 6.2C6.6 42.6 14.6 48 24 48z"/></svg>Google 계정으로 로그인</button>
    ${!S.teacherPw && S.loginErr ? `<div class="err">${esc(S.loginErr)}</div>` : ''}
    <div class="help" style="text-align:center">${demo ? '데모 모드에서는 누르면 바로 선생님으로 들어가요.' : '원장님이 등록한 구글 계정만 들어올 수 있어요.'}</div>
    ${demo ? '' : `<button class="linkbtn" type="button" data-a="teacher-pw-toggle" style="align-self:center">${S.teacherPw ? '접기' : '이름·비밀번호로 로그인'}</button>`}
  </div>
  ${S.teacherPw ? `<form class="form" data-form="login-teacher" style="margin-top:12px">
    <label>이름<input class="input" name="email" autocomplete="username" required data-autofocus></label>
    <label>비밀번호<input class="input" name="pw" type="password" autocomplete="current-password" ${demo ? '' : 'required minlength="6"'}></label>
    <div class="err">${esc(S.loginErr)}</div>
    <button class="primary" type="submit">로그인</button>
    ${demo ? '<div class="help">데모 모드에서는 아무 이름으로나 선생님으로 들어갈 수 있어요.</div>'
      : '<button class="linkbtn" type="button" data-a="teacher-signup" style="align-self:center">처음이라면 선생님 계정 만들기</button>'}
  </form>` : ''}`}
  </div></div>
  ${demo ? '<button class="linkbtn lreset" data-a="demo-reset">데모를 처음 상태로 되돌리기</button>' : ''}
  </div>`;
}

// 반 이름 뒤에 담당 선생님을 괄호로 붙여요: 천일문 기본 (김선생)
const clsName = c => c ? c.name + (c.teacher && c.teacher.trim() ? ` (${c.teacher.trim()})` : '') : '';

// 학생 화면 틀: 배정된 WORDS만 보여 줘요. 공부하거나 시험을 볼 때는 메뉴를 숨겨서 한 가지에만 집중해요
function studentShell() {
  const st = S.screen === 'study' && S.study;
  if (st) return `<div class="swrap focus m-${st.done ? 'done' : st.mode === 'memo' ? 'card' : 'quiz'}"><main class="panel" aria-live="polite">${studyView()}</main></div>`;
  const todo = D.tests.filter(t => !ended(t) && !soon(t) && !subOf(t.id, store.user.uid)).length;
  const nav = [['sets', '단어', ''], ['tests', '시험', todo ? `<span class="count-dot" aria-label="볼 시험 ${todo}개">${todo}</span>` : '']]
    .map(([v, n, x]) => `<button class="nv nv-${v}" data-a="view" data-v="${v}" ${S.view === v ? 'aria-current="page"' : ''}><span>${n}</span>${x}</button>`).join('');
  return `<div class="swrap"><header class="shead">${LOGO}<span class="mybook">내 단어장</span><b class="push">${esc(store.user.name)}</b>${demo ? '<button class="b s" data-a="demo-as" data-v="teacher" aria-label="선생님 화면">선생님<span class="wid"> 화면</span></button>' : ''}<button class="g" data-a="logout">로그아웃</button></header>
    <nav class="snav" aria-label="메뉴">${nav}</nav><main class="panel" aria-live="polite">${panel()}</main></div>`;
}
const pgBar = (n, of, left, right, cls = '') => `<span class="pg ${cls}" style="--p:${pct(n, of)}%;--k:${pct(n, of) / 100}"><span class="grow">${left}</span><span class="num">${right}</span></span>`;

// 책 묶음: '고1 / 3월'처럼 적으면 묶음(고1) 아래 책(3월)으로 보여요
const bkName = b => b ? (b.group ? `${b.group} ${b.name}` : b.name) : '';
const bkFull = b => b ? (b.group ? `${b.group} / ${b.name}` : b.name) : '';
function parseBookInput(v) { // '고1 / 3월, 6월, 10월' → [{group:'고1', name:'3월'}, ...]
  const t = String(v || '').trim(); if (!t) return [];
  const i = t.indexOf('/'); const group = i >= 0 ? t.slice(0, i).trim() : '', rest = i >= 0 ? t.slice(i + 1) : t;
  const names = (group ? rest.split(/[,，]/) : [rest]).map(x => x.trim()).filter(Boolean);
  return names.map(name => ({ group, name }));
}

function middle() {
  if (S.view === 'students') {
    return `<nav class="cats" aria-label="반으로 거르기">
    ${[{ id: '', name: '전체 학생' }, ...D.classes].map(c => `<div class="cat pick ${(S.stuFilter || '') === c.id ? 'open' : ''}"><button class="cat-head" data-a="stu-filter" data-id="${c.id}"><span class="name">${esc(clsName(c))}</span></button></div>`).join('')}</nav>`;
  }
  if (S.view === 'classes' || S.view === 'wrong') {
    return `<nav class="cats" aria-label="반 목록">
    ${D.classes.map(c => `<div class="cat pick ${S.classId === c.id ? 'open' : ''}"><button class="cat-head" data-a="pick-class" data-id="${c.id}"><span class="name">${esc(clsName(c))}</span></button></div>`).join('')}</nav>`;
  }
  const cats = isTeacher() ? D.cats : D.cats.filter(c => visibleBooks(c.id).length);
  if (S.edit) {
    return `<nav class="cats" aria-label="분류 편집">
    ${cats.map((c, ci) => `<div class="cat" >
      <div class="edit-row"><span class="ic"><button class="icon-btn" data-a="cat-move" data-id="${c.id}" data-d="-1" aria-label="${esc(c.name)} 위로" ${ci === 0 ? 'disabled' : ''}>↑</button><button class="icon-btn" data-a="cat-move" data-id="${c.id}" data-d="1" aria-label="${esc(c.name)} 아래로" ${ci === cats.length - 1 ? 'disabled' : ''}>↓</button></span><button class="label edit-fold" data-a="edit-cat-toggle" data-id="${c.id}" aria-expanded="${!!(S.editOpen || {})[c.id]}"><span class="fold-chev">${(S.editOpen || {})[c.id] ? '▾' : '▸'}</span>${esc(c.name)}</button><span class="ic"><button class="icon-btn" data-a="cat-rename" data-id="${c.id}" aria-label="${esc(c.name)} 이름 바꾸기">✎</button><button class="icon-btn danger" data-a="cat-del" data-id="${c.id}" aria-label="${esc(c.name)} 삭제">✕</button></span></div>
      ${(S.editOpen || {})[c.id] ? `<div class="edit-books">
      ${(() => { const all = booksOfCat(c.id), row = (b, bi, arr) => `<div class="edit-row"><span class="ic"><button class="icon-btn" data-a="book-move" data-id="${b.id}" data-d="-1" aria-label="${esc(b.name)} 위로" ${bi === 0 ? 'disabled' : ''}>↑</button><button class="icon-btn" data-a="book-move" data-id="${b.id}" data-d="1" aria-label="${esc(b.name)} 아래로" ${bi === arr.length - 1 ? 'disabled' : ''}>↓</button></span><span class="label" style="font-weight:700">${esc(b.name)}</span><span class="ic"><button class="icon-btn" data-a="book-rename" data-id="${b.id}" aria-label="${esc(b.name)} 이름 바꾸기">✎</button><button class="icon-btn danger" data-a="book-del" data-id="${b.id}" aria-label="${esc(b.name)} 삭제">✕</button></span></div>`;
        const out = [], seen = {};
        const plain = all.filter(x => !x.group);
        all.forEach((b, bi) => { if (!b.group) out.push(row(b, plain.indexOf(b), plain)); else if (!seen[b.group]) { seen[b.group] = true;
          const key = c.id + '|' + b.group, gOpen = !!(S.editGrp || {})[key], list = all.filter(x => x.group === b.group);
          out.push(`<button class="edit-row edit-grp" data-a="edit-grp-toggle" data-id="${esc(key)}" aria-expanded="${gOpen}"><span class="fold-chev">${gOpen ? '▾' : '▸'}</span>${esc(b.group)} <small class="muted">${list.length}</small></button>`
            + (gOpen ? `<div class="edit-grp-books">${list.map((x, xi) => row(x, xi, list)).join('')}</div>` : '')); } });
        return out.join(''); })()}
      </div>
      <button class="addbtn" style="width:100%" data-a="book-add" data-id="${c.id}">+ 책 추가</button>` : ''}
    </div>`).join('')}
    <button class="addbtn" data-a="cat-add">+ 목록 추가</button>
    <button class="linkbtn edit-toggle" data-a="edit-toggle">편집 끝내기</button></nav>`;
  }
  return `<nav class="cats" aria-label="단어장 분류">
  ${cats.map(c => {
    const open = !!S.open[c.id], books = visibleBooks(c.id);
    return `<div class="cat ${open ? 'open' : ''}">
      <button class="cat-head" data-a="toggle-cat" data-id="${c.id}" aria-expanded="${open}">${ICON.chev}<span class="name">${esc(c.name)}</span></button>
      ${open ? `<div class="books">${books.length ? (() => {
          const out = [], seen = {};
          books.forEach(b => { if (!b.group) out.push({ b }); else if (!seen[b.group]) { seen[b.group] = { group: b.group, list: [] }; out.push(seen[b.group]); seen[b.group].list.push(b); } else seen[b.group].list.push(b); });
          return out.map(o => o.b ? `<button class="book ${S.bookId === o.b.id ? 'on' : ''}" data-a="pick-book" data-id="${o.b.id}"><span class="bkn">${esc(o.b.name)}</span></button>`
            : (() => { const key = c.id + '|' + o.group, gOpen = S.openGrp && S.openGrp[key] !== undefined ? S.openGrp[key] : o.list.some(b => b.id === S.bookId);
                return `<div class="bgroup ${gOpen ? 'open' : ''}"><button class="book bg-head" data-a="toggle-grp" data-id="${esc(key)}" aria-expanded="${gOpen}">${esc(o.group)}<span class="bg-chev">${gOpen ? '▾' : '▸'}</span></button>
                ${gOpen ? `<div class="bg-books">${o.list.map(b => `<button class="book sub ${S.bookId === b.id ? 'on' : ''}" data-a="pick-book" data-id="${b.id}"><span class="bkn">${esc(b.name)}</span></button>`).join('')}</div>` : ''}</div>`; })()).join('');
        })()
        : `<div class="empty-books">${isTeacher() ? '책이 없어요. 목록 편집에서 추가하세요.' : '배정된 세트가 없어요'}</div>`}</div>` : ''}
    </div>`;
  }).join('')}
  ${!cats.length ? `<div class="empty-books">${isTeacher() ? '분류가 없어요' : '아직 배정된 세트가 없어요'}</div>` : ''}
  ${isTeacher() ? '<button class="linkbtn edit-toggle" data-a="edit-toggle">목록 편집</button>' : ''}
  </nav>`;
}

/* ───────── Claude가 GitHub에 올린 세트 가져오기 ─────────
   imports/index.json 에 적힌 파일을 읽어, 아직 없는 세트만 선생님이 버튼 한 번으로 넣어요. */
async function checkImports() {
  try {
    const r = await fetch('imports/index.json', { cache: 'no-store' }); if (!r.ok) return;
    const list = await r.json(), skip = JSON.parse(localStorage.getItem('mate-words-import-skip') || '[]');
    S.imports = (Array.isArray(list) ? list : []).filter(it => it && it.id && !skip.includes(it.id) && !D.sets.some(x => x.importId === it.id));
    render();
  } catch { /* 가져올 파일이 없으면 조용히 넘어가요 */ }
}
function importBanner() {
  if (!isTeacher() || !S.imports || !S.imports.length) return '';
  const it = S.imports[0];
  return `<div class="import-bar"><div><b>새 세트가 올라왔어요</b> · ${esc(it.title || it.id)}${it.count ? ` <span class="muted">(세트 ${it.count}개)</span>` : ''}${S.imports.length > 1 ? ` <span class="muted">외 ${S.imports.length - 1}건</span>` : ''}</div>
    <div class="row" style="gap:6px"><button class="small-btn primary-sm" data-a="import-run" data-id="${esc(it.id)}">가져오기</button><button class="small-btn" data-a="import-skip" data-id="${esc(it.id)}">넣지 않기</button></div></div>`;
}
async function runImport(id) {
  const meta = S.imports.find(x => x.id === id); if (!meta) return;
  const r = await fetch(meta.file, { cache: 'no-store' }); if (!r.ok) throw new Error('세트 파일을 불러오지 못했어요');
  const pack = await r.json();
  // 예전에 가져온 같은 교재 세트를 이번 것으로 바꿔요
  const old = D.sets.filter(x => x.importId && (pack.replaces || []).includes(x.importId));
  if (old.length) {
    if (!await sure(`예전에 가져온 세트 ${old.length}개(${old.map(x => x.title).join(', ')})를 지우고 새 세트 ${pack.sets.length}개로 바꿀까요?`)) return;
    for (const x of old) await store.remove('sets', x.id);
    D.sets = D.sets.filter(x => !old.includes(x));
  }
  const norm = x => String(x || '').replace(/\s+/g, '');
  let cat = D.cats.find(c => norm(c.name) === norm(pack.category)) || (pack.categoryAlt || []).map(a => D.cats.find(c => norm(c.name) === norm(a))).find(Boolean);
  if (!cat) { const doc = { name: pack.category, order: D.cats.length }; cat = { id: await store.add('categories', doc), ...doc }; D.cats.push(cat); }
  let bk = D.books.find(b => b.categoryId === cat.id && norm(b.name) === norm(pack.book) && norm(b.group) === norm(pack.group));
  if (!bk) { const doc = { categoryId: cat.id, name: pack.book, group: pack.group || '', order: booksOfCat(cat.id).length }; bk = { id: await store.add('books', doc), ...doc }; D.books.push(bk); D.books.sort(byOrder); }
  let order = setsOfBook(bk.id).length;
  for (const st of pack.sets) {
    const data = { bookId: bk.id, title: st.title, words: st.words, type: pack.type === 'sentence' ? 'sentence' : 'word', classIds: [], order: order++, createdAt: Date.now(), importId: pack.id };
    D.sets.push({ id: await store.add('sets', data), ...data });
  }
  D.sets.sort(byOrder);
  S.imports = S.imports.filter(x => x.id !== id);
  S.view = 'sets'; S.screen = 'list'; S.setId = null; S.bookId = bk.id; S.open = { [cat.id]: true };
  if (bk.group) S.openGrp = { [cat.id + '|' + bk.group]: true };
  toast(`세트 ${pack.sets.length}개를 넣었어요`); render();
}

function panel() {
  if (S.view === 'classes') return classPanel();
  if (S.view === 'wrong') return wrongView();
  if (S.view === 'given') return S.reportTestId ? testReportView() : givenView();
  if (S.view === 'students') return studentPanel();
  if (S.view === 'tests') { if (S.screen === 'study' && S.study) return studyView(); return myTestsView(); }
  if (S.screen === 'assign' && S.assign) return assignView();
  if (S.screen === 'editor') return editorView();
  if (S.screen === 'study' && S.study) return studyView();
  if (S.screen === 'paper' && S.paper) return paperView();
  if (S.screen === 'quiz' && S.quiz && bookOf(S.quiz.bookId)) return isTeacher() && D.tests.some(t => t.id === S.reportTestId) ? testReportView() : quizView();
  if (S.screen === 'detail' && setOf(S.setId)) return detailView(setOf(S.setId));
  if (!isTeacher()) return studentSetsView();
  if (S.bookId && bookOf(S.bookId)) return unitsView(bookOf(S.bookId));
  if (isTeacher() && !D.cats.length) {
    return `<div class="empty"><h2 style="margin-bottom:10px">아직 단어장 목록이 없어요</h2>
      기본 분류(그래머 존·모의고사·천일문·내신 단어)와 예시 세트 1개를 만들어 드릴까요?<br>
      <div class="row" style="justify-content:center;margin-top:18px"><button class="primary" data-a="seed">기본 목록 만들기</button>
      <button class="small-btn" data-a="edit-toggle" style="height:50px">직접 만들기</button></div></div>`;
  }
  return `<div class="empty">${isTeacher() ? '왼쪽에서 분류를 펼치고 책을 골라 주세요.' : (D.sets.length ? '왼쪽에서 책을 골라 공부를 시작하세요.' : '아직 배정된 세트가 없어요. 선생님께 말씀드려 주세요.')}</div>`;
}

function unitsView(book) {
  const cat = catOf(book.categoryId);
  const all = setsOfBook(book.id);
  const hasSen = all.some(x => x.type === 'sentence'), hasWord = all.some(x => x.type !== 'sentence');
  let kind = S.unitKind || 'word';
  if (kind === 'sentence' && !hasSen) kind = 'word';
  if (kind === 'word' && !hasWord && hasSen) kind = 'sentence';
  S.unitKind = kind;
  const sets = hasSen ? all.filter(x => (x.type === 'sentence') === (kind === 'sentence')) : all;
  const avgOf = s => { const ps = D.students.filter(x => sees(s, x)).map(x => pct(knownCount(s, D.allProg.find(p => p.uid === x.id && p.setId === s.id) || null), s.words.length)); return ps.length ? Math.round(ps.reduce((a, b) => a + b, 0) / ps.length) : null; };
  const rows = sets.map(s => { const v = avgOf(s);
    return `<li class="urow"><div><button class="rowname num" data-a="open-set" data-id="${s.id}">${esc(s.title)}</button> <span class="mut un">${s.words.length}개</span><div class="mut ucls">${esc(whoSees(s, c => c.name))}</div></div>
      <div>${v == null ? '<span class="mut sm">배정된 학생 없음</span>' : pgBar(v, 100, '', `<b>${v}%</b>`, 'thin')}</div>
      <button class="b" data-a="set-edit" data-id="${s.id}" aria-label="${esc(s.title)} 수정">수정</button></li>`; });
  return `<div class="tbar"><h2 class="ph2">${esc(cat ? cat.name + ' ' : '')}${esc(bkFull(book))}</h2>
    ${hasSen ? `<div class="optset" role="group" aria-label="세트 종류">
      <button class="pickb" data-a="unit-kind" data-v="word" aria-pressed="${kind === 'word'}">단어 세트</button>
      <button class="pickb" data-a="unit-kind" data-v="sentence" aria-pressed="${kind === 'sentence'}">문장 세트</button></div>` : ''}
    <span class="push hbtns">${sets.length ? `<button class="b" data-a="sa-open">반에 배정</button><button class="b" data-a="quiz-open">시험 내기</button>` : ''}<button class="b k" data-a="set-new">새 세트</button></span></div>
  ${sets.length ? `<div><ul class="units2" aria-label="세트, 학생들이 외운 정도">${rows.join('')}</ul></div>`
    : '<div class="empty">이 책에는 아직 세트가 없어요. 새 세트를 눌러 단어를 넣어 주세요.</div>'}${S.sa ? setAssignDialog() : ''}`;
}

// 누구에게 배정했는지: 반 이름, 반에서 뺀 학생, 따로 배정한 학생
function whoSees(x, nm) {
  const names = L => L.map(s => s.name).slice(0, 3).join(', ') + (L.length > 3 ? ` 외 ${L.length - 3}명` : '');
  const cls = D.classes.filter(c => x.classIds.includes(c.id)).map(c => { const no = D.students.filter(s => s.classId === c.id && !sees(x, s)); return nm(c) + (no.length ? ` (${names(no)} 빼고)` : ''); });
  const own = D.students.filter(s => s.classId && x.stu && x.stu.includes(s.id) && !x.classIds.includes(s.classId));
  return [...cls, ...(own.length ? [names(own)] : [])].join(', ');
}
/* 세트 목록에서 반에 배정하기 (Haley). S.sa = {book: 보고 있는 책, cls: 보고 있는 반, stu: [고른 학생](비면 반 전체), ed: {세트: 바꾼 배정}}
   단어 세트·문장 세트 버튼으로 한꺼번에 골라요. 유닛 하나하나는 세트 화면의 "배정할 반"에서만 (Haley). 책·반·학생을 옮겨 가며 고르고 저장은 한 번. 누를 때는 숫자만 바꾸고 다시 그리지 않아요 */
const saAt = x => S.sa.ed[x.id] || x, saStus = cid => D.students.filter(s => s.classId === cid).sort((a, b) => a.name.localeCompare(b.name, 'ko'));
const saPick = () => D.students.filter(s => s.classId === S.sa.cls && S.sa.stu.includes(s.id));
const saOn = x => { const v = S.sa, L = saPick(), n = L.filter(s => sees(saAt(x), s)).length; return !L.length ? (saAt(x).classIds.includes(v.cls) ? 2 : 0) : n === L.length ? 2 : n ? 1 : 0; }; // 0 안 고름, 1 몇 명만, 2 고름
function saSet(x, on) {
  const v = S.sa, L = saPick(); let n = { classIds: [], ...saAt(x) }; n = { classIds: n.classIds, stu: n.stu || [], off: n.off || [] };
  if (!L.length) n = { ...n, ...setCls(n, v.cls, on) }; else L.forEach(s => { if (sees(n, s) !== on) n = { ...n, ...setStu(n, s, on) }; });
  v.ed[x.id] = n;
}
const saCount = is => { const L = setsOfBook(S.sa.book); return `${L.filter(x => is(saAt(x))).length}/${L.length}`; };
const saKinds = id => { const all = setsOfBook(id), W = all.filter(x => x.type !== 'sentence'), N = all.filter(x => x.type === 'sentence'); return [[W, '단어 세트'], [N, '문장 세트']].filter(([L]) => L.length); };
function setAssignDialog() {
  const v = S.sa, f = v.fresh ? 'data-autofocus' : ''; v.fresh = false;
  return `<div class="dback" data-a="sa-close"></div><div class="dlg pin sadlg" role="dialog" aria-modal="true" aria-labelledby="sa-t" tabindex="-1" ${f}>
  <div class="dhead"><h2 id="sa-t">반에 배정</h2></div>
  <form data-form="sa-save" class="dbody hform gvf">${!D.classes.length ? '<p class="w">관리에서 반을 먼저 만들어 주세요.</p>' : `
    <div class="w"><div class="fl">반</div><div class="optset" role="group" aria-label="반">${D.classes.map(c => `<button type="button" class="pickb" data-a="sa-cls" data-id="${c.id}">${esc(c.name)} <small class="sacnt"></small></button>`).join('')}</div></div>
    <div class="w"><div class="fl">학생</div><div class="sawho">${D.classes.map(c => `<div class="optset" role="group" aria-label="${esc(c.name)} 학생" data-cls="${c.id}"><button type="button" class="pickb" data-a="sa-stu" data-id="">반 전체</button>${saStus(c.id).map(s => `<button type="button" class="pickb" data-a="sa-stu" data-id="${s.id}">${esc(s.name)} <small class="sacnt"></small></button>`).join('')}</div>`).join('')}</div></div>
    <div class="w"><label class="fl" for="sa-book">교재</label><div class="sabk"><select class="i" id="sa-book" data-ch="sa-book">${D.cats.flatMap(c => booksOfCat(c.id).filter(b => setsOfBook(b.id).length).map(b => `<option value="${b.id}" ${b.id === v.book ? 'selected' : ''}>${esc(c.name)} ${esc(bkFull(b))}</option>`)).join('')}</select>
      ${saKinds(v.book).map(([, n], i) => `<button type="button" class="pickb" data-a="sa-all" data-v="${i}">${n} <small class="sacnt"></small></button>`).join('')}</div></div>`}
    <div class="pf-btns w"><button class="b" type="button" data-a="sa-close">취소</button>${D.classes.length ? '<button class="b k" type="submit">저장</button>' : ''}</div></form></div>`;
}
function saSync() { // 고른 것과 개수만 고쳐 보여 줘요
  const box = $app().querySelector('.sadlg'), v = S.sa; if (!box || !v || !D.classes.length) return;
  box.querySelectorAll('[data-a="sa-cls"]').forEach(b => { b.setAttribute('aria-pressed', b.dataset.id === v.cls); b.querySelector('.sacnt').textContent = saCount(x => x.classIds.includes(b.dataset.id)); });
  box.querySelectorAll('.sawho>[data-cls]').forEach(g => g.classList.toggle('no', g.dataset.cls !== v.cls));
  box.querySelectorAll('[data-a="sa-stu"]').forEach(b => { const s = D.students.find(x => x.id === b.dataset.id); b.setAttribute('aria-pressed', s ? v.stu.includes(s.id) : !v.stu.length); if (s) b.querySelector('.sacnt').textContent = saCount(x => sees(x, s)); });
  saKinds(v.book).forEach(([L], i) => { const b = box.querySelector(`[data-a="sa-all"][data-v="${i}"]`), n = L.filter(x => saOn(x) === 2).length, all = n === L.length, some = !all && L.some(x => saOn(x));
    b.setAttribute('aria-pressed', all ? 'true' : some ? 'mixed' : 'false'); b.querySelector('.sacnt').textContent = `${n}/${L.length}`; });
}
function saClose() { S.sa = null; render(); const b = $app().querySelector('[data-a="sa-open"]'); if (b) b.focus({ preventScroll: true }); }
async function saSave() {
  const v = S.sa; if (!v) return;
  const key = x => [x.classIds, x.stu || [], x.off || []].map(l => [...l].sort().join()).join('|');
  const jobs = Object.entries(v.ed).map(([id, n]) => [setOf(id), n]).filter(([x, n]) => x && key(x) !== key(n)); // 바꾼 세트만 고쳐요
  if (!jobs.length) return saClose();
  await guarded(async () => {
    const done = await Promise.allSettled(jobs.map(([x, n]) => saveSet(x, n))), bad = jobs.filter((_, i) => done[i].status === 'rejected');
    if (bad.length) return toast(`${bad.map(([x]) => x.title).join(', ')} 세트는 저장하지 못했어요. 저장을 다시 눌러 주세요`);
    toast('배정을 저장했어요'); saClose();
  });
}


// 학생: 배정된 세트를 책별로 한 화면에 모아 보여 줘요
function studentSetsView() {
  const groups = D.cats.flatMap(cat => booksOfCat(cat.id).map(bk => ({ cat, bk, sets: setsOfBook(bk.id) })).filter(g => g.sets.length)), due = totalDue();
  if (!groups.length) return '<h1 class="sr">내 단어장</h1><div class="empty">아직 배정된 세트가 없어요. 선생님께 말씀드려 주세요.</div>';
  return `<h1 class="sr">내 단어장</h1>
  ${due ? `<section class="review" aria-label="복습"><div class="grow"><div>오늘 복습할 단어</div><b class="num">${due}개</b></div><button class="primary" data-a="go-review">복습 시작하기</button></section>` : ''}
  <p class="mut sm">초록 막대만큼 외웠어요.</p>
  ${groups.map(g => `<section class="sgroup"><h2>${esc(g.cat.name)} ${esc(bkFull(g.bk))}</h2>${g.sets.map(s => { const k = knownCount(s), n = s.words.length, u = s.type === 'sentence' ? '문장' : '단어';
    return `<button class="setrow" data-a="open-set" data-id="${s.id}" aria-label="${esc(s.title)}, ${n}${u} 중 ${k}개 외움">${pgBar(k, n, `<b class="num">${esc(s.title)}</b>`, `${k} / ${n}${u}`, 'green')}</button>`; }).join('')}</section>`).join('')}`;
}

const assignedNames = set => esc(whoSees(set, clsName)) || '반 고르기';
function detailView(set) {
  const book = bookOf(set.bookId), cat = book && catOf(book.categoryId);
  const p = D.prog[set.id] || { known: {}, star: {}, review: {} };
  const k = knownCount(set), n = set.words.length, parts = partsOf(set), segs = parts ? segments(set, parts) : [], rw = rangeWords(set), o = S.opt, sen = set.type === 'sentence';
  const chip = (a, v, label, on, sq) => `<button class="chip ${sq ? 'sq' : ''} ${on ? 'on' : ''}" data-a="${a}" data-v="${v}" aria-pressed="${on}">${label}</button>`;
  const seg = (a, v, label, on) => `<button class="seg ${on ? 'on' : ''}" data-a="${a}" data-v="${v}" aria-pressed="${on}">${label}</button>`;
  const cnt = sc => scopeFilter(set, rw, sc).length;
  const kept = loadPaused(), go = (m, t) => { const x = pausedStudy(set.id, m, kept); if (!x) return t; const [n, all] = studyPos(x); return `이어서 ${m === 'match' ? n : n + 1} / ${all}`; };
  // 학생은 공부 버튼이 먼저, 선생님은 설정이 먼저 (Haley)
  const setting = `<section class="box settings sg4" aria-label="학습 설정">
    <div class="${isTeacher() ? '' : 'wide'}"><div class="lb">구간</div>
    <div class="rgs"><div class="segs">${[0, ...PARTS.filter(x => n >= x)].map(x => seg('opt-parts', x, x ? `${x}구간` : '전체', parts === x)).join('')}</div>
      <div class="chips rg" style="--n:${parts || 1}">${parts ? segs.map((sw, i) => chip('opt-range', i, `<b>${i + 1}구간</b><span>${sw.filter(w => p.known && p.known[wkey(w)]).length}/${sw.length}</span>`, o.range === i).replace('<button ', `<button aria-label="${i + 1}구간, ${sw.length}개" `)).join('') : `<span class="mut sm">${sen ? '문장' : '단어'} ${n}개를 모두 공부해요</span>`}</div></div>
    </div><div><div class="lb">문제 방향</div>
    <div class="segs">${seg('opt-dir', 'en', sen ? '문장 → 해석' : '단어 → 뜻', o.dir === 'en')}${seg('opt-dir', 'ko', sen ? '해석 → 문장' : '뜻 → 단어', o.dir === 'ko')}</div>
    </div><div><div class="lb">학습 범위</div>
    <div class="segs">${seg('opt-scope', 'all', `전체 ${cnt('all')}`, o.scope === 'all')}${seg('opt-scope', 'unknown', `덜 외움 ${cnt('unknown')}`, o.scope === 'unknown')}${seg('opt-scope', 'star', `★ ${cnt('star')}`, o.scope === 'star')}${seg('opt-scope', 'review', `복습 ${cnt('review')}`, o.scope === 'review')}</div>
    </div>${isTeacher() ? `<div><div class="lb">배정할 반</div>${D.classes.length ? `<details class="dd" id="cls-dd"><summary aria-label="배정할 반"><span>${assignedNames(set)}</span></summary><div class="ddl" role="group" aria-label="배정할 반">${D.classes.map(c => `<label><input type="checkbox" data-ch="assign" data-id="${c.id}" ${set.classIds.includes(c.id) ? 'checked' : ''}>${esc(clsName(c))}</label>`).join('')}</div></details>` : '<div class="help">관리 메뉴에서 먼저 반을 만들어 주세요.</div>'}</div>` : ''}
  </section>`;
  const modes = `<section><h2 style="margin-bottom:12px">학습하기</h2><div class="modes">
    <button class="mode" data-a="study" data-v="memo"><b>암기</b><span>${go('memo', '카드를 넘기며 외우기')}</span></button>
    <button class="mode" data-a="study" data-v="recall"><b>리콜</b><span>${go('recall', '보기 4개 중 고르기')}</span></button>
    <button class="mode" data-a="study" data-v="spell"><b>스펠</b><span>${go('spell', sen ? '해석 보고 문장 쓰기' : '뜻 보고 철자 쓰기')}</span></button>
    <button class="mode" data-a="study" data-v="match"><b>매칭</b><span>${go('match', '짝 맞추기')}</span></button>
    <button class="mode" data-a="study" data-v="listen"><b>듣기</b><span>${go('listen', sen ? '듣고 문장 쓰기' : '발음 듣고 철자 쓰기')}</span></button>
    ${sen ? `<button class="mode" data-a="study" data-v="order"><b>배열</b><span>${go('order', '섞인 단어 순서 맞추기')}</span></button>` : ''}
  </div></section>`;
  return `
  ${isTeacher() ? '<div class="backrow"><button class="g" data-a="back-units">← 세트 목록</button></div>' : ''}
  <div class="ph"><div><h1 class="num">${esc(set.title)}</h1><div class="mut">${esc(cat ? cat.name + ' ' : '')}${esc(book ? bkFull(book) : '')}</div></div>
    ${isTeacher() ? `<button class="b" data-a="set-edit" data-id="${set.id}">세트 수정</button>` : ''}</div>
  ${isTeacher() ? '' : pgBar(k, n, '<span class="sr">외운 정도</span>', `${k} / ${n}${sen ? '문장' : '단어'}`, 'green')}

  ${isTeacher() ? setting + modes : modes + `<section><h2 style="margin-bottom:12px">공부 설정</h2>${setting}</section>`}

  <div class="two">
    <section class="box"><h2>테스트</h2>
      ${isTeacher() || !sen ? `<div class="ddrow">${pickRow(sen, isTeacher(), isTeacher() ? pool(set).length : 0)}</div>` : ''}
      <button class="primary" data-a="study" data-v="test" style="margin-top:auto">${go('test', '테스트 시작')}</button>
    </section>
    <section class="box ${isTeacher() ? '' : 'hidden'}"><h2>종이 시험지</h2>
      <div class="field-label">단 나누기</div>
      <div class="chips" style="flex-wrap:nowrap">${(sen ? [['1', '1단', 'opt-sshape', o.sshape], ['2', '2단', 'opt-sshape', o.sshape]] : [['2', '2단', 'opt-shape', o.shape], ['3', '3단', 'opt-shape', o.shape], ['4', '4단', 'opt-shape', o.shape]]).map(([v, l, act, cur]) => `<button class="chip sq ${cur === v ? 'on' : ''}" data-a="${act}" data-v="${v}" style="flex:1;text-align:center" aria-pressed="${cur === v}">${l}</button>`).join('')}</div>
      <button class="outline" data-a="paper" style="margin-top:auto">시험지 만들기</button>
    </section>
  </div>

  <section>
    <div class="row" style="justify-content:space-between;margin-bottom:12px"><h2>${sen ? '문장' : '단어'} 목록 <span style="font-weight:500;color:#666;font-size:14px">${n}</span></h2>
      <button class="linkbtn" data-a="copy-list" style="font-size:14px">목록 복사</button></div>
    ${n ? `<div class="words ${sen ? 'one-col' : ''}">${set.words.map((w, i) => {
      const kn = p.known && p.known[wkey(w)], st = p.star && p.star[wkey(w)];
      return `<div class="word ${kn ? 'known' : ''} ${sen ? 'sentence' : ''}">
        <button class="ring" data-a="toggle-known" data-i="${i}" aria-label="${esc(w.en)} 외움 표시" aria-pressed="${!!kn}"><i></i></button>
        <div class="txt"><div class="en">${esc(w.en)}</div><div class="ko">${esc(w.ko)}</div></div>
        <button class="ib" data-a="speak" data-v="${esc(w.en)}" aria-label="${esc(w.en)} 발음 듣기">${ICON.speaker}</button>
        <button class="ib ${st ? 'star-on' : ''}" data-a="toggle-star" data-i="${i}" aria-label="${esc(w.en)} 별표" aria-pressed="${!!st}">${ICON.star}</button>
      </div>`; }).join('')}</div>` : '<div class="empty">단어가 없어요.</div>'}
  </section>`;
}


// "모두 선택": 보이는 것을 모두 골라요. 이미 다 골라져 있으면 모두 풀어요
const flipAll = (sel, ids) => (ids.length && ids.every(x => sel.includes(x)) ? sel.filter(x => !ids.includes(x)) : [...new Set([...sel, ...ids])]);
// 누르면 칸 바로 아래로 펼쳐지는 고르기 (펼쳐져도 다른 내용은 움직이지 않아요)
function dropPick(label, act, list, cur) {
  const on = list.find(x => x[0] === cur) || list[0];
  return `<details class="dd"><summary aria-label="${label}: ${on[1]}" data-dd="${act}">${on[1]}</summary><div class="ddl" role="group" aria-label="${label}">${list.map(([v, n]) => `<button type="button" data-a="${act}" data-v="${v}" aria-pressed="${v === cur}">${n}</button>`).join('')}</div></details>`;
}
// 문항 수: 고른 단어보다 많은 수는 보여 주지 않고 "전체 (16문항)"으로 (max: 고른 단어 수, 모르면 0)
const pickCount = (sen, max = 0, all = '') => { const cur = sen ? S.opt.scount : S.opt.count, L = (sen ? ['10', '15', '20'] : ['50', '100']).filter(n => !max || +n < max);
  return dropPick('문항 수', sen ? 'opt-scount' : 'opt-count', [...L.map(n => [n, n + '문항']), ['all', all || max ? all || `전체 (${max}문항)` : '전체']], L.includes(cur) ? cur : 'all'); };
const itemCount = (sen, n) => { const c = sen ? S.opt.scount : S.opt.count; return c === 'all' ? n : Math.min(+c, n); };
const pickRow = (sen, count = true, max = 0, all = '') => `${count ? `<div><div class="field-label">문항 수</div>${pickCount(sen, max, all)}</div>` : ''}${sen ? '' : `<div><div class="field-label">유형</div>${pickType()}</div>`}`;
const pickType = () => dropPick('유형', 'opt-qtype', [['mc', '객관식'], ['sub', '주관식 (뜻)'], ['mix', '객관식 + 주관식']], S.opt.qtype);
// 복습의 "시험 설정"은 안에서 여러 개를 고르니 다시 그려도 열려 있게 기억해요 (S.wr.cfg)
const ddShut = d => { d.open = false; if (d.id === 'wr-cfg') wrState().cfg = false; };
document.addEventListener('click', e => { document.querySelectorAll('details.dd[open]').forEach(d => { if (!d.contains(e.target)) ddShut(d); }); const s = e.target.closest('#wr-cfg>summary'); if (s) wrState().cfg = !s.parentElement.open; });
// Today 숙제 창: 아래 자리가 모자라면 위로 펼쳐요
document.addEventListener('keydown', e => { if (e.key === 'Escape') document.querySelectorAll('details.dd[open]').forEach(d => { ddShut(d); d.firstElementChild.focus(); e.stopImmediatePropagation(); }); }); // 펼친 목록만 닫고 창은 그대로 둬요
function quizView() {
  const q = S.quiz, book = bookOf(q.bookId), cat = catOf(book.categoryId), o = S.opt, sen = q.kind === 'sentence';
  const sets = setsOfBook(q.bookId).filter(x => (x.type === 'sentence') === sen);
  const total = sets.filter(x => q.sel.includes(x.id)).reduce((t, x) => t + x.words.length, 0);
  const PER = 16, pages = Math.ceil(sets.length / PER), page = Math.min(q.page || 0, Math.max(0, pages - 1));
  const pageSets = sets.slice(page * PER, page * PER + PER);
  const chip = (a, v, label, on) => `<button class="chip sq ${on ? 'on' : ''}" data-a="${a}" data-v="${v}" style="flex:1;text-align:center" aria-pressed="${on}">${label}</button>`;
  // 책 이름은 세트 목록과 같은 자리에 있고, 돌아가기는 그 아래에 있어요 (Haley)
  return `<div class="qzh"><div class="tbar"><h1 class="ph2">${esc(cat ? cat.name + ' ' : '')}${esc(bkFull(book))}</h1><span class="mut">시험 내기</span></div>
    <button class="linkbtn" data-a="quiz-close">← 세트 목록</button></div>
  <section class="box">
    <div class="row" style="justify-content:space-between;margin-bottom:12px"><h2>시험 범위 <span class="help">${q.sel.length}세트 · ${total}${sen ? '문장' : '단어'}</span></h2>
      <span><button class="linkbtn" data-a="quiz-all" style="font-size:13px">모두 선택</button></span></div>
    <div class="classgrid">${pageSets.map(x => { const on = q.sel.includes(x.id);
      return `<label class="${on ? 'on' : ''}"><input type="checkbox" data-ch="quiz-set" data-id="${x.id}" ${on ? 'checked' : ''}>${esc(x.title)}</label>`; }).join('')}</div>
    ${pages > 1 ? `<div class="pager" role="navigation" aria-label="세트 페이지">${Array.from({ length: pages }, (_, i) => `<button class="chip sq ${i === page ? 'on' : ''}" data-a="quiz-page" data-v="${i}" aria-current="${i === page ? 'page' : 'false'}">${i + 1}</button>`).join('')}</div>` : ''}
  </section>
  <div class="two qz3 ${sen ? '' : 'd3'}">
    ${sen ? '' : `<section class="box"><h2>문제 방향</h2>
      <div class="field-label">테스트·시험지 모두</div>
      <div class="qdir">${[['en', '단어 → 뜻'], ['ko', '뜻 → 단어']].map(([v, l]) => chip('opt-dir', v, l, o.dir === v)).join('')}</div>
    </section>`}
    <section class="box"><h2>테스트</h2>
      <div class="ddrow">${pickRow(sen, true, quizSets().reduce((a, x) => a + x.words.length, 0))}</div>
      <button class="primary" data-a="study" data-v="test" data-mix="1" style="margin-top:auto">테스트 시작</button>
    </section>
    <section class="box ${isTeacher() ? '' : 'hidden'}"><h2>종이 시험지</h2>
      <div class="field-label">단 나누기</div>
      <div class="chips" style="flex-wrap:nowrap">${(sen ? [['1', '1단'], ['2', '2단']].map(([v, l]) => chip('opt-sshape', v, l, o.sshape === v)) : [['2', '2단'], ['3', '3단'], ['4', '4단']].map(([v, l]) => chip('opt-shape', v, l, o.shape === v))).join('')}</div>
      <div class="pmake"><button class="outline" data-a="quiz-paper">하나로 만들기</button><button class="outline" data-a="paper-each">세트마다 따로 만들기</button></div>
    </section>
  </div>
  ${isTeacher() ? eachTestBox() + madePapers(sets, sen) : ''}`;
}
/* 세트마다 시험 내기: 고른 세트 하나에 시험 하나씩, 고른 반에 한 번에 내요 */
const quizSets = () => setsOfBook(S.quiz.bookId).filter(x => (x.type === 'sentence') === (S.quiz.kind === 'sentence') && S.quiz.sel.includes(x.id));
// 아직 반을 고르지 않았으면, 고른 세트가 모두 배정된 반을 먼저 골라 둬요
const quizClasses = () => { const on = quizSets(); return D.classes.map(c => c.id).filter(id => (S.quiz.cls ? S.quiz.cls.includes(id) : on.length && (on.every(x => x.classIds.includes(id)) || D.students.some(s => s.classId === id && on.every(x => sees(x, s)))))); };
// 고른 반의 학생은 처음에 모두 골라져 있고, 뺀 학생만 S.quiz.off에 적어요
const quizAll = () => { const cls = quizClasses(); return D.students.filter(s => cls.includes(s.classId)); };
// 처음에는 고른 세트가 배정된 학생만 골라 둬요. 반에 그런 학생이 없으면 모두
const quizOff = () => { if (S.quiz.off) return S.quiz.off; const on = quizSets(), all = quizAll(), has = s => on.every(x => sees(x, s)); return all.filter(s => !has(s) && all.some(y => y.classId === s.classId && has(y))).map(s => s.id); };
const quizStu = () => { const off = quizOff(); return quizAll().filter(s => !off.includes(s.id)); };
function quizWho(cls) {
  const all = quizAll(), on = quizStu(), row = (id, name, ids, k = '') => { const n = ids.filter(x => on.some(s => s.id === x)).length;
    return `<label class="${k}"><input type="checkbox" data-ch="quiz-stu" data-id="${id}" ${ids.length && n === ids.length ? 'checked' : ''} ${ids.length ? '' : 'disabled'} ${n && n < ids.length ? 'data-some' : ''}>${esc(name)}</label>`; };
  const names = on.map(s => s.name), txt = !cls.length ? '반을 먼저 골라 주세요' : !all.length ? '학생이 없어요' : on.length === all.length ? `모두 (${all.length}명)` : !on.length ? '학생 고르기' : on.length > 3 ? `${names.slice(0, 2).join(', ')} 외 ${on.length - 2}명` : names.join(', ');
  return `<details class="dd keep" id="quiz-sdd"><summary aria-label="시험 볼 학생"><span>${esc(txt)}</span></summary><div class="ddl" role="group" aria-label="시험 볼 학생">${!all.length ? `<p class="mut sm">${txt}</p>` : row('all', '모두', all.map(s => s.id), 'grp') + D.classes.filter(c => cls.includes(c.id)).map(c => { const L = all.filter(s => s.classId === c.id).sort((a, b) => a.name.localeCompare(b.name, 'ko'));
    return (cls.length > 1 ? row(c.id, clsName(c), L.map(s => s.id), 'grp') : '') + L.map(s => row(s.id, s.name, [s.id], 'st')).join(''); }).join('')}</div></details>`;
}
function eachTestBox() {
  const n = quizSets().filter(x => x.words.length).length, cls = quizClasses(), all = quizAll().length, on = quizStu().length, who = on < all ? on : 0, no = all > 0 && !on;
  return `<section class="box eachbox"><h2>세트마다 온라인 시험 내기</h2>
    <div class="ctop"><div><div class="field-label">시험 볼 반</div>${D.classes.length ? pickClasses('quiz-dd', 'quiz-cls', cls) : '<div class="help">반이 없어요. 관리 메뉴에서 먼저 반을 만들어 주세요.</div>'}</div>${D.classes.length ? `<div class="cf"><div class="field-label">시험 볼 학생</div>${quizWho(cls)}</div>` : ''}<div class="when">${whenFields()}</div></div>
    <button class="outline" data-a="quiz-each" ${n && cls.length && !no ? '' : 'disabled'}>${!n ? '시험 범위에서 세트를 골라 주세요' : !cls.length ? '시험 볼 반을 골라 주세요' : no ? '시험 볼 학생을 골라 주세요' : `${who ? `학생 ${who}명에게 ` : ''}시험 ${n}개 한 번에 내기`}</button>
  </section>`;
}
// 만든 종이 시험지 모음: 세트(유닛) 순서대로, 같은 세트는 새로 만든 것부터. 골라서 한 번에 인쇄해요
function bookPapers(sets, kind) {
  const at = new Map(sets.map((x, i) => [x.id, i])), first = t => Math.min(...(t.setIds || []).map(id => (at.has(id) ? at.get(id) : 1e6)));
  return D.papers.filter(t => t.bookId === S.quiz.bookId && t.kind === kind).sort((x, y) => first(x) - first(y) || x.setIds.length - y.setIds.length || (y.createdAt || 0) - (x.createdAt || 0));
}
const quizPapers = () => { const k = S.quiz.kind === 'sentence' ? 'sentence' : 'word'; return bookPapers(setsOfBook(S.quiz.bookId).filter(x => (x.type === 'sentence') === (k === 'sentence')), k); };
function madePapers(sets, sen) {
  const all = quizPapers(), pick = all.filter(t => (S.quiz.pp || []).includes(t.id)), n = pick.length;
  return `<section class="box made"><div class="pphead"><h2>만든 시험지 <span class="help">${all.length}개</span></h2>
    ${all.length ? `<div class="ppbtns"><button class="linkbtn" data-a="pp-all">모두 선택</button><button class="b" data-a="pp-dels" ${n ? '' : 'disabled'}>삭제</button><button class="b" data-a="pp-view" ${n ? '' : 'disabled'}>미리보기</button><button class="b" data-a="pp-print" data-v="a" ${n ? '' : 'disabled'}>답지 인쇄</button><button class="b k" data-a="pp-print" data-v="q" ${n ? '' : 'disabled'}>문제지 인쇄</button></div>` : ''}</div>
    ${all.length ? `<table class="t fit mdp"><thead><tr><th scope="col">시험지</th><th scope="col" style="width:20%">문항</th><th scope="col" style="width:22%">만든 날</th><th scope="col" style="width:80px"><span class="sr">삭제</span></th></tr></thead><tbody>
    ${all.map(t => `<tr><th scope="row"><div class="ppn"><input type="checkbox" data-ch="pp-pick" data-id="${t.id}" ${pick.includes(t) ? 'checked' : ''} aria-label="${esc(t.title)} 고르기"><button class="g nmb" data-a="pp-open" data-id="${t.id}">${esc(t.title)}</button></div></th>
        <td data-l="문항">${t.count}${sen ? '문장' : '단어'}, ${t.cols}단</td><td data-l="만든 날">${fmtDate(t.createdAt)}</td>
        <td><button class="b s" data-a="pp-del" data-id="${t.id}" aria-label="${esc(t.title)} 삭제">삭제</button></td></tr>`).join('')}</tbody></table>` : '<div class="help">아직 만든 시험지가 없어요.</div>'}
  </section>`;
}
// 시험지 저장·불러오기 (섞인 순서까지 그대로. Firestore는 겹친 배열을 못 넣어서 글자로 바꿔 넣어요)
async function savePaper(pp) {
  const doc = { paper: true, classIds: [], bookId: pp.bookId, setIds: pp.setIds, kind: pp.sentence ? 'sentence' : 'word', title: pp.title, cols: pp.cols, dir: pp.dir, count: pp.items.length, data: JSON.stringify(pp.items), createdAt: Date.now(), by: store.user.name };
  const old = pp.savedId && D.papers.find(t => t.id === pp.savedId);
  if (old) { doc.createdAt = old.createdAt; Object.assign(old, doc); await store.set('tests', old.id, doc); }
  else { pp.savedId = await store.add('tests', doc); D.papers.push({ id: pp.savedId, ...doc }); }
}
const openPaper = t => ({ savedId: t.id, saved: true, back: 'quiz', bookId: t.bookId, setIds: t.setIds, sentence: t.kind === 'sentence', title: t.title, items: JSON.parse(t.data), dir: t.dir, cols: t.cols });
const papersOf = pp => pp.list || [pp];
const pickedPapers = () => { const L = quizPapers().filter(t => (S.quiz.pp || []).includes(t.id)).map(openPaper); return L.length === 1 ? L[0] : { list: L, saved: true, back: 'quiz', title: `${L[0] ? L[0].title : ''} 외 ${L.length - 1}개` }; };
async function showPaper(pp) { // 새로 만든 시험지는 저장하고 보여 줘요. 저장이 안 돼도 인쇄는 할 수 있어요
  S.paper = pp; S.paperPart = null; S.screen = 'paper'; window.scrollTo({ top: 0 }); render();
  if (!pp.saved) try { await savePaper(pp); saveSnap(); } catch (e) { console.error(e); toast('시험지를 저장하지 못했어요. 인쇄는 할 수 있어요'); }
}
async function eachPapers() {
  const sets = quizSets().filter(x => x.words.length); if (!sets.length) return toast('시험 볼 세트를 골라 주세요');
  await guarded(async () => { const ids = [];
    try { for (const set of sets) { const pp = makePaper({ ...set, title: sheetTitle(bookOf(set.bookId), [set]) || set.title }, true); await savePaper(pp); ids.push(pp.savedId); } toast(`시험지 ${ids.length}개를 만들었어요`); }
    catch (e) { console.error(e); toast(`${ids.length}개만 만들었어요. 다시 눌러 주세요`); }
    S.quiz.pp = ids; const done = sets.slice(0, ids.length).map(x => x.id); S.quiz.sel = S.quiz.sel.filter(id => !done.includes(id)); render(); });
}
// 세트마다 시험을 하나씩 내요. 낸 세트 id를 done에 모아서, 중간에 끊기면 남은 세트만 다시 낼 수 있어요
async function sendEach(sets, to, done) {
  const at = Date.now();
  for (const set of sets) {
    const sen = set.type === 'sentence', qt = sen ? 'order' : S.opt.qtype, src = { ...set, words: set.words.map(w => ({ ...w, sid: set.id })) }, picked = shuffle(src.words).slice(0, assignCount(src));
    const types = qt === 'mix' ? shuffle(picked.map((_, i) => (i % 2 ? 'sub' : 'mc'))) : picked.map(() => qt);
    const items = picked.map((w, i) => ({ en: w.en, ko: w.ko, sid: w.sid, ...orderPart(w), type: types[i], ...(types[i] === 'mc' ? { options: makeOptions(w, src, S.opt.dir) } : {}) }));
    // 앞 세트가 목록에서 위에 오도록 시간을 조금씩 다르게 적어요
    const doc = { title: eachName(set), ...to, setIds: [set.id], kind: sen ? 'sentence' : 'word', dir: S.opt.dir, qtype: qt, items, createdAt: at - done.length, by: store.user.name, ...whenOf() };
    const id = await store.add('tests', doc); D.tests.push({ id, ...doc }); done.push(set.id);
  }
}
const eachName = set => `${sheetTitle(bookOf(set.bookId), [set]) || set.title} 시험`;
const newestFirst = () => D.tests.sort((x, y) => (y.createdAt || 0) - (x.createdAt || 0));
async function createEachTests() {
  const sets = quizSets().filter(x => x.words.length), classIds = quizClasses();
  const off = quizOff(), on = quizStu(), some = on.length < quizAll().length, stu = some ? on : null; if (some && !on.length) return;
  const to = stu ? { classIds: classIds.filter(id => stu.some(s => s.classId === id)), studentIds: stu.map(s => s.id) } : { classIds: [...classIds] };
  if (!sets.length || !to.classIds.length) return;
  const bad = whenErr(whenOf()); if (bad) return toast(bad);
  await guarded(async () => {
    const done = [];
    try {
      await sendEach(sets, to, done);
      S.quiz.sel = []; S.quiz.cls = null; S.quiz.off = null; toast(`시험 ${done.length}개를 냈어요. 시험 메뉴에서 볼 수 있어요`);
    } catch (e) { // 중간에 끊기면 이미 낸 세트는 골라 둔 것에서 빼서, 다시 눌러도 두 번 나가지 않아요
      S.quiz.cls = classIds; S.quiz.off = off; S.quiz.sel = S.quiz.sel.filter(id => !done.includes(id));
      console.error(e); toast(`${done.length}개만 냈어요. 남은 세트는 다시 눌러 주세요`);
    }
    newestFirst(); render();
  });
}

/* ───────── 세트 추가·수정 ───────── */
function parseWords(text) {
  return String(text).split(/\r?\n/).map(l => l.trim()).filter(Boolean).map(l => {
    let en, ko;
    if (l.includes('\t')) { const [a, ...b] = l.split('\t'); en = a; ko = b.join(' '); }
    else {
      const m = l.match(/^(.*?)[\s:=\-–|]*((?:\((?=[~가-힣])|[가-힣~]).*)$/);
      if (m) { en = m[1]; ko = m[2]; } else { en = l; ko = ''; }
    }
    return { en: String(en).trim().replace(/[\s:=\-–|]+$/, ''), ko: String(ko || '').trim() };
  }).filter(w => w.en);
}
function nextTitle(bookId, type = 'word') {
  // 1번(첫) 세트 이름의 형식을 따라감: "CH 01" → "CH 02", "Day1" → "Day2"
  const sets = setsOfBook(bookId).filter(x => (x.type === 'sentence') === (type === 'sentence'));
  if (!sets.length) return 'UNIT 01';
  const m = sets[0].title.match(/^(.*?)(\d+)\s*$/);
  if (!m) return sets[0].title + ' 2';
  const prefix = m[1], width = m[2].length;
  const nums = sets.map(x => x.title.match(/^(.*?)(\d+)\s*$/)).filter(x => x && x[1].trim().toLowerCase() === prefix.trim().toLowerCase()).map(x => parseInt(x[2], 10));
  const n = (nums.length ? Math.max(...nums) : 0) + 1;
  return prefix + String(n).padStart(width, '0');
}
function editorView() {
  const set = S.editorSetId ? setOf(S.editorSetId) : null;
  const bookId = set ? set.bookId : (S.editorBookId || S.bookId);
  const draftKey = S.editorSetId || 'new';
  const text = S.draft && S.draft.key === draftKey ? S.draft.text : set ? set.words.map(w => `${w.gs ? writeGroups(w) : w.chunks ? w.chunks.join(' / ') : w.en}\t${w.ko}`).join('\n') : '';
  const kind = set ? (set.type || 'word') : (S.editorType || 'word');
  const sen = kind === 'sentence';
  return `<div><button class="linkbtn" data-a="editor-cancel" style="font-size:14px">← 돌아가기</button></div>
  <div class="ph" style="margin-top:-12px;align-items:center">
    <div class="row" style="gap:14px"><h1 id="editor-title">${set ? '세트 수정' : (sen ? '새 문장 세트 추가' : '새 단어 세트 추가')}</h1>
      <div class="segs kind" role="radiogroup" aria-label="세트 종류">
        <label class="seg"><input type="radio" name="type" value="word" form="set-form" data-ch="set-kind" ${!sen ? 'checked' : ''}>단어 세트</label>
        <label class="seg"><input type="radio" name="type" value="sentence" form="set-form" data-ch="set-kind" ${sen ? 'checked' : ''}>문장 세트</label>
      </div></div>
    <div class="row" style="gap:8px"><button class="primary" type="submit" form="set-form" style="height:40px;font-size:14px;padding:0 18px">저장</button>
    <button class="small-btn" type="button" data-a="editor-cancel" style="height:40px">취소</button></div></div>
  <form class="form" id="set-form" data-form="set-save">
    <div class="two" style="gap:16px">
      <label style="flex:1 1 240px">책
        <select class="select" name="bookId" required>
          ${D.cats.map(c => `<optgroup label="${esc(c.name)}">${booksOfCat(c.id).map(b => `<option value="${b.id}" ${b.id === bookId ? 'selected' : ''}>${esc(b.name)}</option>`).join('')}</optgroup>`).join('')}
        </select></label>
      <label style="flex:1 1 240px">세트 이름<input class="input" name="title" required value="${esc(set ? set.title : nextTitle(bookId, kind))}"></label>
    </div>
    <label><span id="words-label">${sen ? '문장 (한 줄에 하나: 영어 문장 다음에 해석)' : '단어 (한 줄에 하나: 영어 단어 다음에 뜻)'}</span>
      <textarea class="textarea" name="words" id="words-text" style="tab-size:${tabPx(text, sen)}" placeholder="${sen ? 'I go to school every day.\t나는 매일 학교에 간다.&#10;She is taller than me. 그녀는 나보다 키가 크다.' : 'accident\t사고&#10;revolve 회전하다, 공전하다&#10;sold out - 품절의'}" data-autofocus>${esc(text)}</textarea>
    </label>
    <div id="words-preview" class="help">${previewText(text)}</div>
    <div id="group-edit">${groupEdit(text, sen)}</div>
    <div class="err">${esc(S.formErr)}</div>
    ${set ? `<div class="row"><button class="small-btn danger" type="button" data-a="set-del" data-id="${set.id}" style="height:50px;margin-left:auto">세트 삭제</button></div>` : ''}
  </form>`;
}
// 배열 묶음 고치기: 낱말을 누르면 그 앞에서 묶음이 나뉘거나 합쳐져요 (글 상자에는 괄호로 적혀요)
function groupEdit(text, sen) {
  if (!sen) return '';
  const rows = String(text).split(/\r?\n/).map((l, i) => ({ i, w: l.trim() && parseWords(l)[0] })).filter(r => r.w && r.w.ko);
  if (!rows.length) return '';
  return `<div class="gedit"><div class="gehead"><b>배열 묶음</b><span class="help">낱말을 누르면 그 앞에서 묶음이 나뉘거나 합쳐져요.</span></div>${rows.map(r => {
    const w = sentenceOf(r.w), gs = groupsOf(w); let k = 0;
    return `<div class="gerow"><div class="gewords">${gs.map(g => `<span class="geg">${g.t.map((t, x) => { const at = k++; return `<button type="button" data-a="ge-cut" data-i="${r.i}" data-k="${at}" ${at ? `aria-label="${esc(t)} 앞에서 ${x ? '나누기' : '합치기'}"` : 'disabled'}>${esc(t)}</button>`; }).join('')}</span>${g.p ? `<i>${esc(g.p)}</i>` : ''}`).join('')}</div>${w.gs ? `<button type="button" class="linkbtn" data-a="ge-auto" data-i="${r.i}">자동으로</button>` : ''}</div>`; }).join('')}</div>`;
}
function groupSave(i, k) { // k가 없으면 자동 묶음으로 되돌려요
  const ta = document.getElementById('words-text'), lines = ta.value.split(/\r?\n/), r = parseWords(lines[i])[0], w = sentenceOf(r); let en;
  if (k == null) en = w.chunks ? w.chunks.join(' / ') : w.en;
  else { const cuts = new Set(); let n = 0; groupsOf(w).forEach(g => { cuts.add(n); n += g.t.length; });
    if (cuts.has(k)) cuts.delete(k); else cuts.add(k);
    const c = [...cuts].sort((a, b) => a - b); en = writeGroups({ ...w, gs: c.map((x, j) => (j + 1 < c.length ? c[j + 1] : n) - x) }); }
  lines[i] = `${en}\t${r.ko}`; ta.value = lines.join('\n');
  S.draft = { key: S.editorSetId || 'new', text: ta.value }; saveSnap(); drawPreview(ta.value);
}
// 뜻이 모두 같은 자리에서 시작하게: 가장 긴 영어 단어보다 조금 넓게 탭 간격을 잡아요
const tabPx = (text, sen) => { if (sen) return '8'; const x = document.createElement('canvas').getContext('2d'), ta = document.getElementById('words-text'); x.font = ta ? getComputedStyle(ta).font : '14px Pretendard, "Noto Sans KR", sans-serif';
  return Math.ceil(Math.min(340, Math.max(90, ...String(text).split(/\r?\n/).filter(l => l.includes('\t')).map(l => x.measureText(l.split('\t')[0]).width)) + 24)) + 'px'; };
function drawPreview(text) {
  document.getElementById('words-preview').innerHTML = previewText(text);
  const k = document.querySelector('#set-form [name=type]:checked, [name=type][form="set-form"]:checked');
  document.getElementById('words-text').style.tabSize = tabPx(text, k && k.value === 'sentence');
  document.getElementById('group-edit').innerHTML = groupEdit(text, k && k.value === 'sentence');
}
function previewText(text) {
  const lines = String(text).split(/\r?\n/).filter(l => l.trim()), heads = lines.filter(l => !l.includes('\t'));
  if (!S.editorSetId && heads.length && lines.length - heads.length >= heads.length && !lines[0].includes('\t'))
    return `<b>세트 ${heads.length}개</b>로 나눠 저장해요: ${heads.map(h => `${esc(h.trim())} (${lines.slice(lines.indexOf(h) + 1).findIndex(l => !l.includes('\t')) === -1 ? lines.length - lines.indexOf(h) - 1 : lines.slice(lines.indexOf(h) + 1).findIndex(l => !l.includes('\t'))}개)`).join(' · ')}`;
  const ws = parseWords(text);
  const missing = ws.filter(w => !w.ko).length;
  return ws.length ? `${ws.length}줄을 읽었어요${missing ? ` · <b class="danger">뜻(해석)이 없는 줄 ${missing}개</b>` : ''}` : '';
}

/* ───────── 학습 ───────── */
const MODE_NAME = { order: '순서 배열', memo: '암기', recall: '리콜', spell: '스펠', match: '매칭', listen: '듣기', test: '테스트' };
// 여러 세트 이름: "UNIT 01 ~ 04"처럼 같은 단위는 한 번만
function rangeTitle(sets) {
  if (sets.length === 1) return sets[0].title;
  const a = sets[0].title, b = sets[sets.length - 1].title;
  const ma = a.match(/^(.*?)(\d+)\s*$/), mb = b.match(/^(.*?)(\d+)\s*$/);
  if (ma && mb && ma[1].trim().toLowerCase() === mb[1].trim().toLowerCase()) return `${a} ~ ${mb[2]}`;
  return `${a} ~ ${b}`;
}
// 시험지·테스트 제목: '2024년 고1 6월 01', '그래머 존 중등 기본 01'처럼 목록·교재·번호로 줄여요
function sheetTitle(book, sets) {
  const cat = book && D.cats.find(c => c.id === book.categoryId), ym = cat && cat.name.match(/(\d{2,4})\s*년/);
  const nums = sets.map(x => (String(x.title).match(/(\d+)\s*$/) || [])[1]);
  if (book && sets.length && nums.every(Boolean)) {
    // 연도가 있는 목록은 '2024년', 아니면 목록 이름을 앞에 붙여요 (예: 그래머 존 중등 기본 01)
    const head = ym ? `${ym[1].length === 2 ? '20' + ym[1] : ym[1]}년` : (cat ? cat.name : '');
    return `${head ? head + ' ' : ''}${bkName(book)} ${nums.length === 1 ? nums[0] : nums.length === 2 ? `${nums[0]}/${nums[1]}` : `${nums[0]}~${nums[nums.length - 1]}`}`;
  }
  return `${book ? bkName(book) + ' ' : ''}${sets.length ? rangeTitle(sets) : ''}`.trim();
}
function mixSet() {
  const q = S.quiz, book = bookOf(q.bookId);
  const sets = setsOfBook(q.bookId).filter(x => q.sel.includes(x.id));
  const range = sets.length ? rangeTitle(sets) : '';
  return { id: '__mix', bookId: q.bookId, type: q.kind, title: sheetTitle(book, sets) || range,
    words: sets.flatMap(x => x.words.map(w => ({ ...w, sid: x.id }))) };
}
function startStudy(mode, mix, fresh) {
  const set = mix ? mixSet() : setOf(S.setId); if (!set) return;
  const saved = !mix && !fresh && pausedStudy(set.id, mode); if (saved) return resumeStudy(saved);
  const whole = mode === 'test' && !isTeacher(); // 학생 테스트는 구간·범위와 상관없이 항상 세트 전체
  const ws = mix || whole ? set.words : pool(set);
  if (!ws.length) { toast(mix ? '시험 볼 세트를 골라 주세요' : whole ? '이 세트에 단어가 없어요' : '선택한 구간·범위에 단어가 없어요'); return; }
  const st = { mode, setId: set.id, title: set.title, sentence: set.type === 'sentence', back: mix ? 'quiz' : 'detail', i: 0, done: false, good: 0, bad: 0, dir: S.opt.dir, key: mix ? null : studySig(set.id, mode) };
  if (mode === 'order') { st.items = shuffle(ws).map(w => ({ w, type: 'order', ...scrambleItem(w), built: [] })); }
  else if (mode === 'memo') { st.items = ws.map(w => ({ w })); st.flipped = false; }
  else if (mode === 'match') { st.all = shuffle(ws); st.round = 0; setupMatch(st); }
  else if (mode === 'test') {
    const n = whole ? ws.length : itemCount(st.sentence, ws.length);
    const picked = shuffle(ws).slice(0, n);
    const qt = st.sentence ? 'order' : S.opt.qtype;
    const types = qt === 'mix' ? shuffle(picked.map((_, i) => (i % 2 ? 'sub' : 'mc'))) : picked.map(() => qt);
    st.items = picked.map((w, i) => ({ w, type: types[i], options: types[i] === 'mc' ? makeOptions(w, set, S.opt.dir) : null,
      ...(types[i] === 'order' ? scrambleItem(w) : { tokens: null }), built: [] }));
  } else {
    st.items = shuffle(ws).map(w => ({ w, options: mode === 'recall' ? makeOptions(w, set, S.opt.dir) : null }));
  }
  S.study = st; S.screen = 'study'; render();
}
// 오늘 복습할 단어를 여러 세트에서 모아 카드로 봐요
function startReview() {
  const saved = loadPaused().review; if (saved && saved.day === today() && settle(saved)) { S.view = 'sets'; return resumeStudy(saved); }
  const ws = shuffle(D.sets.flatMap(s => dueWords(s).map(w => ({ ...w, sid: s.id })))); if (!ws.length) return;
  S.study = { mode: 'memo', setId: '__review', title: '복습', review: true, back: 'list', i: 0, done: false, good: 0, bad: 0, dir: 'en', items: ws.map(w => ({ w })), flipped: false };
  S.view = 'sets'; S.screen = 'study'; window.scrollTo({ top: 0 }); render();
}
function setupMatch(st) {
  const chunk = st.all.slice(st.round * 6, st.round * 6 + 6);
  st.left = chunk.map((w, i) => ({ w, i })); st.right = shuffle(chunk.map((w, i) => ({ w, i })));
  st.matched = {}; st.pick = null; st.miss = null;
}
const promptOf = (w, dir) => (dir === 'en' ? w.en : w.ko);
const answerOf = (w, dir) => (dir === 'en' ? w.ko : w.en);

function studyView() {
  const st = S.study;
  const total = st.mode === 'match' ? st.all.length : st.items.length;
  const pos = st.mode === 'match' ? Math.min(st.round * 6 + Object.keys(st.matched).length, total) : Math.min(st.i + 1, total);
  // 맨 위는 모든 공부 화면이 똑같아요: 뒤로가기, 세트 이름, 진도, 얇은 막대
  const name = st.review ? '카드' : st.testId ? '시험' : MODE_NAME[st.mode], full = st.title.endsWith(name) || (st.testId && /(시험|테스트)$/.test(st.title)) ? st.title : `${st.title} ${name}`;
  const top = `<div class="study-top"><button class="bk" data-a="study-quit" aria-label="뒤로가기"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 12H4M10 6l-6 6 6 6"/></svg></button><h2>${esc(full)}</h2>${st.key && !st.done ? `<button class="g" data-a="study-again" ${studyPos(st)[0] ? '' : 'hidden'}>처음부터</button>` : ''}${st.done ? '' : `<span class="cnt num">${pos} / ${total}</span>`}</div>
    ${st.done ? '' : `<div class="sbar" style="--p:${pct(pos - (st.mode === 'match' ? 0 : 1), total)}%"></div>`}`;
  if (st.done) return `<div class="study">${top}${resultView(st)}</div>`;
  const it = st.items ? st.items[st.i] : null;

  if (st.mode === 'memo') {
    const q = promptOf(it.w, st.dir), a = answerOf(it.w, st.dir), en = st.dir === 'en';
    // 뜻이 여러 개면 쉼표에서 줄을 나눠요(괄호 안 쉼표와 문장 해석은 그대로). 뒤집어도 영어 자리가 안 움직이게 줄 수만큼 자리를 미리 잡아요
    const sen = ((it.w.sid && D.sets.find(x => x.id === it.w.sid)) || { type: st.sentence ? 'sentence' : '' }).type === 'sentence', ls = x => sen ? [x] : x.split(/,(?![^(\[]*[)\]])/).map(t => t.trim()).filter(Boolean), lines = x => ls(x).map(t => `<span>${esc(t)}</span>`).join('');
    return `<div class="study">${top}
      <div class="flash" style="--ln:${en ? ls(a).length : 1}"><button class="flipb" data-a="flip" aria-label="카드 뒤집기">
        <span class="q ${en ? 'en' : sen ? '' : 'ko'} ${q.length > 28 ? 'long' : ''}">${en ? esc(q) : lines(q)}</span>
        ${st.flipped ? `<span class="a">${en ? lines(a) : esc(a)}</span>` : `<span class="hint">눌러서 ${st.dir === 'en' ? '뜻' : '영어'} 보기</span>`}
      </button>
      <div class="cardbtns">
        <button class="b" data-a="speak" data-v="${esc(it.w.en)}" aria-label="발음 듣기">${ICON.speaker}</button>
        <button class="b" data-a="memo" data-v="0">몰라요</button><button class="b k" data-a="memo" data-v="1">알아요</button>
      </div></div></div>`;
  }
  if (it && it.type === 'order') {
    const used = new Set(it.built), chk = st.checked;
    return `<div class="study ${st.mode === "test" ? "blu" : ""}">${top}<div class="qcard">
      <div class="q ${it.w.ko.length > 28 ? 'long' : ''}">${esc(it.w.ko)}</div>
      <div class="order-answer" aria-label="내가 만든 문장">${it.built.length ? it.built.map((ti, pos) => `<button class="tok on" data-a="tok-del" data-i="${pos}" ${chk ? 'disabled' : ''}>${esc(it.tokens[ti])}</button>`).join('') : '<span class="muted">아래 단어를 순서대로 눌러 문장을 만드세요</span>'}</div>
      <div class="order-pool">${(() => { const sizes = it.groups || [it.tokens.length]; let k = 0;
        return sizes.map((sz, gi) => { const part = []; for (let x = 0; x < sz; x++, k++) { const ti = k; part.push(`<button class="tok" data-a="tok-add" data-i="${ti}" ${used.has(ti) || chk ? 'disabled' : ''}>${esc(it.tokens[ti])}</button>`); }
          return `<span class="tok-group"><span class="paren">(</span>${part.join('<span class="slash">/</span>')}<span class="paren">)${it.puncts && it.puncts[gi] ? esc(it.puncts[gi]) : ''}</span></span>`; }).join(''); })()}</div>
      ${chk ? `<div class="feedback ${chk.ok ? 'ok' : 'no'}">${chk.ok ? '정답!' : `정답: ${esc(it.w.en)}`}</div><button class="primary" data-a="next" data-autofocus style="min-width:160px">다음</button>`
        : `<div class="row" style="justify-content:center"><button class="small-btn" data-a="tok-reset" style="height:50px">다시</button>
          <button class="primary" data-a="order-check" style="min-width:160px" ${it.built.length === it.tokens.length ? '' : 'disabled'}>${st.mode === 'test' ? '다음' : '확인'}</button></div>`}
    </div></div>`;
  }
  if (st.mode === 'recall' || (st.mode === 'test' && it.type === 'mc')) {
    const dir = st.dir, q = promptOf(it.w, dir), ans = answerOf(it.w, dir), answered = st.mode === 'recall' && st.picked != null;
    return `<div class="study ${st.mode === "test" ? "blu" : ""}">${top}<div class="qcard">
      <div class="q ${dir === 'en' ? 'en' : st.sentence ? '' : 'ko'} ${q.length > 28 ? 'long' : ''}">${esc(q)}</div>
      <p>알맞은 ${dir === 'en' ? '뜻' : (st.sentence ? '문장' : '단어')}을 골라 주세요.</p><div class="opts">${it.options.map((op, j) => {
        let cls = ''; if (answered) { if (op === ans) cls = 'right'; else if (j === st.picked) cls = 'wrong'; }
        return `<button class="opt ${cls}" data-a="pick" data-i="${j}" ${answered ? 'disabled' : ''}>${esc(op)}</button>`; }).join('')}</div>
      ${answered && it.options[st.picked] !== ans ? '<button class="primary" data-a="next" data-autofocus style="min-width:160px">다음</button>' : ''}
    </div></div>`;
  }
  if (st.mode === 'match') {
    const tile = (side, x) => {
      const done = st.matched[x.i], picked = st.pick && st.pick.side === side && st.pick.i === x.i, miss = st.miss && st.miss[side] === x.i;
      return `<button class="tile ${side === 'l' ? 'en' : ''} ${done ? 'done' : ''} ${picked ? 'pick' : ''} ${miss ? 'miss' : ''}" data-a="tile" data-side="${side}" data-i="${x.i}" ${done ? 'disabled tabindex="-1"' : ''}>${esc(side === 'l' ? x.w.en : x.w.ko)}</button>`;
    };
    return `<div class="study">${top}<p class="help" style="margin:0;text-align:center">왼쪽 단어와 오른쪽 뜻을 차례로 눌러 짝을 맞추세요.</p>
      <div class="match"><div class="col">${st.left.map(x => tile('l', x)).join('')}</div><div class="col">${st.right.map(x => tile('r', x)).join('')}</div></div></div>`;
  }
  // 스펠 · 듣기 · 테스트 주관식
  const isSub = st.mode === 'test';
  const q = st.mode === 'listen' ? '' : isSub ? it.w.en : it.w.ko;
  const chk = st.checked;
  const lab = isSub ? '뜻을 쓰세요' : (st.sentence ? '영어 문장을 쓰세요' : '영어 철자를 쓰세요');
  return `<div class="study typing blu">${top}<div class="qcard">
    <div class="qmid">${st.mode === 'listen' ? `<button class="outline spk" data-a="speak" data-v="${esc(it.w.en)}" style="min-width:200px">${ICON.speaker} 다시 듣기</button>` : `<div class="q ${isSub ? 'en' : st.sentence ? '' : 'ko'} ${q.length > 28 ? 'long' : ''}">${esc(q)}</div>`}
      <label class="${chk ? 'sr' : 'say'}" for="ans">${lab}</label>${chk ? `<div class="feedback ${chk.ok ? 'ok' : 'no'}">${chk.ok ? '정답!' : `정답: ${esc(isSub ? it.w.ko : it.w.en)}`}</div>` : ''}</div>
    <form data-form="answer" class="ansform">
      <input id="ans" class="answer-input" name="ans" autocomplete="off" autocapitalize="off" autocorrect="off" enterkeyhint="${isSub ? 'next' : 'done'}" spellcheck="false" ${chk ? `disabled value="${esc(chk.input)}"` : 'data-autofocus'}>
      ${chk ? '<button class="primary" type="button" data-a="next" data-autofocus>다음</button>' : `<button class="primary" type="submit">${isSub ? '다음' : '확인'}</button>`}
    </form></div></div>`;
}
function resultView(st) {
  if (st.mode === 'test') {
    const ok = st.items.filter(x => x.ok).length, wrong = st.items.map((x, j) => ({ ...x, j })).filter(x => !x.ok);
    return `<div class="qcard"><div class="sub">맞은 문제</div><div class="result-score">${ok} / ${st.items.length}</div>
      ${wrong.length ? wrongRows(wrong.map(x => ({ en: x.w.en, ko: x.w.ko, given: x.given, more: x.type === 'sub' && !st.testId ? `<button class="small-btn" data-a="override" data-i="${x.j}">맞게 처리</button>` : '' }))) : '<div class="feedback ok">모두 맞혔어요!</div>'}
      <div class="help">${st.testId ? (againOf(st.testId, store.user.uid) ? `다시 본 점수예요. 시험 점수는 처음 본 ${(x => `${x.score} / ${x.total}`)(subOf(st.testId, store.user.uid))} 그대로예요. ` : '결과가 선생님께 전송됐어요. ') : ''}틀린 단어는 내일 복습 목록에 들어가요.</div>
      <div class="row" style="justify-content:center">${st.testId ? `<button class="small-btn" data-a="take-test" data-id="${st.testId}" style="height:50px">다시 보기</button>` : '<button class="small-btn" data-a="study" data-v="test" style="height:50px">다시 풀기</button>'}<button class="primary" data-a="study-quit" data-autofocus>${st.testId ? '시험 목록으로' : '세트로 돌아가기'}</button></div></div>`;
  }
  const label = st.mode === 'memo' ? `알아요 ${st.good}, 몰라요 ${st.bad}` : st.mode === 'match' ? '모두 맞췄어요!' : `맞힘 ${st.good}, 틀림 ${st.bad}`;
  return `<div class="qcard"><div class="result-score" style="font-size:36px">${label}</div>
    ${st.review && st.bad ? '<p>모르는 단어는 내일 다시 나와요.</p>' : ''}<div class="row" style="justify-content:center">${st.review ? '' : `<button class="small-btn" data-a="study" data-v="${st.mode}" style="height:50px">다시 하기</button>`}<button class="primary" data-a="study-quit" data-autofocus>${st.review ? '내 단어장으로' : '세트로 돌아가기'}</button></div></div>`;
}
async function finishTest(st) {
  st.done = true;
  st.items.forEach(x => record(x.w.sid || st.setId, x.w, x.ok, !!st.testId));
  const score = st.items.filter(x => x.ok).length;
  // 선생님이 낸 시험은 테스트 결과(submissions)에만 남기고, 연습 기록(results)에는 넣지 않아요
  if (!st.testId) try {
    st.resultId = await store.add('results', { uid: store.user.uid, name: store.user.name, classId: store.user.classId || null, setId: st.setId, setTitle: st.title, score, total: st.items.length, at: Date.now(), date: today() });
    if (isTeacher()) D.results.unshift({ id: st.resultId, uid: store.user.uid, name: store.user.name, setId: st.setId, setTitle: st.title, score, total: st.items.length, at: Date.now() });
  } catch (e) { toast('결과를 저장하지 못했어요: ' + e.message); }
  if (st.testId) {
    const sub = { testId: st.testId, uid: store.user.uid, name: store.user.name, classId: store.user.classId || null, score, total: st.items.length,
      answers: st.items.map(x => ({ ok: !!x.ok, given: String(x.given || '').slice(0, 200) })), at: Date.now() };
    const sid = `${st.testId}_${store.user.uid}_${sub.at}`;
    dropPaused(st.testId);
    try { await store.set('submissions', sid, sub); D.subs.push({ id: sid, ...sub }); }
    catch (e) { toast('시험 결과를 보내지 못했어요: ' + e.message); }
  }
}
function advance() {
  const st = S.study; st.i++; st.picked = null; st.checked = null; st.flipped = false;
  if (st.i >= st.items.length) {
    if (st.mode === 'test') { finishTest(st).then(render); return; }
    st.done = true;
  }
  render();
}

/* ───────── 종이 시험지 ───────── */
function makePaper(set, mix) {
  const ws = mix ? set.words : pool(set);
  if (!ws.length) { toast(mix ? '시험 볼 세트를 골라 주세요' : '선택한 구간·범위에 단어가 없어요'); return null; }
  const sentence = set.type === 'sentence';
  const n = itemCount(sentence, ws.length);
  const book = bookOf(set.bookId);
  const items = shuffle(ws).slice(0, n).map(w => (sentence ? { ...w, scr: scrambleGroups(w) } : w));
  return { setId: set.id, bookId: set.bookId, setIds: mix ? [...new Set(ws.map(w => w.sid || set.id))] : [set.id], mix: !!mix, back: mix ? 'quiz' : 'detail', sentence, title: mix ? set.title : sheetTitle(book, [set]), items, dir: S.opt.dir, cols: sentence ? (+S.opt.sshape || 1) : (+S.opt.shape || 2) };
}

// 단어 시험지: 한 쪽에 2단 25줄(50개), 3단 17줄(51개), 4단 13줄(52개). 왼쪽 단을 위에서 아래로 채워요
const WORD_ROWS = { 2: [25, 10], 3: [17, 14.7], 4: [13, 19.2] }; // [줄 수, 줄 높이 mm]
function wordPages(pp) {
  const cols = WORD_ROWS[pp.cols] ? pp.cols : 2, [R, h] = WORD_ROWS[cols], pages = [];
  for (let s = 0; s < pp.items.length; s += R * cols) {
    const n = Math.min(R * cols, pp.items.length - s), rows = Math.ceil(n / cols); // 마지막 쪽은 단마다 고르게 나눠요
    pages.push(Array.from({ length: cols }, (_, c) => Array.from({ length: Math.max(0, Math.min(rows, n - c * rows)) }, (_, k) => s + c * rows + k)));
  }
  return { cols, h, pages };
}
// 문장 시험지: 문제마다 실제 높이를 재서 쪽 사이에서 잘리지 않게 나누고, 단 안에서는 문제 사이 간격을 똑같이 벌려요
function sentenceLayout(pp, cell, head1, headN, ans = false) {
  const key = `v17${window.__nsrReady ? 'f' : ''}|${ans ? 'a' : 'q'}|${pp.cols}|${pp.items.length}`;
  pp._layouts = pp._layouts || {};
  if (pp._layouts[key]) return pp._layouts[key];
  const MM = 96 / 25.4, PAGE_H = 297 * MM, PAD_V = 9.5 * MM, MIN_GAP = pp.cols === 2 ? 14 : 9, MAX_GAP = 30, cols = pp.cols;
  const box = document.createElement('div');
  box.className = 'paper'; box.style.cssText = 'position:absolute;left:-10000px;top:0;width:210mm;visibility:hidden';
  box.innerHTML = `<section class="sheet sen page" style="height:auto">${head1(ans)}<div class="cols c${cols}"><div class="col">${pp.items.map((_, i) => cell(i, ans)).join('')}</div></div></section>
    <section class="sheet sen page" style="height:auto">${headN(ans, 1)}</section>`;
  document.body.appendChild(box);
  const secs = box.querySelectorAll('section');
  const brandH = 0;
  const hh = h => h.getBoundingClientRect().height + (parseFloat(getComputedStyle(h).marginBottom) || 0) + 2;
  const head = [hh(secs[0].querySelector('header')) + brandH, hh(secs[1].querySelector('header'))];
  const hs = [...secs[0].querySelectorAll('.cell')].map(e => e.getBoundingClientRect().height || 40);
  box.remove();
  const avail = pi => PAGE_H - PAD_V * 2 - (pi === 0 ? head[0] : head[1]);
  // cap 높이 안에서 단을 순서대로 채워 단 목록을 만들어요
  const pack = cap => {
    const columns = []; let cur = [], used = 0;
    const capOf = ci => Math.min(cap, avail(Math.floor(ci / cols)));
    for (let i = 0; i < hs.length; i++) {
      const need = used + (cur.length ? MIN_GAP : 0) + hs[i];
      if (cur.length && need > capOf(columns.length)) { columns.push(cur); cur = []; used = 0; }
      used += (cur.length ? MIN_GAP : 0) + hs[i]; cur.push(i);
    }
    if (cur.length) columns.push(cur);
    return columns;
  };
  // 1쪽부터 순서대로 가득 채워요 (앞 쪽을 먼저 채우고 남은 문제만 다음 쪽으로)
  const best = pack(Infinity);
  const pages = [];
  for (let ci = 0; ci < best.length; ci++) {
    const pi = Math.floor(ci / cols);
    if (!pages[pi]) pages[pi] = { cols: [] };
    const items = best[ci], used = items.reduce((t, i) => t + hs[i], 0);
    const gap = items.length > 1 ? Math.max(MIN_GAP, Math.min(MAX_GAP, (avail(pi) - used) / (items.length - 1))) : MAX_GAP;
    pages[pi].cols.push({ items, gap });
  }
  // 한 쪽 안의 문제 간격은 똑같이 맞춰요
  pages.forEach(pg => { const g = Math.min(...pg.cols.map(c => c.gap)); pg.cols.forEach(c => { c.gap = g; }); });
  pp._layouts[key] = pages;
  return pages;
}

const PAPER_BRAND = '<div class="plogo"><b>Mate<i>.</i></b><small>메이트영수 학원</small></div>';
// 글자 폭(한글은 두 칸)으로 재서, 긴 단어와 뜻은 글자를 조금 줄여 칸 안에 넣어요
const wideOf = s => [...String(s)].reduce((n, c) => n + (c.charCodeAt(0) > 0x1100 ? 1.8 : 1), 0);
const sizeOf = (s, a, b) => { const n = wideOf(s); return n > b ? 'xs' : n > a ? 'sm' : ''; };
function paperPages(pp, part = S.paperPart) { // part: 'q' 문제지만, 'a' 답지만, 없으면 둘 다
  if (pp.list) return pp.list.map(x => paperPages(x, part)).join('');
  const want = ans => !part || (part === 'a') === ans, total = pp.items.length;
  const title = (ans, no) => `<h1>${esc(pp.title)}${ans ? ' <span class="ans-tag">정답</span>' : ''}${no ? ` <small>${no}쪽</small>` : ''}</h1>`;
  const head = ans => `<header class="top"><div class="hrow">${PAPER_BRAND}${title(ans)}</div>
    <div class="info"><span>반</span><span>이름</span><span>날짜</span><span>점수<em>/ ${total}</em></span></div></header>`;
  const headN = (ans, pi) => `<header class="cont"><div class="hrow">${PAPER_BRAND}${title(ans, pi + 1)}</div></header>`;
  if (pp.sentence) {
    const per = pp.cols === 2 ? 47 : 92; // 답 한 줄에 들어가는 글자 수. 낱말이 잘리지 않게 채워 보고 꼭 필요한 만큼만 줄을 그어요(Haley: 줄이 너무 많지 않게)
    const linesOf = s => { let n = 1, w = 0; for (const x of s.split(' ')) { if (w && w + 1 + x.length > per) { n++; w = x.length; } else w += (w ? 1 : 0) + x.length; } return n; };
    const cell = (i, ans) => { const w = pp.items[i], og = groupsOf(w), groups = Array.isArray(w.scr[0]) ? w.scr : [w.scr];
      const full = groups.length > 1 && og.length === groups.length ? og.map(g => g.t.join(' ') + g.p).join(' / ') + (String(w.en).trim().match(/[.!?]+$/) || [''])[0] : String(w.en).replace(/\s*\/\s*/g, ' ').replace(/\s+/g, ' ').trim();
      return `<div class="cell"><span class="n">${i + 1}</span><div class="ko">${esc(w.ko)}</div><div class="scr">${groups.map((g, k) => `(&nbsp;${g.map(esc).join(' / ')}&nbsp;)${og.length === groups.length ? og[k].p : ''}`).join(' ')}</div>
        <div class="wls">${'<i></i>'.repeat(linesOf(full))}${ans ? `<span>${esc(full).replace(/ \/ /g, ' <b class="sl">/</b> ')}</span>` : ''}</div></div>`; };
    const pages = ans => sentenceLayout(pp, cell, head, headN, ans).map((pg, pi) => `<section class="sheet sen page${ans ? ' answers' : ''}">${pi === 0 ? head(ans) : headN(ans, pi)}
      <div class="cols c${pp.cols}">${pg.cols.map(c => `<div class="col" style="gap:${c.gap.toFixed(1)}px">${c.items.map(i => cell(i, ans)).join('')}</div>`).join('')}</div></section>`).join('');
    return `${want(false) ? pages(false) : ''}${want(true) ? pages(true) : ''}`;
  }
  const { cols, h, pages } = wordPages(pp), side = cols === 2;
  const wcell = (i, ans) => { const q = promptOf(pp.items[i], pp.dir), a = answerOf(pp.items[i], pp.dir);
    return `<div class="wr" style="height:${h}mm"><span class="n">${i + 1}</span><span class="q ${side ? sizeOf(q, 16, 38) : sizeOf(q, cols === 3 ? 26 : 18, cols === 3 ? 34 : 24)}"><i>${esc(q)}</i></span><span class="an ${ans ? sizeOf(a, side ? 48 : cols === 3 ? 52 : 38, side ? 62 : cols === 3 ? 70 : 56) : ''}"><i>${ans ? esc(a) : ''}</i></span></div>`; };
  const wpages = ans => pages.map((pg, pi) => `<section class="sheet page wpage${ans ? ' answers' : ''}">${pi === 0 ? head(ans) : headN(ans, pi)}
      <div class="wt ${side ? 'side' : 'stack'}" style="grid-template-columns:repeat(${cols},minmax(0,1fr))">${pg.map(col => `<div class="${col.length ? 'wc' : ''}">${col.map(i => wcell(i, ans)).join('')}</div>`).join('')}</div></section>`).join('');
  return `${want(false) ? wpages(false) : ''}${want(true) ? wpages(true) : ''}`;
}
// 종이 시험지 모양 (Haley가 고른 시안 1: 표. 동그라미 없이, 영어 단어는 가운데)
const PAPER_CSS = `@font-face{font-family:'MateLogo';font-weight:800;font-display:block;src:url('fonts/Pretendard-ExtraBold.subset.woff2') format('woff2')}
.paper{font-family:'Pretendard','Noto Sans KR','Apple SD Gothic Neo','Malgun Gothic',sans-serif;color:#111;font-size:11pt;line-height:1.3;word-break:keep-all;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.paper .sheet{background:#fff;width:210mm;height:297mm;padding:9.5mm 10mm;margin:0 auto 18px;box-sizing:border-box;display:flex;flex-direction:column;overflow:hidden}
.paper i,.paper em{font-style:normal}.paper header{flex:none;margin-bottom:4mm}
.paper .hrow{display:flex;align-items:flex-end;justify-content:space-between;gap:8mm;height:9mm}
.paper .plogo{display:flex;align-items:baseline;gap:2.2mm;flex:none;white-space:nowrap}.paper .plogo b{font-family:'MateLogo','Pretendard',sans-serif;font-weight:800;font-size:21pt;letter-spacing:-.6px;line-height:1;color:#14275a}.paper .plogo b i{color:#2f55e0}.paper .plogo small{font-size:9.5pt;font-weight:600;color:#4b5568}
.paper h1{margin:0;font-size:15pt;font-weight:600;line-height:1.25;text-align:right;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}.paper h1 small{font-size:10pt;font-weight:400;color:#555}.paper .ans-tag{color:#1f3fae}
.paper .info{display:grid;grid-template-columns:1fr 1.5fr 1fr 1.1fr;margin-top:3mm;border:.35mm solid #111;border-radius:1.5mm;overflow:hidden}.paper .info span{height:9mm;display:flex;align-items:center;padding:0 3mm;font-size:9.5pt;color:#444;border-left:.25mm solid #999}.paper .info span:first-child{border-left:0}.paper .info span:last-child{background:#eef1f8}.paper .info em{margin-left:auto;font-size:11pt;color:#111}
.paper .cont{border-bottom:.35mm solid #111;padding-bottom:2mm}
.paper .n{font-size:9pt;color:#555;text-align:center}
.paper .wt{display:grid;column-gap:6mm;align-items:start}.paper .wc{border-top:.45mm solid #111;border-bottom:.45mm solid #111}
.paper .wr{box-sizing:border-box;border-top:.2mm solid #b5b9c2}.paper .wr:first-child{border-top:0}.paper .side .wr:nth-child(5n+1):not(:first-child){border-top:.45mm solid #111}
.paper .side .wr{display:grid;grid-template-columns:7mm 38mm minmax(0,1fr);align-items:center}
.paper .q{font-size:11.5pt;font-weight:500;line-height:1.1;text-align:center;padding:0 1.5mm}.paper .q.sm{font-size:9.5pt}.paper .q.xs{font-size:8pt}
.paper .an{align-self:stretch;display:flex;align-items:center;border-left:.2mm solid #b5b9c2;padding:0 2mm;font-size:10pt;line-height:1.15;color:#1f3fae}.paper .an.sm{font-size:9pt}.paper .an.xs{font-size:8pt}
.paper .stack{column-gap:5mm}.paper .stack .wr{display:grid;grid-template-columns:6mm minmax(0,1fr) 6mm;grid-template-rows:minmax(6mm,auto) minmax(0,1fr);align-items:center;border-top:.35mm solid #111}.paper .stack .wr:first-child{border-top:0}
.paper .stack .q{padding:.4mm 0;overflow-wrap:anywhere}.paper .stack .an{grid-column:1/-1;border-left:0;border-top:.2mm solid #b5b9c2;justify-content:center;text-align:center}
.paper .cols{flex:1;min-height:0;display:grid;column-gap:8mm;align-items:start}.paper .cols.c1{grid-template-columns:minmax(0,1fr)}.paper .cols.c2{grid-template-columns:repeat(2,minmax(0,1fr))}.paper .col{display:flex;flex-direction:column;min-width:0}
.paper .sen.sheet{padding-inline:8mm}.paper .sen .cols{column-gap:6mm}.paper .sen .top{border-bottom:.45mm solid #111;padding-bottom:4mm}
.paper .cell{display:grid;grid-template-columns:8mm minmax(0,1fr);break-inside:avoid}.paper .cell>:not(.n){grid-column:2}.paper .cell>.wls{grid-column:1/-1}.paper .cell .n{font-size:11pt;font-weight:600;color:#111;text-align:left;grid-row:1}
.paper .ko{font-size:11pt;font-weight:500}.paper .scr{font-size:10.5pt;color:#333;margin-top:.6mm}.paper .c2 .ko{font-size:10.5pt}.paper .c2 .scr{font-size:10pt}
.paper .wls{position:relative}.paper .wls>i{display:block;height:9.5mm;box-sizing:border-box;border-bottom:.3mm solid #555}.paper .wls>span{position:absolute;left:1mm;right:0;top:1mm;font-size:11.5pt;line-height:9.5mm;color:#1f3fae}.paper .c2 .wls>span{font-size:10.5pt}.paper .sl{color:#c0392b;font-weight:400}
.paper.pdf .sheet{margin:0;height:296mm}
@media print{@page{size:A4;margin:0}.paper .sheet{margin:0;break-after:page}.paper .sheet:last-child{break-after:auto}}
`;
function paperView() {
  const pp = S.paper;
  return `<div class="study-top paptop"><button class="linkbtn" data-a="paper-close" style="font-size:14px">← ${pp.back === 'quiz' ? '시험 화면으로' : '세트로'} 돌아가기</button>
    <div class="papbtns">${pp.saved ? '' : '<button class="b" data-a="paper-new">셔플</button>'}<button class="b" data-a="paper-pdf">PDF</button>${[['q', '문제지'], ['a', '답지']].map(([v, n]) => `<button class="pickb" data-a="paper-part" data-v="${v}" aria-pressed="${S.paperPart === v}">${n}</button>`).join('')}<button class="b k" data-a="paper-print" data-autofocus>인쇄하기</button></div></div>
  <div class="paper paper-preview">${paperPages(pp)}</div>`;
}
const remix = (items, sentence) => { let out = shuffle(items); for (let k = 0; k < 9 && items.length > 1 && out[0] === items[0]; k++) out = shuffle(items);
  return sentence ? out.map(w => ({ ...w, scr: scrambleGroups(w) })) : out; };
// 만든 시험지는 열 때마다 새로 섞어서 보여 줘요(Haley). 섞은 순서는 인쇄하거나 PDF로 받을 때만 저장해요.
// 보기만 했을 때는 마지막에 뽑은 문제지와 목록의 "답지 인쇄"가 그대로 맞아요. fresh: 아직 문제지로 뽑지 않은, 지금 보이는 순서
const mixOpen = pp => { for (const x of papersOf(pp)) Object.assign(x, { items: remix(x.items, x.sentence), _layouts: {} }); pp.fresh = true; return pp; };
async function keepMix(pp) { if (pp.fresh) try { await Promise.all(papersOf(pp).map(savePaper)); saveSnap(); } catch (e) { console.error(e); toast('섞은 순서를 저장하지 못했어요. 문제지와 답지를 지금 함께 뽑아 주세요'); } }
async function printPaper(pp = S.paper, part = S.paperPart) {
  await loadPaperFonts(); try { await document.fonts.ready; } catch {}
  // 문제지를 인쇄할 때마다 문제 순서(문장은 배열 순서도)를 새로 섞고 저장해요. 답지만 인쇄할 때는 안 섞어서 마지막에 뽑은 문제지와 맞아요
  let saving = null;
  if (part === 'a') { if (pp.fresh) saving = Promise.all(papersOf(pp).map(savePaper)); if (saving) saving.catch(() => {}); }
  else {
    if (!pp.fresh) papersOf(pp).forEach(x => { x.items = remix(x.items, x.sentence); x._layouts = {}; }); // 방금 연 시험지는 보이는 그대로 한 번
    pp.fresh = false;
    saving = Promise.all(papersOf(pp).map(savePaper));
    saving.catch(() => {});
    if (S.screen === 'paper') render();
  }
  let root = document.getElementById('print-root');
  if (!root) { root = document.createElement('div'); root.id = 'print-root'; document.body.appendChild(root); }
  root.innerHTML = `<div class="paper">${paperPages(pp, part)}</div>`;
  try { window.print(); } catch { toast('이 화면에서는 인쇄가 막혀 있어요. "파일로 받기"로 받아서 인쇄해 주세요.'); }
  if (saving) try { await saving; saveSnap(); } catch (e) { console.error(e); toast('섞은 순서를 저장하지 못했어요. 답지도 지금 인쇄해 주세요'); }
}
// 시험지를 A4 PDF 파일로 받기 (html2pdf.js를 처음 누를 때 불러와요)
let h2pLoading = null;
function loadHtml2Pdf() {
  if (window.html2pdf) return Promise.resolve(window.html2pdf);
  if (!h2pLoading) h2pLoading = new Promise((ok, no) => {
    const sc = document.createElement('script');
    sc.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js';
    sc.onload = () => ok(window.html2pdf); sc.onerror = () => { h2pLoading = null; no(new Error('PDF 도구를 불러오지 못했어요')); };
    document.head.appendChild(sc);
  });
  return h2pLoading;
}
async function pdfPaper() {
  const pp = S.paper; if (!pp) return;
  keepMix(pp);
  toast('PDF를 만드는 중이에요…');
  try {
    const h2p = await loadHtml2Pdf(); try { await document.fonts.ready; } catch {}
    const box = document.createElement('div');
    box.style.cssText = 'position:fixed;left:-10000px;top:0;width:210mm;background:#fff';
    box.innerHTML = `<div class="paper pdf">${paperPages(pp)}</div>`;
    document.body.appendChild(box);
    // 인쇄 화면과 똑같게: 시험지 한 쪽(section)씩 그대로 그려서 PDF 한 쪽에 넣어요
    // 쪽마다 .paper로 감싸야 시험지 모양(CSS)이 그대로 유지돼요
    const sheets = [...box.querySelectorAll('.sheet')].map(sh => { const w = document.createElement('div'); w.className = 'paper pdf'; w.appendChild(sh.cloneNode(true)); box.appendChild(w); return w; });
    box.firstElementChild.style.display = 'none';
    const opt = {
      margin: 0, filename: `${S.paperPart === 'q' ? '[문제지] ' : S.paperPart === 'a' ? '[답지] ' : ''}${pp.title.replace(/[\\/:*?"<>|]/g, ' ')} 시험지.pdf`,
      image: { type: 'jpeg', quality: 0.95 }, html2canvas: { scale: 2, useCORS: true, backgroundColor: '#ffffff', scrollY: 0 },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }, pagebreak: { mode: [] },
    };
    let worker = h2p().set(opt).from(sheets[0]).toPdf();
    for (const sh of sheets.slice(1)) worker = worker.get('pdf').then(pdf => { pdf.addPage(); }).from(sh).toContainer().toCanvas().toPdf();
    await worker.save();
    box.remove();
    toast('PDF 파일을 받았어요');
  } catch (e) {
    toast('PDF를 만들지 못했어요. "인쇄하기"에서 "PDF로 저장"을 골라 주세요.');
  }
}
// Test·Mbest 기록을 A4 PDF로 받기 (Haley가 고른 시안 2). 내용은 demo.js의 testDoc·mbestDoc, 모양은 style.css의 .rpt
// 줄을 하나씩 넣어 보고 넘치면 다음 쪽으로 보내요. 쪽마다 표의 맨 윗칸이 다시 나와요
function recPages(box, d) {
  const S2 = []; let cur, tb, seen;
  const page = () => { cur = document.createElement('div'); cur.className = 'rpt'; cur.innerHTML = `<div class="rs"><div class="ph">${d.logo}<span>${S2.length ? `${d.name}, ${d.meta}, ` : ''}${d.title}</span></div>${S2.length ? '' : `<div class="who"><b>${d.name}</b><span>${d.meta}</span><i>${d.period}</i></div>${d.cards.length ? `<div class="sum">${d.cards.join('')}</div>` : ''}${d.rows.length ? '' : '<p>아직 기록이 없어요.</p>'}`}<div class="pf"><span>메이트영수</span><span></span></div></div>`; box.appendChild(cur); S2.push(cur); tb = null; };
  const table = () => { cur.querySelector('.pf').insertAdjacentHTML('beforebegin', `<table>${d.cols}<thead style="background:${d.tint}">${d.head}</thead></table>`); tb = cur.querySelector('table'); seen = {}; };
  // 책 이름은 그 쪽에서 처음 나오거나 바로 위와 책이 다를 때만 적어요
  const put = r => { const g = document.createElement('tbody'); g.innerHTML = r; g.querySelectorAll('small[data-c]').forEach(e => { const c = e.dataset.c, t = e.textContent; if (seen[c] === t) e.remove(); seen[c] = t; }); tb.appendChild(g); return g; };
  const over = () => tb.getBoundingClientRect().bottom > cur.querySelector('.pf').getBoundingClientRect().top - 14;
  page();
  for (const r of d.rows) {
    if (!tb) table();
    const g = put(r);
    if (over() && (tb.tBodies.length > 1 || S2.length === 1)) { g.remove(); if (!tb.tBodies.length) tb.remove(); page(); table(); put(r); }
  }
  S2.forEach((s, n) => { s.querySelector('.pf span:last-child').textContent = `${n + 1} / ${S2.length}`; });
  return S2;
}
// PDF로 그릴 때 SVG 로고가 까맣게 나와서 그림으로 바꿔 둬요
async function logoImg() {
  const d = document.createElement('div'); d.innerHTML = LOGO; const sv = d.querySelector('svg'); sv.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); sv.setAttribute('width', 1212); sv.setAttribute('height', 290); sv.setAttribute('color', '#1a1a1a');
  const im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(sv)); await im.decode();
  const c = document.createElement('canvas'); c.width = 1212; c.height = 290; c.getContext('2d').drawImage(im, 0, 0, 1212, 290);
  return `<img class="lg" alt="MATE" src="${c.toDataURL('image/png')}">`;
}
async function pdfDoc(doc, filename) {
  toast('PDF를 만드는 중이에요…');
  const box = document.createElement('div'); box.style.cssText = 'position:fixed;left:-10000px;top:0;width:210mm';
  try {
    const h2p = await loadHtml2Pdf(); try { await allFonts('IBM Plex Sans KR', [400, 600]); await document.fonts.ready; } catch {}
    document.body.appendChild(box);
    const P = recPages(box, { ...doc, logo: await logoImg() }), opt = { margin: 0, filename: filename.replace(/[\\/:*?"<>|]/g, ' '), image: { type: 'jpeg', quality: .93 }, html2canvas: { scale: 2.5, backgroundColor: '#ffffff', scrollY: 0 }, jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }, pagebreak: { mode: [] } };
    let w = h2p().set(opt).from(P[0]).toPdf();
    for (const p of P.slice(1)) w = w.get('pdf').then(pdf => { pdf.addPage(); }).from(p).toContainer().toCanvas().toPdf();
    await w.save();
    toast('PDF 파일을 받았어요');
  } catch (e) { console.error(e); toast('이 화면에서는 PDF를 만들지 못했어요'); }
  box.remove();
}
function downloadPaper() {
  const pp = S.paper;
  const html = `<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>${esc(pp.title)} 시험지</title>
<style>body{margin:0;background:#eee}${PAPER_CSS}.pbtn{position:fixed;right:16px;bottom:16px;padding:12px 18px;font-size:15px;border:0;border-radius:10px;background:#14248F;color:#fff;cursor:pointer}@media print{body{background:#fff}.pbtn{display:none}}</style></head>
<body><button class="pbtn" onclick="print()">인쇄하기</button><div class="paper">${paperPages(pp)}</div><script>addEventListener('load',()=>setTimeout(()=>print(),300))<\/script></body></html>`;
  const url = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url; link.download = `${pp.title.replace(/[\\/:*?"<>|]/g, ' ')} 시험지.html`;
  document.body.appendChild(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  toast('시험지 파일을 받았어요. 열면 인쇄 창이 바로 떠요.');
}


/* ───────── 학생에게 내는 시험 ───────── */
const QTYPE_NAME = { mc: '객관식', sub: '주관식', mix: '객관식 + 주관식', order: '순서 배열' };
function assignSource() {
  const a = S.assign;
  if (a.mix) return mixSet();
  const set = setOf(a.setId); if (!set) return null;
  return { ...set, words: rangeWords(set).map(w => ({ ...w, sid: set.id })) };
}
function assignCount(src) {
  const sen = src.type === 'sentence', n = src.words.length;
  return itemCount(sen, n);
}
function assignView() {
  const a = S.assign, src = assignSource();
  if (!src) return '<div class="empty">세트를 찾을 수 없어요.</div>';
  const sen = src.type === 'sentence', qt = sen ? 'order' : S.opt.qtype;
  const setIds = a.mix ? S.quiz.sel : [a.setId];
  const preset = new Set(D.sets.filter(x => setIds.includes(x.id)).flatMap(x => x.classIds));
  const n = assignCount(src);
  return `<div><button class="linkbtn" data-a="assign-close" style="font-size:14px">← 돌아가기</button></div>
  <div class="ph" style="margin-top:-12px"><h1>학생들에게 시험 내기</h1></div>
  <form class="form" data-form="assign-test">
    <label>시험 이름<input class="input" name="title" required maxlength="60" value="${esc(src.title + ' 시험')}"></label>
    <div class="box" style="display:flex;flex-direction:column;gap:12px">
      <div class="field-label">시험 볼 반</div>
      ${D.classes.length ? `<div class="classgrid">${D.classes.map(c => `<label class="${preset.has(c.id) ? 'on' : ''}"><input type="checkbox" name="classIds" value="${c.id}" ${preset.has(c.id) ? 'checked' : ''}>${esc(clsName(c))}</label>`).join('')}</div>`
        : '<div class="help">반이 없어요. 관리 메뉴에서 먼저 반을 만들어 주세요.</div>'}
    </div>
    <div class="box help" style="line-height:1.8">
      <b style="color:#222">${n}문항</b> · ${QTYPE_NAME[qt] || qt}${sen ? '' : ` · ${S.opt.dir === 'en' ? '단어 → 뜻' : '뜻 → 단어'}`}${!a.mix && partsOf(setOf(a.setId)) ? ` · ${S.opt.parts}구간 중 ${S.opt.range + 1}구간` : ''}<br>
      ${sen ? '문항 수는' : '문항 수·유형·방향은'} 앞 화면에서 고른 대로 나가요. 같은 반 학생들은 모두 같은 문제를 풀고, 여러 번 다시 볼 수 있어요.
    </div>
    <div class="err">${esc(S.formErr)}</div>
    <div class="row"><button class="primary" type="submit" style="height:44px">시험 내기</button><button class="small-btn" type="button" data-a="assign-close" style="height:44px">취소</button></div>
  </form>`;
}
async function createAssigned(fd) {
  const src = assignSource(); if (!src) return;
  const classIds = fd.getAll('classIds');
  if (!classIds.length) { S.formErr = '시험 볼 반을 하나 이상 골라 주세요.'; return render(); }
  const sen = src.type === 'sentence', qt = sen ? 'order' : S.opt.qtype;
  const picked = shuffle(src.words).slice(0, assignCount(src));
  if (!picked.length) { S.formErr = '문제로 낼 단어가 없어요.'; return render(); }
  const types = qt === 'mix' ? shuffle(picked.map((_, i) => (i % 2 ? 'sub' : 'mc'))) : picked.map(() => qt);
  const items = picked.map((w, i) => ({ en: w.en, ko: w.ko, sid: w.sid, ...orderPart(w), type: types[i],
    ...(types[i] === 'mc' ? { options: makeOptions(w, src, S.opt.dir) } : {}) }));
  const doc = { title: String(fd.get('title')).trim(), classIds, setIds: [...new Set(picked.map(w => w.sid))], kind: sen ? 'sentence' : 'word',
    dir: S.opt.dir, qtype: qt, items, createdAt: Date.now(), by: store.user.name, ...whenOf() };
  S.formErr = '';
  await guarded(async () => {
    const id = await store.add('tests', doc);
    D.tests.unshift({ id, ...doc });
    S.screen = S.assign.back || 'detail'; S.assign = null;
    toast(`${classIds.map(id => (D.classes.find(c => c.id === id) || {}).name).filter(Boolean).join(', ')}에 시험을 냈어요`);
    render();
  });
}
const targetsOf = (t, students) => (t.studentIds && t.studentIds.length ? students.filter(s => t.studentIds.includes(s.id)) : students);
const attemptsOf = (testId, uid) => D.subs.filter(x => x.testId === testId && x.uid === uid).sort((a, b) => (a.at || 0) - (b.at || 0));
const subOf = (testId, uid) => attemptsOf(testId, uid)[0]; // 처음 본 점수가 진짜 점수예요 (Haley). 다시 본 점수는 옆에 작게만
const againOf = (testId, uid) => { const a = attemptsOf(testId, uid); return a.length > 1 ? a[a.length - 1] : null; };
const againTxt = (testId, uid) => { const x = againOf(testId, uid); return x ? `<span class="again2">다시 ${x.score}/${x.total}</span>` : ''; };
// 틀린 문제와 내가 쓴 답 (시험이 끝난 화면과 끝난 시험에서 같이 써요)
const wrongRows = L => `<div class="result-list">${L.map(x => `<div><span class="en">${esc(x.en)}</span><span style="flex:1">${esc(x.ko)}<br><span class="muted">내 답: ${esc(x.given || '(빈칸)')}</span></span>${x.more || ''}</div>`).join('')}</div>`;
// 보다가 나간 시험은 기기에 따로 보관해서 나중에 이어서 보기
const pausedKey = () => 'mate-words-paused-' + (store.user ? store.user.uid : '');
function loadPaused() { try { return JSON.parse(localStorage.getItem(pausedKey())) || {}; } catch { return {}; } }
function savePaused(p) { try { localStorage.setItem(pausedKey(), JSON.stringify(p)); } catch {} }
// 보관할 이름: 낸 시험은 시험마다, 혼자 하는 공부는 세트·방법·설정마다 따로 (여러 세트를 섞은 것은 새로고침만 이어져요)
const studyKey = st => (st.testId ? st.testId : st.review ? 'review' : st.key || null);
const studySig = (setId, mode) => { const o = S.opt, sen = (setOf(setId) || {}).type === 'sentence', test = mode === 'test', t = isTeacher();
  return ['p', setId, mode, o.dir, ...(test ? [sen ? 'order' : o.qtype] : []), ...(test && !t ? [] : [o.range >= 0 ? `${o.parts}-${o.range}` : o.range, o.scope]), ...(test && t ? [sen ? o.scount : o.count] : [])].join('|'); };
const studyPos = st => (st.mode === 'match' ? [st.round * 6 + Object.keys(st.matched).length, st.all.length] : [st.i, st.items.length]);
// 맞힌 직후(다음으로 넘어가기 전)에 나갔으면 다음 문제로 넘겨 둬요. 남은 문제가 없으면 false
function settle(st) {
  if (st.done || st.mode === 'match') return true;
  const it = st.items[st.i];
  if (it && st.mode === 'recall' && st.picked != null && it.options[st.picked] === answerOf(it.w, st.dir)) { st.i++; st.picked = null; }
  return st.i < st.items.length;
}
function keepStudy() {
  const st = S.study, key = st && studyKey(st); if (!key) return false;
  const p = loadPaused();
  if (st.done) { if (p[key]) { delete p[key]; savePaused(p); } return false; }
  if (!st.testId && !studyPos(st)[0] && !st.checked && st.picked == null) return false;
  st.day = today(); delete p[key]; p[key] = st;
  const mine = Object.keys(p).filter(k => k.startsWith('p|')); mine.slice(0, Math.max(0, mine.length - 40)).forEach(k => delete p[k]); // 오래된 것부터 지워요
  savePaused(p); return true;
}
const pauseTest = keepStudy;
// 이어서 할 공부. 그 사이에 세트의 단어가 바뀌었으면 처음부터 해요
function pausedStudy(setId, mode, p = loadPaused()) {
  const st = p[studySig(setId, mode)], set = setOf(setId); if (!st || !set) return null;
  const has = new Set(set.words.map(w => w.en + '\n' + w.ko));
  return (st.all || st.items).every(x => { const w = x.w || x; return has.has(w.en + '\n' + w.ko); }) && settle(st) ? st : null;
}
function resumeStudy(st) { delete st.spokenFor; S.study = st; S.screen = 'study'; window.scrollTo({ top: 0 }); toast('보던 곳부터 이어서 해요'); render(); }
function dropPaused(testId) { const p = loadPaused(); if (p[testId]) { delete p[testId]; savePaused(p); } }
function startAssigned(id) {
  const t = D.tests.find(x => x.id === id); if (!t) return;
  if (ended(t)) return toast('마감한 시험이에요');
  if (soon(t)) return toast(`${mdDay(t.from)}부터 볼 수 있어요`);
  const saved = loadPaused()[id];
  if (saved) { dropPaused(id); S.study = saved; S.screen = 'study'; window.scrollTo({ top: 0 }); toast('보던 곳부터 이어서 봐요'); return render(); }
  const st = { mode: 'test', setId: '__test', testId: t.id, title: t.title, sentence: t.kind === 'sentence', back: 'tests', i: 0, done: false, good: 0, bad: 0, dir: t.dir,
    items: t.items.map(x => { const w = { en: x.en, ko: x.ko, sid: x.sid, ...orderPart(x) };
      return { w, type: x.type, options: x.options || null, ...(x.type === 'order' ? scrambleItem(w) : { tokens: null }), built: [] }; }) };
  S.study = st; S.screen = 'study'; window.scrollTo({ top: 0 }); render();
}
function myTestsView() {
  const f = S.testFilter || 'todo', uid = store.user.uid, paused = loadPaused();
  const wait = D.tests.filter(t => !ended(t) && !subOf(t.id, uid)), todo = wait.filter(t => !soon(t)), later = wait.filter(soon).sort((a, b) => a.from.localeCompare(b.from)), done = D.tests.filter(t => subOf(t.id, uid));
  const bookName = t => { const st = setOf((t.setIds || [])[0]), b = st && bookOf(st.bookId), c = b && catOf(b.categoryId); return b ? `${c ? c.name + ' ' : ''}${bkFull(b)}, ` : ''; };
  const go = (t, again) => paused[t.id] ? `이어서 보기 (${paused[t.id].i + 1} / ${paused[t.id].items.length})` : again ? '다시 보기' : '시험 시작하기';
  return `<h1 class="sr">시험 보기</h1>
  <div class="optset two-up" role="group" aria-label="시험 종류">${[['todo', '볼 시험', todo], ['done', '끝난 시험', done]].map(([v, n, l]) => `<button class="pickb" data-a="test-filter" data-v="${v}" aria-pressed="${f === v}">${n} ${l.length}</button>`).join('')}</div>
  ${f === 'done' ? done.map(t => { const x = subOf(t.id, uid);
      const on = S.mtOpen === t.id, bad = (x.answers || []).map((a, i) => ({ ...t.items[i], given: a.given, ok: a.ok })).filter(q => q.en && !q.ok);
      return `<section class="donebox"><div class="donerow"><button class="dopen" data-a="mt-open" data-id="${t.id}" aria-expanded="${on}" title="틀린 단어 보기">${pgBar(x.score, x.total, `<b class="num">${esc(t.title)}</b><span class="dsub">${x.score === x.total ? '모두 맞혔어요' : `틀린 ${t.kind === 'sentence' ? '문장' : '단어'} ${bad.length}개`}${againTxt(t.id, uid)}</span>`, `${x.score} / ${x.total}`, 'blue')}${chev('m6 9 6 6 6-6')}</button>${ended(t) ? '<span class="mut sm">마감</span>' : `<button class="b" data-a="take-test" data-id="${t.id}" aria-label="${esc(t.title)} ${go(t, true)}">${go(t, true)}</button>`}</div>${on ? (bad.length ? wrongRows(bad) : '<p class="donenone">틀린 것이 없어요.</p>') : ''}</section>`; }).join('') || '<div class="empty">아직 끝낸 시험이 없어요.</div>'
    : (todo.map(t => `<section class="todo"><h2 class="num">${esc(t.title)}</h2><p>${esc(bookName(t))}${t.items.length}문항${t.until ? `<br><b>${mdDay(t.until)}까지</b>` : ''}</p><button class="primary" data-a="take-test" data-id="${t.id}">${go(t)}</button></section>`).join('') || (later.length ? '' : '<div class="empty">지금 볼 시험이 없어요.</div>'))
      + later.map(t => `<section class="todo later"><h2 class="num">${esc(t.title)}</h2><p>${esc(bookName(t))}${t.items.length}문항<br><b>${mdDay(t.from)}부터 볼 수 있어요</b></p></section>`).join('')}`;
}
function testReportView() {
  const t = D.tests.find(x => x.id === S.reportTestId);
  if (!t) return '<div class="empty">시험을 찾을 수 없어요.</div>';
  const inQuiz = S.view !== 'classes', c = D.classes.find(x => x.id === S.classId); // 시험 만드는 화면에서 열면 시험을 받은 반을 모두 봐요
  const students = targetsOf(t, D.students.filter(s => (inQuiz ? t.classIds.includes(s.classId) : s.classId === (c && c.id))));
  const subs = students.map(s => subOf(t.id, s.id)).filter(Boolean); // 학생마다 처음 본 점수 기준
  const avg = subs.length ? Math.round(subs.reduce((a, x) => a + pct(x.score, x.total), 0) / subs.length) : 0;
  const qstat = t.items.map((it, i) => { const ans = subs.map(x => x.answers && x.answers[i]).filter(Boolean); const ok = ans.filter(a => a.ok).length;
    const who = subs.filter(x => x.answers && x.answers[i] && !x.answers[i].ok).map(x => x.name);
    return { it, i, ok, n: ans.length, who, rate: ans.length ? pct(ok, ans.length) : null, wrongs: [...new Set(ans.filter(a => !a.ok).map(a => a.given).filter(Boolean))].slice(0, 3) }; });
  const sorted = [...qstat].sort((a, b) => (a.rate ?? 101) - (b.rate ?? 101));
  return `<div><button class="linkbtn" data-a="report-close" style="font-size:14px">← ${S.view === 'given' ? '시험으로' : inQuiz ? '시험 만들기로' : esc(c ? clsName(c) : '반') + '으로'}</button></div>
  <div class="ph" style="margin-top:-12px"><div><h1>${esc(t.title)}</h1><div class="sub" style="margin-top:10px">${t.items.length}문항 · ${QTYPE_NAME[t.qtype] || ''} · ${spanOf(t)} · ${t.studentIds && t.studentIds.length ? `대상 학생 ${t.studentIds.length}명` : '반 전체'}</div></div>
    <button class="small-btn danger" data-a="test-del" data-id="${t.id}">시험 삭제</button></div>
  <div class="stats">
    <div class="stat-card"><span>응시한 학생</span><b>${subs.length} / ${students.length}명</b></div>
    <div class="stat-card"><span>평균 정답률</span><b>${subs.length ? avg + '%' : '—'}</b></div>
    <div class="stat-card"><span>최고 / 최저</span><b>${subs.length ? `${Math.max(...subs.map(x => x.score))} / ${Math.min(...subs.map(x => x.score))}점` : '—'}</b></div>
  </div>
  <section><h2 style="margin-bottom:12px">학생별 결과</h2>
    ${students.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>이름</th><th>점수</th><th>정답률</th><th>다시 본 점수</th><th>본 날</th><th>틀린 문제</th></tr></thead><tbody>
      ${students.map(st => { const all = attemptsOf(t.id, st.id), x = all[0], re = againOf(t.id, st.id);
        return `<tr><td><b>${esc(st.name)}</b></td>${x ? `<td class="pct">${x.score} / ${x.total}</td><td class="pct" style="color:${pct(x.score, x.total) >= 80 ? 'var(--ok)' : pct(x.score, x.total) < 50 ? 'var(--bad)' : 'inherit'}">${pct(x.score, x.total)}%</td>
          <td class="muted">${re ? `${re.score} / ${re.total}${all.length > 2 ? ` (${all.length - 1}번)` : ''}` : ''}</td><td class="muted">${fmtDate(x.at)}</td>
          <td class="wrong-cell">${(() => { const w = (x.answers || []).map((a, i) => ({ a, it: t.items[i] })).filter(o => o.it && !o.a.ok);
            return w.length ? w.map(o => `<span class="wrong-chip" title="정답: ${esc(o.it.type === 'order' || (t.dir === 'ko' && o.it.type !== 'sub') ? o.it.en : o.it.ko)}">${esc(o.it.en)}${o.a.given ? `<small>${esc(o.a.given)}</small>` : '<small>(빈칸)</small>'}</span>`).join('') : '<span style="color:var(--ok);font-weight:700">모두 정답</span>'; })()}</td>`
          : '<td class="muted" colspan="5">아직 안 봤어요</td>'}</tr>`; }).join('')}
    </tbody></table></div>` : '<div class="help">이 반에 학생이 없어요.</div>'}
  </section>
  <section><h2 style="margin-bottom:12px">문항별 정답률 <span class="help">처음 본 답 기준, 낮은 순</span></h2>
    <div class="tbl-wrap"><table class="tbl"><thead><tr><th>#</th><th>문제</th><th>정답</th><th>정답률</th><th>틀린 학생</th><th>많이 쓴 오답</th></tr></thead><tbody>
      ${sorted.map(q => `<tr><td class="muted">${q.i + 1}</td><td>${esc(q.it.type === 'order' || (t.dir === 'ko' && q.it.type !== 'sub') ? q.it.ko : q.it.en)}</td><td>${esc(q.it.type === 'order' || (t.dir === 'ko' && q.it.type !== 'sub') ? q.it.en : q.it.ko)}</td>
        <td class="pct" style="color:${q.rate == null ? '#999' : q.rate >= 80 ? 'var(--ok)' : q.rate < 50 ? 'var(--bad)' : 'inherit'}">${q.rate == null ? '—' : `${q.rate}% <span class="muted" style="font-weight:400">(${q.ok}/${q.n})</span>`}</td>
        <td style="white-space:normal;max-width:220px">${q.who.map(esc).join(', ') || '<span class="muted">—</span>'}</td>
        <td class="muted">${q.wrongs.map(esc).join(', ') || ''}</td></tr>`).join('')}
    </tbody></table></div>
  </section>`;
}


/* ───────── 반에서 테스트 내기 ───────── */
const ctSets = () => D.sets.filter(x => S.ct.sel.includes(x.id)).sort(byOrder);
const ctEach = () => !!S.ct.each && S.ct.sel.length > 1; // 세트마다 시험을 따로 (세트가 하나면 똑같아서 그냥 하나)
function ctSource() {
  const sets = ctSets();
  if (!sets.length) return null;
  const book = bookOf(sets[0].bookId);
  const range = rangeTitle(sets);
  return { id: '__ct', bookId: sets[0].bookId, type: S.ct.kind, title: sheetTitle(book, sets) || range, words: sets.flatMap(x => x.words.map(w => ({ ...w, sid: x.id }))) };
}
// 반 전체나 그 반 학생 누구에게든 배정된 세트
const inCls = (x, cid) => x.classIds.includes(cid) || D.students.some(s => s.classId === cid && sees(x, s));
// 고른 세트가 몇 명에게만 배정돼 있으면 그 학생들을 골라 둬요. 선생님이 대상을 직접 고르면 그대로 둬요
function ctWho() {
  const ct = S.ct; if (ct.hand) return; const L = ctSets(), all = D.students.filter(s => s.classId === ct.classId), on = all.filter(s => L.every(x => sees(x, s)));
  const some = L.length && on.length && on.length < all.length; ct.target = some ? 'pick' : 'all'; ct.stu = some ? on.map(s => s.id) : [];
}
function classTestView() {
  const ct = S.ct, c = D.classes.find(x => x.id === ct.classId), o = S.opt, sen = ct.kind === 'sentence';
  const classStudents = D.students.filter(st => st.classId === ct.classId);
  const mine = bookId => setsOfBook(bookId).filter(x => inCls(x, c.id)); // 이 반에 배정된 세트만
  const cats = D.cats.filter(cat => booksOfCat(cat.id).some(bk => mine(bk.id).length));
  const cat = cats.find(x => x.id === ct.cat);
  const books = cat ? booksOfCat(cat.id).filter(bk => mine(bk.id).length) : [];
  const bk = books.find(x => x.id === ct.book);
  const all = bk ? mine(bk.id) : [], hasSen = all.some(x => x.type === 'sentence'), hasWord = all.some(x => x.type !== 'sentence');
  const list = all.filter(x => (x.type === 'sentence') === sen);
  const src = ctSource(), n = src ? assignCount(src) : 0, each = !!src && ctEach();
  const chip = (a, v, label, on) => `<button type="button" class="chip sq ${on ? 'on' : ''}" data-a="${a}" data-v="${v}" style="flex:1;text-align:center;white-space:nowrap" aria-pressed="${on}">${label}</button>`;
  return `<div><button class="linkbtn" data-a="ct-close" style="font-size:14px">← ${ct.gv ? '시험 목록으로' : esc(clsName(c)) + '으로'}</button></div>
  <div class="ph" style="margin-top:-12px"><h1>${ct.gv ? '' : esc(clsName(c)) + ' '}시험 내기</h1></div>
  <section class="box ctop">${ct.gv ? `<label>시험 볼 반<select class="select" data-ch="ct-cls">${classOpts(c.id)}</select></label>` : ''}<div class="when">${whenFields()}</div></section>
  <section class="box"><h2 style="margin-bottom:12px">시험 범위</h2>
    ${cats.length ? `<div class="ctpick"><label>목록<select class="select" data-ch="ct-cat">${cat ? '' : '<option value="">목록 고르기</option>'}${cats.map(x => `<option value="${x.id}" ${cat && cat.id === x.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>
      <label>책<select class="select" data-ch="ct-book" ${cat ? '' : 'disabled'}>${bk ? '' : `<option value="">${cat ? '책 고르기' : '목록 먼저 고르기'}</option>`}${books.map(x => `<option value="${x.id}" ${bk && bk.id === x.id ? 'selected' : ''}>${esc(bkName(x))}</option>`).join('')}</select></label>
      <div class="cteach"><div class="field-label" id="cteach-l">세트를 여러 개 고르면</div><div class="segs" role="group" aria-labelledby="cteach-l"><button class="seg ${ct.each ? '' : 'on'}" data-a="ct-each" data-v="" aria-pressed="${!ct.each}">시험 1개로 합치기</button><button class="seg ${ct.each ? 'on' : ''}" data-a="ct-each" data-v="1" aria-pressed="${!!ct.each}">세트별로 1개씩</button></div></div></div>
    ${bk ? `<div class="ctsets ${hasSen && hasWord ? 'both' : ''}"><div class="row" style="margin:16px 0 8px;justify-content:space-between"><div class="row ctk" style="gap:0"><span class="field-label">세트</span>
        ${hasSen && hasWord ? `<div class="segs compact"><button class="seg ${!sen ? 'on' : ''}" data-a="ct-kind" data-v="word">단어 세트</button><button class="seg ${sen ? 'on' : ''}" data-a="ct-kind" data-v="sentence">문장 세트</button></div>` : ''}</div>
        <button class="linkbtn" data-a="ct-all" style="font-size:13px">모두 선택</button></div>
      <div class="classgrid">${list.map(x => { const on = ct.sel.includes(x.id);
        return `<label class="${on ? 'on' : ''}"><input type="checkbox" data-ch="ct-set" data-id="${x.id}" ${on ? 'checked' : ''}>${esc(x.title)}</label>`; }).join('')}</div></div>` : ''}
    ${src ? `<div class="help" style="margin-top:12px">${ct.sel.length}세트 · ${src.words.length}${sen ? '문장' : '단어'} 선택됨${each ? ` · 시험 ${ct.sel.length}개로 따로 나가요` : ''}</div>` : ''}` : '<div class="help">이 반에 배정된 세트가 없어요. 세트 메뉴의 "반에 배정"에서 먼저 세트를 배정해 주세요.</div>'}
    <div class="help" style="margin-top:10px">이 반이나 이 반 학생에게 배정된 세트만 보여요.</div>
  </section>
  <section class="box"><div class="row" style="gap:12px;margin-bottom:12px"><h2>대상 학생</h2>
      <div class="segs compact"><button class="seg ${ct.target !== 'pick' ? 'on' : ''}" data-a="ct-target" data-v="all">반 전체</button><button class="seg ${ct.target === 'pick' ? 'on' : ''}" data-a="ct-target" data-v="pick">학생 선택</button></div></div>
    ${ct.target === 'pick' ? (classStudents.length ? `<div class="row" style="justify-content:flex-end;margin-bottom:8px"><button class="linkbtn" data-a="ct-stu-all" style="font-size:13px">모두 선택</button></div>
      <div class="classgrid">${classStudents.map(st => { const on = (ct.stu || []).includes(st.id); return `<label class="${on ? 'on' : ''}"><input type="checkbox" data-ch="ct-stu" data-id="${st.id}" ${on ? 'checked' : ''}>${esc(st.name)}</label>`; }).join('')}</div>
      <div class="help" style="margin-top:10px">${(ct.stu || []).length}명 선택됨 · 선택한 학생에게만 이 시험이 보여요.</div>` : '<div class="help">이 반에 학생이 없어요.</div>')
      : `<div class="help">이 반 학생 ${classStudents.length}명 모두에게 시험이 나가요.</div>`}
  </section>
  <section class="box ctset" aria-label="시험 설정">
    ${sen ? '' : `<div><div class="field-label">문제 방향</div>
    <div class="segs"><button class="seg ${o.dir === 'en' ? 'on' : ''}" data-a="opt-dir" data-v="en">단어 → 뜻</button><button class="seg ${o.dir === 'ko' ? 'on' : ''}" data-a="opt-dir" data-v="ko">뜻 → 단어</button></div></div>`}
    ${pickRow(sen, true, !src ? 0 : each ? Math.max(...ctSets().map(x => x.words.length)) : src.words.length, each ? '세트마다 전체' : '')}
  </section>
  <form class="form" data-form="ct-create">
    ${each ? `<div class="ctnames"><div class="field-label">시험 이름 <span class="help">나중에 "수정"에서 바꿀 수 있어요</span></div><ul>${ctSets().map(x => `<li>${esc(eachName(x))}</li>`).join('')}</ul></div>`
      : `<label>시험 이름<input class="input" name="title" required maxlength="60" value="${esc(src ? src.title + ' 시험' : '')}" placeholder="세트를 고르면 자동으로 채워져요"></label>`}
    <div class="err">${esc(S.formErr)}</div>
    <div class="row"><button class="primary" type="submit" style="height:44px" ${src ? '' : 'disabled'}>${ct.target === 'pick' ? `선택한 학생 ${(ct.stu || []).length}명에게` : esc(clsName(c)) + '에'} 시험 ${each ? `${ct.sel.length}개 ` : ''}내기${src && !each ? ` (${n}문항)` : ''}</button>
      <button class="small-btn" type="button" data-a="ct-close" style="height:44px">취소</button></div>
    <div class="help">같은 반 학생들은 모두 같은 문제를 풀고, 여러 번 다시 볼 수 있어요.</div>
  </form>`;
}
// 책을 고르면 세트 종류까지 맞춰 둬요
function ctPickBook(id) {
  S.ct.book = id; const all = setsOfBook(id).filter(x => inCls(x, S.ct.classId));
      if (!all.some(x => (x.type === 'sentence') === (S.ct.kind === 'sentence'))) { S.ct.kind = S.ct.kind === 'sentence' ? 'word' : 'sentence'; S.ct.sel = []; }
}
async function createClassTest(fd) {
  const src = ctSource();
  if (!src) { S.formErr = '시험 볼 세트를 골라 주세요.'; return render(); }
  const sen = src.type === 'sentence', qt = sen ? 'order' : S.opt.qtype;
  const picked = shuffle(src.words).slice(0, assignCount(src));
  const types = qt === 'mix' ? shuffle(picked.map((_, i) => (i % 2 ? 'sub' : 'mc'))) : picked.map(() => qt);
  const items = picked.map((w, i) => ({ en: w.en, ko: w.ko, sid: w.sid, ...orderPart(w), type: types[i],
    ...(types[i] === 'mc' ? { options: makeOptions(w, src, S.opt.dir) } : {}) }));
  if (whenErr(whenOf())) { S.formErr = whenErr(whenOf()); return render(); }
  if (S.ct.target === 'pick' && !(S.ct.stu || []).length) { S.formErr = '시험을 낼 학생을 한 명 이상 골라 주세요.'; return render(); }
  const to = { classIds: [S.ct.classId], ...(S.ct.target === 'pick' ? { studentIds: [...S.ct.stu] } : {}) };
  if (ctEach()) {
    S.formErr = '';
    return guarded(async () => {
      const done = [];
      try { await sendEach(ctSets(), to, done); S.ct = null; toast(`시험 ${done.length}개를 냈어요`); }
      catch (e) { S.ct.sel = S.ct.sel.filter(id => !done.includes(id)); console.error(e); toast(`${done.length}개만 냈어요. 남은 세트는 다시 눌러 주세요`); }
      newestFirst(); render();
    });
  }
  const doc = { title: String(fd.get('title')).trim() || src.title + ' 시험', ...to, setIds: [...S.ct.sel], kind: sen ? 'sentence' : 'word',
    dir: S.opt.dir, qtype: qt, items, createdAt: Date.now(), by: store.user.name, ...whenOf() };
  S.formErr = '';
  await guarded(async () => {
    const id = await store.add('tests', doc);
    D.tests.unshift({ id, ...doc });
    const c = D.classes.find(x => x.id === S.ct.classId);
    const who = doc.studentIds ? `학생 ${doc.studentIds.length}명에게` : `${c ? clsName(c) : '반'}에`;
    S.ct = null; toast(`${who} 시험을 냈어요`); render();
  });
}

/* ───────── 학생별 틀린 단어 ─────────
   선생님이 낸 시험의 답을 모두 모아, 학생마다 틀린 단어를 세요.
   가장 최근에 본 결과가 "맞음"이면 이제 아는 단어로 보고, 처음에는 빼고 보여 줘요. */
const wkeyOf = it => `${it.sid || ''}|${wkey(it)}`;
function wrongOf(uid, kind) {
  const m = new Map(), byId = new Map(D.tests.map(t => [t.id, t]));
  D.subs.filter(x => x.uid === uid).sort((a, b) => (a.at || 0) - (b.at || 0)).forEach(x => {
    const t = byId.get(x.testId); if (!t || (t.kind === 'sentence') !== (kind === 'sentence')) return;
    (x.answers || []).forEach((an, i) => { const it = t.items[i]; if (!it || !an) return;
      const k = wkeyOf(it), o = m.get(k) || { k, n: 0 };
      o.w = { en: it.en, ko: it.ko, sid: it.sid || '', ...orderPart(it) }; o.ok = !!an.ok; if (!an.ok) { o.n++; o.at = x.at; } m.set(k, o); });
  });
  return [...m.values()].filter(o => o.n).sort((a, b) => a.ok - b.ok || b.n - a.n || (b.at || 0) - (a.at || 0));
}
// 혼자 공부하다 모른 단어: 진도 기록(progress)의 miss. 예전 기록에는 miss가 없어서, 시험에서 틀린 것이 아닌 복습 단어로 대신해요
function missOf(uid, kind, wrong) {
  const inTest = new Set(wrong.map(o => o.k)), out = [];
  D.allProg.filter(p => p.uid === uid).forEach(p => { const set = setOf(p.setId); if (!set || isSen(set) !== (kind === 'sentence')) return;
    set.words.forEach(w => { const k = wkey(w), id = `${set.id}|${k}`, m = (p.miss || {})[k] || (!inTest.has(id) && (p.review || {})[k] ? { n: 1, at: p.updatedAt } : null);
      if (m) out.push({ k: id, n: m.n, at: m.at, ok: !!(p.known || {})[k], self: true, w: { en: w.en, ko: w.ko, sid: set.id, ...orderPart(w) } }); }); });
  return out;
}
// 모을 단어: 시험에서 틀린 것(test), 혼자 공부하다 모른 것(self), 둘 다(both)
function gatherOf(uid, kind, src) {
  const wrong = wrongOf(uid, kind); if (src === 'test') return wrong;
  const miss = missOf(uid, kind, wrong), m = new Map((src === 'both' ? wrong : []).map(o => [o.k, o]));
  miss.forEach(o => { const t = m.get(o.k); m.set(o.k, t ? { ...t, n: t.n + o.n, ok: t.ok && o.ok, at: Math.max(t.at || 0, o.at || 0) } : o); });
  return [...m.values()].sort((a, b) => a.ok - b.ok || b.n - a.n || (b.at || 0) - (a.at || 0));
}
const wrState = () => { const v = S.wr = S.wr || { kind: 'word', all: false, off: {}, stu: {}, more: {} }; v.src = v.src || 'both'; v.kind = 'word'; return v; }; // 지금은 단어만 다시 시험 내요(Haley). 문장도 내려면 종류 고르기를 되살리면 돼요
const WR_NAME = { test: '틀린', self: '모른', both: '틀리거나 모르는' };
// 틀린 단어로 낸 시험을 아직 안 본 학생은 처음에 골라 두지 않아요
const wrWaiting = (uid, kind) => D.tests.some(t => t.wrong && !ended(t) && t.kind === kind && (t.studentIds || []).includes(uid) && !subOf(t.id, uid));
function wrRows() {
  const v = wrState();
  return D.students.filter(s => s.classId === S.classId).map(s => {
    const list = gatherOf(s.id, v.kind, v.src), left = list.filter(o => !o.ok), shown = v.all ? list : left;
    const pick = shown.filter(o => !v.off[s.id + '|' + o.k]), wait = wrWaiting(s.id, v.kind);
    return { s, list, left, shown, pick, wait, on: pick.length > 0 && (v.stu[s.id] ?? !wait) };
  });
}
function wrongView() {
  const c = D.classes.find(x => x.id === S.classId), v = wrState();
  if (!D.classes.length) return '<div class="empty">아직 반이 없어요. 관리 탭에서 반을 먼저 만들어 주세요.</div>';
  if (!c) return '<div class="empty">왼쪽에서 반을 골라 주세요.</div>';
  const sen = v.kind === 'sentence', what = sen ? '문장' : '단어', rows = wrRows(), on = rows.filter(r => r.on), o = S.opt, qt = sen ? 'order' : o.qtype;
  const seg = (act, list, cur) => `<div class="segs">${list.map(([k, n]) => `<button type="button" class="seg ${k === cur ? 'on' : ''}" data-a="${act}" data-v="${k}" aria-pressed="${k === cur}">${n}</button>`).join('')}</div>`;
  const words = r => { const lim = v.more[r.s.id] ? r.shown.length : 12;
    return r.shown.slice(0, lim).map(x => { const inn = !v.off[r.s.id + '|' + x.k];
      return `<button class="wrw" data-a="wr-word" data-id="${r.s.id}" data-v="${esc(x.k)}" aria-pressed="${inn}"><b>${esc(x.w.en)}</b><span>${esc(x.w.ko)}</span>${x.n > 1 ? `<i>${x.n}번</i>` : ''}${v.src === 'both' && x.self ? '<em>모름</em>' : ''}</button>`; }).join('')
      + (r.shown.length > 12 ? `<button class="linkbtn" data-a="wr-more" data-id="${r.s.id}">${v.more[r.s.id] ? '접기' : `${r.shown.length - 12}개 더 보기`}</button>` : ''); };
  const scope = [['0', `아직 모르는 ${what}`], ['1', `몰랐던 ${what} 모두`]], dirs = [['en', '단어 → 뜻'], ['ko', '뜻 → 단어']], types = [['mc', '객관식'], ['sub', '주관식'], ['mix', '섞어서']], nm = (L, k) => (L.find(x => x[0] === k) || L[0])[1];
  const now = [nm(scope, v.all ? '1' : '0'), ...(sen ? [] : [nm(dirs, o.dir), nm(types, qt)])].join(', ');
  return `<h1 class="sr">${esc(clsName(c))}</h1><section class="wrtop" aria-label="${WR_NAME[v.src]} ${what} 시험 설정">
    <span class="lb">모을 ${what}</span>${seg('wr-src', [['both', '모두'], ['test', `틀린 ${what}`], ['self', `모른 ${what}`]], v.src)}
    <details class="dd" id="wr-cfg" ${v.cfg ? 'open' : ''}><summary aria-label="시험 설정: ${now}"><span><b>시험 설정</b> ${now}</span></summary><div class="ddl">
      <div><div class="lb">보기</div>${seg('wr-all', scope, v.all ? '1' : '0')}</div>
      ${sen ? '' : `<div><div class="lb">문제 방향</div>${seg('opt-dir', dirs, o.dir)}</div><div><div class="lb">유형</div>${seg('opt-qtype', types, qt)}</div>`}</div></details>
    <button class="primary" data-a="wr-make" ${on.length ? '' : 'disabled'}>${on.length ? `${on.length}명에게 ` : ''}시험 내기</button>
  </section>
  <div class="when line">${whenFields()}</div>
  <p class="help wrhelp">학생마다 자기가 ${{ test: '시험에서 틀린', self: '공부하다 모른다고 하거나 틀린', both: '틀리거나 모른다고 한' }[v.src]} ${sen ? '문장으로' : '단어로'} 시험이 따로 나가요. ${sen ? '문장을' : '단어를'} 누르면 이번 시험에서 빼요.</p>
  <div class="wrlist">${rows.map(r => `<div class="wrrow"><label class="wrwho"><input type="checkbox" data-ch="wr-stu" data-id="${r.s.id}" ${r.on ? 'checked' : ''} ${r.pick.length ? '' : 'disabled'} aria-label="${esc(r.s.name)}에게 내기"><span><b class="sname">${esc(r.s.name)}</b><small>${r.shown.length ? (r.pick.length === r.shown.length ? `${r.shown.length}개` : `${r.shown.length}개 중 ${r.pick.length}개`) : ''}${r.wait ? `${r.shown.length ? ', ' : ''}낸 시험을 아직 안 봤어요` : ''}</small></span></label>
    <div class="wrws">${r.shown.length ? words(r) : `<span class="muted">${r.list.length ? `${v.src === 'self' ? '몰랐던' : '틀렸던'} ${what} ${r.list.length}개를 이제 모두 알아요` : (v.src !== 'self' && D.subs.some(x => x.uid === r.s.id)) || (v.src !== 'test' && D.allProg.some(x => x.uid === r.s.id)) ? `${WR_NAME[v.src]} ${sen ? '문장이' : '단어가'} 없어요` : v.src === 'test' ? '아직 본 시험이 없어요' : '아직 공부한 기록이 없어요'}</span>`}</div></div>`).join('') || '<div class="empty">이 반에 학생이 없어요.</div>'}</div>`;
}
async function createWrongTests() {
  const v = wrState(), sen = v.kind === 'sentence', qt = sen ? 'order' : S.opt.qtype, rows = wrRows().filter(r => r.on), now = new Date(), bad = whenErr(whenOf());
  if (bad) return toast(bad);
  if (!rows.length) return toast('시험을 낼 학생을 골라 주세요');
  const title = `${v.src === 'self' ? '모른' : '틀린'} ${sen ? '문장' : '단어'} ${now.getMonth() + 1}월 ${now.getDate()}일`;
  await guarded(async () => {
    for (const r of rows) {
      const ws = shuffle(r.pick.map(x => x.w)), types = qt === 'mix' ? shuffle(ws.map((_, i) => (i % 2 ? 'sub' : 'mc'))) : ws.map(() => qt);
      const items = ws.map((w, i) => ({ ...w, type: types[i], ...(types[i] === 'mc' ? { options: makeOptions(w, setOf(w.sid) || { words: ws }, S.opt.dir) } : {}) }));
      const doc = { title, wrong: true, classIds: [S.classId], studentIds: [r.s.id], setIds: [...new Set(ws.map(w => w.sid).filter(Boolean))], kind: v.kind, dir: S.opt.dir, qtype: qt, items, createdAt: Date.now(), by: store.user.name, ...whenOf() };
      const id = await store.add('tests', doc); D.tests.unshift({ id, ...doc }); delete v.stu[r.s.id];
    }
    v.off = {}; toast(`${rows.length}명에게 ${sen ? '문장' : '단어'} 시험을 냈어요`); render();
  });
}

/* ───────── 낸 시험 관리 ─────────
   온라인으로 낸 시험을 반과 상관없이 한곳에서 봐요. 이름·반·학생 고치기, 마감(학생이 더 못 봐요), 삭제.
   S.gv = 고른 반(cls), 보기(st), 고른 시험(sel), 수정 창(ed). 틀린 단어 시험은 학생마다 따로 나가서 한 줄로 묶어요 */
// 시험 보는 날(from)과 마감 날짜(until): 'YYYY-MM-DD'. 마감 날짜가 지나면 저절로 마감돼요. until이 없는 예전 시험은 closed를 봐요
const addDay = (s, n) => { const [y, m, d] = s.split('-').map(Number); return ymd(new Date(y, m - 1, d + n)); };
const ended = t => (t.until ? today() > t.until : !!t.closed), soon = t => !!t.from && today() < t.from;
const mdDay = s => { const [y, m, d] = s.split('-').map(Number); return `${m}/${d} (${DOW[new Date(y, m - 1, d).getDay()]})`; };
const spanOf = t => `${mdDay(fromOf(t))} ~${t.until ? ' ' + mdDay(t.until) : ''}`;
const fromOf = t => t.from || ymd(new Date(t.createdAt || Date.now()));
const whenOf = () => S.when || { from: today(), until: addDay(today(), 7) };
const whenFields = (w = whenOf(), ch = 'when', c = 'input') => `<label>시험 보는 날<input class="${c}" type="date" name="from" data-ch="${ch}" value="${w.from || ''}"></label><label>마감 날짜<input class="${c}" type="date" name="until" data-ch="${ch}" value="${w.until || ''}" min="${w.from || ''}"></label>`;
const whenErr = w => (!w.from ? '시험 보는 날을 골라 주세요.' : !w.until ? '마감 날짜를 골라 주세요.' : w.until < w.from ? '마감 날짜는 시험 보는 날과 같거나 그 뒤여야 해요.' : w.until < today() ? '마감 날짜가 이미 지났어요. 다시 골라 주세요.' : '');
// 다시 그리지 않고 값만 바꿔요(날짜를 적는 도중에 칸이 풀리지 않게). 보는 날이 마감보다 늦어지면 마감도 일주일 뒤로 옮겨요
function whenSet(el, w) {
  w[el.name] = el.value; const u = el.closest('.when').querySelector('[name=until]');
  if (el.name === 'from') { u.min = w.from; if (w.from && w.until && w.until < w.from) u.value = w.until = addDay(w.from, 7); }
  return w;
}
// 반 고르기: 누르면 아래로 펼쳐지는 목록. pickClasses는 여러 반을 고를 때
const classOpts = (cur, all) => `${all ? `<option value="" ${cur ? '' : 'selected'}>${all}</option>` : ''}${D.classes.map(c => `<option value="${c.id}" ${c.id === cur ? 'selected' : ''}>${esc(clsName(c))}</option>`).join('')}`;
const pickClasses = (id, ch, on) => `<details class="dd keep" id="${id}"><summary aria-label="시험 볼 반"><span>${D.classes.filter(c => on.includes(c.id)).map(c => esc(clsName(c))).join(', ') || '반 고르기'}</span></summary><div class="ddl" role="group" aria-label="시험 볼 반">${D.classes.map(c => `<label><input type="checkbox" data-ch="${ch}" data-id="${c.id}" ${on.includes(c.id) ? 'checked' : ''}>${esc(clsName(c))}</label>`).join('')}</div></details>`;
const testGroups = list => { const rows = []; list.forEach(t => { const g = t.wrong && rows.find(r => r[0].wrong && r[0].title === t.title && r[0].classIds[0] === t.classIds[0]); if (g) g.push(t); else rows.push([t]); }); return rows; };
const gvS = () => (S.gv = S.gv || { cls: '', st: 'all', sel: [], ed: null });
const shortName = s => s.replace(/\s*테스트\s*/g, ' ').trim().replace(/\s*시험$/, '') || s;
// 반 칸: 반 하나는 이름, 여럿은 "3개 반". 누르면 그 줄 아래에 반마다 본 학생·안 본 학생
const gvClass = (t, on) => {
  const n = t.classIds.length; if (!n) return '-';
  return `<button class="b gvc" data-a="gv-open" data-id="${t.id}" aria-expanded="${on}">${n > 1 ? `${n}개 반` : esc((clsOf(t.classIds[0]) || { name: '없어진 반' }).name)}</button>`;
};
const gvClassRow = (t, L) => `<tr class="gvx"><td colspan="7"><ul>${t.classIds.map(id => { const M = L.filter(x => x[0].classId === id), wait = M.filter(x => !x[1]);
  return `<li><b>${esc((clsOf(id) || { name: '없어진 반' }).name)}</b><span>본 학생 ${M.length - wait.length} / ${M.length}</span><span class="mut">${!M.length ? '받은 학생이 없어요' : wait.length ? `안 본 학생: ${wait.map(x => esc(x[0].name)).join(', ')}` : '모두 봤어요'}</span></li>`; }).join('')}</ul></td></tr>`;
const inTest = t => targetsOf(t, D.students.filter(s => t.classIds.includes(s.classId)));
const shut = g => g.every(ended), yet = g => !shut(g) && g.every(soon), stOf = g => (shut(g) ? 'shut' : yet(g) ? 'soon' : 'open');
const gvRows = () => { const v = gvS(); return testGroups(D.tests.filter(t => !v.cls || t.classIds.includes(v.cls))); };
const gvShown = () => { const v = gvS(); return gvRows().filter(g => v.st === 'all' || stOf(g) === v.st).sort((a, b) => shut(a) - shut(b)); };
const gvPicked = () => gvShown().filter(g => gvS().sel.includes(g[0].id));
const gvGroup = id => testGroups(D.tests).find(g => g.some(t => t.id === id));
function givenView() {
  if (S.ct && S.ct.gv) return classTestView();
  const v = gvS(), all = gvRows(), rows = gvShown(), pick = rows.filter(g => v.sel.includes(g[0].id)), off = pick.length ? '' : 'disabled';
  if (!D.tests.length) return `<div class="empty">아직 낸 시험이 없어요.${D.classes.length ? '<br><button class="primary" data-a="ct-new" style="margin-top:18px">시험 내기</button>' : ' 관리에서 반을 먼저 만들어 주세요.'}</div>`;
  const btn = (a, k, n, cur) => `<button class="pickb" data-a="${a}" data-v="${k}" aria-pressed="${cur === k}">${n}</button>`;
  const cnt = k => all.filter(g => stOf(g) === k).length;
  return `<h1 class="sr">낸 시험</h1><div class="tbar gvbar"><select class="i gvcls" data-ch="gv-cls" aria-label="반 고르기">${classOpts(v.cls, '전체 반')}</select>
    <div class="optset" role="group" aria-label="보기">${[['all', '모두', all.length], ['open', '진행 중', cnt('open')], ['soon', '예정', cnt('soon')], ['shut', '마감', cnt('shut')]].map(([k, n, c]) => btn('gv-st', k, `${n} ${c}`, v.st)).join('')}</div>
    <span class="push"></span><div class="gvact"><button class="linkbtn" data-a="gv-all">모두 선택</button><button class="b" data-a="gv-dels" ${off}>삭제</button>${D.classes.length ? '<button class="b k" data-a="ct-new">시험 내기</button>' : ''}</div></div>
  ${rows.length ? `<table class="t fit gvt"><thead><tr><th scope="col" class="gvn">시험</th><th scope="col" style="width:110px">반</th><th scope="col" style="width:200px">시험 보는 날 ~ 마감</th><th scope="col" style="width:84px">본 학생</th><th scope="col" style="width:76px">평균</th><th scope="col">안 본 학생</th><th scope="col" style="width:68px"><span class="sr">관리</span></th></tr></thead><tbody>
    ${rows.map(g => { const t = g[0], end = shut(g), L = g.flatMap(q => inTest(q).map(s => [s, subOf(q.id, s.id)])), done = L.filter(x => x[1]), wait = L.filter(x => !x[1]).map(x => x[0].name), avg = done.length ? Math.round(done.reduce((n, [, x]) => n + pct(x.score, x.total), 0) / done.length) : null;
      return `<tr class="${end ? 'end' : ''}"><th scope="row"><div class="ppn"><input type="checkbox" data-ch="gv-pick" data-id="${t.id}" ${pick.includes(g) ? 'checked' : ''} aria-label="${esc(t.title)} 고르기"><div><button class="g nmb" data-a="${t.wrong ? 'gv-edit' : 'report-open'}" data-id="${t.id}" title="${t.wrong ? '학생마다 결과 보기' : '결과 보기'}: ${esc(t.title)}">${esc(shortName(t.title))}</button><div class="mut sm">${t.wrong ? '학생마다 다른 문제' : `${t.items.length}문항`}${end ? '<span class="gvend">마감</span>' : yet(g) ? '<span class="gvend">예정</span>' : ''}</div></div></div></th>
        <td data-l="반">${gvClass(t, v.open === t.id)}</td>
        <td data-l="날짜"><span class="gvd">${spanOf(t)}</span></td>
        <td data-l="본 학생">${done.length} / ${L.length}</td><td data-l="평균"><b class="num">${avg == null ? '-' : avg + '%'}</b></td>
        <td data-l="안 본 학생"><span class="sm">${!L.length ? '<span class="mut">받은 학생이 없어요</span>' : wait.length ? `${wait.slice(0, 6).map(esc).join(', ')}${wait.length > 6 ? ` 외 ${wait.length - 6}명` : ''}` : '<span class="mut">모두 봤어요</span>'}</span></td>
        <td class="r"><div class="gvbt"><button class="b" data-a="gv-edit" data-id="${t.id}" aria-label="${esc(t.title)} 수정">수정</button></div></td></tr>${v.open === t.id ? gvClassRow(t, L) : ''}`; }).join('')}</tbody></table>`
    : `<div class="empty">${v.st === 'shut' ? '마감한 시험이 없어요.' : v.st === 'open' ? '진행 중인 시험이 없어요.' : v.st === 'soon' ? '예정된 시험이 없어요.' : '이 반에 낸 시험이 없어요.'}</div>`}${v.ed ? givenDialog(v.ed) : ''}`;
}
// 수정 창. 같은 시험을 다른 반에도 내려면 반을 더 고르면 돼요
function givenDialog(e) {
  const g = gvGroup(e.id); if (!g) return '';
  const t = g[0], took = s => g.some(q => subOf(q.id, s.id)), f = e.fresh ? 'data-autofocus' : ''; e.fresh = false;
  const stu = D.students.filter(s => e.cls.includes(s.classId)), chip = (a, id, n, on, more = '') => `<button type="button" class="pickb" data-a="${a}" data-id="${id}" aria-pressed="${on}">${n}${more}</button>`;
  return `<div class="dback" data-a="gv-close"></div><div class="dlg pin" role="dialog" aria-modal="true" aria-labelledby="gv-t" style="width:min(560px,calc(100vw - 24px))">
  <div class="dhead"><h2 id="gv-t">시험 수정</h2></div>
  <form data-form="gv-save" class="dbody hform gvf">
    <label class="w">시험 이름<input class="i" name="title" data-ch="gv-title" maxlength="60" required autocomplete="off" value="${esc(e.title)}" ${f}></label>
    <div class="w when">${whenFields(e.when, 'gv-when', 'i')}</div>
    ${t.wrong ? `<div class="w"><div class="fl">학생마다 결과</div><div class="wrws">${g.flatMap(q => inTest(q).map(s => { const x = subOf(q.id, s.id); return `<button type="button" class="score-chip ${x ? '' : 'none'}" data-a="gv-report" data-id="${q.id}">${esc(s.name)} ${x ? `<b>${x.score} / ${x.total}</b>` : '아직'}</button>`; })).join('')}</div><p class="mut sm">학생마다 문제가 달라서 반과 학생은 바꿀 수 없어요.</p></div>`
    : `<div class="w"><div class="fl">시험 볼 반</div>${pickClasses('gv-dd', 'gv-ecls', e.cls)}</div>
    <div class="w"><div class="fl">시험 볼 학생</div><div class="optset" role="group" aria-label="시험 볼 학생">${chip('gv-who', 'all', '반 전체', !e.pick)}${chip('gv-who', 'pick', '학생 고르기', e.pick)}</div>
      ${e.pick ? `<div class="optset gvs" role="group" aria-label="학생">${stu.map(s => chip('gv-estu', s.id, esc(s.name), e.stu.includes(s.id), took(s) ? '<small>봤어요</small>' : '')).join('') || '<span class="mut sm">고른 반에 학생이 없어요.</span>'}</div>` : ''}</div>`}
    ${e.err ? `<p class="err w" role="alert">${esc(e.err)}</p>` : ''}
    <div class="pf-btns w"><button class="g danger" type="button" data-a="gv-del" data-id="${t.id}">시험 삭제</button><button class="b" type="button" data-a="gv-close">취소</button><button class="b k" type="submit">저장</button></div></form></div>`;
}
async function gvDel(list) {
  if (!list.length || !await sure(`${list.length === 1 ? `"${list[0][0].title}" 시험을` : `고른 시험 ${list.length}개를`} 삭제할까요? 학생 점수와 틀린 단어 기록도 함께 안 보이게 돼요.`)) return;
  await guarded(async () => { const gone = new Set();
    try { for (const t of list.flat()) { await store.remove('tests', t.id); gone.add(t.id); } toast(`시험 ${list.length}개를 삭제했어요`); }
    finally { D.tests = D.tests.filter(t => !gone.has(t.id)); const v = gvS(); v.sel = []; v.ed = null; render(); } });
}
async function givenAction(a, ds) {
  const v = gvS(), e = v.ed, flip = (L, x) => (L.includes(x) ? L.filter(y => y !== x) : [...L, x]);
  switch (a) {
    case 'gv-st': v.st = ds.v; v.sel = []; return render();
    case 'gv-open': v.open = v.open === ds.id ? '' : ds.id; return render();
    case 'gv-all': v.sel = flipAll(v.sel, gvShown().map(g => g[0].id)); return render();
    case 'gv-dels': return gvDel(gvPicked());
    case 'gv-del': { const g = gvGroup(ds.id); return g && gvDel([g]); }
    case 'gv-report': v.ed = null; S.reportTestId = ds.id; window.scrollTo({ top: 0 }); return render();
    case 'gv-edit': { const g = gvGroup(ds.id), t = g && g[0]; if (!t) return;
      v.ed = { id: t.id, title: t.title, cls: [...t.classIds], pick: !!(t.studentIds || []).length, stu: [...(t.studentIds || [])], when: { from: fromOf(t), until: t.until || '' }, err: '', fresh: true }; return render(); }
    case 'gv-close': { const id = e && e.id; v.ed = null; render(); const b = id && $app().querySelector(`.gvbt [data-a="gv-edit"][data-id="${id}"]`); if (b) b.focus({ preventScroll: true }); return; }
    case 'gv-who': e.pick = ds.id === 'pick'; e.err = ''; if (e.pick && !e.stu.length) e.stu = D.students.filter(s => e.cls.includes(s.classId)).map(s => s.id); return render();
    case 'gv-estu': e.stu = flip(e.stu, ds.id); e.err = ''; return render();
  }
}
async function givenSave(fd) {
  const v = gvS(), e = v.ed, g = e && gvGroup(e.id); if (!g) return;
  const t = g[0], title = String(fd.get('title') || '').trim(), fail = m => { e.err = m; e.title = title; render(); };
  if (!title) return fail('시험 이름을 적어 주세요.');
  if (title !== t.title && t.wrong && D.tests.some(q => !g.includes(q) && q.wrong && q.title === title && q.classIds[0] === t.classIds[0])) return fail('같은 이름의 시험이 있어요. 다른 이름을 적어 주세요.');
  const w = e.when, same = w.from === fromOf(t) && w.until === (t.until || '');
  if (!same) { if (!w.from) return fail('시험 보는 날을 골라 주세요.'); if (!w.until) return fail('마감 날짜를 골라 주세요.'); if (w.until < w.from) return fail('마감 날짜는 시험 보는 날과 같거나 그 뒤여야 해요.'); }
  const days = same ? {} : { from: w.from, until: w.until, closed: false };
  let next = { title, ...days };
  if (!t.wrong) {
    const cls = e.cls.filter(clsOf), stu = e.pick ? e.stu.filter(id => { const s = D.students.find(x => x.id === id); return s && cls.includes(s.classId); }) : [];
    if (!cls.length) return fail('시험 볼 반을 하나 이상 골라 주세요.');
    if (e.pick && !stu.length) return fail('시험 볼 학생을 한 명 이상 골라 주세요.');
    next = { title, ...days, classIds: cls, ...(e.pick || (t.studentIds || []).length ? { studentIds: stu } : {}) };
    const now = inTest({ ...t, ...next }), out = inTest(t).filter(s => subOf(t.id, s.id) && !now.includes(s));
    e.title = title;
    if (out.length && !await sure(`${out.map(s => s.name).join(', ')} 학생은 이미 이 시험을 봤어요. 빼면 이 시험 결과에서 안 보여요. 그래도 뺄까요?`)) return;
  }
  await guarded(async () => { for (const q of g) { await store.update('tests', q.id, next); Object.assign(q, next); } v.ed = null; toast('시험을 고쳤어요'); render(); });
}

/* ───────── 반 관리 ───────── */
/* ───────── 시험 결과 ─────────
   학생별(진도·점수·틀린 단어를 한 줄에), 세트 진도, 시험별. 학생 이름을 누르면 자세한 진도가 창으로 떠요(S.resStu). 세트 배정은 세트 메뉴의 "반에 배정", 학생 넣기는 관리에서 해요. */
const RES = [['stu', '학생별'], ['sets', '세트 진도'], ['tests', '시험별']];
function classPanel() {
  if (S.reportTestId) return testReportView();
  if (S.ct && !S.ct.gv && S.ct.classId === S.classId) return classTestView();
  const c = D.classes.find(x => x.id === S.classId);
  if (!D.classes.length) return `<div class="empty"><h2 style="margin-bottom:10px">아직 반이 없어요</h2>관리에서 반을 만들고 학생을 넣은 뒤, 세트 메뉴에서 세트를 배정해요.<br><button class="primary" data-a="tab" data-v="people" data-p="classes" style="margin-top:18px">관리에서 반 만들기</button></div>`;
  if (!c) return '<div class="empty">왼쪽에서 반을 골라 주세요.</div>';
  const students = D.students.filter(s => s.classId === c.id), sets = D.sets.filter(s => inCls(s, c.id)), v = RES.some(([k]) => k === S.resView) ? S.resView : 'stu';
  const pick = (k, n) => `<button class="pickb" data-a="res-view" data-v="${k}" aria-pressed="${v === k}">${n}</button>`;
  return `<div class="resbar"><h1 class="sr">${esc(clsName(c))}</h1><div class="optset" role="group" aria-label="보기">${RES.map(([k, n]) => pick(k, n)).join('')}</div><div class="optset"><button class="small-btn primary-sm" data-a="ct-open">시험 내기</button></div></div>
  ${!students.length ? '<div class="empty">이 반에 학생이 없어요. 관리에서 학생을 넣어 주세요.</div>'
    : v === 'sets' ? resSets(students, sets) : v === 'tests' ? resTests(c, students) : resStudents(c, students, sets)}`;
}
const progFor = (uid, setId) => D.allProg.find(p => p.uid === uid && p.setId === setId) || null;
const knownIn = (uid, list) => list.reduce((t, s) => [t[0] + knownCount(s, progFor(uid, s.id)), t[1] + s.words.length], [0, 0]);
const isSen = s => s.type === 'sentence';
const wchip = x => `<span class="wrw"><b>${esc(x.w.en)}</b><span>${esc(x.w.ko)}</span>${x.n > 1 ? `<i>${x.n}번</i>` : ''}</span>`;
function resStudents(c, students, sets) {
  const cur = students.find(s => s.id === S.resStu), own = s => sets.filter(x => sees(x, s)), tests = D.tests.filter(t => t.classIds.includes(c.id));
  const bar = (uid, list, n) => { if (!list.length) return ''; const [k, all] = knownIn(uid, list); return pgBar(k, all, n, `${pct(k, all)}%`); };
  return `<table class="t fit rest rstu"><thead><tr><th scope="col" style="width:15%">학생</th><th scope="col" style="width:25%">외운 정도</th><th scope="col" style="width:21%">최근 시험</th><th scope="col">틀린 단어</th></tr></thead><tbody>
    ${students.map(s => { const mine = tests.filter(t => targetsOf(t, [s]).length), done = mine.map(t => [t, subOf(t.id, s.id)]).filter(x => x[1]).sort((a, b) => b[1].at - a[1].at), last = done[0], left = mine.filter(t => !subOf(t.id, s.id)), todo = left.filter(t => !ended(t) && !soon(t)).length, late = left.filter(ended).length;
      const wr = wrongOf(s.id, 'word').filter(o => !o.ok), sn = wrongOf(s.id, 'sentence').filter(o => !o.ok).length;
      return `<tr><th scope="row"><button class="g nmb" data-a="res-stu" data-id="${s.id}" aria-haspopup="dialog" title="누르면 자세한 진도가 창으로 나와요">${esc(s.name)}</button></th>
        <td data-l="외운 정도"><div class="stack">${bar(s.id, own(s).filter(x => !isSen(x)), '단어')}${bar(s.id, own(s).filter(isSen), '문장')}${own(s).length ? '' : '<span class="mut sm">배정된 세트 없음</span>'}</div></td>
        <td data-l="최근 시험"><div class="lt"><div>${last ? `<b class="num ltest">${last[1].score} / ${last[1].total}</b>${againTxt(last[0].id, s.id)} <span class="sm">${esc(last[0].title)}</span>` : '<span class="mut sm">아직 본 시험 없음</span>'}</div>${todo ? `<div class="sm mut">안 본 시험 ${todo}개</div>` : ''}${late ? `<div class="sm badt">마감까지 안 본 시험 ${late}개</div>` : ''}</div></td>
        <td data-l="틀린 단어"><div class="wrws">${wr.slice(0, 5).map(x => `<span class="wrw"><b>${esc(x.w.en)}</b>${x.n > 1 ? `<i>${x.n}번</i>` : ''}</span>`).join('')}${wr.length > 5 ? `<span class="mut sm">외 ${wr.length - 5}개</span>` : ''}${sn ? `<span class="sm">문장 ${sn}개</span>` : ''}${wr.length || sn ? '' : `<span class="mut sm">${done.length ? '없음' : '-'}</span>`}</div></td></tr>`; }).join('')}
  </tbody></table>${cur ? resOne(cur, own(cur), tests) : ''}`;
}
// 세트별 진도: 교재마다 한 묶음, 세트는 작은 칸(번호와 외운 개수). 외운 만큼 칸이 차요
function setTiles(uid, sets) {
  const groups = []; sets.forEach(x => { const g = groups.find(y => y[0].bookId === x.bookId && isSen(y[0]) === isSen(x)); if (g) g.push(x); else groups.push([x]); });
  return `<div class="stgs">${groups.map(g => {  const [k, all] = knownIn(uid, g), b = D.books.find(y => y.id === g[0].bookId), c = b && catOf(b.categoryId);
    return `<div class="stg"><div class="stgh"><span>${esc([c && c.name, bkName(b)].filter(Boolean).join(' '))}${isSen(g[0]) ? ' 문장' : ''}</span><b class="num">${pct(k, all)}%</b></div><ul class="tiles">${g.map(x => { const n = knownCount(x, progFor(uid, x.id)), of = x.words.length, m = x.title.match(/(\d+)\s*$/);
      return `<li style="--p:${pct(n, of)}%" title="${esc(x.title)}"><b>${m ? `<span class="sr">${esc(x.title.slice(0, m.index))}</span>${m[1]}` : esc(x.title)}</b><span>${n}/${of}</span></li>`; }).join('')}</ul></div>`; }).join('') || '<span class="mut sm">배정된 세트가 없어요</span>'}</div>`;
}
function resOne(s, sets, tests) {
  const wr = [...wrongOf(s.id, 'word'), ...wrongOf(s.id, 'sentence')], left = wr.filter(o => !o.ok), many = left.filter(o => o.n > 1).length, study = Math.max(0, ...D.allProg.filter(p => p.uid === s.id).map(p => p.updatedAt || 0));
  const mine = tests.filter(t => targetsOf(t, [s]).length).map(t => [t, attemptsOf(t.id, s.id)]).sort((a, b) => (b[0].createdAt || 0) - (a[0].createdAt || 0)), prac = D.results.filter(r => r.setId !== '__test' && r.uid === s.id).slice(0, 5);
  const f = S.resFresh ? 'data-autofocus' : ''; S.resFresh = false;
  return `<div class="dback" data-a="res-close"></div><div class="dlg pin resdlg" role="dialog" aria-modal="true" aria-labelledby="res-t" tabindex="-1" ${f}>
  <div class="dhead"><h2 id="res-t">${esc(s.name)}</h2><span class="sm">${study ? `최근 공부 ${fmtDate(study)}` : '아직 공부한 기록이 없어요'}</span><span class="push"></span>${wrongOf(s.id, 'word').some(o => !o.ok) ? `<button class="b" data-a="res-wr" data-id="${s.id}">틀린 단어로 시험 내기</button>` : ''}<button class="b" data-a="res-close">닫기</button></div><div class="sturec">
    <div><div><h3>세트별 진도</h3>${setTiles(s.id, sets)}</div>
      <div><h3>틀린 단어 ${left.length}개${many ? ` <span class="mut">2번 이상 틀린 단어 ${many}개</span>` : ''}</h3><div class="wrws">${left.map(wchip).join('') || `<span class="mut sm">${mine.some(x => x[1].length) ? '틀린 단어가 없어요' : '아직 본 시험이 없어요'}</span>`}</div></div></div>
    <h3>시험 점수</h3>${mine.length ? `<table class="t fit rt ctr"><thead><tr><th scope="col" style="width:30%">시험</th><th scope="col" style="width:15%">시험 친 날</th><th scope="col" style="width:16%">점수</th><th scope="col">틀린 단어</th></tr></thead><tbody>${mine.map(([t, all]) => { const x = all[0], bad = x ? (x.answers || []).map((an, i) => (an.ok ? null : t.items[i])).filter(Boolean) : [];
      return `<tr><th scope="row"><button class="g nmb" data-a="report-open" data-id="${t.id}" title="이 시험의 전체 결과 보기">${esc(t.title)}</button></th><td data-l="시험 친 날">${x ? `<span class="sm">${fmtDate(x.at)}</span>` : ''}</td><td data-l="점수">${x ? `<div><b class="num ltest">${x.score} / ${x.total}</b>${againTxt(t.id, s.id)}</div>` : (ended(t) ? '<span class="badt sm">안 보고 마감</span>' : soon(t) ? `<span class="mut sm">${mdDay(t.from)}부터</span>` : '<span class="mut sm">아직 안 봤어요</span>')}</td><td data-l="틀린 단어"><div class="sm">${!x ? '' : !bad.length ? '<span class="mut">없음</span>' : t.kind === 'sentence' ? `문장 ${bad.length}개` : bad.map(w => esc(w.en)).join(', ')}</div></td></tr>`; }).join('')}</tbody></table>` : '<p class="mut sm">이 학생에게 낸 시험이 없어요.</p>'}
    ${prac.length ? `<h3>혼자 연습한 점수</h3><p class="sm prac">${prac.map(r => `<span>${esc(r.setTitle)} <b class="num">${r.score} / ${r.total}</b> <span class="mut">${fmtDate(r.at)}</span></span>`).join('')}</p>` : ''}</div></div>`;
}
// 세트 진도: 학생마다 세트를 얼마나 외웠는지 (세트 이름을 누르면 그 세트로 가요)
function resSets(students, sets) {
  if (!sets.length) return '<div class="empty">배정된 세트가 없어요. 세트 메뉴의 "반에 배정"에서 골라 주세요.</div>';
  return `<table class="t fit rest"><thead><tr><th scope="col" style="width:26%">세트</th>${students.map(s => `<th scope="col">${esc(s.name)}</th>`).join('')}</tr></thead><tbody>
    ${sets.map(x => `<tr><th scope="row"><button class="g nmb" data-a="goto-set" data-id="${x.id}">${esc(x.title)}</button><div class="mut sm">${isSen(x) ? '문장' : '단어'} ${x.words.length}개</div></th>${students.map(s => { if (!sees(x, s)) return `<td data-l="${esc(s.name)}"></td>`; const k = knownCount(x, progFor(s.id, x.id)); return `<td data-l="${esc(s.name)}">${pgBar(k, x.words.length, '', `${pct(k, x.words.length)}%`)}</td>`; }).join('')}</tr>`).join('')}</tbody></table>`;
}
// 시험별: 틀린 단어 시험은 학생마다 따로 나가므로 같은 날 낸 것을 한 줄로 묶어요
function resTests(c, students) {
  const rows = testGroups(D.tests.filter(t => t.classIds.includes(c.id)));
  if (!rows.length) return '<div class="empty">아직 낸 시험이 없어요. 위의 "시험 내기"로 낼 수 있어요.</div>';
  return `<table class="t fit rest"><thead><tr><th scope="col" style="width:27%">시험</th><th scope="col" style="width:11%">본 학생</th><th scope="col" style="width:11%">평균</th><th scope="col">학생 점수</th></tr></thead><tbody>
    ${rows.map(g => { const L = g.flatMap(t => targetsOf(t, students).map(s => [t, s, subOf(t.id, s.id)])), done = L.filter(x => x[2]), avg = done.length ? Math.round(done.reduce((n, [, , x]) => n + pct(x.score, x.total), 0) / done.length) : null, t = g[0], chip = (tag, more, s, x, q) => `<${tag} class="score-chip ${x ? '' : 'none'}" ${more}>${esc(s.name)} ${x ? `<b>${x.score} / ${x.total}</b>${againTxt(q.id, s.id)}` : '아직'}</${tag}>`;
      return `<tr><th scope="row">${t.wrong ? `<b class="sname">${esc(t.title)}</b>` : `<button class="g nmb" data-a="report-open" data-id="${t.id}">${esc(t.title)}</button>`}<div class="mut sm">${spanOf(t)}<br>${t.wrong ? '학생마다 다른 문제' : `${t.items.length}문항`}${shut(g) ? ', 마감' : yet(g) ? ', 예정' : ''}</div></th>
        <td data-l="본 학생">${done.length} / ${L.length}</td><td data-l="평균"><b class="num">${avg == null ? '-' : avg + '%'}</b></td>
        <td data-l="점수"><div class="wrws">${L.map(([q, s, x]) => (t.wrong ? chip('button', `data-a="report-open" data-id="${q.id}"`, s, x, q) : chip('span', '', s, x, q))).join('') || '<span class="mut sm">학생 없음</span>'}</div></td></tr>`; }).join('')}</tbody></table>`;
}


/* ───────── 학년: 매년 3월에 한 학년씩 올라가요 ───────── */
const GRADES = ['초1', '초2', '초3', '초4', '초5', '초6', '예비중1', '중1', '중2', '중3', '예비고1', '고1', '고2', '고3', '졸업'];
// 3월~다음 해 2월을 한 학년도로 봐요 (2027년 2월 → 2026학년도, 2027년 3월 → 2027학년도)
const schoolYear = (d = new Date()) => d.getMonth() >= 2 ? d.getFullYear() : d.getFullYear() - 1;
function nextGrade(g) {
  if (!g || g === '졸업') return g;
  if (g.startsWith('예비')) return g.slice(2);          // 예비고1 → 고1
  const m = g.match(/^(초|중|고)(\d)$/); if (!m) return g;
  const n = +m[2], max = m[1] === '초' ? 6 : 3;
  if (n < max) return m[1] + (n + 1);                   // 중1 → 중2
  return m[1] === '초' ? '중1' : m[1] === '중' ? '고1' : '졸업'; // 초6 → 중1, 중3 → 고1, 고3 → 졸업
}
// 저장된 학년(grade)과 적은 학년도(gradeYear)로 오늘 학년을 계산해요
function gradeNow(st) {
  if (!st || !st.grade) return '';
  let g = st.grade; for (let y = st.gradeYear || schoolYear(); y < schoolYear() && g !== '졸업'; y++) g = nextGrade(g);
  return g;
}
// 학년은 직접 타이핑해요 (예: 중2, 예비고1). 칸을 누르면 자주 쓰는 학년이 추천으로 떠요.
const gradeList = () => `<datalist id="grade-list">${GRADES.map(g => `<option value="${g}">`).join('')}</datalist>`;
const cleanGrade = v => String(v || '').replace(/\s+/g, '').replace(/학년$/, '').slice(0, 10);

function studentPanel() {
  const f = S.stuFilter || '';
  const list = D.students.filter(st => !f || st.classId === f);
  const lastStudy = uid => Math.max(0, ...D.allProg.filter(p => p.uid === uid).map(p => p.updatedAt || 0));
  const clsOpts = sel => `<option value="" ${!sel ? 'selected' : ''}>-</option>` + D.classes.map(c => `<option value="${c.id}" ${c.id === sel ? 'selected' : ''}>${esc(clsName(c))}</option>`).join('');
  return `<div class="ph"><div class="row"><h1>학생 관리</h1><span class="badge gray">${list.length}명</span></div></div>
  <section class="box">
    <form class="row" id="student-add-form" data-form="student-add" data-enter="1" style="align-items:flex-end">
      <label class="form" style="flex:1 1 160px;gap:6px"><span class="field-label">이름</span><input class="input" name="name" required maxlength="10" ${S.stuNameFocus ? (S.stuNameFocus = false, 'data-autofocus') : ''}></label>
      <label class="form" style="flex:0 1 130px;gap:6px"><span class="field-label">PIN (4자리 숫자)</span><input class="input" name="pin" required inputmode="numeric" pattern="[0-9]{4}" maxlength="4"></label>
      <label class="form" style="flex:0 1 110px;gap:6px"><span class="field-label">학년</span><input class="input" name="grade" list="grade-list" maxlength="10" placeholder="예: 중2" autocomplete="off"></label>${gradeList()}
      <label class="form" style="flex:1 1 160px;gap:6px"><span class="field-label">반</span><select class="select" name="classId">${clsOpts(f)}</select></label>
    </form>
    ${S.formErr ? `<div class="err" style="margin-top:8px">${esc(S.formErr)}</div>` : ''}
  </section>
  <section><h2 style="margin-bottom:12px">학생 목록</h2>
    ${list.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>이름</th>${store.mode === 'demo' ? '<th>PIN</th>' : ''}<th>학년</th><th>반</th><th>최근 공부</th><th></th></tr></thead><tbody>
      ${list.map(st => S.editStu === st.id
        ? `<tr class="editing"><td><b>${esc(st.name)}</b></td>${store.mode === 'demo' ? `<td>${esc(st.pin)}</td>` : ''}
        <td><input class="input" id="edit-grade" style="height:36px;width:96px;text-align:center" list="grade-list" maxlength="10" placeholder="-" autocomplete="off" value="${esc(gradeNow(st))}" aria-label="${esc(st.name)} 학년" data-autofocus></td>
        <td><select class="select" id="edit-class" style="height:36px" aria-label="${esc(st.name)} 반">${clsOpts(st.classId)}</select></td>
        <td class="muted">${fmtDate(lastStudy(st.id))}</td>
        <td style="white-space:nowrap"><button class="small-btn primary-sm" data-a="student-save" data-id="${st.id}">저장</button> <button class="small-btn" data-a="student-edit" data-id="">취소</button></td></tr>`
        : `<tr><td><b>${esc(st.name)}</b></td>${store.mode === 'demo' ? `<td>${esc(st.pin)}</td>` : ''}
        <td>${esc(gradeNow(st) || '-')}</td>
        <td>${esc(clsName(D.classes.find(c => c.id === st.classId)) || '-')}</td>
        <td class="muted">${fmtDate(lastStudy(st.id))}</td>
        <td style="white-space:nowrap"><button class="linkbtn" data-a="student-edit" data-id="${st.id}" style="font-size:13px">수정</button><span class="muted" style="margin:0 6px">·</span><button class="linkbtn danger" data-a="student-del" data-id="${st.id}" style="font-size:13px">삭제</button></td></tr>`).join('')}
    </tbody></table></div>` : '<div class="help">아직 학생이 없어요.</div>'}
  </section>`;
}

/* ───────── 목록 정렬·추가 ───────── */
async function reorder(list, col, id, d) {
  const i = list.findIndex(x => x.id === id), j = i + d;
  if (i < 0 || j < 0 || j >= list.length) return;
  const arr = [...list]; [arr[i], arr[j]] = [arr[j], arr[i]];
  await Promise.all(arr.map((x, k) => (x.order !== k ? (x.order = k, store.update(col, x.id, { order: k })) : null)));
}
const MOCK_BOOKS = ['고1', '고2', '고3'].flatMap(g => ['3월', '6월', '9월', '10월'].map(name => ({ group: g, name })));
async function seed() {
  const plan = [['그래머 존', ['중등 기본', '중등 필수', '고등 기본', '고등 필수']], ['2024년 모의고사', MOCK_BOOKS], ['천일문', []], ['내신 단어', []]];
  let firstBook = null;
  for (let ci = 0; ci < plan.length; ci++) {
    const catId = await store.add('categories', { name: plan[ci][0], order: ci });
    for (let bi = 0; bi < plan[ci][1].length; bi++) {
      const it = plan[ci][1][bi], bk = typeof it === 'string' ? { name: it } : it;
      const bid = await store.add('books', { categoryId: catId, ...bk, order: bi });
      if (!firstBook) firstBook = { bid, catId };
    }
  }
  const words = [['accident', '사고'], ['revolve', '회전하다, 공전하다'], ['friendly', '친절한, 다정한'], ['awards ceremony', '시상식'], ['somewhat', '다소'], ['sculpture', '조각품'], ['volunteer', '자원봉사자'], ['expect', '기대하다'], ['sold out', '품절의'], ['scare', '겁주다'], ['participant', '참가자'], ['position', '위치']].map(([en, ko]) => ({ en, ko }));
  await store.add('sets', { bookId: firstBook.bid, title: 'UNIT 01', words, classIds: [], order: 0, createdAt: Date.now() });
  Object.assign(D, await loadAll());
  S.open = { [firstBook.catId]: true }; S.bookId = firstBook.bid;
}


/* ───────── 입력·확인 창 ───────── */
function modal({ title, value, input, okText = '확인', danger = false }) {
  return new Promise(resolve => {
    const root = document.getElementById('modal');
    root.innerHTML = `<div class="modal-back"><form class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div id="modal-title" class="modal-title">${esc(title)}</div>
      ${input ? `<input class="input" name="v" value="${esc(value || '')}" autocomplete="off" required>` : ''}
      <div class="row" style="justify-content:flex-end">
        <button type="button" class="small-btn" data-m="cancel">취소</button>
        <button type="submit" class="primary ${danger ? 'danger-bg' : ''}" style="height:44px">${esc(okText)}</button>
      </div></form></div>`;
    const form = root.querySelector('form'), field = form.querySelector('input');
    const done = v => { root.innerHTML = ''; document.removeEventListener('keydown', onKey, true); resolve(v); };
    const onKey = e => { if (e.key === 'Escape') { e.stopPropagation(); done(input ? null : false); } };
    document.addEventListener('keydown', onKey, true);
    form.addEventListener('submit', e => { e.preventDefault(); done(input ? field.value.trim() : true); });
    form.querySelector('[data-m=cancel]').addEventListener('click', () => done(input ? null : false));
    root.querySelector('.modal-back').addEventListener('click', e => { if (e.target.classList.contains('modal-back')) done(input ? null : false); });
    (field || form.querySelector('[type=submit]')).focus(); if (field) field.select();
  });
}
function choose(title, options) {
  return new Promise(resolve => {
    const root = document.getElementById('modal');
    root.innerHTML = `<div class="modal-back"><div class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div id="modal-title" class="modal-title">${esc(title)}</div>
      <div class="choice-grid">${options.map(([v, l]) => `<button type="button" class="mode" data-m="${v}"><b>${esc(l)}</b></button>`).join('')}</div>
      <div class="row" style="justify-content:flex-end"><button type="button" class="small-btn" data-m="">취소</button></div></div></div>`;
    const done = v => { root.innerHTML = ''; document.removeEventListener('keydown', onKey, true); resolve(v); };
    const onKey = e => { if (e.key === 'Escape') { e.stopPropagation(); done(null); } };
    document.addEventListener('keydown', onKey, true);
    root.querySelectorAll('[data-m]').forEach(bt => bt.addEventListener('click', () => done(bt.dataset.m || null)));
    root.querySelector('.modal-back').addEventListener('click', e => { if (e.target.classList.contains('modal-back')) done(null); });
    root.querySelector('[data-m]').focus();
  });
}
const ask = (title, value) => modal({ title, value, input: true, okText: '저장' });
const sure = msg => modal({ title: msg, okText: /삭제|지울/.test(msg) ? '삭제' : '확인', danger: /삭제|지울/.test(msg) });

/* ───────── 동작 ───────── */
let busy = false;
async function guarded(fn) {
  if (busy) return; busy = true;
  try { await fn(); } catch (e) { console.error(e); toast(e.message || '문제가 생겼어요'); } finally { busy = false; }
}

async function act(a, ds) {
  const set = setOf(S.setId);
  if (isTeacher() && await mateAction(a, ds)) return;
  switch (a) {
    case 'login-tab': S.loginTab = ds.v; if (ds.v === 'teacher') warmNext('teacher'); S.loginErr = ''; return render();
    case 'demo-reset': if (await sure('데모에서 바꾼 내용을 지우고 처음 상태로 되돌릴까요?')) { await store.resetDemo(); await demo.seed(store); toast('처음 상태로 되돌렸어요'); render(); } return;
    case 'teacher-rename': { const v = await ask('선생님 이름 (적은 그대로 보여요)', store.user.name); if (typeof v !== 'string' || !v.trim()) return;
      const n = v.trim().slice(0, 20); if (n === store.user.name) return;
      return guarded(async () => { await store.setTeacherName(n); toast('이름을 바꿨어요'); render(); }); }
    case 'toggle-grp': { S.openGrp = S.openGrp || {}; const k = ds.id, cur = S.openGrp[k] !== undefined ? S.openGrp[k] : D.books.some(b => b.id === S.bookId && (b.categoryId + '|' + b.group) === k); const open = !cur; S.openGrp = { [k]: open }; return render(); } // 한 번에 한 묶음만 펼쳐요
    case 'edit-cat-toggle': S.editOpen = S.editOpen || {}; S.editOpen[ds.id] = !S.editOpen[ds.id]; return render();
    case 'edit-grp-toggle': S.editGrp = S.editGrp || {}; S.editGrp[ds.id] = !S.editGrp[ds.id]; return render();
    case 'import-run': return guarded(() => runImport(ds.id));
    case 'import-skip': { if (!await sure('이 세트를 넣지 않을까요? 이 컴퓨터에서는 다시 묻지 않아요.')) return;
      try { const k = 'mate-words-import-skip', a = JSON.parse(localStorage.getItem(k) || '[]'); a.push(ds.id); localStorage.setItem(k, JSON.stringify(a)); } catch {}
      S.imports = S.imports.filter(x => x.id !== ds.id); return render(); }
    case 'teacher-pw-toggle': S.teacherPw = !S.teacherPw; S.loginErr = ''; return render();
    case 'login-google': S.loginErr = '';
      return guarded(async () => { try { await store.loginTeacherGoogle(); } catch (e) { S.loginErr = e.message; render(); } });
    case 'teacher-signup': {
      const f = $app().querySelector('form[data-form="login-teacher"]');
      const email = f.email.value.trim(), pw = f.pw.value;
      if (!email || pw.length < 6) { S.loginErr = '이름과 6자 이상의 비밀번호를 입력한 뒤 눌러 주세요.'; return render(); }
      return guarded(async () => { try { await store.signupTeacher(email, pw); } catch (e) { S.loginErr = e.message; render(); } });
    }
    case 'demo-as': { if (!demo) return; const go = D.students.find(s => s.name === '노은결' && s.pin) || D.students.find(s => s.pin); if (ds.v === 'student' && !go) return toast('PIN이 있는 학생이 없어요');
      pauseTest(); flushProg(); try { localStorage.removeItem(snapKey()); localStorage.removeItem(dataKey(store.user.uid)); } catch {} S.draft = null; S.quiz = null; S.paper = null; S.study = null; S.screen = 'list'; S.loginTab = 'student'; S.loginErr = ''; window.scrollTo({ top: 0 }); return ds.v === 'student' ? store.loginStudent(go.name, go.pin) : store.loginTeacherGoogle(); }
    case 'logout': if (await sure('로그아웃할까요?')) { pauseTest(); flushProg(); try { localStorage.removeItem(snapKey()); localStorage.removeItem(dataKey(store.user.uid)); } catch {} S.draft = null; S.quiz = null; S.paper = null; S.study = null; S.screen = 'list'; S.loginTab = 'student'; S.loginErr = ''; if (!demo) hwApp.off(); await lvEnd(); await store.logout(); } return;
    case 'view': pauseTest(); S.view = ds.v; S.screen = 'list'; S.study = null; S.edit = false; S.formErr = '';
      if (((ds.v === 'classes' || ds.v === 'students') && isTeacher()) || ds.v === 'tests') await guarded(loadAll);
      S.reportTestId = null; // 학생들의 최신 진도 불러오기
      if (ds.v !== 'sets' && !S.classId && D.classes[0]) S.classId = D.classes[0].id;
      if (ds.v === 'sets') S.setId = null;
      return render();
    case 'go-review': return startReview();
    case 'toggle-cat': { const willOpen = !S.open[ds.id]; S.open = willOpen ? { [ds.id]: true } : {}; } // 한 번에 한 목록만 펼쳐요
      { S.openGrp = S.openGrp || {}; D.books.filter(b => b.categoryId !== ds.id || !S.open[ds.id]).filter(b => b.group).forEach(b => { S.openGrp[b.categoryId + '|' + b.group] = false; }); } // 목록을 닫으면 안의 묶음도 닫혀요
      return render();
    case 'unit-kind': S.unitKind = ds.v; return render();
    case 'pick-book': { const b = bookOf(ds.id); S.openGrp = {}; if (b) S.open = { [b.categoryId]: true }; if (b && b.group) S.openGrp[b.categoryId + '|' + b.group] = true; } // 다른 책을 고르면 다른 묶음은 닫혀요
      S.unitKind = 'word'; S.bookId = ds.id; S.setId = null; S.screen = 'list'; S.study = null; return render();
    case 'edit-toggle': S.edit = !S.edit; return render();
    case 'open-set': S.setId = ds.id; S.screen = 'detail'; S.opt.range = -1; S.opt.scope = 'all'; window.scrollTo({ top: 0 }); return render();
    case 'goto-set': { const s = setOf(ds.id); if (!s) return; const b = bookOf(s.bookId);
      S.view = 'sets'; S.bookId = s.bookId; if (b) S.open[b.categoryId] = true; S.setId = s.id; S.screen = 'detail'; return render(); }
    case 'back-units': S.screen = 'list'; S.setId = null; return render();
    case 'opt-parts': Object.assign(S.opt, { parts: +ds.v, range: +ds.v ? 0 : -1 }); return render();
    case 'opt-range': S.opt.range = +ds.v; return render();
    case 'opt-dir': S.opt.dir = ds.v; return render();
    case 'opt-scope': S.opt.scope = ds.v; return render();
    case 'opt-count': S.opt.count = ds.v; return render();
    case 'opt-qtype': S.opt.qtype = ds.v; return render();
    case 'opt-scount': S.opt.scount = ds.v; return render();
    case 'opt-sshape': S.opt.sshape = ds.v; return render();
    case 'opt-shape': S.opt.shape = ds.v; return render();
    case 'speak': return speak(ds.v);
    case 'toggle-known': { const w = set.words[+ds.i], p = prog(set.id), k = wkey(w);
      if (p.known[k]) delete p.known[k]; else p.known[k] = true; saveProg(set.id); return render(); }
    case 'toggle-star': { const w = set.words[+ds.i], p = prog(set.id), k = wkey(w);
      if (p.star[k]) delete p.star[k]; else p.star[k] = true; saveProg(set.id); return render(); }
    case 'copy-list': {
      const text = set.words.map(w => `${w.en}\t${w.ko}`).join('\n');
      try { await navigator.clipboard.writeText(text); toast('단어 목록을 복사했어요'); }
      catch { const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); toast('단어 목록을 복사했어요'); }
      return;
    }
    case 'paper': { const pp = makePaper(set); if (!pp) return; return showPaper(pp); }
    case 'paper-new': { const old = S.paper, pp = old.mix ? makePaper(mixSet(), true) : makePaper(setOf(old.setId)); if (!pp) return;
      pp.savedId = old.savedId; S.paper = pp; render(); try { await savePaper(pp); saveSnap(); } catch (e) { console.error(e); toast('시험지를 저장하지 못했어요. 인쇄는 할 수 있어요'); } return; }
    case 'paper-each': return eachPapers();
    case 'pp-all': S.quiz.pp = flipAll(S.quiz.pp || [], quizPapers().map(t => t.id)); return render();
    case 'pp-view': return showPaper(mixOpen(pickedPapers()));
    case 'pp-open': return showPaper(mixOpen(openPaper(D.papers.find(t => t.id === ds.id))));
    case 'pp-print': return printPaper(pickedPapers(), ds.v);
    case 'pp-del': { const t = D.papers.find(x => x.id === ds.id); if (!t || Date.now() - (S.ppAt || 0) < 350) return; S.ppAt = Date.now(); // 묻지 않고 바로 지워요 (Haley). 두 번 눌려도 다음 줄까지 지우지 않아요
      return guarded(async () => { await store.remove('tests', t.id); D.papers = D.papers.filter(x => x.id !== t.id); S.quiz.pp = (S.quiz.pp || []).filter(x => x !== t.id); toast('시험지를 삭제했어요'); render(); }); }
    case 'pp-dels': { const L = quizPapers().filter(t => (S.quiz.pp || []).includes(t.id)); if (!L.length) return;
      return guarded(async () => { try { for (const t of L) { await store.remove('tests', t.id); D.papers = D.papers.filter(x => x.id !== t.id); S.quiz.pp = S.quiz.pp.filter(x => x !== t.id); } toast(`시험지 ${L.length}개를 삭제했어요`); } finally { render(); } }); }
    case 'paper-print': return printPaper();
    case 'paper-download': return downloadPaper();
    case 'paper-pdf': return pdfPaper();
    case 'paper-part': S.paperPart = S.paperPart === ds.v ? null : ds.v; return render();
    case 'paper-close': S.screen = S.paper.back || 'detail'; return render();
    case 'quiz-each': return createEachTests();
    case 'sa-open': S.sa = { book: S.bookId, cls: (clsOf(S.saCls) || D.classes[0] || {}).id, stu: [], ed: {}, fresh: true }; return render();
    case 'sa-close': return saClose();
    case 'sa-cls': if (S.sa.cls !== ds.id) { S.sa.cls = S.saCls = ds.id; S.sa.stu = []; } return saSync();
    case 'sa-stu': { const v = S.sa; v.stu = !ds.id ? [] : v.stu.includes(ds.id) ? v.stu.filter(x => x !== ds.id) : [...v.stu, ds.id]; return saSync(); }
    case 'sa-all': { const L = saKinds(S.sa.book)[+ds.v][0], on = !L.every(x => saOn(x) === 2); L.forEach(x => saSet(x, on)); return saSync(); }
    case 'quiz-open': {
      S.reportTestId = null;
      S.quiz = { bookId: S.bookId, kind: S.unitKind === 'sentence' ? 'sentence' : 'word', sel: [] }; S.screen = 'quiz'; window.scrollTo({ top: 0 }); return render(); }
    case 'quiz-close': S.screen = 'list'; return render();
    case 'quiz-all': S.quiz.sel = flipAll(S.quiz.sel, setsOfBook(S.quiz.bookId).filter(x => (x.type === 'sentence') === (S.quiz.kind === 'sentence')).map(x => x.id)); return render();
    case 'quiz-page': S.quiz.page = +ds.v; return render();
    case 'quiz-paper': { const pp = makePaper(mixSet(), true); if (!pp) return; return showPaper(pp); }
    case 'study': return startStudy(ds.v, ds.mix === '1' || (S.study && S.study.back === 'quiz' && S.screen === 'study'));
    case 'study-quit': { if (pauseTest() && S.study.testId) toast('나중에 이어서 볼 수 있어요'); const back = (S.study && S.study.back) || 'detail', tid = S.study && S.study.testId; S.study = null; S.screen = back === 'tests' ? 'list' : back; if (back === 'tests') S.testFilter = subOf(tid, store.user.uid) ? 'done' : 'todo'; return render(); }
    case 'study-again': { const m = S.study.mode; if (!await sure('처음부터 다시 할까요?')) return; dropPaused(S.study.key); return startStudy(m, false, true); }

    // 학습 진행
    case 'flip': S.study.flipped = !S.study.flipped; return render();
    case 'memo': { const st = S.study, ok = ds.v === '1'; record(st.items[st.i].w.sid || st.setId, st.items[st.i].w, ok); ok ? st.good++ : st.bad++; return advance(); }
    case 'pick': {
      const st = S.study, it = st.items[st.i], choice = it.options[+ds.i], ok = choice === answerOf(it.w, st.dir);
      if (st.mode === 'test') { it.ok = ok; it.given = choice; return advance(); }
      if (st.picked != null) return;
      st.picked = +ds.i; record(it.w.sid || st.setId, it.w, ok); ok ? st.good++ : st.bad++; render();
      if (ok) setTimeout(() => { if (S.study === st && st.picked != null) advance(); }, 650);
      return;
    }
    case 'next': return advance();
    case 'assign-open': if (ds.mix === '1' && !(S.quiz && S.quiz.sel.length)) { toast('시험 볼 세트를 골라 주세요'); return; }
      S.assign = { mix: ds.mix === '1', setId: S.setId, back: S.screen }; S.formErr = ''; S.screen = 'assign'; window.scrollTo({ top: 0 }); return render();
    case 'assign-close': S.screen = (S.assign && S.assign.back) || 'detail'; S.assign = null; return render();
    case 'take-test': return startAssigned(ds.id);
    case 'mt-open': S.mtOpen = S.mtOpen === ds.id ? null : ds.id; return render();
    case 'test-filter': pauseTest(); S.testFilter = ds.v; S.screen = 'list'; S.study = null; return render();
    case 'wr-src': { const v = wrState(); v.src = ds.v; v.off = {}; v.stu = {}; return render(); }
    case 'wr-all': wrState().all = ds.v === '1'; return render();
    case 'wr-more': { const m = wrState().more; m[ds.id] = !m[ds.id]; return render(); }
    case 'wr-word': { const m = wrState().off, k = ds.id + '|' + ds.v; m[k] = !m[k]; return render(); }
    case 'wr-make': return createWrongTests();
    case 'ct-open': S.when = null; S.ct = { classId: S.classId, cat: null, book: null, kind: 'word', sel: [] }; S.formErr = ''; window.scrollTo({ top: 0 }); return render();
    case 'ct-new': S.when = null; S.ct = { gv: true, classId: gvS().cls || D.classes[0].id, cat: null, book: null, kind: 'word', sel: [] }; S.formErr = ''; window.scrollTo({ top: 0 }); return render();
    case 'ct-close': S.ct = null; return render();
    case 'ct-target': S.ct.hand = true; S.ct.target = ds.v; if (!S.ct.stu) S.ct.stu = []; return render();
    case 'ct-stu-all': S.ct.hand = true; S.ct.stu = flipAll(S.ct.stu || [], D.students.filter(st => st.classId === S.ct.classId).map(st => st.id)); return render();
    case 'ct-kind': if (S.ct.kind !== ds.v) { S.ct.kind = ds.v; S.ct.sel = []; } return render();
    case 'ct-each': S.ct.each = !!ds.v; return render();
    case 'ct-all': S.ct.sel = flipAll(S.ct.sel, setsOfBook(S.ct.book).filter(x => inCls(x, S.ct.classId)).filter(x => (x.type === 'sentence') === (S.ct.kind === 'sentence')).map(x => x.id)); ctWho(); return render();
    case 'report-open': S.resStu = null; S.reportTestId = ds.id; window.scrollTo({ top: 0 }); return render();
    case 'report-close': S.reportTestId = null; return render();
    case 'test-del': { const t = D.tests.find(x => x.id === ds.id); if (!t || !await sure(`"${t.title}" 시험을 삭제할까요? 학생 제출 결과도 함께 안 보이게 돼요.`)) return;
      return guarded(async () => { await store.remove('tests', t.id); D.tests = D.tests.filter(x => x.id !== t.id); S.reportTestId = null; toast('시험을 삭제했어요'); render(); }); }
    case 'ge-cut': return groupSave(+ds.i, +ds.k);
    case 'ge-auto': return groupSave(+ds.i);
    case 'tok-add': { const it = S.study.items[S.study.i]; if (!it.built.includes(+ds.i)) it.built.push(+ds.i); return render(); }
    case 'tok-del': { const it = S.study.items[S.study.i]; it.built.splice(+ds.i, 1); return render(); }
    case 'tok-reset': { S.study.items[S.study.i].built = []; return render(); }
    case 'order-check': {
      const st = S.study, it = st.items[st.i], given = it.built.map(ti => it.tokens[ti]).join(' ');
      const ok = normEn(given) === normEn(it.w.en);
      if (st.mode === 'test') { it.given = given; it.ok = ok; return advance(); }
      st.checked = { ok, input: given }; record(it.w.sid || st.setId, it.w, ok); ok ? st.good++ : st.bad++;
      return render();
    }
    case 'tile': {
      const st = S.study, side = ds.side, i = +ds.i;
      st.miss = null;
      if (!st.pick || st.pick.side === side) { st.pick = { side, i }; return render(); }
      if (st.pick.i === i) {
        st.matched[i] = true; st.pick = null;
        if (Object.keys(st.matched).length === st.left.length) {
          st.round++;
          if (st.round * 6 >= st.all.length) st.done = true; else setupMatch(st);
        }
      } else {
        st.miss = { [st.pick.side]: st.pick.i, [side]: i }; st.pick = null;
      }
      return render();
    }
    case 'override': {
      const st = S.study, it = st.items[+ds.i]; if (!it || it.ok) return;
      it.ok = true; const sid = it.w.sid || st.setId, p = prog(sid), k = wkey(it.w);
      p.known[k] = true; if (p.review[k] && p.review[k].stage === 0) delete p.review[k]; if (p.miss && p.miss[k] && --p.miss[k].n < 1) delete p.miss[k]; saveProg(sid);
      const score = st.items.filter(x => x.ok).length;
      if (st.resultId) { store.update('results', st.resultId, { score }).catch(() => {}); const r = D.results.find(x => x.id === st.resultId); if (r) r.score = score; }
      return render();
    }

    // 세트 편집 (선생님)
    case 'set-new': {
      if (!D.books.length) { toast('먼저 목록 편집에서 책을 추가해 주세요'); return; }
      S.draft = null; S.editorType = S.unitKind === 'sentence' ? 'sentence' : 'word'; S.editorSetId = null; S.editorBookId = S.bookId || D.books[0].id; S.screen = 'editor'; S.formErr = ''; return render();
    }
    case 'set-edit': S.draft = null; S.editorSetId = ds.id; S.screen = 'editor'; S.formErr = ''; return render();
    case 'editor-cancel': S.draft = null; S.screen = S.editorSetId && setOf(S.editorSetId) && S.setId ? 'detail' : 'list'; return render();
    case 'set-del': {
      const s = setOf(ds.id); if (!s || !await sure(`"${s.title}" 세트를 삭제할까요? 되돌릴 수 없어요.`)) return;
      return guarded(async () => { await store.remove('sets', s.id); D.sets = D.sets.filter(x => x.id !== s.id); S.setId = null; S.screen = 'list'; toast('세트를 삭제했어요'); render(); });
    }

    // 분류·책 편집
    case 'cat-add': { const name = await ask('새 목록 이름'); if (!name || !name.trim()) return;
      return guarded(async () => { const id = await store.add('categories', { name: name.trim(), order: D.cats.length }); D.cats.push({ id, name: name.trim(), order: D.cats.length }); render(); }); }
    case 'cat-rename': { const c = catOf(ds.id), name = await ask('분류 이름', c.name); if (!name || !name.trim()) return;
      return guarded(async () => { await store.update('categories', c.id, { name: name.trim() }); c.name = name.trim(); render(); }); }
    case 'cat-del': { const c = catOf(ds.id), bs = booksOfCat(c.id);
      if (bs.length) { toast('안에 있는 책을 먼저 지워 주세요'); return; }
      if (!await sure(`"${c.name}" 분류를 삭제할까요?`)) return;
      return guarded(async () => { await store.remove('categories', c.id); D.cats = D.cats.filter(x => x.id !== c.id); render(); }); }
    case 'cat-move': return guarded(async () => { await reorder(D.cats, 'categories', ds.id, +ds.d); D.cats.sort(byOrder); render(); });
    case 'book-add': { const v = await ask('교재 추가 (묶음 : 고1 / 3월, 6월, 9월)'); const list = parseBookInput(v); if (!list.length) return;
      return guarded(async () => { let order = booksOfCat(ds.id).length;
        for (const it of list) { const doc = { categoryId: ds.id, name: it.name, group: it.group, order: order++ }; const id = await store.add('books', doc); D.books.push({ id, ...doc }); }
        D.books.sort(byOrder); S.open[ds.id] = true; S.editOpen = { ...(S.editOpen || {}), [ds.id]: true };
        if (list[0].group) S.editGrp = { ...(S.editGrp || {}), [ds.id + '|' + list[0].group]: true }; render(); }); }
    case 'book-rename': { const b = bookOf(ds.id), v = await ask('책 이름 (묶음은 고1 / 3월처럼 적어요)', bkFull(b)); const it = parseBookInput(v)[0]; if (!it) return;
      const name = parseBookInput(v).length > 1 ? String(v).split('/').pop().trim() : it.name;
      return guarded(async () => { await store.update('books', b.id, { name, group: it.group }); b.name = name; b.group = it.group; render(); }); }
    case 'book-del': { const b = bookOf(ds.id), ss = setsOfBook(b.id);
      if (!await sure(ss.length ? `"${b.name}"과 안에 있는 세트 ${ss.length}개를 모두 삭제할까요? 되돌릴 수 없어요.` : `"${b.name}"을 삭제할까요?`)) return;
      return guarded(async () => { for (const s of ss) await store.remove('sets', s.id); await store.remove('books', b.id);
        D.sets = D.sets.filter(s => s.bookId !== b.id); D.books = D.books.filter(x => x.id !== b.id); if (S.bookId === b.id) S.bookId = null; render(); }); }
    case 'book-move': { const b = bookOf(ds.id); return guarded(async () => { // 같은 묶음 안에서만 움직여요
      const full = booksOfCat(b.categoryId), sib = full.filter(x => (x.group || '') === (b.group || '')), t = sib[sib.indexOf(b) + +ds.d]; if (!t) return;
      const arr = [...full], i = arr.indexOf(b), j = arr.indexOf(t); [arr[i], arr[j]] = [arr[j], arr[i]];
      await Promise.all(arr.map((x, k) => (x.order !== k ? (x.order = k, store.update('books', x.id, { order: k })) : null)));
      D.books.sort(byOrder); render(); }); }
    case 'seed': return guarded(async () => { await seed(); render(); toast('기본 목록을 만들었어요'); });

    // 반 관리
    case 'pick-class': S.ct = null; S.reportTestId = null; S.classId = ds.id; S.formErr = ''; return render();
    case 'res-view': S.resView = ds.v; return render();
    case 'res-stu': S.resStu = ds.id; S.resFresh = true; return render();
    case 'res-close': { const id = S.resStu; S.resStu = null; render(); const b = $app().querySelector(`[data-a="res-stu"][data-id="${CSS.escape(id || '')}"]`); if (b) b.focus({ preventScroll: true }); return; }
    case 'res-wr': { const v = wrState(); v.stu = Object.fromEntries(D.students.filter(s => s.classId === S.classId).map(s => [s.id, s.id === ds.id])); v.all = false; S.resStu = null; S.view = 'wrong'; window.scrollTo({ top: 0 }); return render(); }
    case 'stu-filter': S.stuFilter = ds.id; S.formErr = ''; return render();
    case 'student-edit': S.editStu = ds.id || null; return render();
    case 'student-save': { const st = D.students.find(x => x.id === ds.id); if (!st) return;
      const g = cleanGrade(($app().querySelector('#edit-grade') || {}).value), cid = ($app().querySelector('#edit-class') || {}).value || '';
      const up = {}; if (g !== gradeNow(st)) Object.assign(up, { grade: g, gradeYear: schoolYear() }); if (cid !== (st.classId || '')) up.classId = cid;
      S.editStu = null; if (!Object.keys(up).length) return render();
      return guarded(async () => { await store.update('students', st.id, up); Object.assign(st, up); toast(`${st.name} 학생 정보를 바꿨어요`); render(); }); }
    case 'student-del': { const s = D.students.find(x => x.id === ds.id);
      if (!await sure(`${s.name} 학생을 삭제할까요? 이 학생은 더 이상 들어올 수 없어요.`)) return;
      return guarded(async () => { await store.deleteStudent(s.id); D.students = D.students.filter(x => x.id !== s.id); render(); }); }
  }
}

/* ───────── 메이트 통합 화면 (선생님): 오늘 · 단어시험 · 엠베스트 · WORDS · 학생·반 ───────── */
// [값, 이름, 고른 탭과 제목 띠 색, 작은 네모 색]
// 사이트 제목(시안 1번): MATE 글자 뒤에 노란 점. 크기는 CSS의 .logo svg 높이로 정해요
const LOGO = `<span class="logo"><svg role="img" aria-label="MATE" viewBox="98 0 6060 1448"><g transform="translate(0 1448) scale(1 -1)"><g fill="currentColor"><path d="M572 1448 916 606H934L1278 1448H1752V0H1380V852H1368L1038 10H810L482 858H470V0H98V1448Z"/><path transform="translate(1765 0)" d="M44 0 526 1448H1044L1524 0H1114L1027 284H542L456 0ZM939 572 790 1058H778L630 572Z"/><path transform="translate(3225 0)" d="M56 1448H1304V1140H868V0H492V1140H56Z"/><path transform="translate(4555 0)" d="M98 1448H1132V1140H478V878H1078V570H478V308H1130V0H98Z"/></g><rect x="5830" width="328" height="328" rx="70" fill="#f8d93f"/></g></svg></span>`;
const TABS = [['today', 'Today', '#f0eafc', ''], ['wtest', 'Test', '#e9effd', '#8fadf5'], ['words', 'Words', '#eef7df', '#a9d86c'], ['mbest', 'Mbest', '#ffecc2', '#fbb52e'], ['hw', '숙제', '#fdeaf0', '#f3a6ba'], ['people', '관리', '#fff8cf', '']];
const tabsNow = () => TABS;
const TOOL = { test: 'Test', mbest: 'Mbest', words: 'Words' };
const DOW = ['일', '월', '화', '수', '목', '금', '토'];
const toolsOf = s => ({ test: true, mbest: false, words: true, ...((s && s.tools) || {}) });
const clsOf = id => D.classes.find(c => c.id === id);
const daysOf = c => (c && Array.isArray(c.days) ? c.days : []);
const daysLabel = ds => { const a = [...ds].sort((x, y) => ((x + 6) % 7) - ((y + 6) % 7)); return a.length === 5 && [1, 2, 3, 4, 5].every(d => a.includes(d)) ? '월–금' : a.map(d => DOW[d]).join(', '); };
const tag = k => `<span class="mtag">${TOOL[k]}</span>`;
const mdate = s => { const d = new Date(s + 'T00:00:00'); return `${d.getMonth() + 1}월 ${d.getDate()}일 (${DOW[d.getDay()]})`; };

const band = (h, p, subs, a, cur) => `<div class="band">${h.startsWith('<div') ? h : `<h1>${h}</h1>`}${p ? `<p>${p}</p>` : ''}${subs ? `<div class="tseg" role="group" aria-label="하위 메뉴">${subs.map(([v, n]) => `<button data-a="${a}" data-v="${v}" aria-pressed="${cur === v}">${n}</button>`).join('')}</div>` : ''}</div>`;
function teacherShell() {
  const L = tabsNow(), t = L.find(x => x[0] === S.tab) || L.find(x => x[0] === 'words'), tab = t[0];
  const tabs = L.map(([k, n, c, dot]) => `<button class="tab" data-a="tab" data-v="${k}" style="--c:${c}" ${k === tab ? 'aria-current="page"' : ''}>${dot ? `<i class="dot" aria-hidden="true" style="background:${dot}"></i>` : ''}<span class="tw" data-t="${n}">${n}</span></button>`).join('');
  let body;
  if (tab === 'people') {
    const p = S.psub || 'students';
    const [h, m] = p === 'classes' ? [`반 ${D.classes.length}개`, '요일과 등원 시간을 정해요.'] : p === 'holidays' ? [calNav(), '날짜를 누르면 일정을 넣을 수 있어요.'] : [`학생 ${D.students.length}명`, '이름을 누르면 고칠 수 있어요.'];
    body = band(h, m, [['students', '학생'], ['classes', '반'], ['holidays', '방학·일정']], 'psub', p) + peopleView();
  } else if (tab === 'words') {
    if (!['sets', 'given', 'classes', 'wrong'].includes(S.view)) S.view = 'sets';
    body = band({ sets: '단어장', given: '시험', classes: '결과', wrong: '복습' }[S.view], { sets: `세트 ${D.sets.length}개`, given: '시험을 내고 고쳐요. 마감 날짜가 지나면 저절로 마감돼요.', classes: '학생마다 진도, 점수, 틀린 단어를 봐요.', wrong: '학생마다 틀린 단어를 모아 시험을 내요.' }[S.view], [['sets', '세트'], ['given', '시험'], ['classes', '결과'], ['wrong', '복습']], 'wsub', S.view)
      + (S.view === 'given' ? `<main class="panel given" aria-live="polite">${panel()}</main>` : `<div class="layout ${S.view === 'sets' ? '' : 'bycls'}">${middle()}<main class="panel" aria-live="polite">${S.view === 'sets' ? importBanner() : ''}${panel()}</main></div>`);
  } else if (demo) body = demo.board(tab, D);
  else body = liveView(tab);
  return `<div class="mwrap"><header class="mhead">${LOGO}</header>
    <div class="tabline"><nav class="tabs" aria-label="메뉴">${tabs}</nav><div class="mme"><button class="mname" data-a="teacher-rename" title="눌러서 이름 바꾸기">${esc(store.user.name)}</button>${demo ? '<button class="b s" data-a="demo-as" data-v="student">학생 화면</button>' : ''}<button class="g" data-a="logout">로그아웃</button></div></div>
    <div class="folder tab-${tab}" style="--c:${t[2]}">${body}</div></div>`;
}

/* Test·Mbest 실제 기록 (실제 사이트, 선생님만). 예전 진도표가 쓰던 자리에서 읽고 그대로 저장해요. 학생 화면과 학생이 읽는 문서에는 넣지 않아요 */
const LV = { st: '', err: '', raw: null, stop: null, key: '' };
const lvShown = () => isTeacher() && !demo && brd && ['today', 'wtest', 'mbest', 'hw'].includes(S.tab);
// 다른 기기에서 적은 것이 들어오면 다시 그려요. 숫자를 적는 중이거나 창이 열려 있으면 끝날 때까지 기다려요
const lvTyping = () => { const e = document.activeElement; return !!(e && /^(INPUT|TEXTAREA|SELECT)$/.test(e.tagName) && e.closest('.folder')); };
let lvT = 0, lvPress = false;
// 버튼을 누르고 있는 사이에 화면을 다시 그리면 그 누름이 사라져요. 손을 뗄 때까지 기다려요
document.addEventListener('pointerdown', () => { lvPress = true; }, true);
for (const n of ['pointerup', 'pointercancel']) document.addEventListener(n, () => setTimeout(() => { lvPress = false; }), true);
addEventListener('blur', () => { lvPress = false; });
function lvDraw() { clearTimeout(lvT); if (!lvShown()) return; if (LV.st === 'ok' && LV.used && (LV.busy || lvPress || lvTyping() || brd.isOpen())) { lvT = setTimeout(lvDraw, lvPress ? 80 : 500); return; } if (LV.st !== 'ok' || LV.used !== LV.raw) render(); }
// 반 이름이 같은 반이 둘이면 선생님 이름을 붙여요
const lvCls = c => (!c ? '' : D.classes.some(x => x !== c && x.name === c.name) ? clsName(c) : c.name);
function lvFill() {
  if (!brd || !LV.raw || (LV.used && (LV.busy || brd.isOpen()))) return;
  const now = { students: D.students.map(s => { const c = clsOf(s.classId); return { id: s.id, name: s.name, grade: gradeNow(s), g0: s.grade || '', gy0: s.gradeYear || 0, cls: lvCls(c), teacher: teacherOf(s), time: s.time || (c && c.time) || '', days: daysOf(c).filter(d => d > 0 && d < 6).map(d => d - 1), tools: toolsOf(s), links: s.links }; }), classes: D.classes.map(c => ({ name: lvCls(c), teacher: c.teacher })), holidays: D.holidays };
  const key = JSON.stringify(now); if (LV.key === key && LV.used === LV.raw) return;
  brd.live(toBoard(LV.raw, now, { schoolYear, nextGrade, cleanGrade, iso: d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` })); LV.key = key; LV.used = LV.raw; LV.snap = snap(brd.now());
}
// 화면에서 바뀐 것을 찾아 저장해요. 화면은 먼저 바뀌고 저장은 뒤에서 차례로 해요
function lvSave() {
  if (demo || !brd || LV.st !== 'ok' || !LV.snap) return;
  const b = brd.now(), day = n => ymd(new Date(Date.now() - n * 864e5)), C = changes(b, LV.snap, { today: today(), year: schoolYear(), at: Date.now(), keep: day(30) });
  if (!C.ops.length) return;
  LV.snap = snap(b); brd.index(); LV.busy = (LV.busy || 0) + 1;
  const seq = LV.seq, run = async () => {
    let bad = ''; await store.old.writeAll(C.ops).catch(e => { bad = e.message; });
    if (seq !== LV.seq) return;
    if (!bad) for (const [uid, src, ids] of C.links) { const s = D.students.find(x => x.id === uid), l = (s && s.links) || {}; if (!s || ids.every(id => (l[src] || []).includes(id))) continue;
      const links = { ...l, [src]: [...new Set([...(l[src] || []), ...ids])] }; try { await store.update('students', uid, { links }); s.links = links; } catch (e) { console.error(e); } }
    // 방금 저장한 것이 받아 온 기록에 들어올 때까지 기다렸다가 맞춰요. 먼저 그리면 방금 누른 결석이나 기록이 잠깐 풀려 보여요
    const t0 = Date.now(), settle = () => { if (seq !== LV.seq) return; if (!bad && LV.raw && !store.old.landed(LV.raw)) { if (Date.now() - t0 < 5000) return setTimeout(settle, 150); store.old.forget(); }
      LV.busy--; if (bad) { LV.used = null; toast(`저장하지 못했어요. ${bad}. 저장된 내용으로 되돌렸어요`); } lvDraw(); };
    setTimeout(settle, bad ? 0 : 200);
  };
  LV.chain = (LV.chain || Promise.resolve()).then(run);
}
addEventListener('beforeunload', e => { if (LV.busy || (hold && hold.list.length) || LV.st === 'move') e.preventDefault(); }); // 저장하는 중에 닫으면 물어봐요
// 관리에서 지운 학생: 기록은 남기고 Test·Mbest 목록에서만 빼요
async function lvGone(links) {
  if (!links || LV.st !== 'ok') return;
  for (const [k, p] of [['test', 'students/'], ['mbest', 'embest/main/students/']]) for (const id of links[k] || []) await store.old.write(p + id, d => d && { ...d, gone: true }).catch(e => console.error(e));
}
// 예전 진도표에만 있는 방학·일정: 관리 탭으로 옮기면 거기서 고칠 수 있어요
const lvHol = () => (LV.raw ? [...LV.raw.test.events.map(e => ['events/', e, !!e.noTest]), ...LV.raw.mbest.breaks.map(e => ['embest/main/breaks/', e, true])] : []).filter(([, e]) => e.from && !e.moved && (e.to || e.from) >= today() && !D.holidays.some(h => h.from === e.from && (h.to || h.from) === (e.to || e.from)));
async function lvHolMove(add) {
  for (const [p, e, off] of lvHol()) {
    if (add && !D.holidays.some(h => h.from === e.from && (h.to || h.from) === (e.to || e.from))) { const h = { from: e.from, to: e.to && e.to > e.from ? e.to : '', title: String(e.name || '').trim() || '방학', off }; D.holidays.push({ id: await store.add('holidays', h), ...h }); }
    await store.old.write(p + e.id, d => d && { ...d, moved: true }); e.moved = true;
  }
  toast(add ? '관리 달력으로 옮겼어요' : '예전 일정을 뺐어요'); render();
}
function lvWatch() {
  LV.st = 'wait'; LV.err = '';
  LV.stop = store.old.watch(raw => { LV.raw = raw; LV.st = 'ok'; lvDraw(); }, m => { LV.st = 'out'; LV.err = m; LV.stop = null; LV.raw = null; lvDraw(); });
}
async function lvStart(login) {
  if (['wait', 'ok', 'move'].includes(LV.st)) return;
  LV.st = 'wait'; LV.err = ''; const me = LV.seq = (LV.seq || 0) + 1;
  try {
    if (!login) await store.sure; // 로그인 확인을 기다려요
    let who = login ? await store.old.login() : ''; LV.home = await store.old.home(); // 팝업이 막히지 않게 로그인 창부터 열어요
    if (!who) who = await store.old.ready(); if (me !== LV.seq) return;
    if (who && LV.home === 'empty') { LV.st = 'move'; lvDraw(); await store.old.move(); if (me !== LV.seq) return; LV.home = 'new'; toast('예전 기록을 모두 가져왔어요'); }
    if (who) lvWatch(); else LV.st = 'out';
  }
  catch (e) { if (me !== LV.seq) return; LV.st = 'out'; LV.err = e.message; }
  lvDraw();
}
async function lvEnd() { LV.seq = (LV.seq || 0) + 1; if (LV.stop) LV.stop(); Object.assign(LV, { st: '', err: '', raw: null, used: null, stop: null, key: '', snap: null, busy: 0, chain: null }); if (brd && !demo) brd.live(null); if (!demo && store.old) await store.old.logout(); }
/* 학원앱(Apps Script)에서 낸 숙제를 읽어 와 숙제 탭에 보여 줘요(Haley). 읽기만 하고 학원앱은 바꾸지 않아요.
   비밀번호는 이 컴퓨터에만 저장하고(로그아웃하면 지움) 학원앱 말고는 어디에도 보내지 않아요. 숙제 자료는 메모리에만 둬요 */
const HWA = { url: 'https://script.google.com/macros/s/AKfycbzSahcQ7gD7ZE9JLARJxjLJiVIXOroOQ4EBfW3ajDN4NqOrxgDURHxm4t-j6bfNQ58TEw/exec', at: 0, busy: false, seq: 0, uid: '' };
const hwKey = () => `mate-words-hw:${(store.user || {}).uid}`, hwPw = () => { try { return localStorage.getItem(hwKey()) || ''; } catch { return ''; } };
function hwDraw(n = 0) { if (!lvShown() || S.tab !== 'hw') return; const typing = document.querySelector('#bd-hwp');
  if (lvPress || LV.busy || (brd.isOpen() && !typing && !document.querySelector('[data-a=bd-hwre]'))) { if (n < 240) setTimeout(() => hwDraw(n + 1), lvPress ? 80 : 500); return; } render(); }
const hwCall = (fn, args) => { const c = new AbortController(), t = setTimeout(() => c.abort(), 40000); return fetch(HWA.url, { method: 'POST', credentials: 'omit', redirect: 'follow', signal: c.signal, body: JSON.stringify({ fn, args }) }).then(r => r.json()).finally(() => clearTimeout(t)); };
// 열려 있는 리포트 창만 다시 그려요 (내려 보던 자리는 그대로)
function hwPaint() { if (S.tab !== 'hw' || !brd || !brd.hwOpen()) return; if (lvPress) return setTimeout(hwPaint, 80); const o = document.querySelector('.dlg'), y = o ? o.scrollTop : 0; render(); const n = document.querySelector('.dlg'); if (n) n.scrollTop = y; }
const hwApp = {
  // 자료마다 리포트를 받아요. 한 번에 셋씩, 5분 안에 받은 것은 그대로 써요
  async report(ids, again) {
    const pw = hwPw(), rep = brd.hwRep(), seq = HWA.seq, Q = ids.filter(id => { const c = rep[id]; return !c || (c.st === 'ok' && Date.now() - c.at > 3e5) || (c.st === 'err' && (again || Date.now() - c.at > 5000)); });
    for (const id of Q) rep[id] = { ...rep[id], st: 'wait' };
    const work = async () => { for (let id; (id = Q.shift());) { let rows = null; try { const j = await hwCall('teacherReport', [pw, id]); if (j && j.ok && j.r && Array.isArray(j.r.rows)) rows = j.r.rows.map(({ name, first, retries, done, left }) => ({ name, first: first && { score: first.score, took: first.took, wrong: first.wrong || [] }, retries, done, left })); } catch {}
      if (seq !== HWA.seq || brd.hwRep() !== rep) return; rep[id] = rows ? { st: 'ok', at: Date.now(), rows } : { ...rep[id], st: 'err', at: Date.now() }; hwPaint(); } };
    await Promise.all([work(), work(), work()]);
  },
  async load(say, pw = hwPw()) {
    if (!brd || !pw || HWA.busy) return; HWA.busy = true; const seq = say ? ++HWA.seq : HWA.seq, first = pw !== hwPw(); brd.setHw({ busy: true, ...(first ? {} : { on: true }) }); if (say) render();
    let bad = '', data = null;
    try { const j = await hwCall('teacherGroups', [pw]);
      if (j && j.ok && j.r && Array.isArray(j.r.hw)) data = { hw: j.r.hw, students: j.r.students || [] }; else bad = String((j && j.err) || '').replace(/^Error:\s*/, '') || '학원앱에서 숙제를 받지 못했어요. 잠시 뒤 다시 해 주세요'; }
    catch { bad = '학원앱에 연결하지 못했어요. 인터넷을 확인하고 다시 해 주세요'; }
    if (seq !== HWA.seq) return; HWA.busy = false; HWA.at = Date.now();
    if (data) { if (first) try { localStorage.setItem(hwKey(), pw); } catch {} brd.setHw({ busy: false, on: true, err: '', data, close: say, ...(say ? { rep: {} } : {}) }); if (say) toast('학원앱 숙제를 불러왔어요'); }
    else { const wrong = /비밀번호/.test(bad); if (wrong && !first) try { localStorage.removeItem(hwKey()); } catch {} brd.setHw({ busy: false, on: !first && !wrong, ...(say || wrong ? { err: bad } : {}), ...(wrong ? { data: null } : {}) }); } // 잠깐 끊긴 것이면 앞에 받은 숙제를 그대로 둬요
    say ? render() : hwDraw();
  },
  on(pw) { return this.load(true, pw); },
  off() { HWA.seq++; HWA.busy = false; HWA.at = 0; try { localStorage.removeItem(hwKey()); } catch {} if (brd && !demo) brd.setHw({ on: false, busy: false, err: '', data: null, rep: {} }); },
};
// 숙제 탭을 보고 있을 때만, 5분에 한 번 새로 읽어요
const hwTick = () => { if (lvShown() && S.tab === 'hw' && LV.st === 'ok' && document.visibilityState === 'visible' && hwPw() && Date.now() - HWA.at > 3e5) hwApp.load(false); };
setInterval(hwTick, 30000);
function liveView(tab) {
  if (brd && LV.st === 'ok') { lvFill(); if (tab === 'hw') setTimeout(hwTick); return brd.board(tab, D); }
  if (!LV.st) setTimeout(() => lvStart(false));
  const head = `<div class="band"><h1>${TABS.find(x => x[0] === tab)[1]}</h1>${brd ? brd.tabs(tab) : ''}</div>`;
  if (LV.st === 'move') return head + '<div class="empty lvc" role="status"><b>예전 기록을 가져오는 중이에요</b><p>처음 한 번만 해요. 끝날 때까지 이 창을 닫지 말아 주세요.</p></div>';
  if (!brd || LV.st !== 'out') return head + '<div class="empty" role="status">기록을 불러오는 중이에요…</div>';
  const one = LV.home === 'empty';
  return head + `<div class="empty lvc"><b>${one ? '예전 기록을 가져올게요' : 'Test·Mbest 기록을 불러올게요'}</b><p>${one ? '진도표에 쓰던 Google 계정을 한 번만 골라 주세요. 다음부터는 묻지 않고 바로 나와요.' : '진도표에 쓰던 Google 계정으로 연결하면 Today, Test, Mbest에서 기록을 보고 적을 수 있어요.'}</p>${LV.err ? `<p class="err" role="alert">${esc(LV.err)}</p>` : ''}<button class="b k" data-a="lv-login">${one ? '예전 기록 가져오기' : 'Google 계정으로 연결'}</button></div>`;
}

/* 학생·반 */
// 학생의 선생님: 학생에게 따로 적은 이름이 없으면 반의 담당 선생님
const clsTeacher = id => ((clsOf(id) || {}).teacher || '').trim(), teacherOf = s => s.teacher || clsTeacher(s.classId);
function peopleView() {
  const p = S.psub || 'students';
  return p === 'classes' ? peopleClasses() : p === 'holidays' ? peopleHolidays() : peopleStudents();
}
// 학생 찾기: 반과 이름으로 줄만 숨겨요 (다시 그리지 않아서 한글을 적는 중에도 끊기지 않아요)
const pShow = s => (!S.pcls || (S.pcls === 'none' ? !clsOf(s.classId) : s.classId === S.pcls)) && s.name.replace(/\s/g, '').includes((S.pq || '').replace(/\s/g, ''));
const pCount = () => (S.pcls || (S.pq || '').trim() ? `${D.students.filter(pShow).length}명` : '');
function pFilter() {
  $app().querySelectorAll('tr[data-st]').forEach(r => { const s = D.students.find(x => x.id === r.dataset.st); r.hidden = !(s && pShow(s)); });
  document.getElementById('p-n').textContent = pCount(); document.getElementById('p-none').hidden = D.students.some(pShow);
}
// 학년 순서: 초1 … 고3, 졸업, 그 밖의 글자, 학년 없음
const gradeAt = s => { const g = gradeNow(s), i = GRADES.indexOf(g); return i >= 0 ? i : g ? 90 : 99; };
// PIN은 선생님 화면에서만 보여요. D.pins: 받아 온 PIN (null이면 볼 수 없는 계정이거나 보안 규칙이 아직 없음). 기기에는 저장하지 않아요
const pinOf = s => (demo ? s.pin : D.pins && D.pins[s.id]) || '';
const pinTag = s => s.login === false ? `<button class="b pinmk" data-a="p-pick" data-id="${s.id}" data-v="pin" aria-label="${esc(s.name)} PIN 만들기">만들기</button>` : pinOf(s) ? `<span class="pinno">${esc(pinOf(s))}</span>` : '<span class="pinno dim" role="img" aria-label="PIN 있음, 번호 모름" title="PIN은 있어요. 학생을 눌러 지금 PIN을 적으면 번호가 보여요">••••</span>';
async function loadPins(uid) {
  let p = null; try { p = await store.pins(); } catch {}
  if (!store.user || store.user.uid !== uid) return;
  D.pins = p; if (S.tab === 'people' && !S.pStu && !/^(INPUT|SELECT)$/.test((document.activeElement || {}).tagName)) render();
}
// 정한 PIN을 적어 둬요. 못 적으면 알림 글을 돌려줘요 (학생 로그인은 이미 만들어졌어요)
async function keepPin(id, pin, old) {
  if (demo) return '';
  try { await store.keepPin(id, pin, old); if (D.pins) { delete D.pins[old]; D.pins[id] = pin; } return ''; }
  catch { return '. 목록에는 PIN을 적어 두지 못했으니 따로 적어 주세요'; }
}
// 새 학생·새 반 창에 적던 내용. 창을 닫아도 남고, 추가하거나 취소하면 지워요. PIN이 들어 있을 수 있어서 기기에는 저장하지 않아요
let newDraft = {};
const newForm = () => (S.tab !== 'people' ? null : S.pStu === 'new' ? $app().querySelector('form[data-form="person-save"]') : S.pCls === 'new' ? $app().querySelector('form[data-form="class-save"]') : null);
function noteDraft(e) { const f = newForm(), t = e.target; if (!f || !f.contains(t) || !t.name) return; (newDraft[f.dataset.form] = newDraft[f.dataset.form] || {})[t.name] = t.type === 'checkbox' ? t.checked : t.value; }
function fillDraft() { const f = newForm(), d = f && newDraft[f.dataset.form]; if (d) for (const [k, v] of Object.entries(d)) { const t = f.elements[k]; if (t) { if (t.type === 'checkbox') t.checked = v; else t.value = v; } } }
const newBtn = (a, id, on, text) => `<button class="b ${on ? '' : 'k'} newb" data-a="${a}" ${id} aria-expanded="${on}"><span class="tw" data-t="${text}">${on ? '닫기' : text}</span></button>`;
function peopleStudents() {
  const L = [...D.students].sort((a, b) => gradeAt(a) - gradeAt(b) || a.name.localeCompare(b.name, 'ko')); // 학년순, 같은 학년은 가나다순
  const at = S.pStu, isNew = at === 'new', cur = isNew ? null : D.students.find(x => x.id === at) || null;
  if (S.pcls && S.pcls !== 'none' && !clsOf(S.pcls)) S.pcls = '';
  const rows = L.map(s => { const tl = toolsOf(s), on = cur && cur.id === s.id, c = clsOf(s.classId);
    return `<tr class="${on ? 'sel' : ''}" data-st="${s.id}" ${pShow(s) ? '' : 'hidden'}><th scope="row"><button class="rowname" data-a="p-pick" data-id="${s.id}" aria-pressed="${!!on}">${esc(s.name)}</button></th><td data-l="PIN">${pinTag(s)}</td>
      <td data-l="학년">${esc(gradeNow(s)) || '<span class="mut">-</span>'}</td><td data-l="반">${c ? esc(c.name) : '<span class="mut">-</span>'}</td><td data-l="선생님">${esc(teacherOf(s)) || '<span class="mut">-</span>'}</td>
      <td data-l="쓰는 메뉴"><div class="tags">${['test', 'words', 'mbest'].filter(k => tl[k]).map(tag).join('')}</div></td></tr>`; }).join('');
  const form = (isNew || cur) ? studentForm(cur) : '';
  return `<div class="pmain">
    <div class="tbar">${D.students.length ? `<select class="i pfil" data-ch="p-cls" aria-label="반 고르기"><option value="">전체 반</option>${D.classes.map(c => `<option value="${c.id}" ${S.pcls === c.id ? 'selected' : ''}>${esc(D.classes.some(x => x !== c && x.name === c.name) ? clsName(c) : c.name)}</option>`).join('')}${D.students.some(s => !clsOf(s.classId)) ? `<option value="none" ${S.pcls === 'none' ? 'selected' : ''}>반 없음</option>` : ''}</select><input class="i pfil" id="p-q" type="search" placeholder="이름 찾기" aria-label="학생 이름 찾기" autocomplete="off" value="${esc(S.pq || '')}">` : ''}${newBtn('p-new', '', isNew, '학생 추가')}${D.students.length ? `<span class="mut sm" id="p-n" role="status">${pCount()}</span>` : ''}<span class="push"></span>${noPins().length ? `<button class="b" data-a="p-pinall">PIN 없는 ${noPins().length}명 ${ALL_PIN}로</button>` : ''}</div>
    ${S.pinNote ? `<div class="pinnote" role="status"><div>${S.pinNote.map(x => `<p>${esc(x)}</p>`).join('')}</div><button class="b" data-a="p-pinok">확인</button></div>` : ''}
    ${D.students.length ? `<div class="tscroll"><table class="t fit mng"><thead><tr><th scope="col" style="width:14%">이름</th><th scope="col" style="width:13%">PIN</th><th scope="col" style="width:11%">학년</th><th scope="col" style="width:18%">반</th><th scope="col" style="width:13%">선생님</th><th scope="col">쓰는 메뉴</th></tr></thead><tbody>${rows}</tbody></table></div><div class="empty" id="p-none" ${L.some(pShow) ? 'hidden' : ''}>찾는 학생이 없어요.</div>`
      : '<div class="empty">아직 학생이 없어요. 학생 추가를 눌러 주세요.</div>'}
  </div>${form}${gradeList()}<datalist id="teacher-list">${[...new Set([...D.classes.map(c => (c.teacher || '').trim()), ...D.students.map(s => s.teacher || '')])].filter(Boolean).sort((a, b) => a.localeCompare(b, 'ko')).map(n => `<option value="${esc(n)}">`).join('')}</datalist>`;
}
function studentForm(s) {
  const tl = toolsOf(s || { tools: { mbest: false } }), isNew = !s, noPin = !!s && s.login === false, askPin = !demo && !!s && !!D.pins && !pinOf(s);
  const sw = (k, text) => `<label class="tool-row" title="${text}"><b>${TOOL[k]}</b><span class="switch"><input type="checkbox" name="t_${k}" ${tl[k] ? 'checked' : ''}><i aria-hidden="true"></i><em aria-hidden="true"></em></span></label>`;
  const opts = `<option value="">반 없음</option>` + D.classes.map(c => `<option value="${c.id}" ${s && s.classId === c.id ? 'selected' : ''}>${esc(D.classes.some(x => x !== c && x.name === c.name) ? clsName(c) : c.name)}</option>`).join('');
  // 표는 그대로 두고 위에 뜨는 창(Haley). 바깥을 누르거나 Esc로 닫아도 새 학생에 적던 내용은 남아요
  return `<div class="dback" data-a="p-close"></div><div class="dlg pin pform" role="dialog" aria-modal="true" aria-labelledby="p-t" tabindex="-1" ${isNew ? '' : 'data-autofocus'}><div class="dhead"><h2 id="p-t">${isNew ? '새 학생' : esc(s.name)}</h2>${isNew ? '' : `<span>${esc([gradeNow(s), (clsOf(s.classId) || {}).name].filter(Boolean).join(', '))}</span>`}</div><form data-form="person-save" class="dbody pf">
    <div class="pf-grid">
      ${isNew ? `<label class="pf-nm">이름<textarea class="i" name="name" rows="2" required data-autofocus autocomplete="off" spellcheck="false" placeholder="여러 명이면 쉼표로 나누거나 한 줄에 한 명씩 적어요" aria-describedby="pf-nn"></textarea></label>
      <p class="pf-nn mut sm" id="pf-nn" role="status"></p>` : noPin ? `<label>이름<input class="i" name="name" required autocomplete="off" value="${esc(s.name)}"></label>` : ''}
      <label>학년<input class="i" name="grade" list="grade-list" value="${esc(s ? gradeNow(s) : '')}" placeholder="예: 중2"></label>
      <label>반<select class="i" name="classId">${opts}</select></label>
      <label>선생님<input class="i" name="teacher" list="teacher-list" value="${esc(s ? teacherOf(s) : '')}" maxlength="20" autocomplete="off" placeholder="비우면 반 선생님"></label>
      ${isNew || noPin ? `<label>로그인 PIN (4자리)<input class="i" name="pin" inputmode="numeric" maxlength="4" pattern="[0-9]{4}" placeholder="예: 0412" ${isNew ? 'required' : ''}></label>` : `<label>${askPin ? 'PIN' : '새 PIN'} (4자리)<input class="i" name="pin" inputmode="numeric" maxlength="4" pattern="[0-9]{4}" autocomplete="off" placeholder="${askPin ? '지금 PIN을 적으면 보여요' : '바꿀 때만'}"></label>`}
    </div>
    ${isNew ? '' : noPin ? '<p class="mut sm">아직 로그인할 수 없는 학생이에요. PIN을 넣고 저장하면 로그인이 만들어지고 Words가 켜져요. 그 뒤에는 이름을 바꿀 수 없어요.</p>' : '<p class="mut sm">이름은 로그인에 쓰여서 바꿀 수 없어요.</p>'}
    <div class="tools3" role="group" aria-label="쓰는 메뉴">${sw('test', '반 교재로 매 수업 단어시험을 봐요')}${sw('words', '반에 배정된 Words 세트로 공부해요')}${sw('mbest', '오전·방학 엠베스트 강의를 들어요')}</div>
    <div class="err">${esc(S.formErr)}</div>
    <div class="pf-btns">${isNew ? '' : `<button type="button" class="g danger" data-a="p-del" data-id="${s.id}">삭제</button>`}<button type="button" class="b" data-a="p-cancel">취소</button><button class="b k" type="submit">${isNew ? '추가' : '저장'}</button></div>
  </form></div>`;
}
/* 새 학생 여러 명을 한 번에(Haley): 이름 칸에 적은 글을 이름으로 나눠요. 쉼표·줄·탭(엑셀에서 붙여 넣기)으로 나누고, 두 글자 넘는 한글 이름은 띄어쓰기로도 나눠요.
   함께 붙은 학년·번호·제목 칸은 빼요. 학년·반·선생님·PIN·쓰는 메뉴는 모두 같게 들어가요 */
function readNames(text) {
  const all = String(text || '').split(/[\n\r\t,，、;/]+/).map(x => x.trim().replace(/^\d+[.)]\s*/, '').replace(/\s+/g, ' ')).flatMap(x => { const w = x.split(' '); return w.length > 1 && w.every(y => /^[가-힣]{2,4}\d{0,2}$/.test(y)) ? w : [x]; })
    .filter(x => x && !/^\d+$/.test(x) && !/^(이름|학생|학생 이름|학년|반|번호)$/.test(x) && !/^(초|중|고)(등)?\s*\d(학년)?$/.test(x));
  const names = [...new Set(all)], here = names.filter(n => D.students.some(s => s.name === n));
  return { names: names.filter(n => !here.includes(n)), here, twice: [...new Set(all.filter((n, i) => all.indexOf(n) !== i))] };
}
// 몇 명이 추가되는지 이름 칸 아래와 버튼에 보여 줘요 (다시 그리지 않고 글자만)
function nameNote() {
  const f = $app().querySelector('form[data-form="person-save"]'), p = document.getElementById('pf-nn'); if (!f || !p) return;
  const { names, here, twice } = readNames(f.elements.name.value), n = names.length, many = n + here.length > 1;
  p.innerHTML = [many && n ? `<b>${n}명</b> ${names.map(esc).join(', ')}` : '', here.length ? `이미 명단에 있어서 추가하지 않는 이름: ${here.map(esc).join(', ')}` : '', twice.length ? `두 번 적어서 한 번만 넣는 이름: ${twice.map(esc).join(', ')}` : '', many && n > 1 ? '학년, 반, 선생님, PIN, 쓰는 메뉴는 모두 같게 들어가요.' : ''].filter(Boolean).map(x => `<span>${x}</span>`).join('');
  f.querySelector('[type=submit]').textContent = many && n ? `${n}명 추가` : '추가';
}
// 학생 한 명 추가. 계정을 만든 뒤 나머지 칸을 못 적었으면 half에 알려요 (학생은 이미 들어 있어요)
async function addStudent(name, pin, o) {
  const { classId, grade, gradeYear, ...more } = o, id = await store.createStudent({ name, pin, classId, grade, gradeYear }); let half = false;
  const put = () => store.update('students', id, more); await put().catch(put).catch(e => { console.error(e); half = true; });
  D.students.push({ id, name, classId, grade, gradeYear, ...(half ? {} : more), ...(store.mode === 'demo' ? { pin } : {}) });
  return { half, note: await keepPin(id, pin) };
}
async function addStudents(names, here, pin, o) {
  const uid = store.user.uid, done = [], same = [], half = [], lost = []; let stop = '';
  for (const n of names) {
    if (names.length > 1) toast(`학생을 추가하는 중이에요 (${done.length + same.length + 1}/${names.length}). 화면을 닫지 마세요`);
    try { const x = await addStudent(n, pin, o); done.push(n); if (x.half) half.push(n); if (x.note) lost.push(n); }
    catch (e) { console.error(e); if (e.same || /이미 있어요/.test(e.message)) { same.push(n); continue; }
      stop = /too-many|quota/.test(e.code || '') ? '한 번에 만들 수 있는 수를 넘었어요. 한 시간쯤 뒤에 다시 눌러 주세요.' : e.message; break; }
    if (!store.user || store.user.uid !== uid) return;
  }
  if (!store.user || store.user.uid !== uid) return;
  const left = names.filter(n => !done.includes(n)), warn = [half.length ? `${half.join(', ')} 학생은 추가했지만 선생님과 쓰는 메뉴를 저장하지 못했어요. 이름을 눌러 다시 저장해 주세요.` : '', lost.length ? `${lost.join(', ')} 학생은 추가했지만 목록에 PIN(${pin})을 적어 두지 못했어요.` : ''].filter(Boolean);
  if (warn.length) S.pinNote = warn;
  document.getElementById('toast').classList.remove('show');
  if (left.length) { // 못 넣은 이름만 칸에 남겨서 다시 누를 수 있게
    (newDraft['person-save'] = newDraft['person-save'] || {}).name = left.join(', ');
    S.formErr = [done.length ? `${done.length}명은 추가했어요.` : '', same.length ? `${same.join(', ')} 학생은 같은 이름의 계정이 이미 있어요. 이름 뒤에 숫자를 붙여 주세요.` : '', stop ? `${left.length - same.length}명은 아직이에요. ${stop}` : ''].filter(Boolean).join(' ');
    if (S.pStu !== 'new') toast(S.formErr);
  } else {
    if (S.pStu === 'new') S.pStu = null; delete newDraft['person-save'];
    toast(`${done.length > 1 ? `${done.length}명을` : `${done[0]} 학생을`} 추가했어요 (PIN ${pin})${here.length ? `. ${here.join(', ')} 학생은 이미 있어서 뺐어요` : ''}`);
  }
  render();
}
function peopleClasses() {
  const edit = S.pCls;
  const row = c => {
    const n = D.students.filter(s => s.classId === c.id).length, sets = D.sets.filter(s => (s.classIds || []).includes(c.id)).length;
    if (edit === c.id) return classEditRow(c);
    return `<tr><th scope="row"><b class="sname">${esc(c.name)}</b></th><td data-l="선생님">${esc(c.teacher || '') || '<span class="mut">-</span>'}</td><td data-l="요일">${daysOf(c).length ? daysLabel(daysOf(c)) : '<span class="mut">정하지 않음</span>'}</td>
      <td data-l="등원">${esc(c.time || '') || '<span class="mut">-</span>'}</td><td data-l="학생">${n}명</td><td data-l="Words 세트">${sets}개</td><td class="r pe"><div class="cbt"><button class="b" data-a="c-in" data-id="${c.id}" aria-expanded="${edit === 'in:' + c.id}" aria-label="${esc(c.name)}에 학생 넣기">학생 넣기</button><button class="b" data-a="c-edit" data-id="${c.id}" aria-label="${esc(c.name)} 수정">수정</button></div></td></tr>${edit === 'in:' + c.id ? classInRow(c) : ''}`;
  };
  return `<div class="tbar"><span class="push"></span>${newBtn('c-edit', 'data-id="new"', edit === 'new', '반 만들기')}</div>
  <div class="tscroll"><table class="t fit mng"><thead><tr><th scope="col" style="width:18%">반</th><th scope="col" style="width:12%">선생님</th><th scope="col" style="width:21%">요일</th><th scope="col" style="width:10%">등원</th><th scope="col" style="width:9%">학생</th><th scope="col" style="width:12%">Words 세트</th><th scope="col"><span class="sr">학생 넣기, 수정</span></th></tr></thead>
  <tbody>${D.classes.map(row).join('')}${edit === 'new' ? classEditRow(null) : ''}</tbody></table></div>
  ${!D.classes.length && edit !== 'new' ? '<div class="empty">아직 반이 없어요. 반 만들기를 눌러 주세요.</div>' : ''}`;
}
/* 학생 여러 명을 한 번에 반에 넣기. S.pIn = {id: 반, sel: 고른 학생(지금 반 학생은 처음부터 골라져 있음), q: 이름 찾기, none: 반 없는 학생만}
   고를 때는 다시 그리지 않고 숫자만 바꿔요 */
const inList = c => D.students.filter(s => s.classId === c.id || gradeNow(s) !== '졸업').sort((a, b) => gradeAt(a) - gradeAt(b) || a.name.localeCompare(b.name, 'ko'));
const inShow = (s, c) => (!S.pIn.none || !clsOf(s.classId) || s.classId === c.id) && s.name.replace(/\s/g, '').includes(S.pIn.q.replace(/\s/g, ''));
function inDiff(c) { const L = inList(c), on = s => S.pIn.sel.includes(s.id); return { add: L.filter(s => on(s) && s.classId !== c.id), out: L.filter(s => !on(s) && s.classId === c.id) }; }
function inNote(c) {
  const { add, out } = inDiff(c), mv = add.filter(s => clsOf(s.classId)).length;
  return [add.length ? `새로 넣는 학생 ${add.length}명${mv ? ` (다른 반에서 옮겨 오는 학생 ${mv}명)` : ''}` : '', out.length ? `반에서 빼는 학생 ${out.length}명` : ''].filter(Boolean).join(', ') || '넣을 학생을 눌러 고르세요. 학년을 누르면 그 학년을 모두 골라요.';
}
function classInRow(c) {
  const L = inList(c), gs = [...new Set(L.map(s => gradeNow(s) || ''))];
  return `<tr class="sel"><td colspan="7"><section class="cin" aria-label="${esc(c.name)}에 학생 넣기">
    <div class="tbar"><input class="i pfil" id="c-in-q" type="search" placeholder="이름 찾기" aria-label="학생 이름 찾기" autocomplete="off" value="${esc(S.pIn.q)}"><label class="cin-none"><input type="checkbox" data-ch="c-in-none" ${S.pIn.none ? 'checked' : ''}>반 없는 학생만</label></div>
    ${gs.map(g => { const G = L.filter(s => (gradeNow(s) || '') === g); return `<div class="cin-g" ${G.some(s => inShow(s, c)) ? '' : 'hidden'}><button class="b" data-a="c-in-all" data-v="${esc(g)}" title="보이는 학생을 모두 고르거나 풀어요">${esc(g) || '학년 없음'}</button><div class="cin-l">${G.map(s => { const o = s.classId !== c.id && clsOf(s.classId); return `<label class="cin-s" data-in="${s.id}" ${inShow(s, c) ? '' : 'hidden'}><input type="checkbox" data-ch="c-in" data-id="${s.id}" ${S.pIn.sel.includes(s.id) ? 'checked' : ''}><span>${esc(s.name)}</span>${o ? `<small>${esc(o.name)}</small>` : ''}</label>`; }).join('')}</div></div>`; }).join('')}
    <div class="empty" id="c-in-0" ${L.some(s => inShow(s, c)) ? 'hidden' : ''}>찾는 학생이 없어요.</div>
    <div class="cin-f"><span class="sm" id="c-in-n" role="status">${inNote(c)}</span><button class="b" data-a="c-cancel">취소</button><button class="b k" data-a="c-in-save">저장</button></div>
  </section></td></tr>`;
}
function inFilter() {
  const c = clsOf(S.pIn.id), box = $app().querySelector('.cin'); if (!c || !box) return;
  box.querySelectorAll('[data-in]').forEach(l => { const s = D.students.find(x => x.id === l.dataset.in); l.hidden = !(s && inShow(s, c)); l.querySelector('input').checked = S.pIn.sel.includes(l.dataset.in); });
  box.querySelectorAll('.cin-g').forEach(g => { g.hidden = !g.querySelector('[data-in]:not([hidden])'); });
  document.getElementById('c-in-0').hidden = !!box.querySelector('.cin-g:not([hidden])'); document.getElementById('c-in-n').textContent = inNote(c);
}
async function classInSave() {
  const c = clsOf(S.pIn.id); if (!c) return;
  const { add, out } = inDiff(c); if (!add.length && !out.length) { S.pCls = null; return render(); }
  await guarded(async () => {
    const jobs = [...add.map(s => [s, c.id]), ...out.map(s => [s, ''])];
    const done = await Promise.allSettled(jobs.map(async ([s, id]) => { await store.update('students', s.id, { classId: id }); s.classId = id; })); await fixParts();
    const bad = jobs.filter((_, i) => done[i].status === 'rejected').map(([s]) => s.name);
    if (bad.length) toast(`${bad.join(', ')} 학생은 저장하지 못했어요. 저장을 다시 눌러 주세요`);
    else { S.pCls = null; toast(`${c.name} 반을 저장했어요 (학생 ${D.students.filter(s => s.classId === c.id).length}명)`); }
    render();
  });
}
// Mbest만 듣는 새 학생: 반과 로그인 없이 명단에 넣어요. 넣으면 학생 번호, 못 넣으면 빈 값
async function mbNew({ name, grade }) {
  if (D.students.some(s => s.name === name)) { toast(`${name} 학생은 이미 명단에 있어요. 다른 학생이면 이름을 다르게 적어 주세요`); return ''; }
  let id = '';
  await guarded(async () => { const doc = { name, classId: '', grade, gradeYear: schoolYear(), time: '', teacher: '', tools: { test: false, words: false, mbest: true }, login: false, createdAt: Date.now() }; const n = await store.add('students', doc); D.students.push({ id: n, ...doc }); id = n; toast(`${name} 학생을 추가했어요. 과목과 책을 넣어 주세요`); });
  return id;
}
function classEditRow(c) {
  const ds = daysOf(c);
  return `<tr class="sel"><td colspan="7"><form data-form="class-save" data-id="${c ? c.id : ''}" class="cform">
    <label>반 이름<input class="i" name="name" value="${esc(c ? c.name : '')}" required data-autofocus></label>
    <label>선생님<input class="i" name="teacher" value="${esc(c ? c.teacher || '' : '')}" placeholder="예: 김민지"></label>
    <fieldset class="days"><legend>요일</legend>${[1, 2, 3, 4, 5, 6, 0].map(d => `<label class="day"><input type="checkbox" name="d${d}" ${ds.includes(d) ? 'checked' : ''}><span>${DOW[d]}</span></label>`).join('')}</fieldset>
    <label>기본 등원 시간<input class="i" name="time" value="${esc(c ? c.time || '' : '')}" placeholder="예: 3:30" style="width:110px"></label>
    <div class="pf-btns">${c ? `<button type="button" class="g danger" data-a="c-del" data-id="${c.id}">삭제</button>` : ''}<button type="button" class="b" data-a="c-cancel">취소</button><button class="b k" type="submit">${c ? '저장' : '만들기'}</button></div>
  </form></td></tr>`;
}
// 방학·일정 달력. S.hol = 보고 있는 달, 일정 추가 창(open)과 누른 날짜(from)
const calS = () => (S.hol = S.hol || { m: today().slice(0, 7), from: '', open: false });
const chev = d => `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
function calNav() {
  const [y, m] = calS().m.split('-').map(Number), away = calS().m !== today().slice(0, 7);
  return `<div class="wknav calnav"><button class="wkb" data-a="h-mon" data-v="-1" aria-label="이전 달">${chev('m15 5-7 7 7 7')}</button><h1><button class="homeb" data-a="h-now" ${away ? 'data-away' : ''} title="누르면 이번 달로 돌아와요">${y}년 ${m}월</button></h1><button class="wkb" data-a="h-mon" data-v="1" aria-label="다음 달">${chev('m9 5 7 7-7 7')}</button></div>`;
}
function peopleHolidays() {
  const c = calS(), t = today(), [y, m] = c.m.split('-').map(Number), end = h => h.to || h.from;
  const all = [...D.holidays].sort((a, b) => a.from.localeCompare(b.from) || end(b).localeCompare(end(a)));
  const d = new Date(y, m - 1, 1); d.setDate(1 - d.getDay());
  let weeks = '';
  for (let w = 0; w < 6; w++) { // 달을 넘겨도 아래 내용이 움직이지 않게 늘 여섯 주를 보여 줘요
    const ds = [...Array(7)].map(() => { const k = ymd(d); d.setDate(d.getDate() + 1); return k; });
    const lanes = [], bars = all.filter(h => h.from <= ds[6] && end(h) >= ds[0]).map(h => {
      const a = Math.max(0, ds.findIndex(k => k >= h.from)), z = end(h) >= ds[6] ? 6 : ds.indexOf(end(h));
      let n = lanes.findIndex(x => x < a); if (n < 0) n = lanes.length; lanes[n] = z;
      return `<span class="calev ${h.off === false ? 'on' : ''} ${h.from < ds[0] ? 'l' : ''} ${end(h) > ds[6] ? 'r' : ''}" style="grid-column:${a + 1}/${z + 2};grid-row:${n + 2}" aria-hidden="true">${esc(h.title)}</span>`; }).join('');
    weeks += `<div class="calw" style="grid-template-rows:34px repeat(${Math.max(2, lanes.length)},26px) 6px">${ds.map((k, i) => {
      const ev = all.filter(h => h.from <= k && end(h) >= k).map(h => h.title), sel = c.open && k === c.from;
      return `<button class="cald ${k.slice(0, 7) !== c.m ? 'out' : ''} ${i === 0 ? 'sun' : ''}" style="grid-column:${i + 1}" data-a="h-day" data-v="${k}" aria-haspopup="dialog" ${sel ? 'data-sel' : ''} ${k === t ? 'aria-current="date"' : ''} aria-label="${esc([mdate(k), ...ev].join(', '))}"><span>${+k.slice(8)}</span></button>`; }).join('')}${bars}</div>`;
  }
  const L = all.filter(h => h.from.slice(0, 7) <= c.m && end(h).slice(0, 7) >= c.m);
  const oh = lvHol(), move = oh.length ? `<div class="calrow holm"><b>예전 진도표에 있던 일정 ${oh.length}개</b><span>${esc(oh.map(([, e]) => `${String(e.name || '').trim() || '방학'} ${mdate(e.from)}`).join(', '))}</span><button class="b s" data-a="lv-hol" data-v="add">달력으로 옮기기</button><button class="g" data-a="lv-hol" data-v="no">빼기</button></div>` : '';
  return `${move}<div class="cal"><div class="calh" aria-hidden="true">${DOW.map(x => `<span>${x}</span>`).join('')}</div>${weeks}</div>
  <div class="calkey" aria-hidden="true"><span><i class="calev"></i>시험과 수업이 없어요</span><span><i class="calev on"></i>평소처럼 나가요</span></div>
  <h2 class="bh">${m}월 일정</h2>
  ${L.length ? L.map(h => `<div class="calrow"><b>${mdate(h.from)}${end(h) !== h.from ? ` ~ ${mdate(h.to)}` : ''}</b><span>${esc(h.title)}</span><span class="mut sm">${h.off === false ? '평소처럼 나가요' : '시험과 수업이 없어요'}</span><button class="g danger" data-a="holiday-del" data-id="${h.id}" aria-label="${esc(h.title)} 삭제">삭제</button></div>`).join('') : '<p class="mut">이 달에는 일정이 없어요.</p>'}${c.open ? calForm(c) : ''}`;
}
// 일정 추가 창: 달력에서 날짜를 누르면 열려요. 달력은 그대로 있어요
const calForm = c => `<div class="dback" data-a="h-close"></div><div class="dlg" role="dialog" aria-modal="true" aria-labelledby="h-t" style="width:min(480px,calc(100vw - 24px))">
  <div class="dhead"><h2 id="h-t">일정 추가</h2></div>
  <form data-form="holiday-add" class="dbody hform">
    <label class="w">일정<input class="i" name="title" placeholder="예: 겨울방학" autocomplete="off" required data-autofocus></label>
    <label>시작<input class="i" type="date" name="from" value="${c.from}" required></label><label>끝 (하루면 비워 두기)<input class="i" type="date" name="to"></label>
    <label class="w">수업<select class="i" name="off"><option value="1">시험과 수업이 없어요</option><option value="0">평소처럼 나가요</option></select></label>
    <div class="pf-btns w"><button class="b" type="button" data-a="h-close">취소</button><button class="b k" type="submit">추가</button></div></form></div>`;
// 학생 창 닫기. keep: 새 학생에 적던 내용 남기기. 닫으면 누르던 자리로 돌아가요
function pClose(keep) {
  const id = S.pStu; if (id === 'new' && !keep) delete newDraft['person-save']; S.pStu = null; S.formErr = ''; render();
  const b = $app().querySelector(id === 'new' ? '[data-a="p-new"]' : `.rowname[data-id="${CSS.escape(id || '')}"]`); if (b) b.focus({ preventScroll: true });
}
async function mateAction(a, ds) {
  if (a === 'lv-hol') { await guarded(() => lvHolMove(ds.v === 'add')); return true; }
  if (a === 'lv-login') { lvStart(true); render(); return true; }
  if (a.startsWith('bd-')) { if (brd) brd.act(a, ds, S.tab, { render: () => { lvSave(); render(); }, toast, sure, pdf: pdfDoc, addStu: mbNew, hw: demo ? null : hwApp }); return true; }
  if (a.startsWith('gv-')) { await givenAction(a, ds); return true; }
  switch (a) {
    case 'tab': pauseTest(); if (brd) brd.reset(); S.tab = ds.v; if (ds.p) S.psub = ds.p; S.screen = 'list'; S.study = null; S.edit = false; S.formErr = ''; S.pStu = null; S.pCls = null; window.scrollTo(0, 0); render(); return true;
    case 'wsub': pauseTest(); S.reportTestId = null; S.gv = null; if (S.ct && S.ct.gv) S.ct = null; S.view = ds.v; if (ds.v !== 'sets' && !S.classId && D.classes[0]) S.classId = D.classes[0].id; S.screen = 'list'; S.study = null; S.edit = false; render(); return true;
    case 'psub': S.psub = ds.v; S.pStu = null; S.pCls = null; S.formErr = ''; render(); return true;
    case 'p-pick': case 'p-new': { const id = a === 'p-new' ? 'new' : ds.id; S.pStu = S.pStu === id && ds.v !== 'pin' ? null : id; // 다시 누르면 닫혀요
      S.formErr = ''; render();
      const f = $app().querySelector('.pform'); if (ds.v === 'pin' && f) f.querySelector('[name=pin]').focus({ preventScroll: true }); return true; }
    case 'p-close': pClose(S.pStu === 'new'); return true;
    case 'p-pinall': await pinAll(); return true;
    case 'p-pinok': S.pinNote = null; render(); return true;
    case 'p-cancel': pClose(false); return true;
    case 'p-del': { const s = D.students.find(x => x.id === ds.id); if (!s) return true;
      if (!await sure(`${s.name} 학생을 삭제할까요? 이 학생은 더 이상 들어올 수 없어요.`)) return true;
      await guarded(async () => { await store.deleteStudent(s.id); await swapStu(s.id, '').catch(e => console.error(e)); if (D.pins && D.pins[s.id]) { await store.keepPin(s.id, '').catch(() => {}); delete D.pins[s.id]; } await lvGone(s.links); D.students = D.students.filter(x => x.id !== s.id); S.pStu = null; toast(`${s.name} 학생을 삭제했어요`); render(); }); return true; }
    case 'c-edit': S.pCls = S.pCls === ds.id ? null : ds.id; render(); return true;
    case 'c-in': { const k = 'in:' + ds.id, open = S.pCls !== k; S.pCls = open ? k : null; if (open) S.pIn = { id: ds.id, sel: D.students.filter(s => s.classId === ds.id).map(s => s.id), q: '', none: false }; render(); return true; }
    case 'c-in-all': { const c = clsOf(S.pIn.id), ids = inList(c).filter(s => (gradeNow(s) || '') === ds.v && inShow(s, c)).map(s => s.id), all = ids.every(i => S.pIn.sel.includes(i));
      S.pIn.sel = all ? S.pIn.sel.filter(i => !ids.includes(i)) : [...new Set([...S.pIn.sel, ...ids])]; inFilter(); return true; }
    case 'c-in-save': await classInSave(); return true;
    case 'c-cancel': if (S.pCls === 'new') delete newDraft['class-save']; S.pCls = null; render(); return true;
    case 'c-del': { const c = D.classes.find(x => x.id === ds.id); if (!c) return true;
      if (D.students.some(s => s.classId === c.id)) { toast('반에 있는 학생을 먼저 다른 반으로 옮겨 주세요'); return true; }
      if (!await sure(`"${c.name}" 반을 삭제할까요?`)) return true;
      await guarded(async () => {
        for (const s of D.sets.filter(x => (x.classIds || []).includes(c.id))) await saveSet(s, setCls(s, c.id, false));
        await store.remove('classes', c.id); D.classes = D.classes.filter(x => x.id !== c.id); S.pCls = null; if (S.classId === c.id) S.classId = D.classes[0] ? D.classes[0].id : null; render(); }); return true; }
    case 'h-mon': { const c = calS(), [y, m] = c.m.split('-').map(Number); c.m = ymd(new Date(y, m - 1 + +ds.v, 1)).slice(0, 7); render(); return true; }
    case 'h-now': calS().m = today().slice(0, 7); render(); return true;
    case 'h-day': Object.assign(calS(), { open: true, from: ds.v || '' }); render(); return true;
    case 'h-close': { const c = calS(), el = `[data-a="h-day"][data-v="${c.from}"]`; c.open = false; c.from = ''; render();
      const b = $app().querySelector(el); if (b) b.focus({ preventScroll: true }); return true; }
    case 'holiday-del': { const h = D.holidays.find(x => x.id === ds.id); if (!h || !await sure(`"${h.title}" 일정을 삭제할까요?`)) return true;
      await guarded(async () => { await store.remove('holidays', h.id); D.holidays = D.holidays.filter(x => x.id !== h.id); render(); }); return true; }
  }
  return false;
}
const cleanTime = v => { const m = String(v || '').trim().replace(/[.;]/g, ':').match(/^(\d{1,2})(?::?(\d{2}))?$/); return m ? `${+m[1]}:${m[2] || '00'}` : ''; };
async function mateForm(name, fd, form) {
  if (name === 'sa-save') { await saSave(); return true; }
  if (name === 'gv-save') { await givenSave(fd); return true; }
  if (name === 'person-save') {
    const at = S.pStu, isNew = at === 'new', cur = isNew ? null : D.students.find(x => x.id === at);
    const tools = { test: fd.get('t_test') === 'on', mbest: fd.get('t_mbest') === 'on', words: fd.get('t_words') === 'on' };
    const grade = cleanGrade(fd.get('grade')), classId = String(fd.get('classId') || ''), typed = String(fd.get('teacher') || '').trim();
    // 반 선생님과 같거나, 반에서 온 이름을 그대로 둔 채 반만 바꾸면 비워 둬요 (반을 따라가게)
    const teacher = typed === clsTeacher(classId) || (cur && !cur.teacher && typed === clsTeacher(cur.classId)) ? '' : typed;
    if (isNew) {
      const time = (clsOf(classId) || {}).time || '';
      const { names, here } = readNames(fd.get('name')), pin = String(fd.get('pin') || '').trim();
      if (!names.length && !here.length) { S.formErr = '학생 이름을 적어 주세요.'; render(); return true; }
      if (!names.length) { const nop = here.length === 1 && D.students.some(x => x.login === false && x.name === here[0]);
        S.formErr = nop ? `${here[0]} 학생은 명단에 PIN 없이 들어 있어요. 명단에서 이름을 눌러 PIN을 넣어 주세요.` : `${here.join(', ')} 학생은 이미 명단에 있어요. 다른 학생이면 이름 뒤에 숫자를 붙여 주세요.`; render(); return true; }
      if (!/^\d{4}$/.test(pin)) { S.formErr = 'PIN을 숫자 4자리로 적어 주세요.'; render(); return true; }
      S.formErr = '';
      await guarded(() => addStudents(names, here, pin, { classId, grade, gradeYear: schoolYear(), time, teacher, tools }));
      return true;
    }
    if (!cur) return true;
    const up = { teacher, tools }; if (grade !== gradeNow(cur)) Object.assign(up, { grade, gradeYear: schoolYear() }); if (classId !== (cur.classId || '')) up.classId = classId;
    if (cur.login === false) {
      const nm = String(fd.get('name') || '').trim(), pin = String(fd.get('pin') || '').trim();
      if (!nm) { S.formErr = '학생 이름을 적어 주세요.'; render(); return true; }
      if (pin && !/^\d{4}$/.test(pin)) { S.formErr = 'PIN을 숫자 4자리로 적어 주세요.'; render(); return true; }
      up.name = nm;
      if (pin) { S.formErr = ''; await guarded(() => makeLogin(cur, up, pin)); return true; }
    } else { const pin = String(fd.get('pin') || '').trim();
      if (pin && !/^\d{4}$/.test(pin)) { S.formErr = 'PIN을 숫자 4자리로 적어 주세요.'; render(); return true; }
      if (pin) { const ask = !demo && D.pins && !pinOf(cur) ? `${cur.name} 학생의 PIN을 ${pin}로 할까요? 지금 쓰는 PIN과 같으면 목록에 보이기만 하고, 다르면 이 번호로 바뀌어요. 공부 기록과 시험 점수는 그대로 남아요.` : `${cur.name} 학생의 PIN을 바꿀까요? 새 PIN: ${pin}. 예전 PIN으로는 못 들어와요. 공부 기록과 시험 점수는 그대로 남아요.`;
        if (!await sure(ask)) return true;
        S.formErr = ''; await guarded(() => changePin(cur, up, pin)); return true; }
    }
    S.formErr = '';
    await guarded(async () => { await store.update('students', cur.id, up); Object.assign(cur, up); await fixParts(); toast(`${cur.name} 학생 정보를 저장했어요`); pClose(); });
    return true;
  }
  if (name === 'class-save') {
    const id = form.dataset.id, cname = String(fd.get('name') || '').trim(); if (!cname) return true;
    const rawT = String(fd.get('time') || '').trim(), time = cleanTime(rawT);
    if (rawT && !time) { toast('등원 시간은 3:30처럼 적어 주세요'); return true; }
    const data = { name: cname, teacher: String(fd.get('teacher') || '').trim(), days: [0, 1, 2, 3, 4, 5, 6].filter(d => fd.get('d' + d) === 'on'), time };
    await guarded(async () => {
      if (id) { await store.update('classes', id, data); Object.assign(D.classes.find(c => c.id === id), data); }
      else { const doc = { ...data, order: D.classes.length }, nid = await store.add('classes', doc); D.classes.push({ id: nid, ...doc }); }
      S.pCls = null; if (!id) delete newDraft['class-save']; toast(`${cname} 반을 저장했어요`); render();
    });
    return true;
  }
  if (name === 'holiday-add') {
    const from = String(fd.get('from') || ''), to0 = String(fd.get('to') || ''), title = String(fd.get('title') || '').trim();
    if (!from || !title) return true;
    if (to0 && to0 < from) { toast('끝 날짜가 시작 날짜보다 빨라요'); return true; }
    const to = to0 && to0 > from ? to0 : '', h = { from, to, title, off: fd.get('off') !== '0' };
    await guarded(async () => { const id = await store.add('holidays', h); D.holidays.push({ id, ...h }); S.hol = { m: from.slice(0, 7), from: '', open: false }; toast(`${title} 일정을 넣었어요`); render(); });
    return true;
  }
  return false;
}

/* ───────── 학생 로그인(PIN) 만들기·바꾸기 ───────── */
async function makeLogin(cur, up, pin) {
  try { const [, note] = await loginFor(cur, up, pin); S.pStu = null; toast(`${up.name || cur.name} 학생이 이제 로그인할 수 있어요 (PIN ${pin})${note}`); }
  catch (e) { S.formErr = e.message; }
  render();
}
// 로그인을 만들고 학생 번호를 바꿔요. 중간에 끊겨도 다시 하면 이어서 돼요 (예전 번호는 맨 마지막에 지워요)
async function loginFor(cur, up, pin) {
  const { id, login, ...rest } = cur, doc = { ...rest, ...up, tools: { ...up.tools, words: true } }, nid = await store.giveLogin(id, doc, pin);
  if (nid !== id) {
    for (const t of D.tests.filter(t => (t.studentIds || []).includes(id))) { const ids = t.studentIds.map(x => (x === id ? nid : x)); await store.update('tests', t.id, { studentIds: ids }); t.studentIds = ids; }
    await swapStu(id, nid); await store.remove('students', id);
  }
  D.students = D.students.map(x => (x.id === id ? { id: nid, ...doc, ...(store.mode === 'demo' ? { pin } : {}) } : x)); await fixParts();
  return [nid, await keepPin(nid, pin, id)];
}
// PIN이 없는 학생 모두에게 1234를 한 번에. 이미 PIN이 있는 학생(••••)과 졸업생은 빼요
const ALL_PIN = '1234', noPins = () => D.students.filter(s => s.login === false && gradeNow(s) !== '졸업').sort((a, b) => gradeAt(a) - gradeAt(b) || a.name.localeCompare(b.name, 'ko'));
async function pinAll() {
  const L = noPins(); if (!L.length || busy) return;
  if (!await sure(`PIN이 없는 학생 ${L.length}명의 PIN을 모두 ${ALL_PIN}로 만들까요? 이미 PIN이 있는 학생은 바뀌지 않아요. PIN이 생긴 학생은 Words가 켜져요.`)) return;
  await guarded(async () => {
    const uid = store.user.uid, same = [], lost = []; let n = 0, stop = ''; S.pinNote = null; render();
    for (const s of L) {
      if (!store.user || store.user.uid !== uid) return;
      toast(`PIN을 만드는 중이에요 (${n + same.length + 1}/${L.length}). 화면을 닫지 마세요`);
      try { const [nid, note] = await loginFor(s, { tools: toolsOf(s) }, ALL_PIN); n++; if (note) lost.push(s.name); if (S.pStu === s.id) S.pStu = nid; }
      catch (e) { console.error(e); if (e.same) { same.push(s.name); continue; }
        stop = /too-many|quota/.test(e.code || '') ? '한 번에 만들 수 있는 수를 넘었어요. 한 시간쯤 뒤에 다시 누르면 남은 학생만 이어서 만들어요.' : `${e.message} 다시 누르면 남은 학생만 이어서 만들어요.`; break; }
    }
    if (!store.user || store.user.uid !== uid) return;
    const left = L.length - n - same.length;
    S.pinNote = [`${n}명의 PIN을 ${ALL_PIN}로 만들었어요.`, left ? `${left}명은 아직이에요. ${stop}` : '', same.length ? `${same.join(', ')} 학생은 같은 이름의 계정이 이미 있어서 만들지 못했어요. 이름을 눌러 이름 뒤에 숫자를 붙이고 PIN을 적어 주세요.` : '', lost.length ? `${lost.join(', ')} 학생은 로그인은 되지만 목록에 번호를 적어 두지 못했어요.` : ''].filter(Boolean);
    document.getElementById('toast').classList.remove('show'); render();
  });
}
// PIN을 잊은 학생에게 새 PIN 주기. 실제 사이트에서는 로그인 계정이 새로 생겨서 기록도 새 번호로 옮겨요 (store.renewPin)
async function changePin(cur, up, pin) {
  const { id, ...rest } = cur, doc = { ...rest, ...up }; toast('PIN을 확인하는 중이에요');
  try {
    const mine = D.tests.filter(t => (t.studentIds || []).includes(id)), nid = await store.renewPin(id, doc, pin, mine);
    if (nid !== id) {
      for (const t of mine) { t.studentIds = t.studentIds.map(x => (x === id ? nid : x)); await store.update('tests', t.id, { studentIds: t.studentIds }).catch(() => {}); }
      await swapStu(id, nid).catch(e => console.error(e)); await store.dropOld(id);
      for (const k of ['allProg', 'subs', 'results']) D[k].forEach(x => { if (x.uid === id) { x.uid = nid; x.id = String(x.id).replace(id, nid); } });
    }
    D.students = D.students.map(x => (x === cur ? { id: nid, ...doc, ...(store.mode === 'demo' ? { pin } : {}) } : x));
    await fixParts(); S.pStu = null; toast(`${doc.name} 학생의 PIN을 바꿨어요 (새 PIN ${pin})${await keepPin(nid, pin, id)}`);
  } catch (e) {
    // 지금 쓰는 PIN을 그대로 적었으면 맞는 번호라는 뜻이라, 목록에 보이게만 해요
    if (e.message === SAME_PIN && !demo && D.pins && !pinOf(cur)) {
      try { await store.update('students', id, up); Object.assign(cur, up); await fixParts(); S.pStu = null; toast(`${cur.name} 학생이 지금 쓰는 PIN이 맞아요${await keepPin(id, pin) || '. 이제 목록에 보여요'}`); } catch (x) { S.formErr = x.message; }
    } else S.formErr = e.message;
  }
  render();
}
async function onForm(name, fd, form) {
  if (isTeacher() && await mateForm(name, fd, form)) return;
  if (name === 'login-student') {
    S.loginErr = '';
    return guarded(async () => { try { await store.loginStudent(fd.get('name'), fd.get('pin')); } catch (e) { S.loginErr = e.message; render(); } });
  }
  if (name === 'teacher-email') { S.tname = String(fd.get('tname') || '').trim(); return render(); }
  if (name === 'login-teacher') {
    S.loginErr = '';
    return guarded(async () => { try { await store.loginTeacher(String(fd.get('email')).trim(), fd.get('pw')); } catch (e) { S.loginErr = e.message; render(); } });
  }
  if (name === 'answer') {
    const st = S.study, it = st.items[st.i], input = String(fd.get('ans') || '').trim();
    if (st.mode === 'test') { it.given = input; it.ok = gradeMeaning(input, it.w.ko); return advance(); }
    if (!input) return;
    const ok = normEn(input) === normEn(it.w.en);
    st.checked = { ok, input }; record(it.w.sid || st.setId, it.w, ok); ok ? st.good++ : st.bad++;
    return render();
  }
  if (name === 'set-save') {
    const type0 = fd.get('type') === 'sentence' ? 'sentence' : 'word';
    // 여러 세트 한 번에: 탭(엑셀 칸)이 없는 줄은 새 세트 이름으로 봐요
    if (!S.editorSetId) {
      const lines = String(fd.get('words')).split(/\r?\n/).filter(l => l.trim());
      const heads = lines.filter(l => !l.includes('\t')), tabbed = lines.length - heads.length;
      if (heads.length && tabbed >= heads.length && lines[0] && !lines[0].includes('\t')) {
        const blocks = []; let cur = null;
        for (const l of lines) { if (!l.includes('\t')) blocks.push(cur = { title: l.trim(), text: [] }); else cur.text.push(l); }
        const bookId = fd.get('bookId'), mk = b => parseWords(b.text.join('\n')).map(w => type0 === 'sentence' ? sentenceOf(w) : !w.en.includes('/') ? w
          : { en: w.en.split('/').map(x => x.trim()).filter(Boolean).join(' / '), ko: w.ko });
        const empty = blocks.filter(b => !mk(b).length); if (empty.length) { S.formErr = '단어가 없는 세트가 있어요: ' + empty.map(b => b.title).join(', '); keepText(form); return render(); }
        S.formErr = '';
        return guarded(async () => {
          let order = setsOfBook(bookId).length, lastId = null;
          for (const b of blocks) { const data = { bookId, title: b.title, words: mk(b), type: type0, classIds: [], order: order++, createdAt: Date.now() };
            lastId = await store.add('sets', data); D.sets.push({ id: lastId, ...data }); }
          D.sets.sort(byOrder); S.bookId = bookId; S.unitKind = type0; S.setId = null; S.screen = 'list';
          const bk = bookOf(bookId); if (bk) S.open = { [bk.categoryId]: true };
          S.draft = null; toast(`세트 ${blocks.length}개를 한 번에 저장했어요`); render();
        });
      }
    }
    const type = type0, title = String(fd.get('title')).trim(), bookId = fd.get('bookId');
    const words = parseWords(fd.get('words')).map(w => {
      if (type === 'sentence') return sentenceOf(w);
      if (!w.en.includes('/')) return w;
      const chunks = w.en.split('/').map(x => x.trim()).filter(Boolean);
      return { en: chunks.join(' / '), ko: w.ko };
    });
    if (!words.length) { S.formErr = '단어를 한 개 이상 입력해 주세요.'; return render(); }
    if (words.some(w => !w.ko)) { S.formErr = '뜻이 없는 줄이 있어요: ' + words.filter(w => !w.ko).map(w => w.en).slice(0, 5).join(', '); keepText(form); return render(); }
    S.formErr = '';
    return guarded(async () => {
      const existing = S.editorSetId && setOf(S.editorSetId);
      if (existing) {
        await store.update('sets', existing.id, { title, bookId, words, type });
        Object.assign(existing, { title, bookId, words, type });
        S.setId = existing.id; S.screen = 'detail';
      } else {
        const order = setsOfBook(bookId).length;
        const data = { bookId, title, words, type, classIds: [], order, createdAt: Date.now() };
        const id = await store.add('sets', data);
        D.sets.push({ id, ...data }); D.sets.sort(byOrder);
        S.setId = id; S.screen = 'detail';
      }
      S.bookId = bookId; S.unitKind = type; const b = bookOf(bookId); if (b) S.open[b.categoryId] = true;
      S.draft = null; toast('저장했어요'); render();
    });
  }
  if (name === 'assign-test') return createAssigned(fd);
  if (name === 'ct-create') return createClassTest(fd);
  if (name === 'student-add') {
    const sname = String(fd.get('name')).trim(), pin = String(fd.get('pin')).trim();
    if (!/^\d{4}$/.test(pin)) { S.formErr = 'PIN은 숫자 4자리로 입력해 주세요.'; return render(); }
    S.formErr = '';
    return guarded(async () => {
      try {
        const cid = String(fd.get('classId') || ''), grade = cleanGrade(fd.get('grade')), gy = { grade, gradeYear: schoolYear() };
        const id = await store.createStudent({ name: sname, pin, classId: cid, ...gy });
        D.students.push({ id, name: sname, classId: cid, ...gy, ...(store.mode === 'demo' ? { pin } : {}) });
        toast(`${sname} 학생을 추가했어요 (PIN ${pin})${await keepPin(id, pin)}`); S.stuNameFocus = true;
      } catch (e) { S.formErr = e.message; }
      render();
    });
  }
}
// 저장 실패 시 입력한 단어가 사라지지 않게 보관
function keepText(form) {
  const set = S.editorSetId ? setOf(S.editorSetId) : null;
  const text = form.words.value;
  setTimeout(() => { const ta = document.getElementById('words-text'); if (ta) { ta.value = text; drawPreview(text); } }, 0);
  return set;
}

async function onChange(name, el) {
  if (name === 'c-in') { const id = el.dataset.id; S.pIn.sel = el.checked ? [...S.pIn.sel, id] : S.pIn.sel.filter(x => x !== id); return inFilter(); }
  if (name === 'c-in-none') { S.pIn.none = el.checked; return inFilter(); }
  if (name === 'p-cls') { S.pcls = el.value; return pFilter(); }
  if (name.startsWith('bd-')) return brd.change(name, el, render);
  if (name === 'wr-stu') { wrState().stu[el.dataset.id] = el.checked; return render(); }
  if (name === 'ct-stu') {
    const id = el.dataset.id, cur = S.ct.stu || []; S.ct.hand = true; S.ct.stu = el.checked ? [...new Set([...cur, id])] : cur.filter(x => x !== id);
    return render();
  }
  if (name === 'ct-set') {
    const id = el.dataset.id; S.ct.sel = el.checked ? [...new Set([...S.ct.sel, id])] : S.ct.sel.filter(x => x !== id); ctWho();
    return render();
  }
  if (name === 'quiz-set') {
    const id = el.dataset.id, sel = S.quiz.sel;
    S.quiz.sel = el.checked ? [...new Set([...sel, id])] : sel.filter(x => x !== id);
    const order = setsOfBook(S.quiz.bookId).map(x => x.id); S.quiz.sel.sort((a, b) => order.indexOf(a) - order.indexOf(b));
    return render();
  }
  if (name === 'set-kind') {
    const sen = el.value === 'sentence', editing = !!S.editorSetId;
    S.editorType = el.value;
    if (!editing) {
      const f = document.getElementById('set-form').elements, bid = f.bookId.value;
      if (f.title.value === nextTitle(bid, sen ? 'word' : 'sentence')) f.title.value = nextTitle(bid, el.value);
    }
    if (!editing) document.getElementById('editor-title').textContent = sen ? '새 문장 세트 추가' : '새 단어 세트 추가';
    document.getElementById('words-label').textContent = sen ? '문장 (한 줄에 하나: 영어 문장 다음에 해석)' : '단어 (한 줄에 하나: 영어 단어 다음에 뜻)';
    document.getElementById('words-text').placeholder = sen ? 'I go to school every day.\t나는 매일 학교에 간다.\nShe is taller than me. 그녀는 나보다 키가 크다.' : 'accident\t사고\nrevolve 회전하다, 공전하다\nsold out - 품절의';
    drawPreview(document.getElementById('words-text').value);
    return;
  }
  if (name === 'gv-pick') { const g = gvS(), id = el.dataset.id; g.sel = el.checked ? [...g.sel, id] : g.sel.filter(x => x !== id); return render(); }
  if (name === 'when') { S.when = whenSet(el, { ...whenOf() }); return; }
  if (name === 'gv-when') { whenSet(el, gvS().ed.when); return; }
  if (name === 'gv-cls') { const g = gvS(); g.cls = el.value; g.sel = []; return render(); }
  if (name === 'gv-ecls') { const e = gvS().ed, id = el.dataset.id; e.cls = el.checked ? [...e.cls, id] : e.cls.filter(x => x !== id); e.err = ''; return render(); }
  if (name === 'ct-cat') { // 책이 하나뿐이면 바로 골라 줘요
    Object.assign(S.ct, { cat: el.value || null, book: null });
    const L = el.value ? booksOfCat(el.value).filter(b => setsOfBook(b.id).some(x => inCls(x, S.ct.classId))) : [];
    if (L.length === 1) ctPickBook(L[0].id); return render(); }
  if (name === 'ct-book') { if (el.value) ctPickBook(el.value); return render(); }
  if (name === 'ct-cls') { if (S.ct.classId !== el.value) Object.assign(S.ct, { classId: el.value, cat: null, book: null, sel: [], stu: [], target: 'all', hand: false }); S.formErr = ''; return render(); }
  if (name === 'quiz-stu') { const id = el.dataset.id, all = quizAll(), ids = (id === 'all' ? all : all.filter(s => s.id === id || s.classId === id)).map(s => s.id), off = quizOff().filter(x => !ids.includes(x)); S.quiz.off = el.checked ? off : [...off, ...ids]; return render(); }
  if (name === 'quiz-cls') { const cur = quizClasses(), id = el.dataset.id; S.quiz.cls = el.checked ? [...cur, id] : cur.filter(x => x !== id); return render(); }
  if (name === 'gv-title') { gvS().ed.title = el.value; return; } // 다시 그려도 적던 이름이 남게
  if (name === 'pp-pick') { const id = el.dataset.id, cur = S.quiz.pp || []; S.quiz.pp = el.checked ? [...cur, id] : cur.filter(x => x !== id); return render(); }
  if (name === 'sa-book') { S.sa.book = el.value; return render(); }
  if (name === 'student-grade') {
    const st = D.students.find(x => x.id === el.dataset.id), gy = { grade: cleanGrade(el.value), gradeYear: schoolYear() };
    if (gy.grade === gradeNow(st)) return render();
    return guarded(async () => { await store.update('students', st.id, gy); Object.assign(st, gy); toast(`${st.name} 학생 학년을 ${gy.grade || '없음'}(으)로 바꿨어요`); render(); });
  }
  if (name === 'student-class') {
    const st = D.students.find(x => x.id === el.dataset.id);
    return guarded(async () => { await store.update('students', st.id, { classId: el.value }); st.classId = el.value; await fixParts(); toast(`${st.name} 학생의 반을 바꿨어요`); render(); });
  }
  if (name === 'assign') {
    const set = setOf(S.setId), cid = el.dataset.id;
    // 목록이 열린 채로 여러 반을 이어서 고를 수 있게, 다시 그리지 않고 고른 반 이름만 바꿔요
    const before = { classIds: set.classIds, off: set.off }; Object.assign(set, setCls(set, cid, el.checked));
    const show = () => { const t = document.querySelector('#cls-dd summary span'); if (t && S.setId === set.id) t.innerHTML = assignedNames(set); }; show();
    return saveSet(set).catch(e => { console.error(e); Object.assign(set, before); toast('반을 저장하지 못했어요. 다시 눌러 주세요'); render(); });
  }
}

/* ───────── 시작 ───────── */
let absAt = -1e4;
document.addEventListener('click', e => {
  const el = e.target.closest('[data-a]');
  if (!el || !$app().contains(el) || el.disabled) return;
  e.preventDefault();
  if (el.dataset.a === 'bd-absl') { if (e.timeStamp - absAt < 350) return; absAt = e.timeStamp; } // 빠르게 두 번 눌러서 결석이 바로 풀리지 않게
  act(el.dataset.a, el.dataset);
});
// Test·Mbest의 추가·수정·기록 창: Enter를 누르면 바로 저장해요(Haley). 버튼과 고르기 칸은 스페이스로 눌러요.
// 펼친 목록에서 고르는 중이거나 취소·삭제 같은 버튼에 있을 때는 그 일을 그대로 해요
addEventListener('keydown', e => {
  const el = e.target, box = $app().querySelector('.dlg'); if (e.key !== 'Enter' || !box || !box.contains(el) || !el.matches('input,select,[aria-pressed],.dlg')) return;
  const find = () => { const b = $app().querySelector('.dlg'); return b && b.querySelector('[data-a="bd-pssave"],[data-a="bd-stsave"],[data-a="bd-bsave"],[data-a="bd-ssave"],[data-a="bd-xsave"],[data-a="bd-dtsave"],[data-a="bd-mnew"],[data-a="bd-hwon"],[data-a="bd-save"]:not([data-v])'); };
  if (!find()) return; const typing = el.tagName === 'INPUT' && el.type !== 'date';
  if (document.querySelector('.dpop') || document.querySelector(typing ? '.npop .at' : '.npop')) return;
  e.preventDefault(); e.stopPropagation(); if (e.repeat) return;
  const go = () => { const b = find(); if (!b) return; const ks = ['a', 'k', 'b', 'id', 'v'].filter(k => el.dataset[k] !== undefined).map(k => `[data-${k}="${CSS.escape(el.dataset[k])}"]`).join(''); el.blur(); b.click();
    const n = $app().querySelector('.dlg'); if (n) { const f = (ks && n.querySelector(ks)) || n; f.focus({ preventScroll: true }); } }; // 저장이 안 되면 적던 칸으로 돌아와요
  e.isComposing || e.keyCode === 229 ? setTimeout(go, 60) : go(); // 한글은 글자가 확정된 뒤에
}, true);
// 데모의 기록 창과 일정 추가 창: Esc로 닫고, Tab은 창 안에서만 돌아요
document.addEventListener('keydown', e => {
  const box = $app().querySelector('.dlg'); if (!box) return;
  if (e.key === 'Escape') { e.preventDefault(); act(dlgClose(), {}); }
  if (e.key === 'Tab') { const L = [...box.querySelectorAll('button,input,select')], i = L.indexOf(document.activeElement), to = e.shiftKey ? (i <= 0 ? L[L.length - 1] : null) : i === L.length - 1 ? L[0] : null; if (to) { e.preventDefault(); to.focus(); } }
});
// 이름·PIN 칸에서 엔터를 누르면 바로 추가돼요 (버튼 없이)
document.addEventListener('keydown', e => {
  const er = e.target.closest && e.target.closest('tr.editing');
  if (er && (e.key === 'Enter' || e.key === 'Escape') && !e.isComposing) { e.preventDefault(); er.querySelector(e.key === 'Enter' ? '[data-a="student-save"]' : '[data-a="student-edit"]').click(); return; }
  if (e.key !== 'Enter') return;
  const f = e.target.closest && e.target.closest('form[data-enter]'); if (!f || e.target.tagName !== 'INPUT') return;
  e.preventDefault();
  // 한글 입력 중이면 글자가 확정된 뒤에 추가해요
  const go = () => { if (f.isConnected && f.reportValidity()) f.requestSubmit(); };
  e.isComposing || e.keyCode === 229 ? setTimeout(go, 60) : go();
});
document.addEventListener('submit', e => {
  const f = e.target.closest('form[data-form]'); if (!f) return;
  e.preventDefault(); onForm(f.dataset.form, new FormData(f), f);
});
document.addEventListener('change', e => { const el = e.target.closest('[data-ch]'); if (el) onChange(el.dataset.ch, el); });
document.addEventListener('change', noteDraft);
document.addEventListener('input', e => {
  noteDraft(e); if (e.target.name === 'name' && e.target.closest('.pform')) nameNote();
  if (e.target.id === 'c-in-q') { S.pIn.q = e.target.value; inFilter(); }
  if (e.target.id === 'p-q') { S.pq = e.target.value; pFilter(); }
  if (e.target.id === 'words-text') {
    drawPreview(e.target.value);
    S.draft = { key: S.editorSetId || 'new', text: e.target.value }; saveSnap();
  }
});

// 고르기 칸(select): 컴퓨터에서는 우리 디자인의 목록을 칸 바로 아래에 펼쳐요. 값과 change는 원래 select 그대로라 다른 코드는 몰라도 돼요.
// 휴대폰·태블릿은 손가락으로 고르기 편한 기기의 목록을 그대로 써요.
// 선생님 화면 크기: 창 너비에 맞춰 전체를 키워요(style.css의 --zz). 브라우저 확대(Ctrl +)를 하면 outerWidth는 그대로라 더 커지고, 칸이 좁아지기 전까지만 키워요
let ZZ = 1;
const fitZoom = () => { ZZ = Math.max(1, Math.floor(Math.min(1.4, (outerWidth || innerWidth) / 1345, innerWidth / 1300) * 100) / 100); document.documentElement.style.setProperty('--zz', ZZ); };
fitZoom(); addEventListener('resize', fitZoom);
// 펼치는 목록·달력은 .mwrap처럼 키우니까 자리도 키우기 전 크기로 재요. 예전 브라우저는 getBoundingClientRect가 이미 키우기 전 크기예요
const zNow = () => (document.querySelector('.mwrap') ? ZZ : 1);
const zNew = (() => { const d = document.createElement('div'); d.style.cssText = 'position:absolute;visibility:hidden;width:100px;height:1px;zoom:2'; document.body.appendChild(d); const w = d.getBoundingClientRect().width; d.remove(); return w > 150; })();
const zRect = e => { const r = e.getBoundingClientRect(), k = zNew ? zNow() : 1; return { left: r.left / k, top: r.top / k, bottom: r.bottom / k, width: r.width / k }; };
(function niceSelect() {
  let el = null, pop = null, at = 0, touch = false;
  const close = () => { if (!pop) return; pop.remove(); pop = null; el.removeAttribute('aria-expanded'); el.removeAttribute('aria-activedescendant'); el = null; };
  const go = (i, scroll = true) => { const L = pop.children; if (!L[i]) return; L[at].classList.remove('at'); at = i; L[i].classList.add('at'); el.setAttribute('aria-activedescendant', L[i].id); if (scroll) L[i].scrollIntoView({ block: 'nearest' }); };
  const choose = i => { const s = el, o = s.options[i]; close(); s.focus({ preventScroll: true }); if (!o || o.disabled || s.selectedIndex === i) return; s.selectedIndex = i; s.dispatchEvent(new Event('input', { bubbles: true })); s.dispatchEvent(new Event('change', { bubbles: true })); };
  const open = s => { close(); el = s; s.focus({ preventScroll: true }); let r = zRect(s);
    if ((innerHeight / zNow()) - r.bottom < 150) { s.scrollIntoView({ block: 'center' }); r = zRect(s); }
    const cs = getComputedStyle(s), room = (innerHeight / zNow()) - r.bottom - 12, up = room < 110 && r.top > room; pop = document.createElement('div'); pop.className = 'npop'; pop.setAttribute('role', 'listbox'); pop.id = 'npop';
    for (const v of ['--edge', '--c', '--mark']) pop.style.setProperty(v, cs.getPropertyValue(v));
    pop.innerHTML = [...s.options].map((o, i) => `<div role="option" id="npop-${i}" data-i="${i}" aria-selected="${i === s.selectedIndex}" ${o.disabled ? 'aria-disabled="true"' : ''}>${esc(o.text)}</div>`).join('');
    pop.style.cssText += `;font-family:${cs.fontFamily};font-size:${Math.min(15, parseFloat(cs.fontSize))}px;left:${r.left}px;width:${r.width}px;max-height:${Math.min(300, up ? r.top - 12 : room)}px;${up ? `bottom:${(innerHeight / zNow()) - r.top + 4}px` : `top:${r.bottom + 4}px`}`;
    document.body.appendChild(pop); s.setAttribute('aria-expanded', 'true'); at = 0; go(Math.max(0, s.selectedIndex)); };
  document.addEventListener('pointerdown', e => { touch = e.pointerType !== 'mouse'; }, true);
  document.addEventListener('mousedown', e => { const o = pop && e.target.closest('.npop');
    if (o) { e.preventDefault(); return; }
    const s = e.target.closest('select'), was = el; close();
    if (!s || touch || e.button || s.disabled || s.multiple) return; e.preventDefault(); if (was !== s) open(s); else s.focus({ preventScroll: true }); }, true);
  document.addEventListener('click', e => { const o = pop && e.target.closest('.npop [data-i]'); if (o) { e.stopPropagation(); choose(+o.dataset.i); } }, true);
  document.addEventListener('mousemove', e => { const o = pop && e.target.closest('.npop [data-i]'); if (o && +o.dataset.i !== at) go(+o.dataset.i, false); });
  document.addEventListener('keydown', e => { const s = e.target; if (s.tagName !== 'SELECT' || s.disabled || e.ctrlKey || e.metaKey) return; const stop = () => { e.preventDefault(); e.stopPropagation(); };
    if (!pop) { if (matchMedia('(hover:hover)').matches && [' ', 'Enter', 'ArrowDown', 'ArrowUp'].includes(e.key)) { stop(); open(s); } return; }
    const n = s.options.length, to = { ArrowDown: Math.min(n - 1, at + 1), ArrowUp: Math.max(0, at - 1), Home: 0, End: n - 1 }[e.key];
    if (to !== undefined) { stop(); go(to); } else if (e.key === 'Enter' || e.key === ' ') { stop(); choose(at); } else if (e.key === 'Escape') { stop(); close(); } else if (e.key === 'Tab') close();
    else if (e.key.length === 1) { stop(); const L = [...s.options], q = e.key.toLowerCase(), hit = o => o.text.toLowerCase().startsWith(q); let i = L.findIndex((o, j) => j > at && hit(o)); if (i < 0) i = L.findIndex(hit); if (i >= 0) go(i); } }, true);
  document.addEventListener('scroll', e => { if (pop && e.target !== pop) close(); }, true);
  document.addEventListener('focusout', e => { if (e.target === el) close(); });
  addEventListener('resize', close); addEventListener('blur', close);
})();

// 추천이 뜨는 글 칸(학년·선생님·책 이름): 컴퓨터에서는 추천 목록도 우리 디자인으로 칸 아래에 펼쳐요. 직접 적어도 돼요
(function niceInput() {
  let el = null, pop = null, at = -1, touch = false;
  const mine = t => t && t.tagName === 'INPUT' && (t.hasAttribute('list') || t.dataset.list);
  const close = () => { if (!pop) return; pop.remove(); pop = null; el.setAttribute('aria-expanded', 'false'); el.removeAttribute('aria-activedescendant'); el = null; };
  const go = i => { const L = pop.children; if (L[at]) L[at].classList.remove('at'); at = i; if (!L[i]) return; L[i].classList.add('at'); el.setAttribute('aria-activedescendant', L[i].id); L[i].scrollIntoView({ block: 'nearest' }); };
  const choose = i => { const s = el, v = pop.children[i].textContent; close(); s.value = v; s.focus({ preventScroll: true }); skip = true; s.dispatchEvent(new Event('input', { bubbles: true })); skip = false; s.dispatchEvent(new Event('change', { bubbles: true })); };
  let skip = false;
  const open = (s, q) => { close(); const src = document.getElementById(s.dataset.list), n = t => t.replace(/\s/g, '').toLowerCase();
    const L = [...(src ? src.options : [])].map(o => o.value).filter(v => !q || n(v).includes(n(q))); if (!L.length || (q && L.length === 1 && L[0] === s.value)) return;
    const r = zRect(s), cs = getComputedStyle(s), room = (innerHeight / zNow()) - r.bottom - 12, up = room < 150 && r.top > room; el = s; at = -1; pop = document.createElement('div'); pop.className = 'npop'; pop.id = 'nlist'; pop.setAttribute('role', 'listbox');
    for (const v of ['--edge', '--c', '--mark']) pop.style.setProperty(v, cs.getPropertyValue(v));
    pop.innerHTML = L.map((v, i) => `<div role="option" id="nlist-${i}" data-i="${i}" aria-selected="${v === s.value.trim()}">${esc(v)}</div>`).join('');
    pop.style.cssText += `;font-family:${cs.fontFamily};font-size:${Math.min(15, parseFloat(cs.fontSize))}px;left:${r.left}px;width:${r.width}px;max-height:${Math.min(300, up ? r.top - 12 : room)}px;${up ? `bottom:${(innerHeight / zNow()) - r.top + 4}px` : `top:${r.bottom + 4}px`}`;
    document.body.appendChild(pop); s.setAttribute('aria-expanded', 'true'); s.setAttribute('aria-controls', 'nlist'); const on = pop.querySelector('[aria-selected=true]'); if (on) on.scrollIntoView({ block: 'nearest' }); };
  // 기기 기본 목록 대신 쓰려고 list 속성을 옮겨 둬요. 손가락으로 누르는 기기는 기본 목록 그대로
  const take = s => { if (!s.hasAttribute('list')) return; s.dataset.list = s.getAttribute('list'); s.removeAttribute('list'); s.setAttribute('role', 'combobox'); s.setAttribute('aria-autocomplete', 'list'); s.setAttribute('aria-expanded', 'false'); s.autocomplete = 'off'; };
  document.addEventListener('pointerdown', e => { touch = e.pointerType !== 'mouse'; }, true);
  document.addEventListener('focusin', e => { if (mine(e.target) && !touch && matchMedia('(hover:hover)').matches) take(e.target); });
  document.addEventListener('mousedown', e => { if (pop && e.target.closest('.npop')) { e.preventDefault(); return; }
    const s = e.target, was = el; close(); if (touch || e.button || !mine(s) || s.disabled) return; take(s); if (was !== s) open(s); }, true);
  document.addEventListener('click', e => { const o = pop && e.target.closest('#nlist [data-i]'); if (o) { e.stopPropagation(); choose(+o.dataset.i); } }, true);
  document.addEventListener('mousemove', e => { const o = pop && e.target.closest('#nlist [data-i]'); if (o && +o.dataset.i !== at) go(+o.dataset.i); });
  document.addEventListener('input', e => { if (!skip && e.target.dataset && e.target.dataset.list) open(e.target, e.target.value.trim()); });
  document.addEventListener('keydown', e => { const s = e.target; if (!s.dataset || !s.dataset.list || e.isComposing) return; const stop = () => { e.preventDefault(); e.stopPropagation(); };
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { stop(); if (!pop) open(s); if (pop) { const n = pop.children.length; go(e.key === 'ArrowDown' ? Math.min(n - 1, at + 1) : Math.max(0, at - 1)); } }
    else if (!pop) return; else if (e.key === 'Enter' && at >= 0) { stop(); choose(at); } else if (e.key === 'Escape') { stop(); close(); } else if (e.key === 'Tab' || e.key === 'Enter') close(); }, true);
  document.addEventListener('scroll', e => { if (pop && e.target !== pop && e.target !== el) close(); }, true);
  document.addEventListener('focusout', e => { if (e.target === el) close(); });
  addEventListener('resize', close); addEventListener('blur', close);
})();

// 날짜 칸: 컴퓨터에서는 기기의 작은 달력 대신 큰 달력을 칸 아래에 펼쳐요. 숫자로 직접 적어도 돼요. 휴대폰은 기기 달력 그대로
(function niceDate() {
  let el = null, pop = null, cur = '', touch = false;
  const mine = t => t && t.tagName === 'INPUT' && t.type === 'date' && !t.disabled && !t.readOnly;
  const day = v => { const [y, m, d] = v.split('-').map(Number); return new Date(y, m - 1, d); };
  const move = (v, n) => { const d = day(v); d.setDate(d.getDate() + n); return ymd(d); };
  const month = (v, n) => { const d = day(v), q = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + n); d.setDate(Math.min(q, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); return ymd(d); };
  const off = v => (el.min && v < el.min) || (el.max && v > el.max);
  const close = () => { if (!pop) return; pop.remove(); pop = null; el.removeAttribute('aria-expanded'); el = null; };
  const choose = v => { const s = el; if (v && off(v)) return; close(); s.focus({ preventScroll: true }); if (s.value === v) return; s.value = v; s.dispatchEvent(new Event('input', { bubbles: true })); s.dispatchEvent(new Event('change', { bubbles: true })); };
  const draw = () => { const d = day(cur), y = d.getFullYear(), m = d.getMonth(), today = ymd(new Date()), first = move(ymd(new Date(y, m, 1)), -new Date(y, m, 1).getDay()), empty = el.value && el.name === 'to';
    pop.innerHTML = `<div class="dph"><button type="button" tabindex="-1" data-m="-1" aria-label="이전 달">‹</button><b aria-live="polite">${y}년 ${m + 1}월</b><button type="button" tabindex="-1" data-m="1" aria-label="다음 달">›</button></div>
      <div class="dpg">${['일', '월', '화', '수', '목', '금', '토'].map(w => `<i>${w}</i>`).join('')}${Array.from({ length: 42 }, (_, i) => { const v = move(first, i), x = day(v);
        return `<button type="button" tabindex="-1" data-d="${v}" class="${x.getMonth() === m ? '' : 'out'}${v === today ? ' now' : ''}${v === cur ? ' at' : ''}" aria-label="${x.getMonth() + 1}월 ${x.getDate()}일" aria-pressed="${v === el.value}" ${off(v) ? 'disabled' : ''}>${x.getDate()}</button>`; }).join('')}</div>
      <div class="dpf"><button type="button" tabindex="-1" data-d="${today}" ${off(today) ? 'disabled' : ''}>오늘</button>${empty ? '<button type="button" tabindex="-1" data-d="">비우기</button>' : ''}</div>`; };
  const open = s => { close(); el = s; s.focus({ preventScroll: true }); cur = s.value || ymd(new Date()); if (off(cur)) cur = s.min && cur < s.min ? s.min : s.max;
    const cs = getComputedStyle(s); pop = document.createElement('div'); pop.className = 'dpop'; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', '날짜 고르기');
    for (const v of ['--edge', '--c', '--mark']) pop.style.setProperty(v, cs.getPropertyValue(v)); pop.style.fontFamily = cs.fontFamily;
    draw(); document.body.appendChild(pop); s.setAttribute('aria-expanded', 'true');
    const r = zRect(s), w = pop.offsetWidth, h = pop.offsetHeight, below = (innerHeight / zNow()) - r.bottom - 12 >= h;
    pop.style.left = Math.max(8, Math.min(r.left, innerWidth / zNow() - w - 8)) + 'px';
    pop.style.top = (below ? r.bottom + 4 : r.top - 12 >= h ? r.top - h - 4 : Math.max(8, (innerHeight / zNow()) - h - 8)) + 'px'; };
  document.addEventListener('pointerdown', e => { touch = e.pointerType !== 'mouse'; }, true);
  document.addEventListener('mousedown', e => { if (pop && e.target.closest('.dpop')) { e.preventDefault(); return; }
    const s = e.target, was = el; if (!mine(s) || touch || e.button) return close(); delete s.dataset.typing; if (was === s) { e.preventDefault(); return close(); } open(s); }, true);
  document.addEventListener('click', e => { const p = pop && e.target.closest('.dpop');
    if (p) { e.preventDefault(); e.stopPropagation(); const b = e.target.closest('button'); if (!b || b.disabled) return; if (b.dataset.m) { cur = month(cur, +b.dataset.m); draw(); } else choose(b.dataset.d); return; }
    if (mine(e.target) && !touch && e.detail) e.preventDefault(); }, true); // 기기의 작은 달력이 함께 뜨지 않게
  document.addEventListener('input', e => { if (pop && e.target === el && el.value) { cur = el.value; draw(); } });
  document.addEventListener('keydown', e => { const s = e.target; if (!mine(s) || e.ctrlKey || e.metaKey) return; if (/^\d$/.test(e.key) || (!pop && /^Arrow/.test(e.key))) s.dataset.typing = ''; const stop = () => { e.preventDefault(); e.stopPropagation(); };
    if (!pop) { if (e.key === ' ' || (e.altKey && e.key === 'ArrowDown')) { stop(); open(s); } return; }
    const n = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
    if (n) { stop(); cur = move(cur, n); draw(); } else if (e.key === 'PageUp' || e.key === 'PageDown') { stop(); cur = month(cur, e.key === 'PageUp' ? -1 : 1); draw(); }
    else if (e.key === 'Enter' || e.key === ' ') { stop(); choose(cur); } else if (e.key === 'Escape') { stop(); close(); } else if (e.key === 'Tab') close(); }, true);
  document.addEventListener('scroll', () => close(), true);
  document.addEventListener('keyup', e => { if (e.key === 'Tab' && mine(e.target)) e.target.dataset.typing = ''; });
  document.addEventListener('focusout', e => { if (mine(e.target)) delete e.target.dataset.typing; if (e.target === el) close(); });
  addEventListener('resize', close); addEventListener('blur', close);
})();

(function injectPaperCss() { const st = document.createElement('style'); st.textContent = PAPER_CSS; document.head.appendChild(st);
})();
// 이 화면에 쓰인 글꼴 묶음을 적어 두면 다음에 열 때 index.html이 미리 받아 와서 글자 모양이 바뀌며 깜빡이지 않아요
function keepFonts() {
  if (!store || demo || !store.user) return; const l = [...new Set(performance.getEntriesByType('resource').map(e => (e.name.match(/\/fonts\/(?:split\/)?([\w.-]+)\.woff2$/) || [])[1]).filter(x => x && !x.includes('.subset') && !x.startsWith(isTeacher() ? 'Pretendard' : 'IBM')))].slice(0, 12);
  if (l.length) try { localStorage.setItem('mate-words-fonts', JSON.stringify({ r: store.user.role, l })); } catch {}
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') keepFonts(); });
setTimeout(keepFonts, 8000);
// 로그인 화면에 있는 동안 다음 화면에 쓸 파일을 미리 받아 둬요
function warmNext(who) {
  if (demo) return; const add = (rel, href) => { if (document.querySelector(`link[href="${href}"]`)) return; const l = document.createElement('link'); l.rel = rel; if (rel === 'preload') { l.as = 'font'; l.type = 'font/woff2'; l.crossOrigin = ''; } l.href = href; document.head.appendChild(l); };
  if (who === 'teacher') { if (store.warm) store.warm(); import('./demo.js?v=20261230133509').catch(() => {}); }
  else for (const f of ['Pretendard-Regular.0', 'Pretendard-Medium.0', 'Pretendard-SemiBold.0', 'NanumSquareRoundEB.0']) add('preload', `fonts/split/${f}.woff2`);
}
let writes = 0;
/* 지난번에 저장해 둔 화면을 먼저 보여 주는 동안 고친 것은 서버의 최신 내용을 받을 때까지 기다렸다가 저장해요.
   그 사이 다른 기기에서 먼저 바뀐 내용이면 진도는 합치고, 나머지는 저장하지 않고 알려요. 예전 내용이 새 내용을 덮어쓰지 않아요 */
let hold = null; // {base: 지난번 자료, wait: 최신 자료를 기다리는 약속, open(최신), list: 기다리는 저장}
const same2 = (a, b) => JSON.stringify(a) === JSON.stringify(b), isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
// 내가 바꾼 것(base→mine)만 now에 얹어요
const merge3 = (base, mine, now) => { if (!isObj(mine) || !isObj(now)) return mine; const b = isObj(base) ? base : {}, o = { ...now };
  for (const k of new Set([...Object.keys(b), ...Object.keys(mine)])) { if (same2(b[k], mine[k])) continue; if (!(k in mine)) delete o[k]; else o[k] = isObj(mine[k]) && isObj(now[k]) ? merge3(b[k], mine[k], now[k]) : mine[k]; }
  return o; };
const HOLD_KEYS = { categories: ['cats'], books: ['books'], sets: ['sets'], classes: ['classes'], students: ['students'], tests: ['tests', 'papers'], submissions: ['subs'], holidays: ['holidays'] };
const docIn = (d, c, id) => (HOLD_KEYS[c] || []).map(k => d[k].find(x => x.id === id)).find(Boolean);
const progIn = (d, id) => Object.values(d.prog).find(p => id === `${p.uid}_${p.setId}`);
function newHold(cached, uid) {
  const h = { uid, base: JSON.parse(JSON.stringify(cached)), list: [] }; h.wait = new Promise((ok, no) => { h.open = ok; h.fail = no; }); h.wait.catch(() => {}); return h;
}
// 기다리는 동안 창을 닫아도 사라지지 않게, 진도·시험·연습 결과는 이 기기에 적어 두었다가 저장되면 지워요. 남아 있으면 다음에 열 때 보내요
const waitKey = uid => 'mate-words-wait-' + uid;
const waits = (uid, fn) => { let L = []; try { L = JSON.parse(localStorage.getItem(waitKey(uid))) || []; } catch {} if (!fn) return L; L = fn(L); try { L.length ? localStorage.setItem(waitKey(uid), JSON.stringify(L)) : localStorage.removeItem(waitKey(uid)); } catch {} return L; };
const keepWait = (h, m, a) => { if (!['progress', 'submissions', 'results'].includes(a[0]) || !['set', 'add'].includes(m)) return null;
  const k = a[0] === 'progress' ? a[1] : Date.now() + '-' + Math.random(), base = a[0] === 'progress' ? progIn(h.base, a[1]) : undefined, t = Math.random();
  waits(h.uid, L => { const was = L.find(x => x.k === k); return [...L.filter(x => x.k !== k), { k, t, m, a, base: was ? was.base : base }]; }); return () => waits(h.uid, L => L.filter(x => x.k !== k || x.t !== t)); };
// 지난번에 보내지 못한 것을 보내고, 보낸 진도를 최신 자료에 넣어요
async function sendWaits(uid, now, old, raw) {
  for (const x of old) {
    const [c, id, v] = x.a;
    try {
      if (c === 'progress') { const cur = progIn(now, id), p = cur ? merge3(x.base, v, cur) : v; await raw.set(c, id, p); now.prog[p.setId] = p; }
      else if (c === 'submissions') { if (!now.subs.some(s => s.id === id)) { await raw.set(c, id, v); now.subs.push({ id, ...v }); } }
      else await raw.add(c, id);
      waits(uid, L => L.filter(y => y.t !== x.t));
    } catch (e) { console.error(e); }
  }
}
async function heldWrite(h, m, f, a) {
  const now = await h.wait, changed = () => { throw new Error('다른 기기에서 먼저 바뀐 내용이 있어요. 새 내용을 불러왔으니 다시 해 주세요'); };
  if ((m === 'set' || m === 'update') && a[0] === 'progress') { const cur = progIn(now, a[1]); return f.call(store, a[0], a[1], cur ? merge3(progIn(h.base, a[1]), a[2], cur) : a[2]); }
  if (['set', 'update', 'giveLogin', 'renewPin'].includes(m)) {
    const c = m === 'set' || m === 'update' ? a[0] : 'students', id = m === 'set' || m === 'update' ? a[1] : a[0], was = docIn(h.base, c, id), cur = docIn(now, c, id);
    if (HOLD_KEYS[c] && (!!was !== !!cur || (was && (m === 'update' ? Object.keys(a[2]).some(k => !same2(was[k], cur[k])) : !same2(was, cur))))) changed();
  }
  return f.apply(store, a);
}
(async function init() {
  try { store = await createStore(); }
  catch (e) { $app().innerHTML = `<div class="loading">Firebase를 불러오지 못했어요: ${esc(e.message)}<br>config.js 설정을 확인해 주세요.</div>`; return; }
  if (store.mode === 'demo') { demo = await import('./demo.js?v=20261230133509'); await demo.seed(store); brd = demo; }
  // 저장하는 동작이 있었는지 세어요: 뒤에서 받은 자료가 방금 고친 내용을 덮어쓰지 않게
  const raw = { set: store.set.bind(store), add: store.add.bind(store) };
  for (const m of ['set', 'update', 'add', 'remove', 'createStudent', 'deleteStudent', 'giveLogin', 'renewPin', 'dropOld']) { const f = store[m]; if (f) store[m] = (...a) => { writes++; const h = hold; if (!h) return f.apply(store, a); const b = JSON.parse(JSON.stringify(a)), done = keepWait(h, m, b), p = heldWrite(h, m, f, b); if (done) p.then(done, () => {}); if (a[0] !== 'progress') h.list.push(p); return p; }; }
  let authSeq = 0;
  store.onAuth(async u => {
    const seq = ++authSeq; let prev = hold; hold = null; if (prev && (!u || u.uid !== prev.uid)) { prev.fail(new Error('로그인이 풀렸어요. 다시 로그인해 주세요')); prev = null; }
    if (!u) { D.sets = []; D.pins = null; newDraft = {}; S.pinNote = null; if (!demo) { HWA.seq++; HWA.busy = false; HWA.at = 0; lvEnd(); setTimeout(() => { if (!store.user) warmNext('student'); }, 600); } render(); return; }
    // 실제 사이트의 선생님: 새 화면을 불러와 예시 자료를 비워 둬요. 예전 진도표 기록은 그 화면을 열 때 읽어요
    if (!demo && !brd && isTeacher()) import('./demo.js?v=20261230133509').then(m => { m.live(null); brd = m; if (['today', 'wtest', 'mbest', 'hw'].includes(S.tab)) render(); }).catch(e => console.error(e));
    D.pins = null; if (!demo && isTeacher()) loadPins(u.uid);
    const setup = () => {
      S.tab = demo || isTeacher() ? 'today' : 'words'; S.psub = 'students'; S.view = 'sets'; S.screen = 'list'; S.setId = null; S.study = null;
      const cats = isTeacher() ? D.cats : D.cats.filter(c => visibleBooks(c.id).length);
      if (isTeacher()) { if (cats[0]) { S.open[cats[0].id] = true; const b = visibleBooks(cats[0].id)[0]; S.bookId = b ? b.id : null; } }
      else { cats.forEach(c => (S.open[c.id] = true)); const b = cats[0] && visibleBooks(cats[0].id)[0]; S.bookId = b ? b.id : null; }
      S.classId = D.classes[0] ? D.classes[0].id : null;
      restoreSnap();
      if (!isTeacher() && S.view === 'tests' && !D.tests.length) { S.view = 'sets'; S.screen = 'list'; S.study = null; }
    };
    const cached = readDataCache(u.uid), old = waits(u.uid);
    if (cached) for (const x of old) if (x.a[0] === 'progress') { const v = x.a[2]; cached.prog[v.setId] = cached.prog[v.setId] ? merge3(x.base, v, cached.prog[v.setId]) : v; } // 지난번에 보내지 못한 진도도 화면에
    const me = cached && (hold = newHold(cached, u.uid)), live = () => { if (!demo && isTeacher() && ['today', 'wtest', 'mbest', 'hw'].includes(S.tab)) lvStart(false); }; // Test·Mbest 기록도 기다리지 않고 함께 받기 시작해요
    if (cached) { Object.assign(D, cached); setup(); render(); live(); }
    else $app().innerHTML = '<div class="loading">불러오는 중…</div>';
    if (!cached && !demo && isTeacher()) { S.tab = ''; lvStart(false); }
    let w0 = writes, fresh;
    try { fresh = await loadAll(); }
    catch (e) { console.error(e); if (prev) prev.fail(new Error('인터넷 연결을 확인하고 새로고침해 주세요')); if (me) { me.fail(new Error('인터넷 연결을 확인하고 새로고침해 주세요')); if (hold === me) hold = null; if (seq === authSeq && await Promise.resolve(store.sure).then(() => false, () => true)) { S.study = null; $app().innerHTML = '<div class="loading">인터넷 연결이 불안정해서 불러오지 못했어요.<br>잠시 뒤 새로고침해 주세요.</div>'; return; } if (seq === authSeq) toast('최신 내용을 불러오지 못했어요. 인터넷 연결을 확인하고 새로고침해 주세요'); return; } if (!cached && seq === authSeq) $app().innerHTML = `<div class="loading">데이터를 불러오지 못했어요: ${esc(e.message)}<br>firestore.rules 설정을 확인해 주세요.</div>`; return; }
    if (seq !== authSeq || !store.user || store.user.uid !== u.uid) return;
    if (old.length && !demo) { await sendWaits(u.uid, fresh, old, raw); if (seq !== authSeq) return; }
    if (prev) prev.open(JSON.parse(JSON.stringify(fresh)));
    if (me) {
      // 화면에 먼저 표시한 내 진도를 최신 자료에 얹어요. was: 화면이 그 진도에서 시작한 자료
      const copy = v => JSON.parse(JSON.stringify(v)), mix = (N, was) => { for (const [k, p] of Object.entries(D.prog)) { const b = was[k]; if (!same2(b, p) && (b || Object.keys({ ...p.known, ...p.star, ...p.review, ...p.miss }).length)) N.prog[k] = N.prog[k] ? merge3(b, p, N.prog[k]) : p; } return N; };
      const got = copy(fresh); mix(fresh, me.base.prog); D.prog = fresh.prog; // 이 뒤로 저장하는 진도에는 다른 기기의 진도가 들어 있어요
      me.open(got); if (hold === me) hold = null; w0 = writes;
      if (me.list.length) { const from = copy(D.prog); await Promise.allSettled(me.list); try { fresh = await loadAll(); } catch (e) { console.error(e); return; } if (seq !== authSeq || !store.user || store.user.uid !== u.uid) return; mix(fresh, from); }
    }
    if (cached && writes !== w0) { if (isTeacher()) checkImports(); return; } // 그 사이에 고친 게 있으면 지금 화면을 그대로 둬요
    writeDataCache(u.uid, fresh);
    const changed = !cached || JSON.stringify(DATA_KEYS.map(k => cached[k])) !== JSON.stringify(DATA_KEYS.map(k => fresh[k]));
    Object.assign(D, fresh); if (isTeacher()) fixParts();
    if (!cached) setup();
    else if (changed) {
      if (S.bookId && !bookOf(S.bookId)) S.bookId = null;
      if (S.setId && !setOf(S.setId)) { S.setId = null; if (S.screen === 'detail') S.screen = 'list'; }
    }
    if (isTeacher()) checkImports();
    const typing = document.activeElement && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
    if (changed && !(cached && typing)) render();
  });
})();
