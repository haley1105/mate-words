// 데모(Claude 아티팩트)에서만 불러와요. 실제 사이트는 이 파일을 쓰지 않아요.
//  1) seed: 눌러 볼 수 있게 예시 학생·세트·시험을 한 번 넣어요 (모두 지어낸 자료)
//  2) board: 아직 실제 기록과 이어지지 않은 "오늘·단어시험·엠베스트" 예시 화면. 기록은 저장되지 않아요
const DOW = '일월화수목금토';
const pad = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const pct = (a, b) => (b ? Math.round(a / b * 100) : 0) + '%';

/* ───────── 예시 학생 8명 ───────── days: 0=월 … 4=금 */
const ST = [
  { name: '김서연', grade: '중2', cls: '월수금반', time: '3:30', days: [0, 2, 4], test: ['능률 VOCA 중등 기본', 'Day', 12, 60], mb: [['수학', '일차함수', 13, 32, [0, 2], ['문제']]], words: ['시험 14 / 16', 'UNIT 02'], past: [3, 1, 4, 0, 2] },
  { name: '문가온', grade: '중1', cls: '월수금반', time: '3:30', days: [0, 2, 4], test: ['워드마스터 중등 실력', 'Day', 8, 40], mb: [['영어', '그래머 기초', 5, 24, [0, 2], ['암기']]], words: ['볼 시험 1개', 'UNIT 03'], past: [5, 2, null, 3, 1] },
  { name: '배하람', grade: '중3', cls: '월수금반', time: '4:20', days: [0, 2, 4], test: ['능률 VOCA 중등 기본', 'Day', 21, 60], mb: [], words: ['볼 시험 1개', 'UNIT 03'], past: [0, 1, 0, 2, 1] },
  { name: '이하은', grade: '초6', cls: '매일반', time: '4:20', days: [0, 1, 2, 3, 4], test: ['초등 필수 영단어', 'Unit', 15, 50], mb: [['국어', '초등 독해 6', 9, 20, [0, 3], ['문제']]], words: null, past: [4, 6, 3, 2, 3] },
  { name: '노은결', grade: '중2', cls: '월수금반', time: '5:10', days: [0, 2, 4], test: ['능률 VOCA 중등 기본', 'Day', 12, 60], mb: [['과학', '중2 과학 2학기', 21, 36, [0, 2], ['문제']], ['역사', '중2-2 내신대비', 6, 18, [0, 3], ['암기', '문제']]], words: ['볼 시험 1개', 'UNIT 03'], past: [7, 5, 4, 4, 3] },
  { name: '류이든', grade: '고1', cls: '매일반', time: '6:00', days: [0, 1, 2, 3, 4], test: null, mb: [['수학', '고등 수학 상', 17, 48, [0, 1, 3], []]], words: ['할 일 없어요', ''], past: [] },
  { name: '박지호', grade: '중1', cls: '화목반', time: '3:30', days: [1, 3], test: ['워드마스터 중등 실력', 'Day', 6, 40], mb: [['사회', '사회 개념', 11, 28, [1, 3], []]], words: ['할 일 없어요', ''], past: [2, 3, 1, 2, 4] },
  { name: '도하윤', grade: '중3', cls: '화목반', time: '4:20', days: [1, 3], test: ['능률 VOCA 중등 기본', 'Day', 18, 60], mb: [['영어', '중등 영문법 3', 7, 30, [1, 3], ['암기']]], words: ['할 일 없어요', ''], past: [6, null, 4, 5, 3] },
];
const CLS = [['월수금반', '김민지', [1, 3, 5], '3:30'], ['화목반', '이정훈', [2, 4], '3:30'], ['매일반', '김민지', [1, 2, 3, 4, 5], '4:20']];

/* ───────── 예시 세트 ───────── */
const W = s => s.trim().split('\n').map(l => { const i = l.indexOf('|'); return { en: l.slice(0, i).trim(), ko: l.slice(i + 1).trim() }; });
const U1 = W(`accident|사고
borrow|빌리다
careful|조심하는
decide|결정하다
explain|설명하다
famous|유명한
gather|모으다
hide|숨기다
improve|나아지다, 향상시키다
join|가입하다, 함께하다
knowledge|지식
lonely|외로운
memory|기억
necessary|필요한
opinion|의견
promise|약속하다`);
const U2 = W(`available|이용할 수 있는
believe|믿다
compare|비교하다
describe|묘사하다
encourage|격려하다
foreign|외국의
guess|추측하다
habit|습관
invite|초대하다
journey|여행
mention|언급하다
notice|알아차리다
prepare|준비하다
quality|품질
remain|남다
suggest|제안하다`);
const U3 = W(`achieve|이루다, 달성하다
behavior|행동
consider|고려하다
develop|발달시키다
effort|노력
forgive|용서하다
government|정부
however|그러나
increase|증가하다
local|지역의
mistake|실수
offer|제공하다
patient|참을성 있는
recognize|알아보다
similar|비슷한
trust|신뢰하다`);
const N2 = W(`ancestor|조상
ancient|고대의
climate|기후
disease|질병
environment|환경
hunger|배고픔
nature|자연
ocean|바다
poison|독
rescue|구조하다
species|종
survive|살아남다`);
const SN = W(`She has lived in this town since 2015.|그녀는 2015년부터 이 마을에 살고 있다.
The book that I bought yesterday is interesting.|내가 어제 산 책은 재미있다.
He was too tired to finish his homework.|그는 너무 피곤해서 숙제를 끝낼 수 없었다.
If it rains tomorrow, we will stay at home.|내일 비가 오면 우리는 집에 있을 것이다.
My brother is taller than any other student in his class.|내 남동생은 반에서 어떤 학생보다도 키가 크다.
I do not know where she went last night.|나는 그녀가 어젯밤에 어디에 갔는지 모른다.`);

const key = w => w.en.trim().toLowerCase();
// 달력 예시: 일정이 하나도 없을 때 한 번만 넣어요
async function seedCal(store) {
  if (await store.get('meta', 'seedcal')) return;
  await store.set('meta', 'seedcal', { at: Date.now() });
  if ((await store.list('holidays')).length) return;
  const at = n => { const x = new Date(); x.setHours(12, 0, 0, 0); x.setDate(x.getDate() - x.getDay() + 1 + n); return iso(x); }; // 이번 주 월요일부터 n일 뒤
  for (const [from, to, title, off] of [[at(-10), '', '학부모 상담', false], [at(3), at(4), '예시 방학', true], [at(9), '', '보강 수업', false], [at(21), at(25), '예시 방학', true]]) await store.add('holidays', { from, to, title, off });
}
export async function seed(store) {
  await seedCal(store);
  if (await store.get('meta', 'seed')) return;
  await store.set('meta', 'seed', { at: Date.now() });   // 데모에 이미 넣어 둔 자료는 그대로 두고, 예시만 더해요
  const now = Date.now(), day = 864e5, year = new Date().getMonth() >= 2 ? new Date().getFullYear() : new Date().getFullYear() - 1;
  const have = await store.list('students'), sid = {}, cid = {};
  const cats = await store.list('categories'), books = await store.list('books');
  const classes = await store.list('classes'); let n = classes.length;
  for (const [name, teacher, days, time] of CLS) { const f = classes.find(c => c.name === name); if (f) { cid[name] = f.id; continue; } cid[name] = 'ex-' + name; await store.set('classes', cid[name], { name, teacher, days, time, order: n++ }); }
  for (const s of ST) {
    if (have.some(x => x.name === s.name)) continue;
    sid[s.name] = 'ex-' + s.name;
    await store.set('students', sid[s.name], { name: s.name, pin: '0000', classId: cid[s.cls], grade: s.grade, gradeYear: year, time: s.time, tools: { test: !!s.test, mbest: s.mb.length > 0, words: !!s.words }, createdAt: now });
  }
  let co = cats.length, bo = books.length, so = 1000;
  const cat = async name => { const f = cats.find(c => c.name === name); if (f) return f.id; const doc = { name, order: co++ }, id = await store.add('categories', doc); cats.push({ id, ...doc }); return id; };
  const book = async (c, name, group = '') => { const f = books.find(b => b.categoryId === c && b.name === name && (b.group || '') === group); if (f) return f.id; const doc = { categoryId: c, name, group, order: bo++ }, id = await store.add('books', doc); books.push({ id, ...doc }); return id; };
  const put = (id, bookId, title, words, classes, type = 'word') => store.set('sets', id, { bookId, title, words, type, classIds: classes.map(c => cid[c]), order: so++, createdAt: now });
  const gz = await cat('그래머 존'), g1 = await book(gz, '중등 기본'), both = ['월수금반', '화목반'];
  await put('ex-u1', g1, 'UNIT 01', U1, both); await put('ex-u2', g1, 'UNIT 02', U2, both); await put('ex-u3', g1, 'UNIT 03', U3, both);
  await put('ex-n2', await book(await cat('내신 단어'), '중2 2학기 기말'), '7과 단어', N2, ['월수금반']);
  await put('ex-s1', await book(await cat('천일문'), '기본'), 'UNIT 11', SN, ['월수금반'], 'sentence');
  await cat('2024년 모의고사');
  // 외운 단어와 오늘 복습할 단어
  const prog = async (name, set, words, k, due = 0) => { const uid = sid[name]; if (!uid) return;
    await store.set('progress', `${uid}_${set}`, { uid, setId: set, name, known: Object.fromEntries(words.slice(0, k).map(w => [key(w), true])), star: {}, review: Object.fromEntries(words.slice(k, k + due).map(w => [key(w), { due: iso(new Date()), stage: 0 }])), updatedAt: now - day }); };
  for (const [name, a, b, c] of [['노은결', 16, 11, 6], ['김서연', 16, 14, 9], ['문가온', 13, 10, 3], ['배하람', 16, 16, 12], ['박지호', 12, 7, 0], ['도하윤', 16, 13, 5]]) {
    await prog(name, 'ex-u1', U1, a); await prog(name, 'ex-u2', U2, b, name === '노은결' ? 5 : 0); await prog(name, 'ex-u3', U3, c, name === '노은결' ? 3 : 0);
  }
  await prog('노은결', 'ex-n2', N2, 4); await prog('노은결', 'ex-s1', SN, 2);
  // 선생님이 낸 시험: UNIT 02는 끝났고, UNIT 03은 볼 시험이에요
  const items = (words, set) => words.map((w, i) => { const o = [w.ko]; for (let j = 1; o.length < 4; j++) o.push(words[(i + j * 3) % words.length].ko); const r = i % 4; [o[0], o[r]] = [o[r], o[0]]; return { ...w, sid: set, type: 'mc', options: o }; });
  const test = (id, title, words, set, at) => store.set('tests', id, { title, classIds: [cid['월수금반']], setIds: [set], kind: 'word', dir: 'en', qtype: 'mc', items: items(words, set), createdAt: at, by: '김민지 선생님' });
  await test('ex-t2', 'UNIT 02', U2, 'ex-u2', now - 5 * day); await test('ex-t3', 'UNIT 03', U3, 'ex-u3', now - 3600e3);
  for (const [name, miss] of [['노은결', 4], ['김서연', 2], ['배하람', 0], ['문가온', 5]]) { const uid = sid[name]; if (!uid) continue; const at = now - 3 * day, it = items(U2, 'ex-u2');
    await store.set('submissions', `ex-t2_${uid}_${at}`, { testId: 'ex-t2', uid, name, classId: cid['월수금반'], score: 16 - miss, total: 16, at, answers: it.map((x, i) => (i >= 16 - miss ? { ok: false, given: x.options.find(o => o !== x.ko) } : { ok: true, given: x.ko })) }); }
}

/* ───────── 예시 화면 (오늘·단어시험·엠베스트) ───────── */
// 주말에 열면 다음 월요일 화면을 보여 줘요
const T = (() => { const d = new Date(); d.setHours(12, 0, 0, 0); while (d.getDay() % 6 === 0) d.setDate(d.getDate() + 1); return d; })();
const wd = T.getDay() - 1, dl = d => `${d.getMonth() + 1}월 ${d.getDate()}일`, title = `${dl(T)} ${DOW[T.getDay()]}요일`;
let D = { cats: [], books: [], sets: [], holidays: [] };   // 화면을 그릴 때 app.js가 넘겨주는 실제 데모 자료

/* ── Test 진도 계산 (예전 "단어시험 진도표"와 같은 규칙) ──
   교재 p: { id, i(학생), book, kind, label, days(0=월), start, step, adv, total, count, base, from, titles, done }
   기록 R['교재_날짜']: { pid, date, status, unit:[처음,끝], total, wrong, page, retest } */
const HOL = { '2026-01-01': '신정', '2026-02-16': '설날 연휴', '2026-02-17': '설날', '2026-02-18': '설날 연휴', '2026-03-02': '대체공휴일', '2026-05-01': '노동절', '2026-05-05': '어린이날', '2026-05-25': '대체공휴일', '2026-06-03': '지방선거', '2026-07-17': '제헌절', '2026-08-17': '대체공휴일', '2026-09-24': '추석 연휴', '2026-09-25': '추석', '2026-10-05': '대체공휴일', '2026-10-09': '한글날', '2026-12-25': '성탄절',
  '2027-01-01': '신정', '2027-02-08': '설날 연휴', '2027-02-09': '대체공휴일', '2027-03-01': '삼일절', '2027-05-03': '대체공휴일', '2027-05-05': '어린이날', '2027-05-13': '부처님오신날', '2027-07-19': '대체공휴일', '2027-08-16': '대체공휴일', '2027-09-14': '추석 연휴', '2027-09-15': '추석', '2027-09-16': '추석 연휴', '2027-10-04': '대체공휴일', '2027-10-11': '대체공휴일', '2027-12-27': '대체공휴일' };
const NOW = iso(T), pd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); }, add = (s, n) => iso(addDays(pd(s), n)), dow = s => pd(s).getDay() - 1;
const short = s => { const d = pd(s); return `${d.getMonth() + 1}/${d.getDate()} (${DOW[d.getDay()]})`; }, long = s => `${dl(pd(s))} ${DOW[pd(s).getDay()]}요일`;
const wday = (s, by) => { let x = add(s, by); while (pd(x).getDay() % 6 === 0) x = add(x, by); return x; };
const offName = d => HOL[d] || ((D.holidays || []).find(h => h.off !== false && h.from <= d && (h.to || h.from) >= d) || {}).title || '';
const KIND = { word: '단어', sentence: '문장', book: '교재', dt: '일일' }, isBook = p => p.kind === 'book';
const R = {}, DT = [], XT = [];   // 기록, 일일테스트, 추가 시험
const act1 = s => s.books.filter(p => !p.done), plan = id => ST.flatMap(s => s.books).find(p => p.id === id);
const recsOf = pid => Object.values(R).filter(r => r.pid === pid).sort((a, b) => a.date.localeCompare(b.date));
const recAt = (p, d) => R[p.id + '_' + d];
const dtOn = d => DT.filter(t => t.date === d), dtPlan = (t, i) => ({ id: `dt${t.id}-${i}`, i, book: t.book, kind: 'dt', range: t.range, count: t.count, dt: t });
const lastDone = (p, d) => recsOf(p.id).filter(r => r.status === 'done' && !r.retest && r.date < d && r.date >= p.base).pop();
// 그날 시험 범위: 기록이 있으면 그 범위, 없으면 마지막으로 본 시험 다음부터. adv가 step보다 작으면 겹쳐서 봐요 (4–5 다음 5–6)
function unitAt(p, d) {
  const r = recAt(p, d); if (r && r.status === 'done') return r.unit;
  const l = lastDone(p, d); let a = l ? l.unit[0] + p.adv : p.start;
  if (l && p.total && (l.unit[1] >= p.total || a > p.total)) a = 1; // 끝까지 보면 처음부터 다시
  return [a, p.total ? Math.min(a + p.step - 1, p.total) : a + p.step - 1];
}
const fmtU = (p, [a, z]) => (p.titles ? (p.titles[a - 1] || '') + (z > a ? ` ~ ${p.titles[z - 1]}` : '') : `${p.label} ${a}${z > a ? `–${z}` : ''}`.trim());
const unitTxt = (p, d) => { if (p.kind === 'dt') return p.range || p.book; const r = recAt(p, d); if (isBook(p)) return r && r.page ? r.page : '진도'; const x = XT.find(x => x.pid === p.id && x.date === d), L = x && x.rt && !(r && r.status === 'done') && lastDone(p, d); return fmtU(p, L ? L.unit : unitAt(p, d)); };
const isRt = (p, d) => { const r = recAt(p, d); return r && r.status === 'done' ? !!r.retest : XT.some(x => x.pid === p.id && x.date === d && x.rt); };
const postponed = (p, d) => !isBook(p) && dtOn(d).some(t => t.sids.includes(p.i)); // 일일테스트를 보는 날은 진도를 다음 시험일로 넘겨요
const due = (p, d) => p.days.includes(dow(d)) && d >= p.from && !offName(d) && !postponed(p, d);
const onDay = (s, d) => act1(s).filter(p => due(p, d) || recAt(p, d) || XT.some(x => x.pid === p.id && x.date === d));
const nextDate = (p, d) => { if (p.from > d) d = p.from; for (let n = 0; n < 90; n++, d = add(d, 1)) if (due(p, d) && !recAt(p, d)) return d; return ''; };
const missed = () => ST.flatMap(s => act1(s).flatMap(p => { const o = []; for (let d = p.from > add(NOW, -21) ? p.from : add(NOW, -21); d < NOW; d = add(d, 1)) if (due(p, d) && !recAt(p, d)) o.push([s, p, d]); return o; })).sort((a, b) => a[2].localeCompare(b[2]));
const prog = p => { const u = unitAt(p, '9999-12-31'), l = lastDone(p, '9999-12-31'), done = l && l.unit[1] >= p.total ? p.total : l ? l.unit[1] : u[0] - 1; return { pct: p.total ? pct(done, p.total) : '', lap: 1 + recsOf(p.id).filter(r => r.status === 'done' && !r.retest && r.date >= p.base && r.unit[1] >= p.total).length }; };
const setRec = (p, d, v) => { const old = recAt(p, d), rt = isRt(p, d), L = rt && lastDone(p, d);
  R[p.id + '_' + d] = { pid: p.id, i: p.i, date: d, unit: p.kind === 'dt' ? [0, 0] : old && old.status === 'done' ? old.unit : L ? L.unit : unitAt(p, d), retest: rt, ...v }; };
const resTxt = (p, r) => (!r ? '' : r.status === 'absent' ? '결석' : isBook(p) ? (r.page ? '완료' : '함') : `-${r.wrong} / ${r.total}`);
const rate = rs => { const w = rs.filter(r => r.status === 'done' && r.total), t = w.reduce((a, r) => a + r.total, 0), x = w.reduce((a, r) => a + r.wrong, 0); return { t, x, pct: t ? pct(t - x, t) : '-' }; };

// 예시 교재와 지난 기록
const mkPlan = (i, v) => ({ id: `${i}p${ST[i].books.length}`, i, kind: 'word', label: 'UNIT', start: 1, step: 1, adv: 1, total: 0, count: 30, days: ST[i].days, base: NOW, from: NOW, ...v });
ST.forEach((s, i) => { s.books = [];
  const list = [s.test && { book: s.test[0], label: s.test[1], total: s.test[3], at: s.test[2] }, i === 3 && { book: '초등 영어 문장 쓰기', kind: 'sentence', label: 'Lesson', total: 24, count: 10, step: 2, adv: 1, at: 4 }, i === 7 && { book: '리딩튜터 기본', kind: 'book', at: 1 }].filter(Boolean);
  for (const { at, ...v } of list) { const p = mkPlan(i, v), ds = []; for (let d = wday(NOW, -1); ds.length < (i === 3 ? 12 : 9); d = add(d, -1)) if (p.days.includes(dow(d)) && !HOL[d]) ds.unshift(d);
    const marks = ds.map((d, q) => { const b = q - (ds.length - 5), v = b >= 0 ? s.past[b] : [2, 4, 1, 3, 5, 2, 0][(q + i) % 7]; return (i === 6 && q === 7) || (i === 1 && q === 6) ? undefined : v; }).map(v => (p.kind === 'sentence' ? (v === undefined ? v : Math.min(3, v)) : v));
    const n = marks.filter(v => typeof v === 'number').length; p.from = p.base = ds[0]; p.start = Math.max(1, at - n * p.adv); s.books.push(p); if (at - n * p.adv < 1) marks.fill(undefined, 0, n - at + 1), p.from = p.base = ds[n - at + 1] || NOW;
    ds.forEach((d, q) => { const v = marks[q]; if (v === undefined || d < p.from) return; setRec(p, d, v === null ? { status: 'absent' } : isBook(p) ? { status: 'done', page: `~${20 + q * 6}p` } : { status: 'done', total: +p.count, wrong: v }); }); } });

/* ── Mbest 진도 (예전 "엠베스트 진도 기록"과 같은 규칙) ──
   과목 u: { id, i(학생), sub, course, kind:'l' 강의|'t' 수업, total, unit:'l' 강|'p' 쪽|'u' Unit, slots:{요일:시간}, mem, prob, memN, probN, from, done }
   기록 M['과목_날짜']: { uid, i, date, lec:'13' 또는 '5~6', mem, prob, memo, abs } / ONE['과목_날짜']: 'out' 하루만 빼기, 'in' 하루만 넣기 */
const M = {}, ONE = {}, SUBS = ['국어', '영어', '수학', '사회', '역사', '과학'];
const mAt = (u, d) => M[u.id + '_' + d], mRecs = id => Object.values(M).filter(r => r.uid === id).sort((a, b) => a.date.localeCompare(b.date)), subj = id => ST.flatMap(s => s.sb).find(u => u.id === id);
const mDue = (u, d) => dow(d) in u.slots && d >= u.from && !offName(d);
const mOn = (s, d) => s.sb.filter(u => mAt(u, d) || (!u.done && (ONE[u.id + '_' + d] === 'in' || (mDue(u, d) && ONE[u.id + '_' + d] !== 'out'))));
const nums = t => { const o = []; for (const m of String(t || '').matchAll(/(\d+)(?:\s*[~\-–]\s*(\d+))?/g)) { const a = +m[1], b = +(m[2] || a); if (b >= a && b - a < 300) for (let n = a; n <= b; n++) o.push(n); } return o; };
const pack = ns => { const o = []; for (const n of [...new Set(ns)].sort((a, b) => a - b)) { const l = o[o.length - 1]; if (l && l[1] === n - 1) l[1] = n; else o.push([n, n]); } return o.map(([a, b]) => (a === b ? a : `${a}~${b}`)).join(', '); };
const plain = t => /^\d[\d\s,~\-–]*$/.test(t), cntU = (u, n) => (u.unit === 'u' ? 'Unit ' + n : n + (u.unit === 'p' ? 'p' : '강')), lecTxt = (u, t) => (t && plain(t) ? cntU(u, t) : t || '');
const lastLec = (u, d) => { const r = mRecs(u.id).filter(r => r.date < d && !r.abs && nums(r.lec).length).pop(); return r ? Math.max(...nums(r.lec)) : 0; };
// 달성률: 강과 Unit은 들은 개수, 쪽은 가장 멀리 간 쪽. 처음 적은 번호보다 앞은 이미 들은 것으로 봐요
const mRate = u => { if (!u.total) return null; const set = new Set(); let first = 0; for (const r of mRecs(u.id)) { if (r.abs) continue; const L = nums(r.lec).filter(n => n > 0 && n <= u.total); if (!L.length) continue; first = first || Math.min(...L); L.forEach(n => set.add(n)); } for (let n = 1; n < first; n++) set.add(n); const n = u.unit === 'p' ? Math.max(0, ...set) : set.size; return { n, pct: pct(n, u.total) }; };
const rateBar = u => { const r = mRate(u); return r ? pg(r.pct, `<span class="num">${r.n} / ${u.total}${u.unit === 'u' ? ' Unit' : u.unit === 'p' ? 'p' : '강'}</span>`, r.pct) : '<span class="mut sm">전체 분량 없음</span>'; };
const mk1 = { mem: '암기', prob: '문제' }, mkN = (u, k) => (u[k + 'N'] || '').trim() || mk1[k], wrote = r => !!r && !r.abs && !!(r.lec || r.mem || r.prob);
const oxs = (u, r) => ['mem', 'prob'].filter(k => r && r[k]).map(k => `<span class="ox ${r[k] === 'X' ? 'badt' : ''}" title="${esc(mkN(u, k))} ${r[k]}"><i>${esc(mkN(u, k)[0])}</i>${r[k]}</span>`).join('');
const tmin = t => { const [h, m] = String(t).split(':'); return (+h < 9 ? +h + 12 : +h) * 60 + +m; }, tread = v => { const m = String(v).trim().match(/^(\d{1,2})(?:\s*[:시]\s*(\d{1,2}|반)?\s*분?)?$/); if (!m) return ''; const n = m[2] === '반' ? 30 : +(m[2] || 0); return +m[1] > 0 && +m[1] < 24 && n < 60 ? `${+m[1]}:${pad(n)}` : ''; };
const mTime = (s, d) => mOn(s, d).map(u => u.slots[dow(d)]).filter(Boolean).sort((a, b) => tmin(a) - tmin(b))[0] || s.time;
const mSubj = (i, v) => ({ id: `m${i}s${ST[i].sb.length}`, i, sub: '수학', course: '', kind: 'l', total: 0, unit: 'l', slots: {}, mem: false, prob: false, memN: '', probN: '', from: NOW, done: false, ...v });
ST.forEach((s, i) => { s.sb = []; const list = s.mb.map(m => ({ sub: m[0], course: m[1], at: m[2], total: m[3], days: m[4], marks: m[5] })); if (i === 6) list.push({ sub: '수학', course: '개념 원리 중1', at: 5, total: 12, days: [3], marks: ['문제'], kind: 't', unit: 'u' });
  list.forEach(({ at, days, marks, ...v }, j) => { const u = mSubj(i, { ...v, mem: marks.includes('암기'), prob: marks.includes('문제'), slots: Object.fromEntries(days.map(q => [q, s.time])) }); s.sb.push(u); let n = at;
    for (let d = wday(NOW, -1), q = 0; n > 0 && q < 14; d = add(d, -1)) { u.from = d; if (!days.includes(dow(d)) || HOL[d]) continue; if (i === 5 && !q++) continue; const r = { uid: u.id, i, date: d, lec: '', mem: '', prob: '', memo: '' }; M[u.id + '_' + d] = r;
      if (i === 1 && q === 3) r.abs = true; else { r.lec = String(n--); if (u.mem) r.mem = q % 4 === 2 ? 'X' : 'O'; if (u.prob) r.prob = q % 4 === 1 ? 'X' : 'O'; if (i === 4 && j && q === 1) r.memo = '연표 다시 외우기'; } q++; } }); });

const comes = () => ST.map((s, i) => [s, i]).filter(([s]) => s.days.includes(wd) || onDay(s, NOW).length || mOn(s, NOW).length).sort(([a], [b]) => a.time.localeCompare(b.time));
const here = comes();
const B = { dl: null, bk: null, sub: { wtest: 0, mbest: 0 },  ty: {}, ed: {}, cur: NOW, grade: '', byG: false, hp: 0, hs: 0, hb: '', at: null, d: null, by: 0, cls: here[0] ? here[0][0].cls : CLS[0][0], who: 4, mc: NOW, mode: 1, mm: '', mu: '', fresh: false };
here.slice(0, 2).forEach(([s, i], q) => { if (s.books[0] && !HOL[NOW]) setRec(s.books[0], NOW, { status: 'done', total: 30, wrong: q ? 0 : 2 }); const u = !q && s.sb.find(u => mDue(u, NOW)); if (u) M[u.id + '_' + NOW] = { uid: u.id, i, date: NOW, lec: String(lastLec(u, NOW) + 1), mem: '', prob: '', memo: '' }; });
// 적고 있는 값: 새로 적은 것 → 저장된 기록 → 미리 정한 전체 개수
const val = (p, d) => { const r = recAt(p, d) || {}; return { tot: r.total ?? p.count ?? '', wr: r.wrong ?? '', pg: r.page || '', ...B.ty[p.id + '_' + d] }; };
const meta = s => `${s.grade}, ${s.cls}`;
const hl = (on, abs, k = '') => `class="mk ${k}" data-s="${abs ? 'abs' : on ? 'on' : ''}"`;
// 과목마다 다른 색. 예전 진도 기록에서 쓰던 순서와 비슷하게, 탭 색과 어울리는 옅은 색으로
const SJ = { 국어: ['#ffcfc4', '#e0705a'], 영어: ['#dccdf5', '#8c69c9'], 수학: ['#c5dcf6', '#4b85c8'], 사회: ['#ffcb94', '#d97a1e'], 역사: ['#f8e39a', '#b98d00'], 과학: ['#cbe6b3', '#5e9a34'] };
const sj = n => `style="--mark:${(SJ[n] || ['#e6e3dc', '#77736b'])[0]};--sd:${(SJ[n] || ['#e6e3dc', '#77736b'])[1]}"`, sjb = n => `<b class="sj" ${sj(n)}>${n}</b>`;
const pg = (p, l, r = '') => `<div class="pg" style="--p:${p}"><span class="grow">${l}</span><span class="num">${r}</span></div>`;
const seg = (tab, names) => `<div class="tseg" role="group" aria-label="하위 메뉴">${names.map((n, i) => `<button data-a="bd-sub" data-v="${tab}" data-i="${i}" aria-pressed="${B.sub[tab] === i}">${n}</button>`).join('')}</div>`;
const esc = v => String(v ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const EX = '<p class="exnote">예시 화면이에요. 눌러 볼 수 있지만 지어낸 학생이고, 새로고침하면 기록이 처음으로 돌아가요.</p>';
const CHEV = d => `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
// 제목의 주차·날짜를 누르면 이번 주와 오늘로 돌아와요. 다른 주나 요일을 볼 때는 밑줄로 알려 줘요
const home = (t, away, i = 0) => `<button class="homeb" data-a="bd-home" data-i="${i}" ${away ? 'data-away' : ''} title="누르면 이번 주, 오늘로 돌아와요">${t}</button>`;
const top = (h, p, extra = '') => `<div class="band"><h1>${h}</h1><p role="status">${p}</p>${extra}</div>${EX}`;

// 전체를 먼저, 틀림을 다음에. 이름을 칸 안에 넣어 두 칸을 구별해요
const numIn = (v, ch, name, i, p) => (isBook(p) ? [['pg', '진도', '진도 쪽수']] : [['tot', '전체', '전체 개수'], ['wr', '틀림', '틀린 수']]).map(([k, t, l]) => `<label class="nin"><span>${t}</span><input class="num" inputmode="numeric" maxlength="${k === 'pg' ? 6 : 3}" data-ch="${ch}" data-id="${i}" data-b="${p.id}" data-k="${k}" value="${esc(v[k])}" placeholder="${k === 'pg' ? '~00p' : 0}" aria-label="${name} ${esc(p.book)} ${l}"></label>`).join('');
function todayBoard() {
  const c = { t: [0, 0], m: [0, 0] };
  const now = comes(), rows = now.map(([s, i], q) => {
    const first = !q || now[q - 1][0].time !== s.time;
    const test = onDay(s, NOW).map(p => { const r = recAt(p, NOW), ab = r && r.status === 'absent', tv = r ? resTxt(p, r) : '기록하기', u = esc(unitTxt(p, NOW)); c.t[1]++; if (r) c.t[0]++;
      return `<button ${hl(r, ab, 'k-test')} data-a="bd-open" data-id="${i}" data-v="t${p.id}" aria-label="${s.name} Test ${u}, ${tv}"><b class="num rg">${u}</b><span class="grow sm">${esc(p.book)}</span><span class="num">${tv}</span></button>`; }).join('');
    const mbs = mOn(s, NOW).map(u => { const r = mAt(u, NOW); c.m[1]++; if (wrote(r) || (r && r.abs)) c.m[0]++; return mChip(s, i, u, NOW); }).join('');
    return `<tr class="${first ? 'grp' : ''}"><td data-l="시간"><span class="num tm">${first ? s.time : `<span class="again">${s.time}</span>`}</span></td><th scope="row"><b class="sname">${s.name}</b><div class="mut sm">${meta(s)}</div></th>
      <td data-l="Test"><div class="stack">${test || '<span class="mut sm">시험 없음</span>'}</div></td><td data-l="Mbest"><div class="stack">${mbs || '<span class="mut sm">수업 없음</span>'}</div></td></tr>`;
  }).join('');
  const left = c.t[1] - c.t[0] + c.m[1] - c.m[0];
  return top(title, `오늘 ${now.length}명이 와요. ${left ? `기록할 것이 <b>${left}개</b> 남았어요.` : '모두 기록했어요.'}`, `<div class="tcount"><span>Test <b class="num">${c.t[0]} / ${c.t[1]}</b></span><span>Mbest <b class="num">${c.m[0]} / ${c.m[1]}</b></span></div>`)
    + `<div class="tscroll"><table class="t fit"><thead><tr><th scope="col" style="width:10%">시간</th><th scope="col" style="width:16%">학생</th><th scope="col" style="width:37%">Test</th><th scope="col" style="width:37%">Mbest</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}

const kd = p => `<span class="kd">${KIND[p.kind]}</span>`;
const gRank = g => ({ 초: 0, 중: 10, 고: 20 }[g[0]] || 0) + +g[1], grades = () => [...new Set(ST.map(s => s.grade))].sort((a, b) => gRank(a) - gRank(b));
const byName = (a, b) => a.book.localeCompare(b.book, 'ko');
const allOn = d => [...ST.map((s, i) => [s, i]).sort(([a], [b]) => a.time.localeCompare(b.time)).flatMap(([s, i]) => onDay(s, d).sort(byName).map(p => [s, i, p]))];
const dtRows = d => dtOn(d).map(t => [t, t.sids.map(i => [ST[i], i, dtPlan(t, i)])]);
const CSVB = (v, more = '') => `<button class="b s" data-a="bd-${v}" ${more}>`;
function testBoard() {
  const sub = B.sub.wtest, tabs = seg('wtest', ['오늘 시험', '진도 설정', '기록표', '학생 기록']);
  return [dayView, planView, monthView, stuView][sub](tabs);
}
// 1. 하루 시험
function dayView(tabs) {
  const d = B.cur, L = allOn(d), G = dtRows(d), all = [...L, ...G.flatMap(g => g[1])], n = all.filter(([, , p]) => recAt(p, d)).length, off = offName(d), miss = missed().length;
  const cell = ([s, i, p], lean, two) => { const r = recAt(p, d), k = p.id + '_' + d, abs = r && r.status === 'absent', ed = !!B.ed[k] && !abs, done = r && !abs, at = `data-v="${p.id}"`;
    const l = !r && p.kind !== 'dt' && recsOf(p.id).filter(x => x.date < d).pop(), note = isRt(p, d) ? '재시험' : l && l.status === 'absent' ? '지난번 결석' : '';
    return `<div ${hl(done, abs)}>${lean ? '' : kd(p)}<b class="num big">${esc(unitTxt(p, d))}</b><span class="grow">${!lean && (p.kind === 'dt' && p.range || p.kind !== 'dt') ? esc(p.book) : ''}${note ? ` <span class="note">${note}</span>` : ''}</span><b class="num">${esc(resTxt(p, r))}</b></div>
      <div class="ins">${abs ? (two ? '' : '<span class="sm">다음 시험도 같은 범위예요.</span>') : done && !ed ? '' : numIn(val(p, d), 'bd-num', s.name, i, p)}</div>
      <div class="btns">${ed ? `<button class="g" data-a="bd-unrec" ${at}>지우기</button>` : `<button class="g" data-a="bd-abs" ${at}>${abs ? '결석 취소' : '결석'}</button>`}${abs ? '' : `<button class="b" data-a="${done && !ed ? 'bd-ed' : 'bd-rec'}" ${at} aria-label="${s.name} ${esc(p.book)} ${done ? (ed ? '저장' : '수정') : '기록'}">${done ? (ed ? '저장' : '수정') : '기록'}</button>`}</div>`; };
  const who = s => `<div class="who"><b class="sname">${s.name}</b><div class="mut sm">${meta(s)}</div></div>`, row = (x, lean) => `<div class="trow">${who(x[0])}${cell(x, lean === true)}</div>`;
  // 한 학생의 시험이 2개 이상이면 한 줄에 2개씩
  const byStu = () => [...new Set(L.map(x => x[1]))].map(i => { const q = L.filter(x => x[1] === i); return q.length < 2 ? row(q[0]) : `<div class="trow">${who(q[0][0])}<div class="duo">${q.map(x => `<div class="tcell">${cell(x, false, true)}</div>`).join('')}</div></div>`; }).join('');
  const groups = [...new Map(L.map(([, , p]) => [p.book + '|' + p.kind, p])).values()].sort(byName);
  const go = (v, t, c) => `<button class="wkb" data-a="bd-go" data-v="${v}" aria-label="${t}">${c}</button>`;
  return `<div class="band"><div class="wknav dnav">${go(-1, '전날', CHEV('m15 5-7 7 7 7'))}<h1><button class="homeb" data-a="bd-now" ${d === NOW ? '' : 'data-away'} title="누르면 오늘로 돌아와요">${long(d)}</button></h1>${go(1, '다음 날', CHEV('m9 5 7 7-7 7'))}</div>
      <p role="status">${off ? `${esc(off)}, 시험이 없는 날이에요.` : `시험 ${all.length}개 중 ${n}개를 기록했어요.`}</p>${tabs}</div>${EX}
    <div class="tbar"><div class="optset" role="group" aria-label="보기 방식">${['학생별', '교재별'].map((n, i) => `<button class="pickb" data-a="bd-by" data-v="${i}" aria-pressed="${B.by === i}">${n}</button>`).join('')}</div><span class="push two"></span>${miss ? `<button class="b s" data-a="bd-dl" data-v="miss">빠진 기록 ${miss}개</button>` : ''}<button class="b s" data-a="bd-dl" data-v="x">추가 시험 넣기</button><button class="b s" data-a="bd-dl" data-v="dt">일일테스트 넣기</button></div>`
    + G.map(([t, q]) => `<h2 class="bh">일일테스트: ${esc(t.book)} ${esc(t.range)}, ${q.length}명 <button class="g" data-a="bd-dl" data-v="dt" data-id="${t.id}">일일테스트 수정</button></h2>${q.map(x => row(x)).join('')}`).join('') + (G.length && L.length ? '<h2 class="bh">정규 시험</h2>' : '')
    + (!all.length ? `<div class="empty">${off ? '진도는 다음 시험일에 그대로 이어져요.' : '이날은 잡힌 시험이 없어요.'}</div>` : B.by ? groups.map(g => { const q = L.filter(([, , p]) => p.book === g.book && p.kind === g.kind); return `<section class="bkg"><h2>${esc(g.book)}<span class="mut sm">${KIND[g.kind]}, ${q.length}명</span></h2><div>${q.map(x => row(x, true)).join('')}</div></section>`; }).join('') : byStu());
}
// 2. 진도 설정
function planView(tabs) {
  let L = ST.map((s, i) => [s, i]).filter(([s]) => !B.grade || s.grade === B.grade); if (B.byG) L = [...L].sort(([a], [b]) => gRank(a.grade) - gRank(b.grade) || a.name.localeCompare(b.name, 'ko'));
  const fin = L.flatMap(([s]) => s.books.filter(p => p.done).map(p => [s, p]));
  return top('학생별 진도 설정', '시험을 기록하면 다음 범위로 저절로 넘어가요.', tabs) + `<div class="tbar"><div class="optset" role="group" aria-label="학년">${['', ...grades()].map(g => `<button class="pickb" data-a="bd-grade" data-v="${g}" aria-pressed="${B.grade === g}">${g || '전체'}</button>`).join('')}</div><span class="push two"></span><button class="b s" data-a="bd-sort" aria-pressed="${B.byG}">학년순 정렬</button><button class="b k s" data-a="bd-badd">교재 추가</button></div>
    <div class="tscroll"><table class="t fit"><thead><tr><th scope="col" style="width:14%">학생</th><th scope="col" style="width:24%">교재</th><th scope="col" style="width:12%">요일</th><th scope="col" style="width:17%">다음 시험</th><th scope="col" style="width:14%">진행</th><th scope="col" style="width:19%"><span class="sr">교재 추가와 수정</span></th></tr></thead><tbody>
    ${L.map(([s, i]) => (act1(s).length ? act1(s).sort(byName) : [null]).map((p, q) => { const g = p && p.total ? prog(p) : null, nd = p && nextDate(p, NOW);
      const btns = `<td class="r"><div class="rb">${p ? `<button class="b s" data-a="bd-bedit" data-id="${i}" data-v="${p.id}" aria-label="${s.name} ${esc(p.book)} 수정">수정</button>` : ''}${q ? '' : `<button class="b s" data-a="bd-badd" data-id="${i}" aria-label="${s.name} 교재 추가">교재 추가</button>`}</div></td>`;
      const head = `<th scope="row"><span class="${q ? 'again' : ''}"><b class="sname">${s.name}</b><span class="mut sm bl">${meta(s)}</span></span></th>`;
      return p ? `<tr class="${q ? '' : 'grp'}">${head}<td data-l="교재"><div>${esc(p.book)}<div class="mut sm">${KIND[p.kind]}${p.titles ? ', Words 책' : ''}</div></div></td><td data-l="요일">${p.days.length === 5 ? '월–금' : p.days.map(d => DOW[d + 1]).join(', ')}</td><td data-l="다음 시험"><div><b class="num rg">${isBook(p) ? '진도' : nd ? esc(fmtU(p, unitAt(p, nd))) : '-'}</b><div class="mut sm">${nd ? short(nd) : ''}</div></div></td><td data-l="진행">${isBook(p) ? `<span class="mut sm">${(recsOf(p.id).filter(r => r.page).pop() || {}).page || ''}</span>` : g ? pg(g.pct, `<span class="num">${g.lap > 1 ? g.lap + '회독 ' : ''}${g.pct}</span>`) : '<span class="mut sm">마지막 번호 없음</span>'}</td>${btns}</tr>`
        : `<tr class="grp">${head}<td colspan="4"><span class="mut">진행 중인 교재가 없어요.</span></td>${btns}</tr>`; }).join('')).join('')}</tbody></table></div>
    ${fin.length ? `<h2 class="bh">끝낸 교재</h2>${fin.map(([s, p]) => `<div class="calrow"><b>${s.name}</b><span>${esc(p.book)} (${KIND[p.kind]})</span><button class="g" data-a="bd-redo" data-v="${p.id}">다시 하기</button></div>`).join('')}` : ''}`;
}
// 3. 기록표: 반마다 시험 본 날을 다섯 날씩
const recCell = (p, r) => `<div ${hl(r && r.status === 'done', r && r.status === 'absent')}>${kd(p)}<b class="num grow">${r && r.retest ? '재 ' : ''}${esc(p.kind === 'dt' ? p.range || p.book : isBook(p) ? (r && r.page) || '' : r && r.status === 'done' ? fmtU(p, r.unit) : '')}</b><span class="num">${r ? (r.status === 'absent' ? '결석' : isBook(p) ? '' : '-' + r.wrong) : '기록 전'}</span></div>`;
const stuRecs = i => Object.values(R).filter(r => r.i === i), planOf = r => plan(r.pid) || (() => { const t = DT.find(t => r.pid === `dt${t.id}-${r.i}`); return t ? dtPlan(t, r.i) : null; })();
function pages() { const S = ST.map((s, i) => [s, i]).filter(([s]) => s.cls === B.cls), set = new Set(S.flatMap(([, i]) => stuRecs(i).map(r => r.date)).filter(d => d <= NOW)); for (const [s] of S) if (onDay(s, NOW).length) set.add(NOW);
  const ds = [...set].sort(), end = ds.length - B.hp * 5; return { S, ds: ds.slice(Math.max(0, end - 5), end), more: end > 5 }; }
function monthView(tabs) {
  const { S, ds, more } = pages(), mon = (ds[ds.length - 1] || NOW).slice(0, 7), go = (v, t, c, on) => `<button class="wkb" data-a="bd-hp" data-v="${v}" aria-label="${t}" ${on ? '' : 'disabled'}>${c}</button>`;
  return `<div class="band"><div class="wknav">${go(1, '이전 기록', CHEV('m15 5-7 7 7 7'), more)}<h1><button class="homeb" data-a="bd-hp" data-v="0" ${B.hp ? 'data-away' : ''} title="누르면 최근 기록으로 돌아와요">진도 기록표</button></h1>${go(-1, '다음 기록', CHEV('m9 5 7 7-7 7'), B.hp > 0)}</div><p role="status">${ds.length ? `${short(ds[0])} ~ ${short(ds[ds.length - 1])}` : '아직 기록이 없어요.'}</p>${tabs}</div>${EX}
    <div class="tbar"><div class="optset" role="group" aria-label="반">${CLS.map(c => `<button class="pickb" data-a="bd-cls" data-v="${c[0]}" aria-pressed="${B.cls === c[0]}">${c[0]}</button>`).join('')}</div><span class="push two"></span><button class="b s" data-a="bd-csv" data-v="${mon}">${+mon.slice(5)}월 표 CSV 복사</button></div>
    <div class="tscroll"><table class="t fit dts"><thead><tr><th scope="col" style="width:13%">학생</th>${ds.map(d => `<th scope="col">${short(d)}</th>`).join('')}<th scope="col" style="width:11%">${+mon.slice(5)}월 정답률</th></tr></thead><tbody>
    ${S.map(([s, i]) => { const rs = stuRecs(i), m = rate(rs.filter(r => r.date.startsWith(mon)));
      return `<tr><th scope="row"><button class="g nmb" data-a="bd-stu" data-v="${i}" title="학생 기록 보기">${s.name}</button><div class="mut sm">${meta(s)}</div></th>${ds.map(d => { const ps = [...onDay(s, d), ...rs.filter(r => r.date === d).map(planOf).filter(p => p && (p.done || p.kind === 'dt'))]; return ps.length ? `<td data-l="${short(d)}"><div class="stack">${ps.sort(byName).map(p => recCell(p, recAt(p, d))).join('')}</div></td>` : '<td></td>'; }).join('')}<td data-l="${+mon.slice(5)}월 정답률"><div><b class="num tm">${m.pct}</b>${m.t ? `<div class="mut sm">-${m.x} / ${m.t}</div>` : ''}</div></td></tr>`; }).join('')}</tbody></table></div>`;
}
// 4. 학생 기록
function stuView(tabs) {
  const L = ST.map((s, i) => [s, i]).sort(([a], [b]) => gRank(a.grade) - gRank(b.grade) || a.name.localeCompare(b.name, 'ko')), s = ST[B.hs], dt = stuRecs(B.hs).filter(r => r.pid.startsWith('dt'));
  const keys = [...s.books].sort((a, b) => (a.done ? 1 : 0) - (b.done ? 1 : 0) || byName(a, b)), cur = B.hb === 'dt' && dt.length ? 'dt' : (keys.find(p => p.id === B.hb) || keys[0] || (dt.length ? { id: 'dt' } : {})).id, p = plan(cur);
  const rs = (cur === 'dt' ? dt : cur ? recsOf(cur) : []).slice().sort((a, b) => b.date.localeCompare(a.date)), m = rate(rs), ab = rs.filter(r => r.status === 'absent').length, g = p && p.total ? prog(p) : null, nd = p && !p.done && nextDate(p, NOW);
  return top('학생 기록', '학생을 고르면 교재별 기록이 나와요.', tabs) + `<div class="pane"><div class="plist" role="group" aria-label="학생 고르기">${L.map(([x, i]) => `<button data-a="bd-stu" data-v="${i}" aria-pressed="${B.hs === i}">${x.name} <span class="sm">${x.grade}</span></button>`).join('')}</div>
    <div class="pbody"><div class="tbar"><h2 class="ph2">${s.name}</h2><span class="push"></span><button class="b s" data-a="bd-pdf">PDF 받기</button></div>
    ${keys.length + (dt.length ? 1 : 0) ? `<div class="optset bktabs" role="group" aria-label="교재 고르기">${keys.map(x => `<button class="pickb" data-a="bd-hb" data-v="${x.id}" aria-pressed="${x.id === cur}">${esc(x.book)} (${KIND[x.kind]}${x.done ? ', 끝냄' : ''})</button>`).join('')}${dt.length ? `<button class="pickb" data-a="bd-hb" data-v="dt" aria-pressed="${cur === 'dt'}">일일테스트</button>` : ''}</div>
      <dl class="stat"><div><dt>본 시험</dt><dd>${rs.length - ab}번</dd></div><div><dt>결석</dt><dd>${ab}번</dd></div>${p && isBook(p) ? '' : `<div><dt>틀린 수 / 전체</dt><dd>-${m.x} / ${m.t}</dd></div><div><dt>정답률</dt><dd>${m.pct}</dd></div>`}${nd && !isBook(p) ? `<div><dt>다음 범위</dt><dd>${esc(fmtU(p, unitAt(p, nd)))}</dd></div>` : ''}</dl>
      ${g ? pg(g.pct, `<span class="num">${g.lap > 1 ? g.lap + '회독 ' : ''}${g.pct} 진행</span>`) : ''}
      ${rs.length ? `<table class="t rt"><thead><tr><th scope="col">날짜</th><th scope="col">범위</th><th scope="col">결과</th><th scope="col">정답률</th><th scope="col"><span class="sr">지우기</span></th></tr></thead><tbody>${rs.map(r => { const x = planOf(r) || p; return `<tr><th scope="row">${short(r.date)}</th><td>${r.retest ? '재시험 ' : ''}${esc(x.kind === 'dt' ? `${x.book} ${x.range}` : isBook(x) ? r.page || '-' : fmtU(x, r.unit))}</td><td><b class="num ${r.status === 'absent' ? 'absb' : ''}">${resTxt(x, r)}</b></td><td>${r.total ? pct(r.total - r.wrong, r.total) : ''}</td><td class="r"><button class="g" data-a="bd-delrec" data-v="${r.pid}_${r.date}" aria-label="${short(r.date)} 기록 지우기">지우기</button></td></tr>`; }).join('')}</tbody></table>` : '<div class="empty">아직 기록이 없어요.</div>'}` : '<div class="empty">아직 교재가 없어요. 진도 설정에서 교재를 추가해 주세요.</div>'}</div></div>`;
}
function reportHtml(i) { const s = ST[i], dt = stuRecs(i).filter(r => r.pid.startsWith('dt')).sort((a, b) => a.date.localeCompare(b.date));
  const sec = (name, rs, pf) => { const m = rate(rs); return `<h2>${esc(name)}</h2><p>본 시험 ${rs.filter(r => r.status === 'done').length}번, 결석 ${rs.filter(r => r.status === 'absent').length}번${m.t ? `, 틀린 수 -${m.x} / ${m.t}, 정답률 ${m.pct}` : ''}</p><table><tr><th>날짜</th><th>범위</th><th>결과</th><th>정답률</th></tr>${rs.map(r => { const p = pf(r); return `<tr><td>${short(r.date)}</td><td>${esc(p.kind === 'dt' ? `${p.book} ${p.range}` : isBook(p) ? r.page || '-' : fmtU(p, r.unit))}</td><td>${resTxt(p, r)}</td><td>${r.total ? pct(r.total - r.wrong, r.total) : ''}</td></tr>`; }).join('')}</table>`; };
  return `<div class="rpt"><h1>${s.name} 학생 진도 기록</h1><p>${meta(s)}, ${long(NOW)}</p>${s.books.map(p => sec(`${p.book} (${KIND[p.kind]})${p.done ? ' 끝냄' : ''}`, recsOf(p.id), () => p)).join('')}${dt.length ? sec('일일테스트', dt, planOf) : ''}</div>`; }
function csv(mon) { const S = ST.map((s, i) => [s, i, stuRecs(i).filter(r => r.date.startsWith(mon))]), ds = [...new Set(S.flatMap(x => x[2].map(r => r.date)))].sort(), q = v => (/[\n"\t]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  return [['', ...ds.map(short)], ...S.map(([s, , rs]) => [s.name, ...ds.map(d => rs.filter(r => r.date === d).map(r => { const p = planOf(r); return [p.kind === 'dt' ? '[일일]' : '', p.book, p.kind === 'dt' ? p.range : isBook(p) ? r.page : fmtU(p, r.unit), resTxt(p, r).replace(/ /g, '')].filter(Boolean).join(' '); }).join('\n'))])].map(r => r.map(q).join('\t')).join('\n'); }

/* 창: 추가 시험(x), 일일테스트(dt), 빠진 기록(miss) */
const shell = (t, sub, body, foot, cls = 'hform') => { const f = B.fresh ? 'data-autofocus' : ''; B.fresh = false; return `<div class="dback" data-a="bd-close"></div><div class="dlg pin" role="dialog" aria-modal="true" aria-labelledby="bd-t" tabindex="-1" ${f}><div class="dhead"><h2 id="bd-t">${t}</h2>${sub ? `<span>${sub}</span>` : ''}</div><div class="dbody ${cls}">${body}<div class="pf-btns w">${foot}</div></div></div>`; };
const pick = (key, v, on, label) => `<button type="button" class="pickb" data-a="bd-bset" data-id="${key}" data-v="${v}" aria-pressed="${on}">${label}</button>`;
const whoPick = who => `<div class="w"><span class="fl">학생</span><div class="who2">${CLS.map(([c]) => { const L = ST.map((s, i) => [s, i]).filter(([s]) => s.cls === c), all = L.every(([, i]) => who.includes(i));
  return `<div class="optset" role="group" aria-label="${c}"><button type="button" class="pickb cl" data-a="bd-bset" data-id="cls" data-v="${c}" aria-pressed="${all}">${c} 모두</button>${L.map(([s, i]) => pick('who', i, who.includes(i), s.name)).join('')}</div>`; }).join('')}</div></div>`;
const xBooks = i => { const have = onDay(ST[i], B.cur); return act1(ST[i]).filter(p => !have.includes(p)); };
function smallDialog() {
  const k = B.dl, cancel = '<button class="b" data-a="bd-close">취소</button>', inp = (key, label, more = '') => `<label>${label}<input class="i" data-ch="bd-bk" data-k="${key}" value="${esc(k[key])}" autocomplete="off" ${more}></label>`;
  if (k.t === 'miss') { const L = missed(); return shell('빠진 기록', `${L.length}개`, `<p class="mut">기록하지 않은 시험은 진도가 나가지 않고, 다음 시험일에 같은 범위가 나와요.</p>${L.map(([s, p, d]) => `<div class="mrow3"><b>${s.name}</b><span>${short(d)}, ${esc(p.book)}</span><button class="g" data-a="bd-mabs" data-v="${p.id}" data-id="${d}">결석 처리</button><button class="g" data-a="bd-mgo" data-id="${d}">그날 기록하기</button></div>`).join('')}`, `${L.length > 1 ? '<button class="b" data-a="bd-mall">모두 결석 처리</button>' : ''}<button class="b k" data-a="bd-close">닫기</button>`, ''); }
  if (k.t === 'x') { const ps = xBooks(+k.i), p = ps.find(x => x.id === k.pid) || ps[0], L = p && lastDone(p, B.cur);
    return shell('추가 시험 넣기', long(B.cur), `<p class="w mut">시험 요일이 아닌 날 온 학생이나 재시험을 이날 목록에 넣어요.</p>
      <label>학생<select class="i" data-ch="bd-bk" data-k="i">${ST.map((s, i) => `<option value="${i}" ${i === +k.i ? 'selected' : ''}>${s.name} (${meta(s)})</option>`).join('')}</select></label>
      <label>교재<select class="i" data-ch="bd-bk" data-k="pid" ${p ? '' : 'disabled'}>${ps.map(x => `<option value="${x.id}" ${x === p ? 'selected' : ''}>${esc(x.book)} (${KIND[x.kind]})</option>`).join('') || '<option>넣을 교재가 없어요</option>'}</select></label>
      <div class="w"><span class="fl">종류</span><div class="optset" role="group" aria-label="종류">${pick('rt', '', !k.rt, '다음 진도')}${pick('rt', '1', !!k.rt, '재시험')}</div></div>
      <p class="w pv">${!p ? '이날 볼 교재가 이미 모두 목록에 있어요.' : isBook(p) ? '볼 범위: 교재 진도' : k.rt && !L ? '아직 본 시험이 없어서 재시험을 넣을 수 없어요.' : `볼 범위: <b>${esc(fmtU(p, k.rt ? L.unit : unitAt(p, B.cur)))}</b>${k.rt ? ', 진도는 넘어가지 않아요' : ''}`}</p>`, `${cancel}<button class="b k" data-a="bd-xsave" ${p && !(k.rt && !L) ? '' : 'disabled'}>넣기</button>`); }
  return shell(k.id ? '일일테스트 수정' : '일일테스트 넣기', '', `${inp('book', '책 이름', 'list="bd-bks" maxlength="40" placeholder="예: 능률 VOCA 중등 기본"')}<datalist id="bd-bks">${[...new Set(ST.flatMap(s => s.books.map(p => p.book)))].map(b => `<option value="${esc(b)}"></option>`).join('')}</datalist>${inp('range', '범위', 'maxlength="30" placeholder="예: Day 1–5"')}${inp('date', '날짜', 'type="date"')}${inp('count', '전체 개수', 'inputmode="numeric" maxlength="4"')}${whoPick(k.who)}<p class="w mut">고른 학생의 그날 단어·문장 시험은 다음 시험일로 넘어가요.</p>`, `${k.id ? '<button class="g danger" data-a="bd-dtdel">삭제</button>' : ''}${cancel}<button class="b k" data-a="bd-dtsave">${k.id ? '저장' : '넣기'}</button>`);
}

const mDays = () => { const m = add(B.mc, -dow(B.mc)); return [0, 1, 2, 3, 4].map(q => add(m, q)); };
const mList = d => ST.map((s, i) => [s, i, mOn(s, d)]).filter(x => x[2].length).sort(([a], [b]) => tmin(mTime(a, d)) - tmin(mTime(b, d)));
const mLeft = (s, d) => mOn(s, d).some(u => { const r = mAt(u, d); return !wrote(r) && !(r && r.abs); });
// 과목 한 칸. 누르면 그날 기록 창이 열려요
function mChip(s, i, u, d, wide) {
  const r = mAt(u, d), abs = r && r.abs, ok = wrote(r), last = wide && !ok && !abs && lastLec(u, d), v = abs ? '결석' : ok ? esc(lecTxt(u, r.lec)) : d < NOW ? '<span class="badt">미기록</span>' : d === NOW || wide ? '기록하기' : '', say = `${s.name} ${short(d)} ${u.sub} ${abs ? '결석' : ok ? lecTxt(u, r.lec) : d < NOW ? '미기록' : '기록하기'}`;
  const flat = !wide && d > NOW && !r, course = wide || flat || d === NOW ? `<span class="grow sm">${esc(u.course)}${u.kind === 't' ? ' (수업)' : ''}${last ? ` <span class="mut">지난 ${cntU(u, last)}</span>` : ''}</span>` : '';
  return `<button ${flat ? 'class="plan pb"' : hl(ok, abs, 'k-mbest')} ${sj(u.sub)} data-a="bd-open" data-id="${i}" data-v="m${u.id}" data-d="${d}" aria-label="${esc(say)}" title="${esc(u.course)}">${sjb(u.sub)}${course}${v || ok ? `<span class="num">${v}</span>` : ''}${abs ? '' : oxs(u, r)}</button>`;
}
function mbestBoard() { const tabs = seg('mbest', ['진도', '과목 설정', '수업', '기록']); return [mProg, mPlan, mTimes, mHist][B.sub.mbest](tabs); }
// 1. 진도: 하루 또는 일주일
function mProg(tabs) {
  const days = mDays(), d = B.mc, wk = days.includes(NOW), th = pd(days[3]), name = `${th.getMonth() + 1}월 ${Math.ceil(th.getDate() / 7)}주차`; // 목요일이 든 달로 몇 주차인지 세요
  const left = ST.reduce((n, s) => n + mOn(s, NOW).filter(u => !wrote(mAt(u, NOW)) && !(mAt(u, NOW) || {}).abs).length, 0);
  const go = (v, t, c) => `<button class="wkb" data-a="bd-week" data-v="${v}" aria-label="${t}">${c}</button>`;
  let body;
  if (B.mode) { const own = ST.map((s, i) => [s, i]).filter(([s]) => s.sb.some(u => !u.done) || days.some(q => mOn(s, q).length));
    body = `<div class="tscroll"><table class="t fit dts"><thead><tr><th scope="col" style="width:11%">학생</th>${days.map(q => `<th scope="col" style="width:${!wk ? 17.8 : q === NOW ? 26 : 15.7}%">${pd(q).getDate()}일 (${DOW[dow(q) + 1]})${q === NOW ? ' <b class="now">오늘</b>' : ''}${offName(q) ? `<div class="sm badt">${esc(offName(q))}</div>` : ''}</th>`).join('')}</tr></thead><tbody>
      ${own.map(([s, i]) => `<tr><th scope="row"><b class="sname">${s.name}</b><div class="mut sm">${s.grade}</div></th>${days.map(q => { const L = mOn(s, q); return L.length ? `<td data-l="${pd(q).getDate()}일 (${DOW[dow(q) + 1]})" ${q === NOW ? 'data-now' : ''}><div class="stack">${L.map(u => mChip(s, i, u, q)).join('')}</div></td>` : '<td></td>'; }).join('')}</tr>`).join('')}</tbody></table></div>`; }
  else { const L = mList(d), rest = ST.map((s, i) => [s, i]).filter(([s, i]) => s.sb.some(u => !u.done) && !L.some(x => x[1] === i));
    body = (L.map(([s, i, us]) => `<div class="trow"><span class="num tm">${mTime(s, d)}</span><div class="who"><b class="sname">${s.name}</b><div class="mut sm">${s.grade}</div></div><div class="stack grow2">${us.map(u => mChip(s, i, u, d, true)).join('')}</div></div>`).join('') || `<div class="empty">${offName(d) ? `${esc(offName(d))}이라 수업이 없어요.` : '이날은 수업이 없어요.'}</div>`)
      + (rest.length ? `<div class="tbar resto"><span class="mut sm">이날 안 오는 학생</span><div class="optset">${rest.map(([s, i]) => `<button class="b s" data-a="bd-open" data-id="${i}" data-v="m" data-d="${d}">${s.name}</button>`).join('')}</div></div>` : ''); }
  return `<div class="band"><div class="wknav">${go(-7, '이전 주차', CHEV('m15 5-7 7 7 7'))}<h1>${home(name, !wk)}</h1>${go(7, '다음 주차', CHEV('m9 5 7 7-7 7'))}</div>
      <p role="status">${home(`${dl(pd(days[0]))} ~ ${dl(pd(days[4]))}`, !wk, 1)}${left ? `, 오늘 기록할 진도 <b>${left}개</b>` : ', 오늘 진도를 모두 기록했어요'}</p>${tabs}</div>${EX}
    <div class="tbar"><div class="optset" role="group" aria-label="보기 방식">${['하루', '일주일'].map((n, q) => `<button class="pickb" data-a="bd-mode" data-v="${q}" aria-pressed="${B.mode === q}">${n}</button>`).join('')}</div>${B.mode ? '' : `<span class="push two"></span><div class="optset five" role="group" aria-label="날짜">${days.map(q => `<button class="pickb" data-a="bd-mday" data-v="${q}" aria-pressed="${q === d}" aria-label="${long(q)} ${esc(offName(q))}">${DOW[dow(q) + 1]} ${pd(q).getDate()}</button>`).join('')}</div>`}</div>${body}`;
}
// 2. 과목 설정
const slotTxt = u => { const L = Object.keys(u.slots).sort(), g = [...new Set(L.map(q => u.slots[q]))]; return g.map(t => `${L.filter(q => u.slots[q] === t).map(q => DOW[+q + 1]).join(', ')} ${t}`).join(' / ') || '요일 없음'; };
function mPlan(tabs) {
  const L = ST.map((s, i) => [s, i]).filter(([s]) => !B.grade || s.grade === B.grade).sort(([a], [b]) => gRank(a.grade) - gRank(b.grade) || a.name.localeCompare(b.name, 'ko')), fin = L.flatMap(([s]) => s.sb.filter(u => u.done).map(u => [s, u]));
  return top('학생별 과목 설정', '여기서 정한 요일에 진도 칸이 나와요.', tabs) + `<div class="tbar"><div class="optset" role="group" aria-label="학년">${['', ...grades()].map(g => `<button class="pickb" data-a="bd-grade" data-v="${g}" aria-pressed="${B.grade === g}">${g || '전체'}</button>`).join('')}</div><span class="push two"></span><button class="b k s" data-a="bd-sadd">과목 추가</button></div>
    <div class="tscroll"><table class="t fit"><thead><tr><th scope="col" style="width:13%">학생</th><th scope="col" style="width:25%">과목</th><th scope="col" style="width:16%">요일과 시간</th><th scope="col" style="width:12%">표시할 항목</th><th scope="col" style="width:15%">달성률</th><th scope="col" style="width:19%"><span class="sr">과목 추가와 수정</span></th></tr></thead><tbody>
    ${L.map(([s, i]) => { const us = s.sb.filter(u => !u.done); return (us.length ? us : [null]).map((u, q) => { const head = `<th scope="row"><span class="${q ? 'again' : ''}"><b class="sname">${s.name}</b><span class="mut sm bl">${s.grade}</span></span></th>`,
      btns = `<td class="r"><div class="rb">${u ? `<button class="b s" data-a="bd-sedit" data-id="${i}" data-v="${u.id}" aria-label="${s.name} ${esc(u.sub)} ${esc(u.course)} 수정">수정</button>` : ''}${q ? '' : `<button class="b s" data-a="bd-sadd" data-id="${i}" aria-label="${s.name} 과목 추가">과목 추가</button>`}</div></td>`;
      return u ? `<tr class="${q ? '' : 'grp'}">${head}<td data-l="과목"><div>${sjb(u.sub)} ${esc(u.course)}${u.kind === 't' ? ' <span class="mut sm">(수업)</span>' : ''}</div></td><td data-l="요일과 시간">${slotTxt(u)}</td><td data-l="표시할 항목"><span class="${u.mem || u.prob ? '' : 'mut'}">${['mem', 'prob'].filter(k => u[k]).map(k => esc(mkN(u, k))).join(', ') || '없음'}</span></td><td data-l="달성률">${rateBar(u).replace('class="pg"', `class="pg" data-x`).replace('--p:', `${sj(u.sub).slice(7, -1)};--p:`)}</td>${btns}</tr>` : `<tr class="grp">${head}<td colspan="4"><span class="mut">듣는 과목이 없어요.</span></td>${btns}</tr>`; }).join(''); }).join('')}</tbody></table></div>
    ${fin.length ? `<h2 class="bh">다 들은 과목</h2>${fin.map(([s, u]) => `<div class="mrow3"><b>${s.name}</b><span>${u.sub} ${esc(u.course)}</span><button class="g" data-a="bd-sredo" data-v="${u.id}">다시 듣기</button></div>`).join('')}` : ''}`;
}
// 3. 수업: 시간 × 요일
function mTimes(tabs) {
  const T3 = {}; ST.forEach((s, i) => s.sb.filter(u => !u.done).forEach(u => { for (const q in u.slots) { const c = ((T3[u.slots[q]] = T3[u.slots[q]] || {})[q] = T3[u.slots[q]][q] || new Map()); c.set(i, [...(c.get(i) || []), u]); } })); const H = Object.keys(T3).sort((a, b) => tmin(a) - tmin(b)), days = mDays();
  return top('수업 시간표', '학생을 누르면 그날 진도로 가요.', tabs) + (H.length ? `<div class="tscroll"><table class="t fit"><thead><tr><th scope="col" style="width:10%">시간</th>${days.map((q, n) => `<th scope="col">${DOW[n + 1]}</th>`).join('')}</tr></thead><tbody>${H.map(t => `<tr><th scope="row"><span class="num tm">${t}</span></th>${days.map((q, n) => (T3[t][n] ? `<td data-l="${DOW[n + 1]}요일"><div class="stack">${[...T3[t][n]].map(([i, us]) => `<button class="tb1" data-a="bd-mday" data-v="${q}" data-go="1" aria-label="${ST[i].name} ${long(q)} 진도 보기"><b>${ST[i].name}</b>${us.map(u => `<span class="sj sm" ${sj(u.sub)}>${u.sub}</span>`).join('')}</button>`).join('')}</div></td>` : '<td></td>')).join('')}</tr>`).join('')}</tbody></table></div>` : '<div class="empty">정한 수업이 없어요. 과목 설정에서 요일과 시간을 넣어 주세요.</div>');
}
// 4. 기록: 한 학생의 한 달을 날짜 × 과목으로
function mHist(tabs) {
  const own = ST.map((s, i) => [s, i]).filter(([s]) => s.sb.length), w = ST[B.who], all = w.sb.flatMap(u => mRecs(u.id)), ms = [...new Set([...all.map(r => r.date.slice(0, 7)), NOW.slice(0, 7)])].sort(), mon = ms.includes(B.mm) ? B.mm : ms[ms.length - 1], at = ms.indexOf(mon);
  const C = w.sb.filter(u => (!B.mu || u.id === B.mu) && (!u.done || B.mu || mRecs(u.id).some(r => r.date.startsWith(mon)))), rs = C.flatMap(u => mRecs(u.id).filter(r => r.date.startsWith(mon))), ds = [...new Set(rs.map(r => r.date))].sort().reverse();
  const go = (n, t, c) => `<button class="wkb" data-a="bd-mm" data-v="${ms[at + n] || ''}" aria-label="${t}" ${ms[at + n] ? '' : 'disabled'}>${c}</button>`;
  return `<div class="band"><div class="wknav">${go(-1, '이전 달', CHEV('m15 5-7 7 7 7'))}<h1><button class="homeb" data-a="bd-mm" data-v="" ${at < ms.length - 1 ? 'data-away' : ''} title="누르면 이번 달로 돌아와요">${+mon.slice(0, 4)}년 ${+mon.slice(5)}월</button></h1>${go(1, '다음 달', CHEV('m9 5 7 7-7 7'))}</div><p role="status">학생을 고르면 과목별 기록이 나와요.</p>${tabs}</div>${EX}
    <div class="pane"><div class="plist" role="group" aria-label="학생 고르기">${own.map(([s, i]) => `<button data-a="bd-who" data-v="${i}" aria-pressed="${B.who === i}">${s.name} <span class="sm">${s.grade}</span></button>`).join('')}</div>
    <div class="pbody"><div class="tbar"><h2 class="ph2">${w.name}</h2><span class="push"></span><button class="b s" data-a="bd-mpdf" ${all.length ? '' : 'disabled'}>PDF 받기</button></div>
    ${w.sb.length > 1 ? `<div class="optset bktabs" role="group" aria-label="과목 고르기">${[{ id: '', sub: '모두', course: '' }, ...w.sb].map(u => `<button class="pickb" data-a="bd-mu" data-v="${u.id}" aria-pressed="${B.mu === u.id}">${u.sub} ${esc(u.course)}${u.done ? ' (끝냄)' : ''}</button>`).join('')}</div>` : ''}
    <div class="stack mrates">${C.map(u => `<div class="lrow" ${sj(u.sub)}>${sjb(u.sub)}<b>${esc(u.course)}</b>${rateBar(u)}</div>`).join('')}</div>
    ${ds.length ? `<table class="t fit"><thead><tr><th scope="col" style="width:15%">날짜</th>${C.map(u => `<th scope="col">${sjb(u.sub)}${C.filter(x => x.sub === u.sub).length > 1 ? ` <span class="sm">${esc(u.course)}</span>` : ''}</th>`).join('')}<th scope="col" style="width:30%">메모</th></tr></thead><tbody>${ds.map(d => { const memo = C.map(u => [u, mAt(u, d)]).filter(([, r]) => r && r.memo);
      return `<tr><th scope="row">${short(d)}</th>${C.map(u => { const r = mAt(u, d); return r ? `<td data-l="${esc(u.sub)}"><button class="tb1" data-a="bd-open" data-id="${B.who}" data-v="m${u.id}" data-d="${d}" aria-label="${short(d)} ${esc(u.sub)} 기록 고치기">${r.abs ? '<b class="absb">결석</b>' : `<b class="num">${esc(lecTxt(u, r.lec)) || '-'}</b>${oxs(u, r)}`}</button></td>` : '<td></td>'; }).join('')}${memo.length ? `<td data-l="메모"><div>${memo.map(([u, r]) => `<div class="sm">${C.length > 1 ? `<b>${u.sub}</b> ` : ''}${esc(r.memo)}</div>`).join('')}</div></td>` : '<td></td>'}</tr>`; }).join('')}</tbody></table>` : '<div class="empty">이달에는 기록이 없어요.</div>'}</div></div>`;
}
function mReport(i) { const s = ST[i], L = s.sb.filter(u => (!B.mu || u.id === B.mu) && mRecs(u.id).length);
  return `<div class="rpt"><h1>${s.name} 학생 Mbest 진도 기록</h1><p>${s.grade}, ${long(NOW)}</p>${L.map(u => { const r = mRate(u), ks = ['mem', 'prob'].filter(k => u[k] || mRecs(u.id).some(x => x[k])); return `<h2>${u.sub} ${esc(u.course)}</h2><p>${r ? `달성률 ${r.pct} (${r.n} / ${u.total})` : ''}</p><table><tr><th>날짜</th><th>진도</th>${ks.map(k => `<th>${esc(mkN(u, k))}</th>`).join('')}<th>메모</th></tr>${mRecs(u.id).map(x => `<tr><td>${short(x.date)}</td><td>${x.abs ? '결석' : esc(lecTxt(u, x.lec))}</td>${ks.map(k => `<td>${x[k] || ''}</td>`).join('')}<td>${esc(x.memo)}</td></tr>`).join('')}</table>`; }).join('')}</div>`; }
// 과목 추가·수정 창
function subDialog() {
  const k = B.dl, ed = !!k.id, inp = (key, label, more = '') => `<label>${label}<input class="i" data-ch="bd-bk" data-k="${key}" value="${esc(k[key])}" autocomplete="off" ${more}></label>`, grp = (l, h) => `<div><span class="fl">${l}</span><div class="optset" role="group" aria-label="${l}">${h}</div></div>`;
  return shell(ed ? '과목 수정' : '과목 추가', ed ? ST[k.i].name : '', `<div class="w">${grp('과목', SUBS.map(v => pick('sub', v, k.sub === v, v)).join(''))}</div>
    <div class="w g3 g2">${inp('course', '강좌나 교재 이름', 'maxlength="40" placeholder="예: 일차함수"')}${grp('종류', pick('kind', 'l', k.kind === 'l', '강의') + pick('kind', 't', k.kind === 't', '수업'))}
      ${inp('total', '전체 분량', 'inputmode="numeric" maxlength="4" placeholder="비워도 돼요"')}${grp('단위', [['l', '강'], ['p', '쪽'], ['u', 'Unit']].map(([v, n]) => pick('unit', v, k.unit === v, n)).join(''))}</div>
    <div class="w">${grp('진도에 표시할 항목', ['mem', 'prob'].map(q => pick(q, '1', k[q], mk1[q])).join(''))}${k.mem || k.prob ? `<div class="g3 g2 mt">${['mem', 'prob'].filter(q => k[q]).map(q => inp(q + 'N', `${mk1[q]} 이름 바꾸기`, `maxlength="10" placeholder="${mk1[q]}"`)).join('')}</div>` : ''}</div>
    ${ed ? '' : whoPick(k.who)}
    <div class="w">${grp('듣는 요일과 시간', [0, 1, 2, 3, 4].map(q => pick('days', q, k.days.includes(q), DOW[q + 1])).join(''))}${k.days.length ? `<div class="tms mt">${[...k.days].sort().map(q => `<label>${DOW[q + 1]}<input class="i" data-ch="bd-bk" data-k="t${q}" value="${esc(k['t' + q] || '')}" maxlength="8" autocomplete="off" placeholder="3:30" aria-label="${DOW[q + 1]}요일 시간"></label>`).join('')}</div>` : ''}</div>`,
    `${ed ? '<button class="g danger" data-a="bd-sdel">과목 빼기</button><button class="b" data-a="bd-sfin">다 들었어요</button>' : ''}<button class="b" data-a="bd-close">취소</button><button class="b k" data-a="bd-ssave">${ed ? '저장' : '추가'}</button>`);
}
function saveSub() {
  const k = B.dl, slots = {}; if (!k.id && !k.who.length) return '학생을 골라 주세요'; if (!k.course.trim()) return '강좌나 교재 이름을 적어 주세요'; if (!k.days.length) return '요일을 골라 주세요';
  for (const q of k.days) { const v = (k['t' + q] || '').trim(), t = tread(v); if (v && !t) return `${DOW[q + 1]}요일 시간을 3:30처럼 적어 주세요`; slots[q] = t; }
  const v = { sub: k.sub, course: k.course.trim(), kind: k.kind, total: +k.total || 0, unit: k.unit, mem: !!k.mem, prob: !!k.prob, memN: k.memN.trim(), probN: k.probN.trim() }, put = i => Object.fromEntries(Object.entries(slots).map(([q, t]) => [q, t || ST[i].time]));
  if (k.id) { const u = subj(k.id); Object.assign(u, v, { slots: put(u.i) }); return ['저장했어요']; }
  const L = k.who.filter(i => !ST[i].sb.some(u => !u.done && u.sub === v.sub && u.course === v.course)); if (!L.length) return '고른 학생은 이미 이 과목을 듣고 있어요';
  for (const i of L) ST[i].sb.push(mSubj(i, { ...v, id: `m${i}n${++seq}`, slots: put(i) })); return [`${L.length}명에게 과목을 넣었어요${L.length < k.who.length ? `. 이미 듣고 있는 ${k.who.length - L.length}명은 그대로예요` : ''}`];
}

// 하루 기록 창 (Today와 Mbest가 같이 써요)
const mRow = r => ({ lec: '', mem: '', prob: '', memo: '', abs: false, ...r });
function openDay(i, d) { const s = ST[i], T2 = d === NOW ? onDay(s, NOW) : [], L = mOn(s, d); B.at = i; B.fresh = true;
  B.d = { date: d, b: Object.fromEntries(T2.map(q => [q.id, val(q, NOW)])), m: Object.fromEntries(L.map(u => [u.id, mRow(mAt(u, d))])), out: {}, abs: L.length + T2.length > 0 && L.every(u => (mAt(u, d) || {}).abs) && T2.every(q => (recAt(q, NOW) || {}).status === 'absent') }; }
function dialog(tab) {
  if (B.bk) return bookDialog();
  if (B.dl) return B.dl.t === 'sub' ? subDialog() : smallDialog();
  if (B.at === null) return '';
  const s = ST[B.at], d = B.d, tests = tab === 'mbest' ? [] : onDay(s, NOW), withT = d.date === NOW && onDay(s, NOW).length > 0, f = B.fresh ? 'data-autofocus' : ''; B.fresh = false;
  const cell = (on, bad, label, attrs) => `<button class="mk mini" data-s="${bad && on ? 'abs' : on ? 'on' : ''}" aria-pressed="${on}" ${attrs}>${label}</button>`;
  const us = s.sb.filter(u => d.m[u.id]), more = s.sb.filter(u => !u.done && !d.m[u.id]), next = tab === 'mbest' && mList(d.date).some(([x, i]) => i !== B.at && mLeft(x, d.date));
  return `<div class="dback" data-a="bd-close"></div><div class="dlg pin" role="dialog" aria-modal="true" aria-labelledby="bd-t" tabindex="-1" ${f}>
    <div class="dhead"><h2 id="bd-t">${s.name}</h2><span>${tab === 'mbest' ? `${s.grade}, ${short(d.date)}` : meta(s)}</span><button class="b push ${d.abs ? 'red' : ''}" data-a="bd-dabs" aria-pressed="${d.abs}">${d.abs ? '하루 결석 취소' : '하루 결석'}</button></div>
    <div class="dbody">${d.abs ? `<p>${withT ? '이날 시험과 수업이 모두 결석으로 남아요. 시험 범위는 다음 시험일에 그대로 나와요.' : '이날 듣는 과목이 모두 결석으로 남아요.'}</p>` : `
      ${tests.map(p => `<section><div class="dh"><span class="mtag">Test</span><b class="num big">${esc(unitTxt(p, NOW))}</b><span class="mut">${esc(p.book)}</span></div><div class="ins">${numIn(d.b[p.id], 'bd-dnum', s.name, B.at, p)}</div></section>`).join('')}
      ${us.map(u => { const r = d.m[u.id], last = lastLec(u, d.date), at = `data-id="${u.id}"`, on = nums(r.lec);
        const head = b => `<div class="dh dh2">${sjb(u.sub)}<span class="mut grow">${esc(u.course)}</span>${b}</div>`;
        if (d.out[u.id]) return `<section ${sj(u.sub)}>${head(`<span class="sm">이날만 빼요</span><button class="g" data-a="bd-mout" ${at}>취소</button>`)}</section>`;
        return `<section ${sj(u.sub)}>${head(`<button class="g" data-a="bd-mout" ${at}>하루만 빼기</button><button class="b s ${r.abs ? 'red' : ''}" data-a="bd-mab" ${at} aria-pressed="${r.abs}">${r.abs ? '결석 취소' : '결석'}</button>`)}${r.abs ? '' : `
        <div class="dr" role="group" aria-label="${u.sub} 진도"><span>진도</span>${u.kind === 'l' && u.unit === 'l' && last ? [1, 2, 3].filter(q => !u.total || last + q <= u.total).map(q => cell(on.includes(last + q), false, last + q + '강', `data-a="bd-lec" ${at} data-v="${last + q}"`)).join('') : ''}<input class="i lin" data-ch="bd-m" data-b="${u.id}" data-k="lec" value="${esc(r.lec)}" maxlength="40" autocomplete="off" placeholder="${last ? '지난 ' + cntU(u, last) : u.unit === 'p' ? '예: 45~52' : '예: 3, 5~6'}" aria-label="${u.sub} 진도 직접 적기"></div>
        ${['mem', 'prob'].filter(k => u[k] || r[k]).map(k => `<div class="dr" role="group" aria-label="${u.sub} ${esc(mkN(u, k))}"><span>${esc(mkN(u, k))}</span>${cell(r[k] === 'O', false, 'O', `data-a="bd-ox" ${at} data-v="${k}O"`)}${cell(r[k] === 'X', true, 'X', `data-a="bd-ox" ${at} data-v="${k}X"`)}</div>`).join('')}`}
        <div class="dr"><span>메모</span><input class="i memo" data-ch="bd-m" data-b="${u.id}" data-k="memo" value="${esc(r.memo)}" maxlength="200" autocomplete="off" aria-label="${u.sub} 메모"></div></section>`; }).join('')}
      ${tab === 'mbest' && more.length ? `<section class="dr more"><b class="sm">이날 안 듣는 과목 넣기</b>${more.map(u => `<button class="b s" data-a="bd-min" data-id="${u.id}">${u.sub} ${esc(u.course)}</button>`).join('')}</section>` : ''}`}
      <div class="pf-btns"><button class="b" data-a="bd-close">취소</button>${next ? '<button class="b" data-a="bd-save" data-v="next">저장하고 다음 학생</button>' : ''}<button class="b k" data-a="bd-save">저장</button></div></div></div>`;
}
function saveDay(tab) { const d = B.d, s = ST[B.at], L = d.date === NOW ? onDay(s, NOW) : [], out = [];
  if (!d.abs) for (const id in d.m) { const u = subj(id), r = d.m[id], big = !r.abs && !d.out[id] && u.total && plain(r.lec) && Math.max(...nums(r.lec)); if (big > u.total) return `${u.sub} 전체는 ${cntU(u, u.total)}까지예요. 번호를 확인해 주세요`; }
  if (d.abs) L.forEach(q => out.push([q, { status: 'absent' }])); else if (tab !== 'mbest') for (const q of L) { const v = d.b[q.id]; if (isBook(q) ? !v.pg : v.wr === '') { out.push([q, null]); continue; } const r = toRec(q, v); if (typeof r === 'string') return r; out.push([q, r]); }
  else if (d.was) L.filter(q => (recAt(q, NOW) || {}).status === 'absent').forEach(q => out.push([q, null]));
  for (const [q, r] of out) if (r) setRec(q, NOW, r); else delete R[q.id + '_' + NOW];
  for (const id in d.m) { const u = subj(id), k = id + '_' + d.date, r = d.m[id]; if (d.out[id] && !d.abs) { delete M[k]; if (mDue(u, d.date)) ONE[k] = 'out'; else delete ONE[k]; continue; }
    if (mDue(u, d.date)) delete ONE[k]; else ONE[k] = 'in';
    const v = { ...r, lec: r.lec.trim(), memo: r.memo.trim(), abs: d.abs || r.abs, uid: id, i: u.i, date: d.date }; if (v.abs || v.lec || v.mem || v.prob || v.memo) M[k] = v; else delete M[k]; }
  return ''; }

// 교재 추가·수정 창. B.bk = 적고 있는 내용 (who: 고른 학생 번호들, edit: 고치는 교재 번호)
const wBooks = () => D.books.map(b => { const L = D.sets.filter(x => x.bookId === b.id).sort((x, y) => (x.order || 0) - (y.order || 0)), c = D.cats.find(x => x.id === b.categoryId);
  return { id: b.id, name: [c && c.name, b.group, b.name].filter(Boolean).join(' '), titles: L.map(x => x.title), kind: L.length && L.every(x => x.type === 'sentence') ? 'sentence' : 'word' }; }).filter(b => b.titles.length);
const bkTitles = k => (k.edit ? k.titles : k.mode === 'words' ? (wBooks().find(x => x.id === k.src) || {}).titles : null);
// 적은 대로 보면 어떤 순서로 나오는지 미리 보여 줘요
function preview(k) {
  const step = Math.max(1, +k.step || 1), over = +k.over || 0, titles = bkTitles(k), total = +k.total || (titles ? titles.length : 0), q = { titles, label: '' }, out = []; let a = +k.n || 1;
  if (over >= step) return '다시 볼 양은 한 번에 볼 양보다 적어야 해요.';
  for (; out.length < 3 && (!total || a <= total); a += step - over) { const z = total ? Math.min(a + step - 1, total) : a + step - 1; out.push(fmtU(q, [a, z])); if (total && z >= total) break; }
  return `시험 순서: ${out.join(', ')}${total && a + step - 1 >= total ? '' : ' …'}`;
}
function bookDialog() {
  const k = B.bk, W = wBooks(), ed = !!k.edit, words = ed ? !!k.titles : k.mode === 'words', titles = bkTitles(k), only = k.kinds.length === 1 && k.kinds[0] === 'book', s = ST[k.who[0]];
  const inp = (key, label, more = '', num = false) => `<label>${label}<input class="i" data-ch="bd-bk" data-k="${key}" value="${esc(k[key])}" ${num ? 'inputmode="numeric" maxlength="4"' : 'maxlength="40"'} autocomplete="off" ${more}></label>`;
  const sel = (key, label, v) => `<label>${label}<select class="i" data-ch="bd-bk" data-k="${key}">${titles.map((t, q) => `<option value="${q + 1}" ${v === q + 1 ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
  const nums = only ? '<p class="w mut">교재는 시험 날에 어디까지 했는지 쪽수를 적어요.</p>' : `<div class="w g3 ${words ? 'g2' : ''}">${words ? sel('n', ed ? '다음 시험' : '첫 시험', +k.n) + sel('total', '마지막 시험', +k.total || titles.length) : inp('label', '단위', 'placeholder="예: UNIT"') + inp('n', ed ? '다음 번호' : '시작 번호', '', true) + inp('total', '마지막 번호', 'placeholder="비워도 돼요"', true)}</div>
      <div class="w g3">${inp('step', '한 번에 볼 양', '', true)}${inp('over', '다시 볼 양', '', true)}${inp('count', '전체 개수', '', true)}</div><p class="w pv" role="status">${esc(preview(k))}</p>`;
  return shell(ed ? '교재 수정' : '교재 추가', ed ? s.name : '', `
    ${ed ? '' : `<div class="w optset" role="group" aria-label="넣는 방법">${pick('mode', 'words', words, 'Words 책 고르기')}${pick('mode', 'own', !words, '직접 넣기')}</div>`}
    ${words ? (ed ? `<p class="w"><b>${esc(k.name)}</b></p>` : W.length ? `<label class="w">교재<select class="i" data-ch="bd-bk" data-k="src">${W.map(b => `<option value="${b.id}" ${b.id === k.src ? 'selected' : ''}>${esc(b.name)} (${KIND[b.kind]}, 세트 ${b.titles.length}개)</option>`).join('')}</select></label>` : '<p class="w">Words에 아직 책이 없어요. 직접 넣기를 눌러 주세요.</p>')
      : `<label class="w">교재 이름<input class="i" data-ch="bd-bk" data-k="name" value="${esc(k.name)}" maxlength="40" autocomplete="off" placeholder="예: 능률 VOCA 중등 기본"></label>`}
    <div class="w"><span class="fl">시험 종류 (여러 개 고를 수 있어요)</span><div class="optset" role="group" aria-label="시험 종류">${['sentence', 'word', 'book'].map(v => pick('kinds', v, k.kinds.includes(v), KIND[v])).join('')}</div></div>
    ${words && !titles ? '' : nums}
    ${ed ? '' : whoPick(k.who)}
    <div class="w dayf"><div><span class="fl">시험 요일${ed ? '' : ' (안 고르면 오는 날마다)'}</span><div class="optset" role="group" aria-label="시험 요일">${[0, 1, 2, 3, 4].map(q => pick('days', q, k.days.includes(q), DOW[q + 1])).join('')}</div></div>${inp('from', '시작 날짜', 'type="date"')}</div>`,
    `${ed ? '<button class="g danger" data-a="bd-bdel">교재 빼기</button><button class="b" data-a="bd-bfin">다 끝냈어요</button>' : ''}<button class="b" data-a="bd-close">취소</button><button class="b k" data-a="bd-bsave">${ed ? '저장' : '추가'}</button>`);
}
let seq = 0;
// 창에 적은 내용을 학생에게 넣어요. 잘못된 곳이 있으면 알려 줄 말을 돌려줘요
function saveBook() {
  const k = B.bk, ed = !!k.edit, w = !ed && k.mode === 'words' ? wBooks().find(x => x.id === k.src) : null, titles = bkTitles(k) || undefined;
  if (!ed && k.mode === 'words' && !w) return '교재를 골라 주세요';
  const name = (w ? w.name : k.name).trim(), n = Math.max(1, +k.n || 1), total = +k.total || (titles ? titles.length : 0), step = Math.max(1, +k.step || 1), over = +k.over || 0;
  if (!name) return '교재 이름을 적어 주세요';
  if (!k.kinds.length) return '시험 종류를 골라 주세요';
  if (total && total < n) return '마지막 번호가 시작 번호보다 작아요';
  if (over >= step) return '다시 볼 양은 한 번에 볼 양보다 적어야 해요';
  if (!k.who.length) return '학생을 골라 주세요';
  if (ed && !k.days.length) return '시험 요일을 골라 주세요';
  const base = { book: name, label: k.label.trim(), total, step, adv: step - over, count: +k.count || '', titles }, days = [...k.days].sort(), from = k.from || NOW;
  const has = (i, kind, not) => ST[i].books.some(p => !p.done && p !== not && p.book === name && p.kind === kind), put = (i, kind, f = from) => ST[i].books.push(mkPlan(i, { ...base, id: `${i}n${++seq}`, kind, start: n, from: f, base: f, days: days.length ? days : ST[i].days }));
  if (ed) { const p = plan(k.edit), first = k.kinds.includes(p.kind) ? p.kind : k.kinds[0]; if (has(p.i, first, p)) return `이 교재의 ${KIND[first]} 시험이 이미 있어요`;
    Object.assign(p, base, { kind: first, days, from }); const nd = nextDate(p, NOW) || NOW; if (unitAt(p, nd)[0] !== n) { p.start = n; p.base = nd; }
    let more = 0; for (const v of k.kinds) if (v !== first && !has(p.i, v)) { put(p.i, v, NOW); more++; }
    return [more ? `저장하고 시험 종류를 ${more}개 더 넣었어요` : '저장했어요']; }
  const did = new Set(), skip = new Set(); for (const i of k.who) for (const v of k.kinds) if (has(i, v)) skip.add(i); else { put(i, v); did.add(i); }
  if (!did.size) return '고른 학생은 이미 이 교재를 하고 있어요';
  const dup = [...skip].filter(i => !did.has(i)).length;
  return [`${did.size}명에게 교재를 넣었어요${dup ? `. 이미 하고 있는 ${dup}명은 그대로예요` : ''}`];
}

export const board = (tab, data) => { D = data; return (tab === 'today' ? todayBoard() : tab === 'wtest' ? testBoard() : mbestBoard()) + dialog(tab); };
export const isOpen = () => B.at !== null || !!B.bk || !!B.dl;
const num = v => String(v).replace(/\D/g, ''), page = v => (num(v) ? `~${num(v)}p` : '');
let from = null;
const NUMK = ['n', 'step', 'over', 'total', 'count'];
export function change(name, el, render) {   // 다시 그리지 않아요: 숫자를 적고 바로 버튼을 눌러도 눌리게
  const { b, k } = el.dataset;
  if (name === 'bd-m') { const r = B.d && B.d.m[b]; if (!r) return; r[k] = el.value; if (k === 'lec') { const on = nums(el.value); document.querySelectorAll(`.dlg [data-a="bd-lec"][data-id="${b}"]`).forEach(x => { const y = on.includes(+x.dataset.v); x.setAttribute('aria-pressed', y); x.dataset.s = y ? 'on' : ''; }); } return; }
  if (name === 'bd-bk') { const o = B.bk || B.dl; if (!o) return; if (NUMK.includes(k)) el.value = num(el.value); o[k] = el.value;
    if (['src', 'i', 'pid'].includes(k)) { if (k === 'src') { const w = wBooks().find(x => x.id === o.src); o.n = 1; o.total = ''; o.kinds = [w.kind]; } keep(render); const f = document.querySelector(`.dlg [data-k="${k}"]`); if (f) f.focus({ preventScroll: true }); return; }
    const v = document.querySelector('.dlg .pv'); if (B.bk && v) v.textContent = preview(B.bk); return; }
  el.value = k === 'pg' ? page(el.value) : num(el.value);
  if (name === 'bd-dnum') { if (B.d) B.d.b[b] = { ...B.d.b[b], [k]: el.value }; }
  else B.ty[b + '_' + B.cur] = { ...B.ty[b + '_' + B.cur], [k]: el.value };
}
// 숫자를 적고 Enter를 누르면 바로 기록해요
if (typeof document !== 'undefined') document.addEventListener('keydown', e => { if (e.key !== 'Enter' || e.isComposing || !e.target.matches('[data-ch=bd-num]')) return; e.preventDefault(); const q = e.target.closest('.tcell, .trow').querySelector('[data-a=bd-rec]'); e.target.blur(); if (q) q.click(); });
// 창 안에서 고를 때 스크롤 자리가 그대로 있게
const keep = render => { const o = document.querySelector('.dlg'), y = o ? o.scrollTop : 0; render(); const n = document.querySelector('.dlg'); if (n && o) n.scrollTop = y; };
// 적은 값을 기록으로 바꿔요. 잘못되면 알려 줄 말을 돌려줘요
const toRec = (p, v) => { if (isBook(p)) return { status: 'done', page: page(v.pg) }; if (!+v.tot) return '전체 개수를 적어 주세요'; if (+v.wr > +v.tot) return '틀린 수가 전체보다 많아요'; return { status: 'done', total: +v.tot, wrong: +v.wr || 0 }; };
const anyPlan = id => plan(id) || DT.flatMap(t => t.sids.map(i => dtPlan(t, i))).find(p => p.id === id);
async function copy(t) { try { await navigator.clipboard.writeText(t); return true; } catch { const a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(a); a.select(); let ok = false; try { ok = document.execCommand('copy'); } catch {} a.remove(); return ok; } }
export function act(a, ds, tab, { render, toast, sure, pdf }) {
  const i = +ds.id, d = B.d, p = ds.v && anyPlan(ds.v), key = p && p.id + '_' + B.cur, clear = () => { delete B.ty[key]; delete B.ed[key]; };
  if (a === 'bd-sub') B.sub[ds.v] = +ds.i;
  if (a === 'bd-week') B.mc = add(B.mc, +ds.v);
  if (a === 'bd-home') B.mc = NOW;
  if (a === 'bd-by') B.by = +ds.v;
  if (a === 'bd-cls') { B.cls = ds.v; B.hp = 0; }
  if (a === 'bd-mode') B.mode = +ds.v;
  if (a === 'bd-mday') { B.mc = ds.v; if (ds.go) { B.sub.mbest = 0; B.mode = 0; } }
  if (a === 'bd-mm') B.mm = ds.v;
  if (a === 'bd-mu') B.mu = ds.v;
  if (a === 'bd-mpdf') return pdf(mReport(B.who), `${ST[B.who].name} Mbest 진도 기록 ${NOW}.pdf`);
  if (a === 'bd-sadd' || a === 'bd-sedit') { const one = ds.id !== undefined, u = ds.v && subj(ds.v); from = `[data-a="${a}"]${one ? `[data-id="${ds.id}"]` : ''}${ds.v ? `[data-v="${ds.v}"]` : ''}`; B.fresh = true;
    B.dl = { t: 'sub', sub: '수학', course: '', kind: 'l', total: '', unit: 'l', mem: false, prob: false, memN: '', probN: '', who: one ? [i] : [], days: [], ...(u ? { ...u, total: u.total || '', days: Object.keys(u.slots).map(Number), ...Object.fromEntries(Object.entries(u.slots).map(([q, t]) => ['t' + q, t])) } : {}) }; if (!u) delete B.dl.id; }
  if (a === 'bd-ssave') { const m = saveSub(); if (!Array.isArray(m)) return toast(m); toast(m[0]); }
  if (a === 'bd-sfin') { subj(B.dl.id).done = true; toast('다 들은 과목으로 옮겼어요. 기록은 그대로 남아요'); }
  if (a === 'bd-sredo') { subj(ds.v).done = false; toast('다시 듣는 과목으로 옮겼어요'); }
  if (a === 'bd-sdel') { const u = subj(B.dl.id), s = ST[u.i]; return sure(`${s.name} 학생에게서 "${u.sub} ${u.course}" 과목을 뺄까요? 기록도 함께 없어져요.`).then(ok => { if (!ok) return; s.sb = s.sb.filter(x => x !== u); for (const q of Object.keys(M)) if (M[q].uid === u.id) delete M[q]; if (B.mu === u.id) B.mu = ''; B.dl = null; toast('과목을 뺐어요'); render(); }); }
  if (a === 'bd-who') { B.who = +ds.v; B.mu = ''; B.mm = ''; }
  if (a === 'bd-go') B.cur = wday(B.cur, +ds.v);
  if (a === 'bd-now') B.cur = NOW;
  if (a === 'bd-grade') B.grade = ds.v;
  if (a === 'bd-sort') B.byG = !B.byG;
  if (a === 'bd-hp') B.hp = +ds.v ? Math.max(0, B.hp + +ds.v) : 0;
  if (a === 'bd-stu') { B.hs = +ds.v; B.hb = ''; B.sub.wtest = 3; }
  if (a === 'bd-hb') B.hb = ds.v;
  if (a === 'bd-abs') { if ((recAt(p, B.cur) || {}).status === 'absent') delete R[key]; else { setRec(p, B.cur, { status: 'absent' }); toast(p.kind === 'dt' ? '결석으로 남겼어요' : '다음 시험일에 같은 범위가 나와요'); } clear(); }
  if (a === 'bd-ed') B.ed[key] = true;
  if (a === 'bd-unrec') { delete R[key]; clear(); }
  if (a === 'bd-rec') { const v = toRec(p, val(p, B.cur)); if (typeof v === 'string') return toast(v); setRec(p, B.cur, v); clear(); }
  if (a === 'bd-delrec') return sure('이 기록을 지울까요? 지우면 진도도 그만큼 돌아가요.').then(ok => { if (ok) { delete R[ds.v]; render(); } });
  if (a === 'bd-redo') { p.done = false; toast('다시 진행 중인 교재로 옮겼어요'); }
  if (a === 'bd-csv') return copy(csv(ds.v)).then(ok => toast(ok ? '표를 복사했어요. 엑셀에 붙여 넣으세요' : '이 화면에서는 복사가 막혀 있어요'));
  if (a === 'bd-pdf') return pdf(reportHtml(B.hs), `${ST[B.hs].name} 진도 기록 ${NOW}.pdf`);
  if (a === 'bd-dl') { from = `[data-a="bd-dl"][data-v="${ds.v}"]`; B.fresh = true; const t = DT.find(t => t.id === i);
    B.dl = ds.v === 'x' ? { t: 'x', i: Math.max(0, ST.findIndex((s, q) => xBooks(q).length)), pid: '', rt: '' } : ds.v === 'miss' ? { t: 'miss' } : { t: 'dt', book: '', range: '', date: B.cur, count: 30, ...t, who: t ? [...t.sids] : [] }; }
  if (a === 'bd-xsave') { const q = xBooks(+B.dl.i), x = q.find(v => v.id === B.dl.pid) || q[0]; XT.push({ pid: x.id, date: B.cur, rt: !!B.dl.rt }); toast('목록에 넣었어요. 결과를 기록해 주세요'); }
  if (a === 'bd-dtsave') { const k = B.dl; if (!k.book.trim()) return toast('책 이름을 적어 주세요'); if (!k.date) return toast('날짜를 골라 주세요'); if (!k.who.length) return toast('학생을 골라 주세요');
    const v = { book: k.book.trim(), range: k.range.trim(), date: k.date, count: +k.count || '', sids: [...k.who].sort() }, old = DT.find(t => t.id === k.id), id = old ? old.id : ++seq;
    if (old) for (const r of Object.values(R)) if (r.pid.startsWith(`dt${id}-`)) { delete R[r.pid + '_' + r.date]; if (v.sids.includes(r.i)) R[r.pid + '_' + v.date] = { ...r, date: v.date }; }
    if (old) Object.assign(old, v); else DT.push({ id, ...v }); B.cur = v.date; toast('일일테스트를 저장했어요'); }
  if (a === 'bd-dtdel') return sure('이 일일테스트와 그 기록을 삭제할까요?').then(ok => { if (!ok) return; const id = B.dl.id; DT.splice(DT.findIndex(t => t.id === id), 1); for (const q of Object.keys(R)) if (q.startsWith(`dt${id}-`)) delete R[q]; B.dl = null; toast('일일테스트를 삭제했어요'); render(); });
  if (a === 'bd-mabs') { setRec(p, ds.id, { status: 'absent' }); if (!missed().length) B.dl = null; return keep(render); }
  if (a === 'bd-mgo') { B.cur = ds.id; B.by = 0; }
  if (a === 'bd-mall') return sure(`빠진 기록 ${missed().length}개를 모두 결석으로 남길까요?`).then(ok => { if (!ok) return; for (const [, q, day] of missed()) setRec(q, day, { status: 'absent' }); B.dl = null; toast('모두 결석으로 남겼어요'); render(); });
  if (a === 'bd-badd' || a === 'bd-bedit') { const one = ds.id !== undefined, W = wBooks(); from = `[data-a="${a}"]${one ? `[data-id="${ds.id}"]` : ''}${ds.v ? `[data-v="${ds.v}"]` : ''}`; B.fresh = true;
    B.bk = { mode: W.length ? 'words' : 'own', src: W[0] ? W[0].id : '', kinds: [W[0] ? W[0].kind : 'word'], name: '', label: 'UNIT', n: 1, step: 1, over: 0, total: '', count: 30, from: NOW, who: one ? [i] : [], days: [] };
    if (a === 'bd-bedit') Object.assign(B.bk, { edit: p.id, titles: p.titles, name: p.book, kinds: [p.kind], label: p.label, n: unitAt(p, nextDate(p, NOW) || NOW)[0], step: p.step, over: p.step - p.adv, total: p.total || '', count: p.count, from: p.from, days: [...p.days] }); }
  if (a === 'bd-bset') { const k = B.bk || B.dl, flip = (L, v) => (L.includes(v) ? L.filter(x => x !== v) : [...L, v]);
    if (ds.id === 'mode') { k.mode = ds.v; k.n = 1; k.total = ''; const w = wBooks().find(x => x.id === k.src); if (ds.v === 'words' && w) k.kinds = [w.kind]; } else if (['rt', 'sub', 'kind', 'unit'].includes(ds.id)) k[ds.id] = ds.v; else if (ds.id === 'mem' || ds.id === 'prob') k[ds.id] = !k[ds.id]; else if (ds.id === 'cls') { const L = ST.map((s, q) => q).filter(q => ST[q].cls === ds.v); k.who = L.every(q => k.who.includes(q)) ? k.who.filter(q => !L.includes(q)) : [...new Set([...k.who, ...L])]; } else k[ds.id] = flip(k[ds.id], ds.id === 'kinds' ? ds.v : +ds.v);
    if (k.t === 'sub' && ds.id === 'days' && k.days.includes(+ds.v) && !k['t' + ds.v]) k['t' + ds.v] = k.days.map(q => k['t' + q]).find(Boolean) || (ST[k.who[0]] || {}).time || '';
    keep(render); const f = document.querySelector(`.dlg [data-a="bd-bset"][data-id="${ds.id}"][data-v="${ds.v}"]`); if (f) f.focus({ preventScroll: true }); return; }
  if (a === 'bd-bdel') { const q = plan(B.bk.edit), s = ST[q.i]; return sure(`${s.name} 학생에게서 "${q.book}" 교재를 뺄까요? 기록도 함께 없어져요.`).then(ok => { if (!ok) return; s.books = s.books.filter(b => b !== q); for (const r of recsOf(q.id)) delete R[r.pid + '_' + r.date]; B.bk = null; toast('교재를 뺐어요'); render(); }); }
  if (a === 'bd-bfin') { plan(B.bk.edit).done = true; toast('끝낸 교재로 옮겼어요. 기록은 그대로 남아요'); }
  if (a === 'bd-bsave') { const m = saveBook(); if (!Array.isArray(m)) return toast(m); toast(m[0]); }
  if (a === 'bd-open') { from = `[data-a="bd-open"][data-id="${ds.id}"][data-v="${ds.v}"]${ds.d ? `[data-d="${ds.d}"]` : ''}`; openDay(i, ds.d || NOW); B.d.was = B.d.abs; }
  if (['bd-dabs', 'bd-mab', 'bd-mout', 'bd-min', 'bd-lec', 'bd-ox'].includes(a)) { const r = d.m[ds.id];
    if (a === 'bd-dabs') { d.abs = !d.abs; if (!d.abs && d.was) for (const q in d.m) d.m[q].abs = false; }
    if (a === 'bd-mab') r.abs = !r.abs; if (a === 'bd-mout') d.out[ds.id] = !d.out[ds.id]; if (a === 'bd-min') d.m[ds.id] = mRow(null);
    if (a === 'bd-ox') { const k = ds.v.slice(0, -1), v = ds.v.slice(-1); r[k] = r[k] === v ? '' : v; }
    if (a === 'bd-lec') { const L = plain(r.lec) ? nums(r.lec) : [], n = +ds.v; r.lec = pack(L.includes(n) ? L.filter(v => v !== n) : [...L, n]); }
    keep(render); const f = document.querySelector(a === 'bd-min' ? `.dlg [data-b="${ds.id}"]` : `.dlg [data-a="${a}"]${ds.id ? `[data-id="${ds.id}"]` : ''}${ds.v ? `[data-v="${ds.v}"]` : ''}`); if (f) f.focus({ preventScroll: true }); return; }
  if (a === 'bd-save') { const m = saveDay(tab); if (m) return toast(m);
    if (ds.v === 'next') { const L = mList(d.date), at = L.findIndex(x => x[1] === B.at), n = [...L.slice(at + 1), ...L.slice(0, Math.max(0, at))].find(([s]) => mLeft(s, d.date)); toast(`${ST[B.at].name} 저장했어요`); if (n) { openDay(n[1], d.date); B.d.was = B.d.abs; return render(); } } }
  const close = ['bd-save', 'bd-close', 'bd-bsave', 'bd-bfin', 'bd-xsave', 'bd-dtsave', 'bd-mgo', 'bd-ssave', 'bd-sfin'].includes(a); if (close) { B.at = null; B.d = null; B.bk = null; B.dl = null; }
  render();
  if (close && from) { const el = document.querySelector(from); if (el) el.focus({ preventScroll: true }); }
}
export const reset = () => { B.bk = null; B.dl = null; B.cur = NOW; B.hp = 0; B.at = null; B.d = null; B.mc = NOW; B.mm = ''; };
