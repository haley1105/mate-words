// 데모(Claude 아티팩트)와 실제 사이트(선생님)가 같이 써요. 실제 사이트는 seed를 부르지 않고,
// live()로 예시 자료를 모두 비운 뒤 실제 기록을 채워요 (LV). 적은 것은 records.js의 changes가 찾아서 app.js가 저장해요.
//  1) seed: 눌러 볼 수 있게 예시 학생·세트·시험을 한 번 넣어요 (모두 지어낸 자료)
//  2) board: Today·Test·Mbest 화면. 데모에서 적은 기록은 저장되지 않아요
const DOW = '일월화수목금토';
const pad = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const pct = (a, b) => (b ? Math.round(a / b * 100) : 0) + '%';

/* ───────── 예시 학생 18명 ───────── days: 0=월 … 4=금 */
const ST = [
  { name: '김서연', grade: '중2', cls: '월수금반', time: '3:30', days: [0, 2, 4], test: ['능률 VOCA 중등 기본', 'Day', 12, 60], mb: [['수학', '일차함수', 13, 32, [0, 2], ['문제']]], words: ['시험 14 / 16', 'UNIT 02'], past: [3, 1, 4, 0, 2] },
  { name: '문가온', grade: '중1', cls: '월수금반', time: '3:30', days: [0, 2, 4], test: ['워드마스터 중등 실력', 'Day', 8, 40], mb: [['영어', '그래머 기초', 5, 24, [0, 2], ['암기']]], words: ['볼 시험 1개', 'UNIT 03'], past: [5, 2, null, 3, 1] },
  { name: '배하람', grade: '중3', cls: '월수금반', time: '4:20', days: [0, 2, 4], test: ['능률 VOCA 중등 기본', 'Day', 21, 60], mb: [], words: ['볼 시험 1개', 'UNIT 03'], past: [0, 1, 0, 2, 1] },
  { name: '이하은', grade: '초6', cls: '매일반', time: '4:20', days: [0, 1, 2, 3, 4], test: ['초등 필수 영단어', 'Unit', 15, 50], mb: [['국어', '초등 독해 6', 9, 20, [0, 3], ['문제']]], words: null, past: [4, 6, 3, 2, 3] },
  { name: '노은결', grade: '중2', cls: '월수금반', time: '5:10', days: [0, 2, 4], test: ['능률 VOCA 중등 기본', 'Day', 12, 60], mb: [['과학', '중2 과학 2학기', 21, 36, [0, 2], ['문제']], ['역사', '중2-2 내신대비', 6, 18, [0, 3], ['암기', '문제']]], words: ['볼 시험 1개', 'UNIT 03'], past: [7, 5, 4, 4, 3] },
  { name: '류이든', grade: '고1', cls: '매일반', time: '6:00', days: [0, 1, 2, 3, 4], test: null, mb: [['수학', '고등 수학 상', 17, 48, [0, 1, 3], []]], words: ['할 일 없어요', ''], past: [] },
  { name: '박지호', grade: '중1', cls: '화목반', time: '3:30', days: [1, 3], test: ['워드마스터 중등 실력', 'Day', 6, 40], mb: [['사회', '사회 개념', 11, 28, [1, 3], []]], words: ['할 일 없어요', ''], past: [2, 3, 1, 2, 4] },
  { name: '도하윤', grade: '중3', cls: '화목반', time: '4:20', days: [1, 3], test: ['능률 VOCA 중등 기본', 'Day', 18, 60], mb: [['영어', '중등 영문법 3', 7, 30, [1, 3], ['암기']]], words: ['할 일 없어요', ''], past: [6, null, 4, 5, 3] },
  { name: '강민재', grade: '초5', cls: '화목반', time: '3:30', days: [1, 3], test: ['초등 필수 영단어', 'Unit', 7, 50], mb: [['수학', '초등 수학 5-2', 12, 30, [1, 3], ['문제']]], words: ['할 일 없어요', ''], past: [2, 1, 3, 0, 2] },
  { name: '오수아', grade: '초6', cls: '화목반', time: '3:30', days: [1, 3], test: ['초등 필수 영단어', 'Unit', 18, 50], mb: [], words: ['할 일 없어요', ''], past: [1, 0, 2, 1, 1] },
  { name: '신재윤', grade: '중1', cls: '화목반', time: '4:20', days: [1, 3], test: ['워드마스터 중등 실력', 'Day', 9, 40], mb: [['수학', '중1 수학 2학기', 19, 40, [1, 3], ['문제']]], words: ['할 일 없어요', ''], past: [4, 3, 2, 2, 1] },
  { name: '한예린', grade: '중2', cls: '화목반', time: '4:20', days: [1, 3], test: ['능률 VOCA 중등 기본', 'Day', 14, 60], mb: [['과학', '중2 과학 2학기', 16, 36, [1, 3], ['암기']]], words: ['할 일 없어요', ''], past: [0, 2, 1, 1, 0] },
  { name: '조은호', grade: '중2', cls: '화목반', time: '5:10', days: [1, 3], test: ['능률 VOCA 중등 기본', 'Day', 11, 60], mb: [], words: ['할 일 없어요', ''], past: [6, 4, 5, 3, 4] },
  { name: '임채원', grade: '중3', cls: '매일반', time: '5:10', days: [0, 1, 2, 3, 4], test: ['능률 VOCA 중등 기본', 'Day', 33, 60], mb: [['국어', '중3 국어 기말', 8, 20, [0, 1, 3], ['암기', '문제']]], words: ['할 일 없어요', ''], past: [1, 2, 0, 1, 2] },
  { name: '서도현', grade: '고1', cls: '고등반', time: '6:00', days: [1, 3], test: ['워드마스터 수능 2000', 'Day', 22, 50], mb: [['수학', '고등 수학 하', 14, 44, [1, 3], ['문제']]], words: ['할 일 없어요', ''], past: [3, 2, 4, 1, 3] },
  { name: '윤가람', grade: '고2', cls: '고등반', time: '6:00', days: [1, 3], test: ['워드마스터 수능 2000', 'Day', 31, 50], mb: [['영어', '고2 영어 독해', 10, 28, [1, 3], []]], words: ['할 일 없어요', ''], past: [2, 2, 1, 0, 1] },
  { name: '정유나', grade: '중1', cls: '월수금반', time: '4:20', days: [0, 2, 4], test: ['워드마스터 중등 실력', 'Day', 13, 40], mb: [['영어', '그래머 기초', 9, 24, [0, 2], ['암기']]], words: ['할 일 없어요', ''], past: [3, 1, 2, 2, 0] },
  { name: '백시우', grade: '고1', cls: '월수금반', time: '5:10', days: [0, 2, 4], test: ['워드마스터 수능 2000', 'Day', 17, 50], mb: [['사회', '통합사회', 11, 30, [0, 2], []]], words: ['할 일 없어요', ''], past: [5, 3, 3, 4, 2] },
];
const CLS = [['월수금반', '김민지', [1, 3, 5], '3:30'], ['화목반', '이정훈', [2, 4], '3:30'], ['매일반', '김민지', [1, 2, 3, 4, 5], '4:20'], ['고등반', '최유진', [2, 4], '6:00']];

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

// 문법 배열 예시 (묶음은 order.js가 자동으로 나눠요)
const SG = W(`Strange as it seems, it's okay to feel bad sometimes, because we're supposed to experience a variety of moods.|이상하게 들릴지 모르지만, 가끔 기분이 나빠도 괜찮은데, 우리는 다양한 기분을 경험하게 되어 있기 때문이다.
It is important for students to get enough sleep before an exam.|학생들이 시험 전에 충분히 자는 것은 중요하다.
The boy who is playing the guitar on the stage is my younger brother.|무대에서 기타를 치고 있는 소년은 내 남동생이다.
The weather was so cold that we stayed at home all day.|날씨가 너무 추워서 우리는 하루 종일 집에 있었다.
If I had known the answer, I would have told you immediately.|내가 답을 알았더라면 너에게 바로 말해 주었을 것이다.
Walking along the street, I ran into an old friend of mine.|길을 걷다가 나는 오랜 친구를 우연히 만났다.
My mother asked me to turn off the lights before going out.|어머니는 나에게 나가기 전에 불을 꺼 달라고 하셨다.
The more you practice, the better you will play the piano.|더 많이 연습할수록 피아노를 더 잘 치게 될 것이다.
What he said at the meeting made everyone in the room angry.|그가 회의에서 한 말은 방 안의 모든 사람을 화나게 했다.
He gave me some useful advice, which helped me solve the problem.|그는 나에게 유용한 조언을 해 주었고, 그것은 내가 문제를 푸는 데 도움이 되었다.`);
async function seedGrammar(store) {
  if (await store.get('meta', 'seed-grammar')) return;
  const old = (await store.list('sets')).find(x => x.id === 'ex-s1'); await store.set('meta', 'seed-grammar', { at: Date.now() });
  if (old) await store.set('sets', 'ex-s2', { bookId: old.bookId, title: '문법 배열 예시', words: SG, type: 'sentence', classIds: old.classIds || [], order: (old.order || 0) + .5, createdAt: Date.now() });
}

const key = w => w.en.trim().toLowerCase();
// 달력 예시: 일정이 하나도 없을 때 한 번만 넣어요
async function seedCal(store) {
  if (await store.get('meta', 'seedcal')) return;
  await store.set('meta', 'seedcal', { at: Date.now() });
  if ((await store.list('holidays')).length) return;
  const at = n => { const x = new Date(); x.setHours(12, 0, 0, 0); x.setDate(x.getDate() - x.getDay() + 1 + n); return iso(x); }; // 이번 주 월요일부터 n일 뒤
  for (const [from, to, title, off] of [[at(-10), '', '학부모 상담', false], [at(3), at(4), '예시 방학', true], [at(9), '', '보강 수업', false], [at(21), at(25), '예시 방학', true]]) await store.add('holidays', { from, to, title, off });
}
// 틀린 단어 예시: 지난주에 본 UNIT 01 시험. 다시 봐서 맞힌 단어도 있어요
async function seedWrong(store) {
  if (await store.get('meta', 'seedwr')) return;
  await store.set('meta', 'seedwr', { at: Date.now() });
  const cls = (await store.list('classes')).find(c => c.name === '월수금반'), stu = await store.list('students'), day = 864e5, at = Date.now() - 8 * day;
  if (!cls || !(await store.get('sets', 'ex-u1'))) return;
  const items = U1.map((w, i) => { const o = [w.ko]; for (let j = 1; o.length < 4; j++) o.push(U1[(i + j * 3) % U1.length].ko); const r = i % 4; [o[0], o[r]] = [o[r], o[0]]; return { ...w, sid: 'ex-u1', type: 'mc', options: o }; });
  await store.set('tests', 'ex-t1', { title: 'UNIT 01', classIds: [cls.id], setIds: ['ex-u1'], kind: 'word', dir: 'en', qtype: 'mc', items, createdAt: at - day, by: '김민지 선생님' });
  for (const [name, ...tries] of [['노은결', [1, 4, 6, 9], [4, 9]], ['김서연', [3, 7]], ['배하람', [2], []], ['문가온', [0, 2, 5, 8, 10, 11, 12], [2, 5, 8, 10]]]) { const s = stu.find(x => x.name === name); if (!s) continue;
    for (const [q, bad] of tries.entries()) { const t = at + q * day; await store.set('submissions', `ex-t1_${s.id}_${t}`, { testId: 'ex-t1', uid: s.id, name, classId: cls.id, score: items.length - bad.length, total: items.length, at: t, answers: items.map((x, i) => (bad.includes(i) ? { ok: false, given: x.options.find(o => o !== x.ko) } : { ok: true, given: x.ko })) }); } }
}
// 혼자 공부하다 모른 단어 예시: 이미 있는 진도에 miss만 더해요
async function seedMiss(store) {
  if (await store.get('meta', 'seedms')) return;
  await store.set('meta', 'seedms', { at: Date.now() });
  const stu = await store.list('students'), at = Date.now() - 2 * 864e5;
  for (const [name, set, words, list] of [['노은결', 'ex-u2', U2, [[11, 2], [12, 1], [13, 3]]], ['노은결', 'ex-u3', U3, [[6, 1], [7, 2]]], ['김서연', 'ex-u2', U2, [[14, 1], [15, 2]]], ['김서연', 'ex-u3', U3, [[2, 1], [9, 1], [10, 2]]], ['문가온', 'ex-u2', U2, [[10, 2], [11, 1]]], ['박지호', 'ex-u1', U1, [[12, 1], [13, 2], [14, 1]]], ['도하윤', 'ex-u2', U2, [[13, 1], [14, 1]]]]) {
    const s = stu.find(x => x.name === name), id = s && `${s.id}_${set}`, p = id && await store.get('progress', id); if (!p || p.miss) continue;
    await store.set('progress', id, { ...p, miss: Object.fromEntries(list.map(([i, n]) => [key(words[i]), { n, at }])) });
  }
}
export const seed = async store => { await seedMain(store); await seedGrammar(store); };
// 숙제(선생님이 낸 Words 시험) 예시: 화목반. 박지호는 끝냈고 도하윤은 아직이에요
async function seedHw(store) {
  if (await store.get('meta', 'seedhw')) return;
  await store.set('meta', 'seedhw', { at: Date.now() });
  const cls = (await store.list('classes')).find(c => c.name === '화목반'), stu = await store.list('students'), at = Date.now() - 2 * 864e5, s = stu.find(x => x.name === '박지호');
  if (!cls || !(await store.get('sets', 'ex-u2'))) return;
  const items = U2.map((w, i) => { const o = [w.ko]; for (let j = 1; o.length < 4; j++) o.push(U2[(i + j * 3) % U2.length].ko); const r = i % 4; [o[0], o[r]] = [o[r], o[0]]; return { ...w, sid: 'ex-u2', type: 'mc', options: o }; });
  await store.set('tests', 'ex-t4', { title: 'UNIT 02', classIds: [cls.id], setIds: ['ex-u2'], kind: 'word', dir: 'en', qtype: 'mc', items, createdAt: at, by: '이정훈 선생님' });
  if (s) await store.set('submissions', `ex-t4_${s.id}_${at + 864e5}`, { testId: 'ex-t4', uid: s.id, name: s.name, classId: cls.id, score: 14, total: 16, at: at + 864e5, answers: items.map((x, i) => (i > 13 ? { ok: false, given: x.options.find(o => o !== x.ko) } : { ok: true, given: x.ko })) });
}
// 나중에 더한 예시 학생(뒤쪽 10명)과 고등반. 이미 데모를 열어 본 기기에도 한 번 넣어요
async function seedMore(store) {
  if (await store.get('meta', 'seedst')) return;
  await store.set('meta', 'seedst', { at: Date.now() });
  const now = Date.now(), day = 864e5, year = new Date().getFullYear() - (new Date().getMonth() < 2 ? 1 : 0), classes = await store.list('classes'), stu = await store.list('students'), cid = Object.fromEntries(classes.map(c => [c.name, c.id]));
  for (const [name, teacher, days, time] of CLS) if (!cid[name]) { cid[name] = 'ex-' + name; await store.set('classes', cid[name], { name, teacher, days, time, order: classes.length }); }
  for (const [q, s] of ST.slice(8).entries()) { const old = stu.find(x => x.name === s.name), id = old ? old.id : 'ex-' + s.name;
    if (!old) await store.set('students', id, { name: s.name, pin: '0000', classId: cid[s.cls], grade: s.grade, gradeYear: year, time: s.time, tools: { test: !!s.test, mbest: s.mb.length > 0, words: true }, createdAt: now });
    if (s.cls !== '화목반' && s.cls !== '월수금반') continue;
    for (const [set, W, k] of [['ex-u1', U1, 16 - q % 4], ['ex-u2', U2, 13 - q % 5]]) if (!(await store.get('progress', `${id}_${set}`))) await store.set('progress', `${id}_${set}`, { uid: id, setId: set, name: s.name, known: Object.fromEntries(W.slice(0, k).map(w => [key(w), true])), star: {}, review: {}, updatedAt: now - day });
    const tid = s.cls === '화목반' ? 'ex-t4' : 'ex-t2', t = await store.get('tests', tid), at = now - day, miss = [1, 0, 3, 2][q % 4]; if (!t || !Array.isArray(t.items) || q === 1 || q === 4) continue;
    await store.set('submissions', `${tid}_${id}_${at}`, { testId: tid, uid: id, name: s.name, classId: cid[s.cls], score: t.items.length - miss, total: t.items.length, at, answers: t.items.map((x, i) => (i >= t.items.length - miss ? { ok: false, given: x.options.find(o => o !== x.ko) } : { ok: true, given: x.ko })) }); }
}
async function seedMain(store) { await seedAll(store); await seedWrong(store); await seedMiss(store); await seedHw(store); await seedMore(store); await seedShut(store); await seedWhen(store); await seedMany(store); await seedPin(store); }
// PIN이 없는 학생 두 명, 번호를 모르는 학생 한 명 (관리 → 학생의 PIN 칸 보기)
async function seedPin(store) { if (await store.get('meta', 'seedpin')) return; await store.set('meta', 'seedpin', { at: Date.now() });
  const L = await store.list('students'), off = L.filter(s => s.pin === '0000' && s.tools && !s.tools.words).slice(0, 2);
  for (const s of off) await store.update('students', s.id, { pin: '', login: false });
  const u = L.find(s => s.name === '신재윤' && s.pin === '0000'); if (u) await store.update('students', u.id, { pin: '' }); }
// 숙제가 많은 학생 예시: 문가온에게만 낸 시험 3개(2개는 봤어요)
async function seedMany(store) { if (await store.get('meta', 'seedmn')) return; await store.set('meta', 'seedmn', { at: Date.now() });
  const s = (await store.list('students')).find(x => x.name === '문가온'), day = 864e5, now = Date.now(); if (!s) return;
  for (const [id, title, from, ago, seen] of [['ex-m1', 'UNIT 01 복습', 'ex-t1', 4, 2], ['ex-m2', 'UNIT 02 복습', 'ex-t2', 2, 1], ['ex-m3', 'UNIT 03 복습', 'ex-t3', 1, null]]) { const t = await store.get('tests', from); if (!t) continue; const items = t.items.slice(0, 10), at = now - (ago - 1) * day - 3600e3;
    await store.set('tests', id, { title, classIds: [s.classId], studentIds: [s.id], setIds: t.setIds, kind: 'word', dir: 'en', qtype: 'mc', items, createdAt: now - ago * day, by: '김민지 선생님', from: iso(addDays(new Date(), -ago)), until: iso(addDays(new Date(), 7 - ago)) });
    if (seen !== null) await store.set('submissions', `${id}_${s.id}_${at}`, { testId: id, uid: s.id, name: s.name, classId: s.classId, score: 10 - seen, total: 10, at, answers: items.map((x, i) => (i < seen ? { ok: false, given: x.options.find(o => o !== x.ko) } : { ok: true, given: x.ko })) }); } }
// 낸 시험 관리 예시: 지난주 UNIT 01 시험은 마감해 둬요
async function seedShut(store) { if (await store.get('meta', 'seedsh')) return; await store.set('meta', 'seedsh', { at: Date.now() }); if (await store.get('tests', 'ex-t1')) await store.update('tests', 'ex-t1', { closed: true }); }
// 시험 보는 날과 마감 날짜 예시: 낸 날부터 일주일(UNIT 01은 지난주에 끝남)
async function seedWhen(store) { if (await store.get('meta', 'seedwh')) return; await store.set('meta', 'seedwh', { at: Date.now() });
  for (const id of ['ex-t1', 'ex-t2', 'ex-t3', 'ex-t4']) { const t = await store.get('tests', id); if (!t || t.until || (t.closed && id !== 'ex-t1')) continue; const d = new Date(t.createdAt), from = iso(d); await store.update('tests', id, { from, until: iso(addDays(d, 7)), closed: false }); } }
async function seedAll(store) {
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
const schoolDay = () => { const d = new Date(); d.setHours(12, 0, 0, 0); while (d.getDay() % 6 === 0) d.setDate(d.getDate() + 1); return d; };
const dl = d => `${d.getMonth() + 1}월 ${d.getDate()}일`;
let T = schoolDay(), wd = T.getDay() - 1, title = `${dl(T)} ${DOW[T.getDay()]}요일`;
// 실제 사이트: 예전 진도표의 기록을 불러와 채워요(LV). 데모는 null이고, 이 파일의 예시 기록을 써요
let LV = null;
let D = { cats: [], books: [], sets: [], holidays: [] };   // 화면을 그릴 때 app.js가 넘겨주는 실제 데모 자료

/* ── Test 진도 계산 (예전 "단어시험 진도표"와 같은 규칙) ──
   교재 p: { id, i(학생), book, kind, label, days(0=월), start, step, adv, total, count, base, from, titles, done }
   기록 R['교재_날짜']: { pid, date, status, unit:[처음,끝], total, wrong, page, retest } */
const HOL = { '2026-01-01': '신정', '2026-02-16': '설날 연휴', '2026-02-17': '설날', '2026-02-18': '설날 연휴', '2026-03-02': '대체공휴일', '2026-05-01': '노동절', '2026-05-05': '어린이날', '2026-05-25': '대체공휴일', '2026-06-03': '지방선거', '2026-07-17': '제헌절', '2026-08-17': '대체공휴일', '2026-09-24': '추석 연휴', '2026-09-25': '추석', '2026-10-05': '대체공휴일', '2026-10-09': '한글날', '2026-12-25': '성탄절',
  '2027-01-01': '신정', '2027-02-08': '설날 연휴', '2027-02-09': '대체공휴일', '2027-03-01': '삼일절', '2027-05-03': '대체공휴일', '2027-05-05': '어린이날', '2027-05-13': '부처님오신날', '2027-07-19': '대체공휴일', '2027-08-16': '대체공휴일', '2027-09-14': '추석 연휴', '2027-09-15': '추석', '2027-09-16': '추석 연휴', '2027-10-04': '대체공휴일', '2027-10-11': '대체공휴일', '2027-12-27': '대체공휴일' };
let NOW = iso(T);
const pd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); }, add = (s, n) => iso(addDays(pd(s), n)), dow = s => pd(s).getDay() - 1;
const short = s => { const d = pd(s); return `${d.getMonth() + 1}/${d.getDate()} (${DOW[d.getDay()]})`; }, long = s => `${dl(pd(s))} ${DOW[pd(s).getDay()]}요일`;
const wday = (s, by) => { let x = add(s, by); while (pd(x).getDay() % 6 === 0) x = add(x, by); return x; };
const offIn = (d, k) => (LV ? (LV.off[k].find(h => h.from <= d && h.to >= d) || {}).title || '' : '');
const offName = (d, k = 't') => HOL[d] || offIn(d, k) || ((D.holidays || []).find(h => h.off !== false && h.from <= d && (h.to || h.from) >= d) || {}).title || '';
const KIND = { word: '단어', sentence: '문장', book: '교재', dt: '일일' }, isBook = p => p.kind === 'book';
const R = {}, DT = [], XT = [];   // 기록, 일일테스트, 추가 시험
const act1 = s => s.books.filter(p => !p.done), plan = id => { const [q, n] = cut(id), p = ST.flatMap(s => s.books).find(p => p.id === q); return p && slot(p, n); };
// 같은 날 같은 책을 한 번 더 볼 때(Haley): 두 번째부터는 번호 뒤에 ~2, ~3을 붙인 자리(slot)로 다뤄요. 기록은 R['교재~2_날짜'] = { pid: 교재, sl: 2, … }
const SL = 5, cut = id => { const m = /^(.+)~(\d)$/.exec(id); return m ? [m[1], +m[2]] : [id, 1]; }, slot = (p, n) => (n > 1 ? { ...p, id: `${p.id}~${n}`, of: p, sl: n } : p), slN = x => x.sl || 1;
// 진도율을 셀 수 있는 끝: 시험은 마지막 번호(total), 교재는 마지막 페이지(last, Haley). 교재 기록은 적은 쪽수의 마지막 숫자로 봐요
const endN = p => (isBook(p) ? p.last || 0 : p.total), pgN = r => +((String(r.page || '').match(/\d+/g) || []).pop() || 0), uOf = (p, r) => (isBook(p) ? (p.last && pgN(r) ? [pgN(r), pgN(r)] : null) : r.unit);
const rkey = r => `${r.pid}${r.sl ? '~' + r.sl : ''}_${r.date}`, xAt = (p, d) => XT.find(x => x.date === d && x.pid === (p.of || p).id && slN(x) === slN(p));
const byWhen = (a, b) => a.date.localeCompare(b.date) || slN(a) - slN(b);
const recsOf = id => { const pid = cut(id)[0]; return LV ? (LV.byP[pid] || []).slice() : Object.values(R).filter(r => r.pid === pid).sort(byWhen); };
const recAt = (p, d) => R[p.id + '_' + d];
const dtOn = d => DT.filter(t => t.date === d), dtPlan = (t, i) => ({ id: `dt${t.id}-${i}`, i, book: t.book, kind: 'dt', range: t.range, count: t.count, dt: t });
const lastDone = (p, d) => recsOf(p.id).filter(r => r.status === 'done' && !(r.sl && r.retest) && (LV ? !r.old : !r.retest) && (r.date < d || (r.date === d && slN(r) < slN(p))) && r.date >= p.base).pop(); // 예전 기록은 예전 진도표와 똑같이 재시험도 세요
// 같은 날 앞 시험을 아직 안 적었으면 그 범위까지 본 것으로 보고 다음 범위를 정해요
const before = (p, d) => { for (let n = slN(p) - 1; n > 0; n--) { const q = slot(p.of, n); if (!recAt(q, d) && !(xAt(q, d) || {}).rt && (xAt(q, d) || (n < 2 && due(q, d)))) return { unit: unitAt(q, d) }; if ((recAt(q, d) || {}).status === 'done' && !recAt(q, d).retest) return null; } return null; };
const rtUnit = (p, d) => (xAt(p, d) || {}).u || (lastDone(p, d) || {}).unit; // 재시험 범위. 한 번 더 넣은 재시험은 넣을 때 본 범위 그대로
// 그날 시험 범위: 기록이 있으면 그 범위, 없으면 마지막으로 본 시험 다음부터. adv가 step보다 작으면 겹쳐서 봐요 (4–5 다음 5–6)
function unitAt(p, d) {
  const r = recAt(p, d); if (r && r.status === 'done') return r.unit;
  const l = before(p, d) || lastDone(p, d); let a = l ? l.unit[0] + p.adv : p.start;
  if (l && p.total && (l.unit[1] >= p.total || a > p.total)) a = 1; // 끝까지 보면 처음부터 다시
  return [a, p.total ? Math.min(a + p.step - 1, p.total) : a + p.step - 1];
}
const fmtU = (p, [a, z]) => (p.titles ? (p.titles[a - 1] || '') + (z > a ? ` ~ ${p.titles[z - 1]}` : '') : `${p.label} ${a}${z > a ? `${z - a === 1 ? '/' : '~'}${z}` : ''}`.trim());
const unitTxt = (p, d) => { if (p.kind === 'dt') return p.range || p.book; const r = recAt(p, d); if (isBook(p)) return r && r.page ? r.page : '진도'; return fmtU(p, curU(p, d)); };
const isRt = (p, d) => { const r = recAt(p, d); return r && r.status === 'done' ? !!r.retest : !!(xAt(p, d) || {}).rt; };
const postponed = (p, d) => !isBook(p) && dtOn(d).some(t => t.sids.includes(p.i)); // 일일테스트를 보는 날은 진도를 다음 시험일로 넘겨요
const due = (p, d) => p.days.includes(dow(d)) && d >= p.from && !offName(d) && !postponed(p, d) && !(p.total && p.start > p.total && !lastDone(p, d));
const onDay = (s, d) => act1(s).flatMap(p => [1, 2, 3, 4, 5].map(n => slot(p, n)).filter(q => recAt(q, d) || xAt(q, d) || (q === p && due(p, d))));
const nextDate = (p, d) => { if (p.from > d) d = p.from; for (let n = 0; n < 90; n++, d = add(d, 1)) if (due(p, d) && !recAt(p, d)) return d; return ''; };
const missed = () => ST.flatMap(s => act1(s).flatMap(p => { const o = []; for (let d = [p.base || NOW, p.from, add(NOW, -21)].sort().pop(); d < NOW; d = add(d, 1)) if (due(p, d) && !recAt(p, d)) o.push([s, p, d]); return o; })).sort((a, b) => a[2].localeCompare(b[2]));
/* ── 회독 (Haley) ── 끝까지 본 다음 시험부터 다음 회독이에요. p.laps: 진도 설정에서 직접 바꾼 회독 [{ d: 그날부터, n: 회독 }]
   laps(p).now = 지금 회독, .of(기록) = 그 기록의 회독, laps(p, d) = d날 시험의 회독 */
function laps(p, d = '9999-12-31') {
  p = p.of || p; const of = new Map(), M = [...(p.laps || [])].sort((a, b) => a.d.localeCompare(b.d)); let n = 1, l = null, q = 0;
  const N = endN(p), end = () => !!(l && N && l[1] >= N), mark = to => { for (; q < M.length && M[q].d <= to; q++) { n = M[q].n; l = null; } };
  for (const r of recsOf(p.id)) { if (r.date > d) break; mark(r.date);
    const u = uOf(p, r); if (r.status === 'done' && !r.retest && !r.old && u) { if (end() && (u[0] < l[0] || (u[0] === l[0] && l[0] === 1))) n++; l = u; of.set(rkey(r), n); }
    else of.set(rkey(r), n + (end() && !r.retest && !r.old ? 1 : 0)); }
  mark(d); return { now: n + (end() && !p.done ? 1 : 0), of: r => of.get(rkey(r)) || 1 };
}
const lapOn = (p, d) => { if (p.kind === 'dt') return 1; const r = recAt(p, d), L = laps(p, d); return r ? L.of(r) : L.now; };
const lapTxt = (p, r) => { if (!p || p.kind === 'dt') return ''; const L = laps(p); return L.now > 1 ? L.of(r) + '회독 ' : ''; }; // 기록에서는 두 번 넘게 하는 교재에만 1회독부터 적어요
const prog = p => { if (isBook(p)) { const r = recsOf(p.id).filter(r => r.status === 'done' && !r.old && pgN(r) && r.date >= p.base).pop(), at = r ? pgN(r) : 0, done = at >= p.last && !p.done ? 0 : Math.min(at, p.last); return { pct: pct(done, p.last), at: done, lap: laps(p).now }; }
  const l = lastDone(p, '9999-12-31'), end = l && l.unit[1] >= p.total, done = end ? (p.done ? p.total : 0) : l ? l.unit[1] : unitAt(p, '9999-12-31')[0] - 1; return { pct: p.total ? pct(done, p.total) : '', lap: laps(p).now }; }; // 끝까지 보면 다음 회독 0%부터
const setRec = (p, d, v) => { const old = recAt(p, d), rt = isRt(p, d), L = rt && rtUnit(p, d);
  R[p.id + '_' + d] = { pid: (p.of || p).id, ...(p.of ? { sl: p.sl } : {}), i: p.i, date: d, unit: p.kind === 'dt' ? [0, 0] : old && old.status === 'done' ? old.unit : L || unitAt(p, d), retest: rt, ...v }; };
const resTxt = (p, r) => (!r ? '' : r.status === 'absent' ? '결석' : isBook(p) ? (r.page ? '완료' : '함') : r.total === undefined ? r.sc || '봄' : `-${r.wrong} / ${r.total}`);
const rate = rs => { const w = rs.filter(r => r.status === 'done' && r.total), t = w.reduce((a, r) => a + r.total, 0), x = w.reduce((a, r) => a + r.wrong, 0); return { t, x, pct: t ? pct(t - x, t) : '-' }; };

/* ── 시험 전체 개수를 Words에서 가져오기 (Haley) ──
   교재를 Words 책과 이어서, 그날 볼 유닛에 든 단어(문장) 수를 세요. p.wb: Words 책 번호, ''이면 가져오지 않음, 없으면 이름이 같은 책을 저절로 찾아요 */
let WC = null; const flatN = v => String(v || '').replace(/\s/g, '').toLowerCase();
const wcBooks = () => WC || (WC = D.books.map(b => { const c = D.cats.find(x => x.id === b.categoryId), name = [c && c.name, b.group, b.name].filter(Boolean).join(' '); return { id: b.id, name, key: flatN(name), sets: D.sets.filter(x => x.bookId === b.id).sort((x, y) => (x.order || 0) - (y.order || 0)) }; }).filter(b => b.sets.length));
const linkOf = p => { if (!p || isBook(p) || p.kind === 'dt' || p.wb === '') return null;
  const L = wcBooks(), same = b => p.titles && b.sets.length === p.titles.length && b.sets.every((x, q) => x.title === p.titles[q]), b = p.wb ? L.find(b => b.id === p.wb) : L.find(b => b.key === flatN(p.book)) || L.find(same); return b && b.sets.some(x => (x.type === 'sentence') === (p.kind === 'sentence')) ? b : null; };
// 유닛 찾기: Words 책으로 넣은 교재는 세트 이름으로, 직접 적은 교재는 세트 이름의 번호로(UNIT 05 → 5). 번호가 없거나 겹치면 순서대로
const wCount = (p, [a, z]) => { const b = linkOf(p); if (!b) return null;
  const S = b.sets.filter(x => (x.type === 'sentence') === (p.kind === 'sentence')), no = S.map(x => +(String(x.title).match(/\d+/g) || []).pop()), byNo = no.every(n => n > 0) && new Set(no).size === no.length; let n = 0;
  for (let q = a; q <= z; q++) { const s = p.titles ? S.find(x => x.title === p.titles[q - 1]) : byNo ? S[no.indexOf(q)] : S[q - 1]; if (!s || !(s.words || []).length) return null; n += s.words.length; } return n; };
const curU = (p, d) => { const r = recAt(p, d), x = xAt(p, d); return (x && x.rt && !(r && r.status === 'done') && rtUnit(p, d)) || unitAt(p, d); };
const wcAt = (p, d) => (p.kind === 'dt' || isBook(p) ? null : wCount(p, curU(p, d))), cntOf = (p, d) => wcAt(p, d) ?? p.count ?? '';

// 예시 교재와 지난 기록
const mkPlan = (i, v) => ({ id: `${i}p${ST[i].books.length}`, i, kind: 'word', label: 'UNIT', start: 1, step: 1, adv: 1, total: 0, count: 30, days: ST[i].days, base: NOW, from: NOW, ...v });
ST.forEach((s, i) => { s.books = [];
  const list = [s.test && { book: s.test[0], label: s.test[1], total: s.test[3], at: s.test[2] }, i === 3 && { book: '초등 영어 문장 쓰기', kind: 'sentence', label: 'Lesson', total: 24, count: 10, step: 2, adv: 1, at: 4 }, [0, 2, 4, 6, 10].includes(i) && { book: '중학 영작 기본', kind: 'sentence', label: 'Lesson', total: 30, count: 10, step: 2, adv: 1, at: 5 + i }, i === 7 && { book: '리딩튜터 기본', kind: 'book', last: 120, at: 1 }, [1, 16].includes(i) && { book: '그래머 존 중등 기본', label: 'UNIT', total: 3, count: 16, at: 2, ...(i === 1 ? { again: 4 } : {}) }].filter(Boolean);
  for (const { at, again, ...v } of list) { const p = mkPlan(i, v), ds = []; for (let d = wday(NOW, -1); ds.length < (i === 3 ? 12 : 9); d = add(d, -1)) if (p.days.includes(dow(d)) && !HOL[d]) ds.unshift(d);
    const marks = ds.map((d, q) => { const b = q - (ds.length - 5), v = b >= 0 ? s.past[b] : [2, 4, 1, 3, 5, 2, 0][(q + i) % 7]; return (i === 6 && q === 7) || (i === 1 && q === 6) ? undefined : v; }).map(v => (p.kind === 'sentence' ? (v === undefined ? v : Math.min(3, v)) : v));
    if (again) { p.from = p.base = ds[ds.length - again]; p.start = ((at - 1 - again) % p.total + p.total) % p.total + 1; s.books.push(p); ds.slice(-again).forEach((d, q) => setRec(p, d, { status: 'done', total: +p.count, wrong: [1, 3, 0, 2][q % 4] })); continue; } // 두 번째로 하는 교재 예시
    const n = marks.filter(v => typeof v === 'number').length; p.from = p.base = ds[0]; p.start = Math.max(1, at - n * p.adv); s.books.push(p); if (at - n * p.adv < 1) marks.fill(undefined, 0, n - at + 1), p.from = p.base = ds[n - at + 1] || NOW;
    ds.forEach((d, q) => { const v = marks[q]; if (v === undefined || d < p.from) return; setRec(p, d, v === null ? { status: 'absent' } : isBook(p) ? { status: 'done', page: `~${20 + q * 6}p` } : { status: 'done', total: +p.count, wrong: v }); }); } });

/* ── Mbest 진도 (예전 "엠베스트 진도 기록"과 같은 규칙) ──
   과목 u: { id, i(학생), sub, course, kind:'l' 강의|'t' 수업, total, unit(직접 적은 단위: 강, p, Unit …), slots:{요일:시간}, mem, prob, memN, probN, from, done }
   기록 M['과목_날짜']: { uid, i, date, lec:'13' 또는 '5~6', mem, prob, memo, abs } / ONE['과목_날짜']: 'out' 하루만 빼기, 'in' 하루만 넣기 */
const M = {}, ONE = {}, SUBS = ['국어', '영어', '수학', '사회', '역사', '과학'];
const mAt = (u, d) => M[u.id + '_' + d], mRecs = id => LV ? (LV.byU[id] || []).slice() : Object.values(M).filter(r => r.uid === id).sort((a, b) => a.date.localeCompare(b.date)), subj = id => ST.flatMap(s => s.sb).find(u => u.id === id);
const mDue = (u, d) => (dow(d) in u.slots || (u.fd || []).includes(dow(d))) && d >= u.from && !offName(d, 'm');
const mOn = (s, d) => s.sb.filter(u => mAt(u, d) || (!u.done && (ONE[u.id + '_' + d] === 'in' || (mDue(u, d) && ONE[u.id + '_' + d] !== 'out'))));
const nums = t => { const o = []; for (const m of String(t || '').matchAll(/(\d+)(?:\s*[~\-–]\s*(\d+))?/g)) { const a = +m[1], b = +(m[2] || a); if (b >= a && b - a < 300) for (let n = a; n <= b; n++) o.push(n); } return o; };
const pack = ns => { const o = []; for (const n of [...new Set(ns)].sort((a, b) => a - b)) { const l = o[o.length - 1]; if (l && l[1] === n - 1) l[1] = n; else o.push([n, n]); } return o.map(([a, b]) => (a === b ? a : `${a}~${b}`)).join(', '); };
const plain = t => /^\d[\d\s,~\-–]*$/.test(t), isPg = u => /^(p|쪽|페이지)$/i.test(u.unit), pre = u => /^[a-z]{2,}/i.test(u.unit), cntU = (u, n) => (pre(u) ? `${u.unit} ${n}` : n + u.unit), totU = u => u.total + (pre(u) ? ' ' : '') + u.unit, lecTxt = (u, t) => (t && plain(t) ? cntU(u, t) : t || '');
const nOf = r => r.ns || nums(r.lec); // 적은 진도의 번호
const lastLec = (u, d) => { const r = mRecs(u.id).filter(r => r.date < d && !r.abs && nOf(r).length).pop(); return r ? Math.max(...nOf(r)) : 0; };
// 달성률: 강과 Unit은 들은 개수, 쪽은 가장 멀리 간 쪽. 처음 적은 번호보다 앞은 이미 들은 것으로 봐요
const mRate = u => { if (!u.total) return null; const set = new Set(); let first = 0; for (const r of mRecs(u.id)) { if (r.abs) continue; const L = nOf(r).filter(n => n > 0 && n <= u.total); if (!L.length) continue; first = first || Math.min(...L); L.forEach(n => set.add(n)); } for (let n = 1; n < first; n++) set.add(n); const n = isPg(u) ? Math.max(0, ...set) : set.size; return { n, pct: pct(n, u.total) }; };
const rateBar = u => { const r = mRate(u); return r ? pg(r.pct, `<span class="num">${r.n} / ${esc(totU(u))}</span>`, r.pct) : '<span class="mut sm">전체 분량 없음</span>'; };
const mk1 = { mem: '암기', prob: '문제' }, mkN = (u, k) => (u[k + 'N'] || '').trim() || mk1[k], wrote = r => !!r && !r.abs && !!(r.lec || r.mem || r.prob);
const oxs = (u, r) => ['mem', 'prob'].filter(k => r && r[k]).map(k => `<span class="ox ${r[k] === 'X' ? 'badt' : ''}" title="${esc(mkN(u, k))} ${r[k]}"><i>${esc(mkN(u, k))}</i>${r[k]}</span>`).join('');
const tmin = t => { const [h, m] = String(t).split(':'); return m === undefined ? 9999 : (+h < 9 ? +h + 12 : +h) * 60 + +m; }, tread = v => { const m = String(v).trim().match(/^(\d{1,2})(?:\s*[:시]\s*(\d{1,2}|반)?\s*분?)?$/); if (!m) return ''; const n = m[2] === '반' ? 30 : +(m[2] || 0); return +m[1] > 0 && +m[1] < 24 && n < 60 ? `${+m[1]}:${pad(n)}` : ''; };
const mTime = (s, d) => mOn(s, d).map(u => u.slots[dow(d)]).filter(Boolean).sort((a, b) => tmin(a) - tmin(b))[0] || s.time;
const mSubj = (i, v) => ({ id: `m${i}s${ST[i].sb.length}`, i, sub: '수학', course: '', kind: 'l', total: 0, unit: '강', slots: {}, mem: false, prob: false, memN: '', probN: '', from: NOW, done: false, ...v });
ST.forEach((s, i) => { s.sb = []; const list = s.mb.map(m => ({ sub: m[0], course: m[1], at: m[2], total: m[3], days: m[4], marks: m[5] })); if (i === 6) list.push({ sub: '수학', course: '개념 원리 중1', at: 5, total: 12, days: [3], marks: ['문제'], kind: 't', unit: 'Unit' });
  list.forEach(({ at, days, marks, ...v }, j) => { const u = mSubj(i, { ...v, mem: marks.includes('암기'), prob: marks.includes('문제'), slots: Object.fromEntries(days.map(q => [q, s.time])) }); s.sb.push(u); let n = at;
    for (let d = wday(NOW, -1), q = 0; n > 0 && q < 14; d = add(d, -1)) { u.from = d; if (!days.includes(dow(d)) || HOL[d]) continue; if (i === 5 && !q++) continue; const r = { uid: u.id, i, date: d, lec: '', mem: '', prob: '', memo: '' }; M[u.id + '_' + d] = r;
      if (i === 1 && q === 3) r.abs = true; else { r.lec = String(n--); if (u.mem) r.mem = q % 4 === 2 ? 'X' : 'O'; if (u.prob) r.prob = q % 4 === 1 ? 'X' : 'O'; if (i === 4 && j && q === 1) r.memo = '연표 다시 외우기'; } q++; } }); });

const comes = () => ST.map((s, i) => [s, i]).filter(([s]) => s.days.includes(wd) || onDay(s, NOW).length || mOn(s, NOW).length).sort(([a], [b]) => a.time.localeCompare(b.time));
const here = comes();
const B = { tk: ['', ''], dl: null, st: null, bk: null, sub: { today: 0, wtest: 0, mbest: 0, hw: 0 }, hg: '', ho: false, ha: false,  ty: {}, cur: NOW, grade: '', byG: false, hp: 0, hs: 0, hb: '', at: null, d: null, by: 0, cls: here[0] ? here[0][0].cls : CLS[0][0], who: 4, mc: NOW, mm: '', mu: '', fresh: false };
// 오늘 기록 예시: 몇 명은 끝냈고, 한 명은 결석이에요
here.forEach(([s, i], q) => { if (HOL[NOW] || ![0, 1, 2, 4, 6].includes(q)) return; const out = q === 6;
  if (s.books[0]) setRec(s.books[0], NOW, out ? { status: 'absent' } : { status: 'done', total: 30, wrong: [2, 0, 1, 0, 3][q] }); const u = q !== 1 && s.sb.find(u => mDue(u, NOW));
  if (u) M[u.id + '_' + NOW] = { uid: u.id, i, date: NOW, lec: out ? '' : String(lastLec(u, NOW) + 1), mem: u.mem && !out ? 'O' : '', prob: u.prob && !out ? 'O' : '', memo: '', ...(out ? { abs: true } : {}) }; });
// 적고 있는 값: 새로 적은 것 → 저장된 기록 → 미리 정한 전체 개수
const val = (p, d) => { const r = recAt(p, d) || {}; return { tot: r.total ?? cntOf(p, d), wr: r.wrong ?? '', pg: r.page || '', ...B.ty[p.id + '_' + d] }; };
// 보고 있는 날짜의 학년: 3월 1일마다 한 학년씩. 저장된 학년은 바꾸지 않고 보여 줄 때만 계산해요
const GL = ['초1', '초2', '초3', '초4', '초5', '초6', '중1', '중2', '중3', '고1', '고2', '고3', '졸업'], syOf = d => +d.slice(0, 4) - (d.slice(5, 7) < '03');
function gAt(s, d) {
  const t = syOf(d), n = t - syOf(NOW); if (!n) return s.grade;
  let g = s.grade, k = n; if (n < 0 && s.gy0 && s.gy0 <= t) { g = esc(s.g0); k = t - s.gy0; } // 지난 학년도: 그때 적어 둔 학년이 있으면 거기서부터
  if (k > 0 && /^예비[초중고]\d$/.test(g)) { g = g.slice(2); k--; }
  const i = GL.indexOf(g); return i < 0 || !k ? g : GL[Math.max(0, Math.min(GL.length - 1, i + k))];
}
const meta = (s, d = NOW) => `${gAt(s, d)}, ${s.cls}`;
const hl = (on, abs, k = '') => `class="mk ${k}" data-s="${abs ? 'abs' : on ? 'on' : ''}"`;
// 과목마다 다른 색. 예전 진도 기록에서 쓰던 순서와 비슷하게, 탭 색과 어울리는 옅은 색으로
const SJ = { 국어: ['#ffcfc4', '#e0705a'], 영어: ['#dccdf5', '#8c69c9'], 수학: ['#c5dcf6', '#4b85c8'], 사회: ['#ffcb94', '#d97a1e'], 역사: ['#f8e39a', '#b98d00'], 과학: ['#cbe6b3', '#5e9a34'] };
const sj = n => `style="--mark:${(SJ[n] || ['#e6e3dc', '#77736b'])[0]};--sd:${(SJ[n] || ['#e6e3dc', '#77736b'])[1]}"`, sjb = n => `<b class="sj" ${sj(n)}>${n}</b>`;
// 과목 아이콘: 색을 칠한 이름표
const bdg = n => `<span class="bdg" ${sj(n)}>${n}</span>`;
const pg = (p, l, r = '') => `<div class="pg" style="--p:${p}"><span class="grow">${l}</span><span class="num">${r}</span></div>`;
const seg = (tab, names) => `<div class="tseg" role="group" aria-label="하위 메뉴">${names.map((n, i) => `<button data-a="bd-sub" data-v="${tab}" data-i="${i}" aria-pressed="${B.sub[tab] === i}">${n}</button>`).join('')}</div>`;
const segs = tab => seg(tab, { today: ['학년별', '선생님별'], wtest: ['오늘 시험', '진도 설정', '기록'], mbest: ['진도', '과목 설정', '수업', '기록'], hw: ['학생별', '숙제별'] }[tab]);
const esc = v => String(v ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
let EX = '<p class="exnote">예시 화면이에요. 눌러 볼 수 있지만 지어낸 학생이고, 새로고침하면 기록이 처음으로 돌아가요.</p>';
const CHEV = d => `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
// 제목의 주차·날짜를 누르면 이번 주와 오늘로 돌아와요. 다른 주나 요일을 볼 때는 밑줄로 알려 줘요
const home = (t, away, i = 0) => `<button class="homeb" data-a="bd-home" data-i="${i}" ${away ? 'data-away' : ''} title="누르면 이번 주, 오늘로 돌아와요">${t}</button>`;
const top = (h, p, extra = '') => `<div class="band"><h1>${h}</h1><p role="status">${p}</p>${extra}</div>${EX}`;

// 전체를 먼저, 틀림을 다음에. 빈 칸에는 이름만 연하게, 숫자를 적으면 숫자만 보여요
const numIn = (v, ch, name, i, p) => (isBook(p) ? [['pg', '진도', '진도 쪽수']] : [['tot', '전체', '전체 개수'], ['wr', '틀림', '틀린 수']]).map(([k, t, l]) => `<label class="nin"><input class="num" inputmode="numeric" maxlength="${k === 'pg' ? 6 : 3}" data-ch="${ch}" data-id="${i}" data-b="${p.id}" data-k="${k}" value="${esc(v[k])}" placeholder="${t}" aria-label="${name} ${esc(p.book)} ${l}"></label>`).join('');
// Today: 학생마다 한 줄, Test · Mbest · 숙제(Haley가 고른 보완 시안 1번: 줄 맨 앞에 체크 네모, 끝나면 색 체크). 없으면 칸을 비워요
const CK = '<span class="bx" aria-hidden="true"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 5 5 9-11"/></svg></span>';
const tcell = (go, on, abs, book, unit, res, say) => { const t = go ? 'button' : 'div';
  return `<${t} class="tc" data-s="${abs ? 'abs' : on ? 'on' : ''}" ${go ? `data-a="bd-open" ${go}` : 'role="group"'} aria-label="${say}">${abs ? CK.replace('m5 12.5 5 5 9-11', 'M6.5 6.5l11 11M17.5 6.5l-11 11') : CK}<span class="lf"><b class="num">${unit}</b><span class="nm" title="${esc(book)}">${esc(book)}</span></span><span class="rs num">${res}</span></${t}>`; };
const me = s => (D.students || []).find(x => (LV ? x.id === s.uid : x.name === s.name));
const own = s => LV ? s.tch : ((D.students || []).find(x => x.name === s.name) || {}).teacher || '';   // 관리에서 학생에게 따로 적은 선생님
const tOf = s => own(s) || ((D.classes || []).find(c => c.name === s.cls) || {}).teacher || (CLS.find(c => c[0] === s.cls) || [])[1] || '';
/* ── 숙제 탭 (Haley) ── 학원앱(ilovematestudy)에서 낸 숙제를 읽기만 해요(app.js의 hwApp). 학생은 이름으로 찾아요.
   HW.data: { hw: [{ id, title, kind, given 낸 날, due 마감, mat 앱 자료 번호, rows: [{ name, done, day, low }] }], students: [{ name, grade }] }
   HW.rep: { 자료 번호: { st: 'wait'|'ok'|'err', rows: [{ name, first: { score, took, wrong[] }, retries, done, left }] } } — 학원앱의 시험 리포트. 창을 열 때만 받아 와요 */
const HW = { on: false, busy: false, err: '', data: null, rep: {} }, nk = v => String(v || '').replace(/\s+/g, ''), hDay = v => String(v || '').slice(0, 10);
export const setHw = ({ close, ...v }) => { Object.assign(HW, v); if (close && B.dl && B.dl.t === 'hwk') B.dl = null; };
export const hwRep = () => HW.rep, hwOpen = () => !!B.dl && ['hws', 'hwn'].includes(B.dl.t);
const hToday = () => (LV ? iso(new Date()) : NOW);
// 관리 명단의 학년이 먼저, 명단에 없는 학생은 학원앱에 적힌 학년("1" → 고1, "중2")
function hGrade(name) { const s = ST.find(s => nk(LV ? (me(s) || s).name : s.name) === name); if (s) return s.grade; const g = String(((HW.data.students || []).find(x => nk(x.name) === name) || {}).grade || ''); return !g ? '' : /^\d$/.test(g) ? '고' + g : esc(g); }
// "단어 ①, 단어 ②"처럼 나눠 낸 숙제는 학원앱처럼 하나로 모아요
function hList() {
  const by = new Map(), from = add(hToday(), -14);
  for (const x of (HW.data && HW.data.hw) || []) { const t = String(x.title || ''), m = /\s*[\u2460-\u2473]\s*$/, f = m.test(t), g = hDay(x.given), due = hDay(x.due);
    if (!B.ha && g < from && !(due && due >= hToday())) continue;
    const base = f ? t.replace(m, '').replace(/\s*\([^)]*번\)/, '') : t, k = f ? [base, x.kind, x.due, x.memo, (x.groups || []).join(), (x.solo || []).join()].join('|') : 'i' + x.id;
    by.has(k) ? by.get(k).items.push(x) : by.set(k, { id: String(x.id), title: base, kind: String(x.kind || '숙제'), given: g, due, items: [x] }); }
  for (const h of by.values()) h.items.sort((a, b) => String(a.title).slice(-1).localeCompare(String(b.title).slice(-1)));
  return [...by.values()];
}
const hNames = h => [...new Map(h.items.flatMap(x => (x.rows || []).map(r => [nk(r.name), String(r.name)]))).entries()].map(([k, name]) => ({ k, name, grade: hGrade(k) })).filter(s => !B.hg || s.grade === B.hg).sort((a, b) => gRank(a.grade) - gRank(b.grade) || a.name.localeCompare(b.name, 'ko'));
// 한 학생이 그 숙제를 했는지: [종류, 글자]
function hState(h, k, items = h.items) { const rs = items.map(x => (x.rows || []).find(r => nk(r.name) === k)).filter(Boolean), n = rs.filter(r => r.done).length;
  if (!rs.length) return null; if (n === rs.length) return ['ok', '했어요']; if (h.due && h.due < hToday()) return ['no', n ? `${n}/${rs.length} 했어요` : '안 했어요'];
  return rs.some(r => !r.done && r.low != null) ? ['re', '다시 풀기'] : n ? ['re', `${n}/${rs.length} 했어요`] : ['', '아직']; }
const hTag = s => `<span class="hst" data-s="${s[0]}">${s[1]}</span>`, hWhen = h => (h.due ? `${short(h.due)}까지` : `${short(h.given)} 냄`);
function hwBoard() {
  const L = hList(), all = [...new Map(((HW.data && HW.data.hw) || []).flatMap(x => (x.rows || []).map(r => [nk(r.name), 1]))).keys()], G = [...new Set(all.map(hGrade))].filter(Boolean).sort((a, b) => gRank(a) - gRank(b)); if (B.hg && !G.includes(B.hg)) B.hg = '';
  const pick = (a, v, on, t) => `<button class="pickb" data-a="${a}" data-v="${v}" aria-pressed="${on}">${t}</button>`, byH = B.sub.hw === 1;
  const link = `<button class="b s" data-a="bd-hwk">${HW.err ? '학원앱 연결 확인' : HW.on ? '학원앱 연결' : '학원앱 연결하기'}</button>`;
  const bar = `<div class="tbar"><div class="optset" role="group" aria-label="학년">${['', ...G].map(g => pick('bd-hg', g, B.hg === g, g || '전체')).join('')}</div><span class="push two"></span>${byH ? '' : `<button class="b s" data-a="bd-ho" aria-pressed="${B.ho}">안 한 숙제만</button>`}<button class="b s" data-a="bd-ha" aria-pressed="${B.ha}">지난 숙제도 보기</button>${link}</div>`;
  if (!HW.data) return top('숙제', '학원앱에서 낸 숙제를 봐요.', segs('hw')) + `<div class="empty">${HW.busy || (HW.on && !HW.err) ? '학원앱에서 숙제를 불러오는 중이에요…' : `학원앱과 연결하면 선생님들이 낸 숙제가 여기에 나와요.<br><button class="b k" data-a="bd-hwk">학원앱 연결하기</button>`}</div>`;
  let n = 0, left = 0, body;
  if (byH) { const H = L.map(h => ({ h, S: hNames(h) })).filter(x => x.S.length).sort((a, b) => b.h.given.localeCompare(a.h.given)); n = H.length;
    body = H.length ? `<table class="t fit plt hwt"><thead><tr><th scope="col" style="width:40%">숙제</th><th scope="col" style="width:15%">낸 날</th><th scope="col" style="width:15%">마감</th><th scope="col" style="width:30%">한 학생</th></tr></thead><tbody>${H.map(({ h, S }) => { const d = S.filter(s => hState(h, s.k)[0] === 'ok').length; left += S.length - d;
      return `<tr class="grp"><th scope="row"><button class="g nmb" data-a="bd-hwn" data-v="${esc(h.id)}" title="누르면 이 숙제를 받은 학생이 모두 나와요">${esc(h.title)}</button><div class="mut sm">${esc(h.kind)}</div></th><td data-l="낸 날">${short(h.given)}</td><td data-l="마감">${h.due ? short(h.due) : ''}</td><td data-l="한 학생">${pg(pct(d, S.length), '', `${d}/${S.length}명`)}</td></tr>`; }).join('')}</tbody></table>` : ''; }
  else { const M = new Map(); for (const h of L) for (const s of hNames(h)) { const st = hState(h, s.k); if (st[0] !== 'ok') left++; if (B.ho && st[0] === 'ok') continue; (M.get(s.k) || M.set(s.k, { s, L: [] }).get(s.k)).L.push({ h, st }); }
    const S = [...M.values()].sort((a, b) => gRank(a.s.grade) - gRank(b.s.grade) || a.s.name.localeCompare(b.s.name, 'ko')); n = S.length;
    body = S.length ? `<table class="t fit plt hwt"><thead><tr><th scope="col" style="width:17%">학생</th><th scope="col" style="width:11%">학년</th><th scope="col" style="width:40%">숙제</th><th scope="col" style="width:16%">마감</th><th scope="col" style="width:16%">했는지</th></tr></thead><tbody>${S.map(({ s, L }) => L.sort((a, b) => (a.st[0] === 'ok') - (b.st[0] === 'ok') || (a.st[0] === 'ok' ? b.h.given.localeCompare(a.h.given) : (a.h.due || '9').localeCompare(b.h.due || '9'))).map(({ h, st }, q) =>
      `<tr class="${q ? '' : 'grp'}"><th scope="row">${q ? `<span class="again">${esc(s.name)}</span>` : `<button class="g nmb" data-a="bd-hws" data-v="${esc(s.k)}" title="누르면 이 학생의 숙제를 모두 봐요">${esc(s.name)}</button>`}</th><td data-l="학년">${q ? `<span class="again">${s.grade}</span>` : s.grade}</td><td data-l="숙제"><button class="g hnm" data-a="bd-hwn" data-v="${esc(h.id)}" title="누르면 이 숙제를 받은 학생이 모두 나와요">${esc(h.title)}</button></td><td data-l="마감">${h.due ? short(h.due) : ''}</td><td data-l="했는지">${hTag(st)}</td></tr>`).join('')).join('')}</tbody></table>` : ''; }
  return top('숙제', byH ? `숙제 ${n}개, 아직 안 한 것이 <b>${left}개</b> 있어요.` : `안 한 숙제가 <b>${left}개</b> 있어요. 이름이나 숙제를 누르면 자세히 나와요.`, segs('hw')) + bar + (body ? `<div class="tscroll">${body}</div>` : `<div class="empty">${B.ho && !byH ? '안 한 숙제가 없어요.' : B.ha ? '낸 숙제가 없어요.' : '최근 2주 동안 낸 숙제가 없어요.'}</div>`);
}
// 리포트 창: 학생 한 명의 숙제 모두(hws)나 한 숙제를 받은 학생 모두(hwn). 첫 점수·걸린 시간·틀린 문항·다시 풀기·지금 상태
const hMats = () => { const o = B.dl, xs = o.t === 'hwn' ? (hItem(o) ? [hItem(o)] : []) : hList().filter(h => h.items.some(x => (x.rows || []).some(r => nk(r.name) === o.k))).flatMap(h => h.items); return [...new Set(xs.map(x => x.mat).filter(Boolean).map(String))]; };
const hOf = o => hList().find(h => h.id === o.id), hItem = o => { const h = hOf(o); return h && (h.items[o.q] || h.items[0]); };
function hRow(h, x, k) { // 칸 다섯 개
  const st = hState(h, k, [x]) || ['', '아직']; if (!x.mat) return `<td class="mut" colspan="4">학생이 직접 체크하는 숙제예요</td><td data-l="지금">${hTag(st)}</td>`;
  const c = HW.rep[x.mat], r = c && c.rows && c.rows.find(r => nk(r.name) === k), f = r && r.first;
  if (!c || (c.st === 'wait' && !c.rows)) return `<td class="mut" colspan="4">불러오는 중…</td><td data-l="지금">${hTag(st)}</td>`;
  if (!c.rows) return `<td class="mut" colspan="4">불러오지 못했어요</td><td data-l="지금">${hTag(st)}</td>`;
  if (!f) return `<td data-l="첫 점수"></td><td data-l="걸린 시간"></td><td data-l="틀린 문항"></td><td data-l="다시 풀기"></td><td data-l="지금">${hTag(st)}</td>`;
  const w = f.wrong || [], now = !w.length ? ['ok', '다 맞음'] : r.done ? ['ok', '다 고침'] : r.retries ? ['re', '다시 푸는 중'] : ['', '다시 안 풂'];
  return `<td data-l="첫 점수"><b class="num">${f.score == null ? '-' : esc(f.score) + '점'}</b></td><td data-l="걸린 시간">${esc(f.took || '-')}</td><td data-l="틀린 문항">${w.length ? `<div>${esc(w.join(', '))} <span class="mut sm">${w.length}개</span></div>` : '없음'}</td><td data-l="다시 풀기">${r.retries ? esc(r.retries) + '번' : ''}</td><td data-l="지금"><div>${hTag(now)}${!r.done && r.retries && r.left ? `<div class="mut sm">남은 문항 ${esc(r.left)}</div>` : ''}</div></td>`; }
function hwRepDialog() {
  const o = B.dl, one = o.t === 'hwn', h = one && hOf(o), x = one && hItem(o), bad = hMats().some(m => (HW.rep[m] || {}).st === 'err');
  const cols = (a, b, w) => `<thead><tr><th scope="col" style="width:${w[0]}%">${a}</th>${b ? `<th scope="col" style="width:${w[1]}%">${b}</th>` : ''}${['첫 점수', '걸린 시간', '틀린 문항', '다시 풀기', '지금'].map((t, i) => `<th scope="col" style="width:${w[i + 2]}%">${t}</th>`).join('')}</tr></thead>`;
  let t, sub, body;
  if (one) { if (!h) return shell('숙제', '', '<p class="w">이 숙제를 찾지 못했어요. 학원앱에서 내렸을 수 있어요.</p>', '<button class="b" data-a="bd-close">닫기</button>');
    t = esc(h.title); sub = [esc(h.kind), h.due && `${short(h.due)}까지`].filter(Boolean).join(', ');
    const S = hNames({ items: [x] }).map(s => [s, hState(h, s.k, [x])]);
    body = (h.items.length > 1 ? `<div class="optset" role="group" aria-label="나눠 낸 숙제">${h.items.map((y, q) => `<button class="pickb" data-a="bd-hwq" data-v="${q}" aria-pressed="${y === x}">${esc(y.title)}</button>`).join('')}</div>` : '')
      + `<table class="t fit plt hwt">${cols('학생', '학년', [15, 9, 12, 14, 23, 12, 15])}<tbody>${S.map(([s]) => `<tr class="grp"><th scope="row"><button class="g nmb" data-a="bd-hws" data-v="${esc(s.k)}">${esc(s.name)}</button></th><td data-l="학년">${s.grade}</td>${hRow(h, x, s.k)}</tr>`).join('')}</tbody></table>`; }
  else { const L = hList().filter(h => h.items.some(x => (x.rows || []).some(r => nk(r.name) === o.k))).sort((a, b) => b.given.localeCompare(a.given)); let nm = '';
    const rows = L.flatMap(h => h.items.map(x => { const r = (x.rows || []).find(r => nk(r.name) === o.k); if (!r) return ''; nm = nm || String(r.name);
      return `<tr class="grp"><th scope="row"><button class="g hnm" data-a="bd-hwn" data-v="${esc(h.id)}" data-q="${h.items.indexOf(x)}">${esc(x.title)}</button><div class="mut sm">${hWhen(h)}</div></th>${hRow(h, x, o.k)}</tr>`; }));
    t = esc(nm); sub = hGrade(o.k); body = `<table class="t fit plt hwt">${cols('숙제', '', [27, 0, 12, 14, 21, 11, 15])}<tbody>${rows.join('')}</tbody></table>`; }
  return shell(t, sub, `<div class="hwrep">${body}</div>`, `${bad ? '<button class="b" data-a="bd-hwrr">다시 불러오기</button>' : ''}${o.back ? '<button class="b" data-a="bd-hwb">뒤로</button>' : ''}<button class="b" data-a="bd-close">닫기</button>`);
}
// 예시 숙제
const exHw = () => { const row = (name, done = false, more = {}) => ({ name, done, day: done ? add(NOW, -1) : '', score: '', ...more }), x = (id, title, kind, rows, due = 2, given = -2, mat = '') => ({ id, title, kind, given: add(NOW, given), due: due === null ? '' : add(NOW, due), rows, mat });
  return { students: [{ name: '남예준', grade: '1' }], hw: [x('h1', '관계대명사 문제', '숙제', [row('김서연', true), row('노은결', true), row('한예린', true), row('조은호', false, { low: 60 }), row('배하람')], 1, -3, 'g1'), x('h2', '영어 독해 3강', '숙제', [row('백시우', true), row('류이든', true), row('서도현'), row('남예준')], 3, -2, 'g2'), x('h3', '복습북 3과 1~4쪽', '복습북', [row('문가온', true), row('정유나', true), row('신재윤'), row('박지호')]), x('h4', '본문 빈칸 ①', '과제', [row('배하람', true), row('도하윤', true), row('임채원', true)], -1, -6, 'g3'), x('h5', '본문 빈칸 ②', '과제', [row('배하람'), row('도하윤', true), row('임채원')], -1, -6, 'g4'), x('h6', '분사구문 확인', '숙제', [row('김서연', true), row('노은결', true)], -30, -34, 'g5')] }; };
const exRep = () => { const r = (name, score, took, wrong, retries = 0, done = false, left = '') => ({ name, first: { score, took, wrong }, retries, done, left }), ok = (...rows) => ({ st: 'ok', rows });
  return { g1: ok(r('김서연', 90, '12분 20초', ['4', '9'], 1, true), r('노은결', 75, '15분 3초', ['2', '6', '7', '11', '18'], 1, false, '7, 11'), r('한예린', 100, '10분 41초', []), r('조은호', 60, '6분 12초', ['1', '3', '4', '8', '9', '12', '15', '20'])), g2: ok(r('백시우', 80, '21분 8초', ['3', '5'], 2, true), r('류이든', 70, '18분 30초', ['1', '4', '6'])), g3: ok(r('배하람', 85, '9분 5초', ['2', '7', '13'], 1, true), r('도하윤', 95, '11분 40초', ['16'], 1, true), r('임채원', 65, '7분 22초', ['1', '5', '6', '9', '10', '14', '17'])), g4: ok(r('도하윤', 90, '12분 2초', ['3', '8'])), g5: ok(r('김서연', 80, '14분', ['2', '5', '6', '10'], 1, true), r('노은결', 85, '13분 9초', ['4', '5', '12'])) }; };
Object.assign(HW, { on: true, data: exHw(), rep: exRep() });
const DV = '<i class="dv"></i>'; // 한 칸에 두 개면 사이에 줄
function todayBoard() {
  const c = { t: [0, 0], m: [0, 0] }, byT = B.sub.today === 1, key = s => (byT ? tOf(s) || '선생님 없음' : s.grade), all = comes(); // 기본은 학년별
  const keys = [...new Set(all.map(([s]) => key(s)))].sort((a, b) => (byT ? a.localeCompare(b, 'ko') : gRank(a) - gRank(b))), pick = keys.includes(B.tk[+byT]) ? B.tk[+byT] : '';
  const now = all.filter(([s]) => !pick || key(s) === pick).sort(([a], [b]) => keys.indexOf(key(a)) - keys.indexOf(key(b)) || a.time.localeCompare(b.time)), rows = now.map(([s, i], q) => {
    const first = !q || key(now[q - 1][0]) !== key(s);
    const test = onDay(s, NOW).map(p => { const r = recAt(p, NOW), ab = r && r.status === 'absent', u = esc(unitTxt(p, NOW)); c.t[1]++; if (r) c.t[0]++;
      return tcell(`data-id="${i}" data-v="t${p.id}"`, r, ab, p.book, u, r ? scTxt(p, r) : '', `${s.name} Test ${esc(p.book)} ${u}, ${r ? scTxt(p, r) : '기록하기'}`); }).join(DV);
    const mbs = mOn(s, NOW).map(u => { const r = mAt(u, NOW), ab = !!(r && r.abs), on = wrote(r), l = lastLec(u, NOW); c.m[1]++; if (on || ab) c.m[0]++;
      return tcell(`data-id="${i}" data-v="m${u.id}"`, on, ab, u.course, `${u.sub} ${on ? esc(lecTxt(u, r.lec)) : l ? `<span class="was">지난 ${esc(cntU(u, l))}</span>` : ''}`, ab ? '결석' : on ? oxs(u, r) : '', `${s.name} Mbest ${u.sub} ${esc(u.course)}, ${ab ? '결석' : on ? esc(lecTxt(u, r.lec)) : '기록하기'}`); }).join(DV);
    return `<tr class="${first ? 'grp' : ''}"><td class="ti ${first ? '' : 'again'}" ${first ? `rowspan="${now.filter(([x]) => key(x) === key(s)).length}"` : ''}>${esc(key(s))}</td><th scope="row"><b>${s.name}</b><span class="num">${byT ? s.grade + ' ' : ''}${s.time}</span></th>${[['k-test', 'Test', test], ['k-mbest', 'Mbest', mbs]].map(([k, n, x]) => `<td class="lane ${k}">${x ? `<span class="hd" aria-hidden="true">${n}</span><div class="cs">${x}</div>` : ''}</td>`).join('')}</tr>`;
  }).join('');
  const left = c.t[1] - c.t[0] + c.m[1] - c.m[0], head = (k, t) => `<th scope="col" class="lane ${k}"><span class="hd">${t}</span></th>`;
  return top(title, `${pick ? `${esc(pick)}${byT ? ' 선생님' : ''} 학생` : NOW === iso(new Date()) ? '오늘' : '이날'} ${now.length}명이 와요. ${left ? `기록할 것이 <b>${left}개</b> 남았어요.` : '모두 기록했어요.'}`, segs('today'))
    + (all.length ? `<div class="tbar"><div class="optset" role="group" aria-label="${byT ? '선생님' : '학년'} 고르기">${['', ...keys].map(k => `<button class="pickb" data-a="bd-tk" data-v="${esc(k)}" aria-pressed="${pick === k}">${esc(k) || '전체'}</button>`).join('')}</div></div>
    <div><table class="tdy"><thead><tr><th scope="col">${byT ? '선생님' : '학년'}</th><th scope="col">학생</th>${head('k-test', 'Test')}${head('k-mbest', 'Mbest')}</tr></thead><tbody>${rows}</tbody></table></div>` : '<div class="empty">오늘은 오는 학생이 없어요.</div>');
}

const kd = p => `<span class="kd">${KIND[p.kind]}</span>`;
const gRank = g => { const m = /^(예비)?(초|중|고)(\d)/.exec(g); return m ? { 초: 0, 중: 10, 고: 20 }[m[2]] + +m[3] - (m[1] ? .5 : 0) : 99; }, grades = (d = NOW) => [...new Set(ST.map(s => gAt(s, d)))].sort((a, b) => gRank(a) - gRank(b));
const byName = (a, b) => a.book.localeCompare(b.book, 'ko');
const allOn = d => [...ST.map((s, i) => [s, i]).sort(([a], [b]) => a.time.localeCompare(b.time)).flatMap(([s, i]) => onDay(s, d).sort(byName).map(p => [s, i, p]))];
const dtRows = d => dtOn(d).map(t => [t, t.sids.map(i => [ST[i], i, dtPlan(t, i)])]);
const CSVB = (v, more = '') => `<button class="b s" data-a="bd-${v}" ${more}>`;
function testBoard() {
  const sub = B.sub.wtest, tabs = segs('wtest');
  return [dayView, planView, monthView][sub](tabs);
}
// 선생님 색: [선, 이름표 바탕]
const mkTC = () => Object.fromEntries([...new Set((LV ? ST.map(s => s.tch) : CLS.map(c => c[1])).filter(Boolean))].map((n, i) => [n, [['#f5cf3d', '#fdf0b8'], ['#86a6f0', '#d7e2fc'], ['#ad8fe6', '#e6dcfa']][i % 3]]));
let TC = mkTC();
const tcol = s => TC[own(s) || (CLS.find(c => c[0] === s.cls) || [])[1]] || ['#a8a8a0', '#ecece8'];
// 1. 하루 시험
function dayView(tabs) {
  const d = B.cur, L = allOn(d), G = dtRows(d), all = [...L, ...G.flatMap(g => g[1])], n = all.filter(([, , p]) => recAt(p, d)).length, off = offName(d), miss = missed().length;
  // 시험 한 칸. 기록하면 칸 앞의 선이 선생님 색으로, 결석이면 빨강으로 바뀌어요
  const inp = (s, i, p, k, t, l) => { const v = B.ty[p.id + '_' + d] || {}, r = recAt(p, d) || {}, w = k === 'tot' && wcAt(p, d); if (w) { t = w; l += `, 비워 두면 ${w}개`; } return `<input class="num" inputmode="numeric" maxlength="${k === 'pg' ? 6 : 3}" data-ch="bd-num" data-id="${i}" data-b="${p.id}" data-k="${k}" value="${esc(v[k] ?? { tot: r.total, wr: r.wrong, pg: r.page }[k] ?? (k === 'tot' ? cntOf(p, d) : ''))}" placeholder="${t}" aria-label="${s.name} ${esc(p.book)} ${l}" autocomplete="off">`; };
  const cell = ([s, i, p], lean, one) => { const r = recAt(p, d), l = !r && p.kind !== 'dt' && recsOf(p.id).filter(x => x.date < d).pop(), note = isRt(p, d) ? '재시험' : p.of ? '추가' : l && l.status === 'absent' ? '지난번 결석' : '', lap = lapOn(p, d);
    return `<div class="tsc" data-s="${r ? (r.status === 'absent' ? 'abs' : 'on') : ''}">${lean ? '' : `<span class="tsg" data-k="${p.kind}">${KIND[p.kind]}</span>`}<span class="tsn">${lean ? '' : `<span class="tsm" title="${esc(p.book)}">${esc(p.book)}</span>`}<span class="tsu"><b>${isBook(p) ? '' : esc(unitTxt(p, d))}</b>${lap > 1 ? `<i class="lapn">${lap}회독</i>` : ''}${note ? `<i>${note}</i>` : ''}</span></span>
      <span class="tsb">${isBook(p) ? inp(s, i, p, 'pg', '진도', '진도 쪽수') : inp(s, i, p, 'tot', '전체', '전체 개수') + inp(s, i, p, 'wr', '틀림', '틀린 수')}</span>${one ? (w => `<button class="tsab" data-a="bd-absl" data-v="${p.id}" data-k="one" aria-label="${s.name} ${esc(p.book)} ${w === '취소' ? '결석 취소' : w}"><u>${w}</u></button>`)(!r ? '결석' : r.status === 'absent' ? '취소' : '지우기') : ''}</div>`; }; // one: 결석과 지우기는 시험마다 따로 눌러요. 학생 한 줄 전체를 한 번에 바꾸는 버튼은 없어요(Haley). 교재별 보기에서는 줄 끝에 있어요
  const isAb = ([, , p]) => (recAt(p, d) || {}).status === 'absent', last = (q, f, n) => [...q.filter(x => !f(x)), ...q.filter(f).sort((a, b) => n(a) - n(b))], when = ([, , p]) => (recAt(p, d) || {}).n || 0; // 결석은 맨 아래로, 방금 누른 학생이 가장 끝
  // 한 줄: 이름, 시험(하나나 둘), 버튼. q의 빈 자리는 null
  const line = (q, lean, again) => { const x = q.filter(Boolean), [s, i] = x[0], ids = x.map(y => y[2].id).join(), some = x.some(y => (recAt(y[2], d) || {}).status === 'done'), all = x.every(y => recAt(y[2], d)), out = x.every(isAb);
    return `<div class="tsr ${x.length > 1 ? 'two' : ''}" style="--m:${tcol(s)[0]};--tt:${tcol(s)[1]}" data-s="${out ? 'abs' : all ? 'on' : ''}"><div class="tsh ${again ? 'again' : ''}"><b>${s.name}</b><small>${gAt(s, d)}</small></div><div class="tss">${q.map(y => (y ? cell(y, lean, !lean) : '<div class="tsc no"></div>')).join('')}</div>
      <button class="tsok" data-a="bd-recl" data-v="${ids}" aria-label="${s.name} ${all && some ? '수정' : '기록'}">${all && some ? '수정' : '기록'}</button>${lean ? `<button class="tsab" data-a="bd-absl" data-v="${ids}" aria-label="${s.name} ${some ? '지우기' : out ? '결석 취소' : '결석'}"><u>${some ? '지우기' : out ? '취소' : '결석'}</u></button>` : ''}</div>`; };
  // 학생별: 왼쪽은 단어, 오른쪽은 문장이나 교재. 시험이 셋 이상이면 다음 줄로
  const lines = q => { const w = q.filter(x => x[2].kind === 'word'), o = q.filter(x => x[2].kind !== 'word'), out = []; while (w.length || o.length) { let a = w.shift() || null, b = o.shift() || w.shift() || null; if (!a && o.length) [a, b] = [b, o.shift()]; out.push([a, b]); } return out; };
  const byStu = () => { const g = [...new Set(L.map(x => x[1]))].map(i => L.filter(x => x[1] === i)).sort(([[a]], [[b]]) => gRank(gAt(a, d)) - gRank(gAt(b, d)) || a.name.localeCompare(b.name, 'ko'));
    return `<div class="tsx" aria-hidden="true"><span>학생</span><div><span>단어</span><span>문장/교재</span></div><span class="rc">기록</span></div><div class="tsl">${last(g, q => q.every(isAb), q => when(q[0])).map(q => `<section>${lines(q).map((x, n) => line(x, false, n)).join('')}</section>`).join('')}</div>`; };
  const bookBox = (tag, name, sub, q, more = '') => `<section class="tsk" style="--tt:${tcol(q[0][0])[1]};--m:${tcol(q[0][0])[0]}"><div class="tsbh"><span class="tsg" data-k="${tag}">${KIND[tag]}</span><h2>${esc(name)}</h2><small>${sub}</small>${more}</div><div>${last(q, isAb, when).map(x => line([x], true)).join('')}</div></section>`;
  const groups = [...new Map(L.map(([, , p]) => [p.book + '|' + p.kind, p])).values()].sort(byName);
  const go = (v, t, c) => `<button class="wkb" data-a="bd-go" data-v="${v}" aria-label="${t}">${c}</button>`;
  return `<div class="band"><div class="wknav dnav">${go(-1, '전날', CHEV('m15 5-7 7 7 7'))}<h1><button class="homeb" data-a="bd-now" ${d === NOW ? '' : 'data-away'} title="누르면 오늘로 돌아와요">${long(d)}</button></h1>${go(1, '다음 날', CHEV('m9 5 7 7-7 7'))}</div>
      <p role="status">${off ? `${esc(off)}, 시험이 없는 날이에요.` : `시험 ${all.length}개 중 ${n}개를 기록했어요.`}</p>${tabs}</div>${EX}
    <div class="tbar"><div class="optset" role="group" aria-label="보기 방식">${['학생별', '교재별'].map((n, i) => `<button class="pickb" data-a="bd-by" data-v="${i}" aria-pressed="${B.by === i}">${n}</button>`).join('')}</div><div class="tslg">${Object.entries(TC).map(([n, c]) => `<span><i style="background:${c[0]}"></i>${n}</span>`).join('')}</div><span class="push two"></span>${miss ? `<button class="b s" data-a="bd-dl" data-v="miss">빠진 기록 <b class="badt">${miss}개</b></button>` : ''}<button class="b s" data-a="bd-dl" data-v="x">추가 시험 넣기</button><button class="b s" data-a="bd-dl" data-v="dt">일일테스트 넣기</button></div>`
    + '<div class="tsw">' + (G.length ? `<div class="tsl kk dtl">${G.map(([t, q]) => bookBox('dt', t.book, `${esc(t.range)} ${q.length}명`, q,  `<button class="tsab" data-a="bd-dl" data-v="dt" data-id="${t.id}">수정</button>`)).join('')}</div>` : '')
    + (!all.length ? `<div class="empty">${off ? '진도는 다음 시험일에 그대로 이어져요.' : '이날은 잡힌 시험이 없어요.'}</div>` : !L.length ? '' : B.by ? `<div class="tsl kk">${groups.map(g => { const q = L.filter(([, , p]) => p.book === g.book && p.kind === g.kind).sort((a, b) => unitAt(a[2], d)[0] - unitAt(b[2], d)[0]); return bookBox(g.kind, g.book, new Set(q.map(x => x[1])).size + '명', q); }).join('')}</div>` : byStu()) + '</div>';
}
// 2. 진도 설정
function planView(tabs) {
  let L = ST.map((s, i) => [s, i]).filter(([s]) => (!B.grade || s.grade === B.grade) && (!LV || s.books.length || s.tl.test)); if (B.byG) L = [...L].sort(([a], [b]) => gRank(a.grade) - gRank(b.grade) || a.name.localeCompare(b.name, 'ko'));
  const fin = L.flatMap(([s]) => s.books.filter(p => p.done).map(p => [s, p]));
  return top('학생별 진도 설정', '시험을 기록하면 다음 범위로 저절로 넘어가요.', tabs) + `<div class="tbar"><div class="optset" role="group" aria-label="학년">${['', ...grades()].map(g => `<button class="pickb" data-a="bd-grade" data-v="${g}" aria-pressed="${B.grade === g}">${g || '전체'}</button>`).join('')}</div><span class="push two"></span><button class="b s" data-a="bd-sort" aria-pressed="${B.byG}">학년순 정렬</button><button class="b s" data-a="bd-badd">여러 명에게 교재 추가</button></div>
    <div class="tscroll"><table class="t fit plt"><thead><tr><th scope="col" style="width:14%">학생</th><th scope="col" style="width:27%">교재</th><th scope="col" style="width:12%">요일</th><th scope="col" style="width:17%">다음 시험</th><th scope="col" style="width:21%">진행</th><th scope="col" style="width:9%"><span class="sr">수정</span></th></tr></thead><tbody>
    ${L.map(([s, i]) => (act1(s).length ? act1(s).sort(byName) : [null]).map((p, q) => { const g = p && endN(p) ? prog(p) : null, nd = p && nextDate(p, NOW);
      const btns = `<td class="r pe">${q ? '' : `<button class="b s" data-a="bd-ps" data-id="${i}" aria-label="${s.name} 교재와 진도 수정">수정</button>`}</td>`;
      const head = `<th scope="row"><span class="${q ? 'again' : ''}"><b class="sname">${s.name}</b><span class="mut sm bl">${meta(s)}</span></span></th>`;
      return p ? `<tr class="${q ? '' : 'grp'}">${head}<td data-l="교재"><div>${esc(p.book)}<div class="mut sm">${KIND[p.kind]}${p.titles ? ', Words 책' : ''}${isBook(p) && g ? `, ${g.at}/${p.last}p` : ''}${isBook(p) && !g && laps(p).now > 1 ? `, ${laps(p).now}회독` : ''}</div></div></td><td data-l="요일">${p.days.length === 5 ? '월–금' : p.days.map(d => DOW[d + 1]).join(', ')}</td><td data-l="다음 시험"><div><b class="num rg">${isBook(p) ? '진도' : nd ? esc(fmtU(p, unitAt(p, nd))) : '-'}</b><div class="mut sm">${nd ? short(nd) + (wCount(p, unitAt(p, nd)) ? `, ${wCount(p, unitAt(p, nd))}개` : '') : ''}</div></div></td><td data-l="진행">${g ? pg(g.pct, g.lap > 1 ? `<span class="sm">${g.lap}회독</span>` : '', g.pct) : isBook(p) ? `<span class="mut sm">${(recsOf(p.id).filter(r => r.page).pop() || {}).page || ''}</span>` : '<span class="mut sm">마지막 번호 없음</span>'}</td>${btns}</tr>`
        : `<tr class="grp">${head}<td colspan="4"><span class="mut">진행 중인 교재가 없어요.</span></td>${btns}</tr>`; }).join('')).join('')}</tbody></table></div>
    ${fin.length ? `<h2 class="bh">끝낸 교재</h2>${fin.map(([s, p]) => `<div class="calrow"><b>${s.name}</b><span>${esc(p.book)} (${KIND[p.kind]})</span><button class="g" data-a="bd-redo" data-v="${p.id}">다시 하기</button></div>`).join('')}` : ''}`;
}
// 3. 기록: 위에는 반 전체 표(시험 본 날을 다섯 날씩), 아래에는 고른 학생의 교재별 기록
const scTxt = (p, r) => (r && r.status === 'done' && !isBook(p) && r.total !== undefined ? `${r.total - r.wrong}/${r.total}` : resTxt(p, r)); // 기록에서는 맞은 개수/전체 수 (Haley)
const recCell = (p, r) => `<div class="rc1"><span class="kd" data-k="${p.kind}">${KIND[p.kind]}</span><b class="num grow" title="${esc(p.book)}">${r && r.retest ? '재 ' : ''}${esc(p.kind === 'dt' ? p.range || p.book : isBook(p) ? (r && r.page) || '' : r && r.status === 'done' ? fmtU(p, r.unit) : '')}</b><span class="num ${r ? (r.status === 'absent' ? 'absb' : '') : 'mut'}">${r ? (r.status !== 'absent' && isBook(p) ? '' : scTxt(p, r)) : '기록 전'}</span></div>`;
const stuRecs = i => LV ? (LV.byI[i] || []) : Object.values(R).filter(r => r.i === i), planOf = r => plan(r.pid + (r.sl ? '~' + r.sl : '')) || (() => { const t = DT.find(t => r.pid === `dt${t.id}-${r.i}`); return t ? dtPlan(t, r.i) : r.book ? { id: r.pid, i: r.i, kind: 'dt', book: r.book, range: r.range } : null; })();
function pages() { const S = ST.map((s, i) => [s, i]).filter(([s]) => s.cls === B.cls && (!LV || s.books.length)), set = new Set(S.flatMap(([, i]) => stuRecs(i).map(r => r.date)).filter(d => d <= NOW)); for (const [s] of S) if (onDay(s, NOW).length) set.add(NOW);
  const ds = [...set].sort(), end = ds.length - B.hp * 5; return { S, ds: ds.slice(Math.max(0, end - 5), end), more: end > 5 }; }
function monthView(tabs) {
  const { S, ds, more } = pages(); if (S.length && !S.some(([, i]) => i === B.hs)) { B.hs = S[0][1]; B.hb = ''; }
  const mon = (ds[ds.length - 1] || NOW).slice(0, 7), go = (v, t, c, on) => `<button class="wkb" data-a="bd-hp" data-v="${v}" aria-label="${t}" ${on ? '' : 'disabled'}>${c}</button>`;
  return `<div class="band"><div class="wknav">${go(1, '이전 기록', CHEV('m15 5-7 7 7 7'), more)}<h1><button class="homeb" data-a="bd-hp" data-v="0" ${B.hp ? 'data-away' : ''} title="누르면 최근 기록으로 돌아와요">기록</button></h1>${go(-1, '다음 기록', CHEV('m9 5 7 7-7 7'), B.hp > 0)}</div><p role="status">${ds.length ? `${short(ds[0])} ~ ${short(ds[ds.length - 1])}` : '아직 기록이 없어요.'}</p>${tabs}</div>${EX}
    <div class="tbar"><div class="optset" role="group" aria-label="반">${CLS.filter(c => !LV || ST.some(s => s.cls === c[0] && s.books.length)).map(c => `<button class="pickb" data-a="bd-cls" data-v="${c[0]}" aria-pressed="${B.cls === c[0]}">${c[0]}</button>`).join('')}</div><span class="push two"></span><button class="b s" data-a="bd-csv" data-v="${mon}">${+mon.slice(5)}월 표 CSV 복사</button></div>
    <div class="tscroll"><table class="t fit dts"><thead><tr><th scope="col" style="width:13%">학생</th>${ds.map(d => `<th scope="col">${short(d)}</th>`).join('')}<th scope="col" style="width:11%">${+mon.slice(5)}월 정답률</th></tr></thead><tbody>
    ${S.map(([s, i]) => { const rs = stuRecs(i), m = rate(rs.filter(r => r.date.startsWith(mon)));
      return `<tr ${i === B.hs ? 'class="sel"' : ''}><th scope="row"><button class="g nmb" data-a="bd-stu" data-v="${i}" aria-pressed="${i === B.hs}" title="누르면 아래에 이 학생의 기록이 나와요">${s.name}</button><div class="mut sm">${meta(s, ds[ds.length - 1] || NOW)}</div></th>${ds.map(d => { const ps = [...onDay(s, d).filter(p => !LV || d >= NOW || recAt(p, d)), ...rs.filter(r => r.date === d).map(planOf).filter(p => p && (p.done || p.kind === 'dt'))]; return ps.length ? `<td data-l="${short(d)}"><div class="stack">${ps.sort(byName).map(p => recCell(p, recAt(p, d))).join('')}</div></td>` : '<td></td>'; }).join('')}<td data-l="${+mon.slice(5)}월 정답률"><div><b class="num tm">${m.pct}</b>${m.t ? `<div class="mut sm">${m.t - m.x}/${m.t}</div>` : ''}</div></td></tr>`; }).join('')}</tbody></table></div>${S.some(([, i]) => i === B.hs) ? stuRec() : ''}`;
}
function stuRec() {
  const s = ST[B.hs], dt = stuRecs(B.hs).filter(r => r.pid.startsWith('dt'));
  const keys = [...s.books].sort((a, b) => (a.done ? 1 : 0) - (b.done ? 1 : 0) || byName(a, b)), cur = B.hb === 'dt' && dt.length ? 'dt' : (keys.find(p => p.id === B.hb) || keys[0] || (dt.length ? { id: 'dt' } : {})).id, p = plan(cur);
  const rs = (cur === 'dt' ? dt : cur ? recsOf(cur) : []).slice().sort((a, b) => b.date.localeCompare(a.date)), m = rate(rs), ab = rs.filter(r => r.status === 'absent').length, g = p && endN(p) ? prog(p) : null, nd = p && !p.done && nextDate(p, NOW);
  return `<section class="sturec" aria-label="${s.name} 기록"><div class="tbar"><h2>${s.name} <span class="mut sm">${meta(s)}</span></h2><span class="push"></span><button class="b s" data-a="bd-pdf">PDF 받기</button></div>
    ${keys.length + (dt.length ? 1 : 0) ? `<div class="optset bktabs" role="group" aria-label="교재 고르기">${keys.map(x => `<button class="pickb" data-a="bd-hb" data-v="${x.id}" aria-pressed="${x.id === cur}">${esc(x.book)} (${KIND[x.kind]}${x.done ? ', 끝냄' : ''})</button>`).join('')}${dt.length ? `<button class="pickb" data-a="bd-hb" data-v="dt" aria-pressed="${cur === 'dt'}">일일테스트</button>` : ''}</div>
      <dl class="stat"><div><dt>본 시험</dt><dd>${rs.length - ab}번</dd></div><div><dt>결석</dt><dd>${ab}번</dd></div>${p && isBook(p) ? '' : `<div><dt>맞은 수/전체</dt><dd>${m.t - m.x}/${m.t}</dd></div><div><dt>정답률</dt><dd>${m.pct}</dd></div>`}${nd && !isBook(p) ? `<div><dt>다음 범위</dt><dd>${esc(fmtU(p, unitAt(p, nd)))}</dd></div>` : ''}</dl>
      ${g ? pg(g.pct, `진행${g.lap > 1 ? ` ${g.lap}회독` : ''}${isBook(p) ? ` ${g.at}/${p.last}p` : ''}`, g.pct) : ''}
      ${rs.length ? `<table class="t rt"><thead><tr><th scope="col">날짜</th><th scope="col">범위</th><th scope="col">결과</th><th scope="col">정답률</th><th scope="col"><span class="sr">지우기</span></th></tr></thead><tbody>${rs.map(r => { const x = planOf(r) || p; return `<tr><th scope="row">${short(r.date)}</th><td>${lapTxt(x, r) ? `<span class="lapn">${lapTxt(x, r)}</span>` : ''}${r.retest ? '재시험 ' : ''}${esc(x.kind === 'dt' ? `${x.book} ${x.range}` : isBook(x) ? r.page || '-' : fmtU(x, r.unit))}</td><td><b class="num ${r.status === 'absent' ? 'absb' : ''}">${scTxt(x, r)}</b></td><td>${r.total ? pct(r.total - r.wrong, r.total) : ''}</td><td class="r"><button class="g" data-a="bd-delrec" data-v="${rkey(r)}" aria-label="${short(r.date)} 기록 지우기">지우기</button></td></tr>`; }).join('')}</tbody></table>` : '<div class="empty">아직 기록이 없어요.</div>'}` : '<div class="empty">아직 교재가 없어요. 진도 설정에서 교재를 추가해 주세요.</div>'}</section>`;
}
// 기록 PDF (Haley가 고른 시안 2: 날짜마다 한 줄). 쪽 나누기는 app.js의 pdfRec이 해요
// 칸은 종류(단어·문장…)나 과목마다 하나. 같은 칸에 책이 여러 권이면 책 이름을 작게 같이 적어요
const RK = [['word', '단어', '#cddafb'], ['sentence', '문장', '#ddd1f8'], ['book', '교재', '#ffd9b0'], ['dt', '일일테스트', '#e6e3dc']];
const rCard = (k, c, name, L) => `<div><div class="r1"><span class="kd" style="background:${c}">${esc(k)}</span>${esc(name)}</div><div class="r2">${L.map(([a, b]) => `<span>${a}<b>${b}</b></span>`).join('')}</div></div>`;
function recDoc(i, title, days, cards, cols, head, cells, tint) { // days: Map(날짜 → 기록들), cells(날짜, 기록들) → 줄마다 칸 글
  const s = ST[i], ds = [...days.keys()].sort(), ys = new Set(ds.map(d => d.slice(0, 4))).size > 1, ms = new Set(ds.map(d => d.slice(0, 7))).size > 1, a = ds[0], z = ds[ds.length - 1], n = cols.length;
  let last = ''; const rows = ds.map(d => { const L = cells(days.get(d)), m = d.slice(0, 7), mo = ms && m !== last ? `<tr class="mo"><td colspan="${n}">${ys ? m.slice(0, 4) + '년 ' : ''}${+m.slice(5)}월</td></tr>` : ''; last = m;
    return mo + L.map((c, q) => `<tr>${q ? '' : `<td class="nw" rowspan="${L.length}">${short(d)}</td>`}${c}</tr>`).join(''); });
  const sum = cols.reduce((x, y) => x + y, 0);
  return { title, name: esc(s.name), meta: esc([gAt(s, NOW), s.cls].filter(Boolean).join(', ')), period: a ? `${+a.slice(0, 4)}년 ${short(a)}${z !== a ? ` ~ ${ys ? +z.slice(0, 4) + '년 ' : ''}${short(z)}` : ''}` : '', cards, cols: `<colgroup>${cols.map(w => `<col style="width:${(w / sum * 100).toFixed(2)}%">`).join('')}</colgroup>`, head, rows, tint };
}
const byDay = L => { const m = new Map(); for (const x of L) m.set(x.r.date, [...(m.get(x.r.date) || []), x]); return m; };
function testDoc(i) {
  const s = ST[i], dt = stuRecs(i).filter(r => r.pid.startsWith('dt')), L = [], cards = [], books = {};
  for (const p of [...s.books].sort((a, b) => (a.done ? 1 : 0) - (b.done ? 1 : 0) || byName(a, b))) { const rs = recsOf(p.id); if (!rs.length && p.done) continue; const m = rate(rs), k = RK.find(k => k[0] === p.kind);
    (books[p.kind] = books[p.kind] || []).push(p.id); rs.forEach(r => L.push({ k: p.kind, p, r }));
    cards.push(rCard(k[1], k[2], p.book + (p.done ? ' (끝냄)' : ''), [['본 시험', rs.filter(r => r.status === 'done').length + '번'], ['결석', rs.filter(r => r.status === 'absent').length + '번'], ...(m.t ? [['맞은 수', `${m.t - m.x}/${m.t}`], ['정답률', m.pct]] : [])])); }
  if (dt.length) { const m = rate(dt); dt.forEach(r => L.push({ k: 'dt', p: planOf(r), r })); cards.push(rCard(RK[3][1], RK[3][2], '', [['본 시험', dt.filter(r => r.status === 'done').length + '번'], ['결석', dt.filter(r => r.status === 'absent').length + '번'], ...(m.t ? [['맞은 수', `${m.t - m.x}/${m.t}`], ['정답률', m.pct]] : [])])); }
  const G = RK.filter(k => L.some(x => x.k === k[0])), rt = G.length < 3, one = k => k === 'book' && !L.some(x => x.k === k && x.r.status === 'absent'), wd = k => (one(k) ? 1 : k !== 'book' && rt ? 3 : 2);
  const head = `<tr class="up"><th rowspan="2">날짜</th>${G.map(k => `<th class="ln" colspan="${wd(k[0])}">${k[1]}</th>`).join('')}</tr><tr>${G.map(k => `<th class="ln">범위</th>${one(k[0]) ? '' : `<th>${k[0] === 'book' ? '' : '점수'}</th>`}${wd(k[0]) === 3 ? '<th>정답률</th>' : ''}`).join('')}</tr>`;
  const cell = (k, x) => { const w = wd(k); if (!x) return '<td class="ln"></td>' + '<td></td>'.repeat(w - 1); const { p, r } = x, ab = r.status === 'absent', name = k === 'dt' ? p.book : (books[k] || []).length > 1 ? p.book : '';
    return `<td class="ln">${lapTxt(p, r)}${r.retest ? '재시험 ' : ''}${esc(k === 'dt' ? p.range || '' : isBook(p) ? r.page || '' : r.unit ? fmtU(p, r.unit) : '')}${name ? `<small data-c="${k}">${esc(name)}</small>` : ''}</td>${w > 1 ? `<td>${ab ? '<span class="ab">결석</span>' : isBook(p) ? '' : `<b>${scTxt(p, r)}</b>`}</td>` : ''}${w > 2 ? `<td>${!ab && r.total ? pct(r.total - r.wrong, r.total) : ''}</td>` : ''}`; };
  return recDoc(i, 'Test 기록', byDay(L), cards, [rt ? 1.15 : 1.3, ...G.flatMap(k => (one(k[0]) ? [2] : [k[0] === 'dt' ? 1.7 : 1.3, .9, .9].slice(0, wd(k[0]))))], head, xs => { const by = G.map(k => xs.filter(x => x.k === k[0])); return Array.from({ length: Math.max(...by.map(b => b.length)) }, (_, q) => G.map((k, g) => cell(k[0], by[g][q])).join('')); }, '#e9effd');
}
function mbestDoc(i) {
  const L = ST[i].sb.filter(u => (!B.mu || u.id === B.mu) && mRecs(u.id).length), subs = [...new Set(L.map(u => u.sub))], col = u => (SJ[u] || ['#e6e3dc'])[0], X = L.flatMap(u => mRecs(u.id).map(r => ({ u, r }))), memo = X.some(x => x.r.memo);
  const cards = L.map(u => { const r = mRate(u), rs = mRecs(u.id); return rCard(u.sub, col(u.sub), u.course + (u.done ? ' (끝냄)' : ''), [['수업', rs.filter(x => !x.abs).length + '번'], ['결석', rs.filter(x => x.abs).length + '번'], ...(r ? [['진도', `${r.n}/${cntU(u, u.total)}`], ['달성률', r.pct]] : [])]); });
  const cell = ({ u, r }) => `<div class="mc">${r.abs ? '<span class="ab">결석</span>' : `<b>${esc(lecTxt(u, r.lec)) || '-'}</b>${['mem', 'prob'].filter(k => r[k]).map(k => ` <span class="ox">${esc(mkN(u, k))} ${r[k] === 'X' ? '<b class="x">X</b>' : esc(r[k])}</span>`).join('')}`}${L.filter(x => x.sub === u.sub).length > 1 ? `<small data-c="${esc(u.sub)}">${esc(u.course)}</small>` : ''}</div>`;
  return recDoc(i, 'Mbest 기록', byDay(X), cards, [subs.length < 3 ? 1.1 : 1, ...subs.map(() => (subs.length < 3 ? 2.4 : 1.5)), ...(memo ? [subs.length < 3 ? 2.1 : 1.9] : [])], `<tr><th>날짜</th>${subs.map(n => `<th class="ln"><span class="kd" style="background:${col(n)}">${esc(n)}</span></th>`).join('')}${memo ? '<th class="ln">메모</th>' : ''}</tr>`,
    xs => [subs.map(n => `<td class="ln">${xs.filter(x => x.u.sub === n).map(cell).join('')}</td>`).join('') + (memo ? `<td class="ln l">${xs.filter(x => x.r.memo).map(x => `<div>${subs.length > 1 ? `<b>${esc(x.u.sub)}</b> ` : ''}${esc(x.r.memo)}</div>`).join('')}</td>` : '')], '#ffecc2');
}
function csv(mon) { const S = ST.map((s, i) => [s, i, stuRecs(i).filter(r => r.date.startsWith(mon))]), ds = [...new Set(S.flatMap(x => x[2].map(r => r.date)))].sort(), q = v => (/[\n"\t]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  return [['', ...ds.map(short)], ...S.map(([s, , rs]) => [s.name, ...ds.map(d => rs.filter(r => r.date === d).map(r => { const p = planOf(r); return [p.kind === 'dt' ? '[일일]' : '', p.book, p.kind === 'dt' ? p.range : isBook(p) ? r.page : fmtU(p, r.unit), scTxt(p, r).replace(/ /g, '')].filter(Boolean).join(' '); }).join('\n'))])].map(r => r.map(q).join('\t')).join('\n'); }

/* 창: 추가 시험(x), 일일테스트(dt), 빠진 기록(miss) */
const shell = (t, sub, body, foot, cls = 'hform') => { const f = B.fresh ? 'data-autofocus' : ''; B.fresh = false; return `<div class="dback" data-a="bd-close"></div><div class="dlg pin" role="dialog" aria-modal="true" aria-labelledby="bd-t" tabindex="-1" ${f}><div class="dhead"><h2 id="bd-t">${t}</h2>${sub ? `<span>${sub}</span>` : ''}</div><div class="dbody ${cls}">${body}<div class="pf-btns w">${foot}</div></div></div>`; };
const pick = (key, v, on, label) => `<button type="button" class="pickb" data-a="bd-bset" data-id="${key}" data-v="${v}" aria-pressed="${on}">${label}</button>`;
const whoPick = who => `<div class="w"><span class="fl">학생</span><div class="who2">${CLS.map(([c]) => { const L = ST.map((s, i) => [s, i]).filter(([s]) => s.cls === c), all = L.every(([, i]) => who.includes(i));
  return `<div class="optset" role="group" aria-label="${c}"><button type="button" class="pickb cl" data-a="bd-bset" data-id="cls" data-v="${c}" aria-pressed="${all}">${c} 모두</button>${L.map(([s, i]) => pick('who', i, who.includes(i), s.name)).join('')}</div>`; }).join('')}</div></div>`;
// 추가 시험을 넣을 자리: 그날 목록에 없는 책은 그대로, 이미 있으면 다음 자리(~2, ~3…). 자리가 없으면 빠져요
const xSpot = p => { const have = onDay(ST[p.i], B.cur).filter(q => (q.of || q).id === p.id); if (!have.length) return p; const n = slN(have[have.length - 1]) + 1; return n > SL ? null : slot(p, n); };
const GR = ['초1', '초2', '초3', '초4', '초5', '초6', '예비중1', '중1', '중2', '중3', '예비고1', '고1', '고2', '고3'];
const xBooks = i => act1(ST[i]).sort(byName).map(xSpot).filter(Boolean), xPick = (L, id) => L.find(q => (q.of || q).id === id) || L.find(q => !q.of) || L[0];
function smallDialog() {
  const k = B.dl, cancel = '<button class="b" data-a="bd-close">취소</button>', inp = (key, label, more = '') => `<label>${label}<input class="i" data-ch="bd-bk" data-k="${key}" value="${esc(k[key])}" autocomplete="off" ${more}></label>`;
  // Mbest 학생 추가: 아직 책이 없는 학생을 고르면 그 학생의 진도 수정 창이 열려요
  if (k.t === 'mwho') { const G = CLS.map(([c]) => [c, ST.map((s, i) => [s, i]).filter(([s]) => s.cls === c && !s.sb.some(u => !u.done))]).filter(([, L]) => L.length);
    return shell('Mbest 학생 추가', '', (G.length ? `<p class="w mut">듣는 학생을 누르고 과목과 책을 넣어 주세요.</p><div class="w who2">${G.map(([c, L]) => `<div class="mwg"><span class="fl">${c}</span><div class="optset" role="group" aria-label="${c}">${L.map(([s, i]) => `<button type="button" class="pickb" data-a="bd-st" data-v="${i}">${s.name}</button>`).join('')}</div></div>`).join('')}</div>` : '<p class="w mut">명단에 있는 학생은 모두 목록에 있어요.</p>')
      + `<div class="w mnew"><b>새 학생</b><p class="mut sm">Mbest만 듣는 학생은 여기서 바로 넣어요. 관리의 학생 명단에도 들어가요.</p><div class="mnw">${inp('name', '이름', 'maxlength="20"')}<label>학년<select class="i" data-ch="bd-bk" data-k="grade"><option value="">학년 고르기</option>${GR.map(g => `<option ${g === k.grade ? 'selected' : ''}>${g}</option>`).join('')}</select></label><button type="button" class="b k" data-a="bd-mnew">추가</button></div></div>`, cancel); }
  if (k.t === 'miss') { const L = missed(); return shell('빠진 기록', `${L.length}개`, `<p class="mut">기록하지 않은 시험은 진도가 나가지 않고, 다음 시험일에 같은 범위가 나와요.</p>${L.map(([s, p, d]) => `<div class="mrow3"><b>${s.name}</b><span>${short(d)}, ${esc(p.book)}</span><button class="g" data-a="bd-mabs" data-v="${p.id}" data-id="${d}">결석 처리</button><button class="g" data-a="bd-mgo" data-id="${d}">그날 기록하기</button></div>`).join('')}`, `${L.length > 1 ? '<button class="b" data-a="bd-mall">모두 결석 처리</button>' : ''}<button class="b k" data-a="bd-close">닫기</button>`, ''); }
  // 추가 시험: 반을 먼저 고르고, 그 아래에서 그 반 학생을 고른 뒤, 그 학생이 하는 책을 골라요(Haley). 이미 그날 목록에 있는 책도 한 번 더 넣을 수 있어요(Haley)
  if (k.t === 'x') { const s = ST[k.i], ps = s ? xBooks(k.i) : [], p = xPick(ps, k.pid), L = p && lastDone(p, B.cur), all = s ? [...act1(s)].sort(byName) : [];
    const T = ST.map((s, i) => [s, i]).filter(([s]) => !LV || s.books.length || s.tl.test), names = [...new Set([...CLS.map(c => c[0]), ...T.map(([s]) => s.cls)])], G = names.map(c => [c, T.filter(([s]) => s.cls === c).sort(([a], [b]) => gRank(gAt(a, B.cur)) - gRank(gAt(b, B.cur)) || a.name.localeCompare(b.name, 'ko'))]).filter(([, L]) => L.length), g = G.find(([c]) => c === k.c);
    const xPlan = x => slot(plan(x.pid), slN(x)), now = XT.filter(x => x.date === B.cur && plan(x.pid) && !recAt(xPlan(x), x.date));
    const right = !s ? '<p class="mut">학생을 고르면 하고 있는 책이 나와요.</p>' : `<span class="fl">책</span>${!all.length ? `<p>하고 있는 책이 없어요.</p><button type="button" class="b s" data-a="bd-ps" data-id="${k.i}">진도 설정에서 책 넣기</button>` : `<div class="xbs" role="group" aria-label="책 고르기">${all.map(x => { const q = xSpot(x); return `<button type="button" class="pickb xb" data-a="bd-bset" data-id="pid" data-v="${x.id}" aria-pressed="${!!p && (p.of || p).id === x.id}" ${q ? '' : 'disabled'}><span class="kd" data-k="${x.kind}">${KIND[x.kind]}</span><span class="grow">${esc(x.book)}${q && !q.of ? '' : `<small>${q ? '이날 목록에 있어요. 한 번 더 넣어요' : '하루에 다섯 번까지 넣을 수 있어요'}</small>`}</span></button>`; }).join('')}</div>
      ${!p ? '' : `<div class="optset" role="group" aria-label="종류">${pick('rt', '', !k.rt, '다음 진도')}${pick('rt', '1', !!k.rt, '재시험')}</div>
      <p class="pv">${isBook(p) ? '볼 범위: 교재 진도' : k.rt && !L ? '아직 본 시험이 없어서 재시험을 넣을 수 없어요.' : `볼 범위: <b>${esc(fmtU(p, k.rt ? L.unit : unitAt(p, B.cur)))}</b>${(n => (n ? ` (${n}개)` : ''))(wCount(p, k.rt ? L.unit : unitAt(p, B.cur)))}${k.rt ? '<br>진도는 넘어가지 않아요.' : ''}`}</p>`}`}`;
    return shell('추가 시험 넣기', long(B.cur), `${now.length ? `<div class="xnow">${now.map(x => `<span><b>${ST[plan(x.pid).i].name}</b> ${esc(plan(x.pid).book)} ${x.rt ? '재시험' : esc(unitTxt(xPlan(x), x.date))}<button type="button" class="g" data-a="bd-xrm" data-v="${xPlan(x).id}" aria-label="${ST[plan(x.pid).i].name} ${esc(plan(x.pid).book)} 빼기">빼기</button></span>`).join('')}</div>` : ''}
      <div class="xs"><label><span class="fl">반</span><select class="i" data-ch="bd-xc">${g ? '' : '<option value="">반 고르기</option>'}${G.map(([c]) => `<option value="${esc(c)}" ${g && g[0] === c ? 'selected' : ''}>${esc(c) || '반 없음'}</option>`).join('')}</select></label>
        <label><span class="fl">학생</span><select class="i" data-ch="bd-xi" ${g ? '' : 'disabled'}>${s ? '' : `<option value="">${g ? '학생 고르기' : '반을 먼저 골라 주세요'}</option>`}${g ? g[1].map(([s, i]) => `<option value="${i}" ${i === k.i ? 'selected' : ''}>${s.name} (${gAt(s, B.cur)})</option>`).join('') : ''}</select></label></div><div class="xr" aria-live="polite">${right}</div>`, `${cancel}<button class="b k" data-a="bd-xsave" ${p && (isBook(p) || !k.rt || L) ? '' : 'disabled'}>넣기</button>`, 'xform'); }
  return shell(k.id ? '일일테스트 수정' : '일일테스트 넣기', '', `${inp('book', '책 이름', 'list="bd-bks" maxlength="40" placeholder="예: 능률 VOCA 중등 기본"')}<datalist id="bd-bks">${[...new Set(ST.flatMap(s => s.books.map(p => p.book)))].map(b => `<option value="${esc(b)}"></option>`).join('')}</datalist>${inp('range', '범위', 'maxlength="30" placeholder="예: Day 1–5"')}${inp('date', '날짜', 'type="date"')}${inp('count', '전체 개수', 'inputmode="numeric" maxlength="4"')}${whoPick(k.who)}<p class="w mut">고른 학생의 그날 단어·문장 시험은 다음 시험일로 넘어가요.</p>`, `${k.id ? '<button class="g danger" data-a="bd-dtdel">삭제</button>' : ''}${cancel}<button class="b k" data-a="bd-dtsave">${k.id ? '저장' : '넣기'}</button>`);
}

const mDays = () => { const m = add(B.mc, -dow(B.mc)); return [0, 1, 2, 3, 4].map(q => add(m, q)); };
const mList = d => ST.map((s, i) => [s, i, mOn(s, d)]).filter(x => x[2].length).sort(([a], [b]) => tmin(mTime(a, d)) - tmin(mTime(b, d)));
const mLeft = (s, d) => mOn(s, d).some(u => { const r = mAt(u, d); return !wrote(r) && !(r && r.abs); });
// 결석: 사람 모양에 가위표. 책 이름 아랫줄 오른쪽에 둬요
// 책 한 권: 과목 아이콘과 책 이름이 먼저 나오고, 누르면 그 책의 기록 창이 열려요
function mChip(s, i, u, d) {
  const r = mAt(u, d), abs = r && r.abs, ok = wrote(r), say = `${s.name} ${short(d)} ${u.sub} ${u.course} ${abs ? '결석' : ok ? lecTxt(u, r.lec) : '기록하기'}`;
  const res = abs ? '<b class="absb">결석</b>' : ok ? `${r.lec ? `<b class="num">${esc(lecTxt(u, r.lec))}</b>` : ''}${oxs(u, r)}` : '';
  return `<button class="bk1 ${abs ? 'abm' : ''}" data-a="bd-open" data-id="${i}" data-v="m${u.id}" data-d="${d}" aria-label="${esc(say)}">${bdg(u.sub)}<span class="bkn">${esc(u.course)}${u.kind === 't' ? ' <span class="mut">(수업)</span>' : ''}</span>${res ? `<span class="res">${res}</span>` : ''}</button>`;
}
const stName = (s, i) => `<button class="g nmb" data-a="bd-st" data-v="${i}" title="누르면 진도 수정 창이 열려요">${s.name}</button>`;
function mbestBoard() { const tabs = segs('mbest'); return [mProg, mPlan, mTimes, mHist][B.sub.mbest](tabs); }
// 1. 진도: 일주일을 학년 순서로. 빈 칸을 누르면 그날 안 오는 학생도 기록할 수 있어요
function mProg(tabs) {
  const days = mDays(), wk = days.includes(NOW), th = pd(days[3]), name = `${th.getMonth() + 1}월 ${Math.ceil(th.getDate() / 7)}주차`; // 목요일이 든 달로 몇 주차인지 세요
  const left = ST.reduce((n, s) => n + mOn(s, NOW).filter(u => !wrote(mAt(u, NOW)) && !(mAt(u, NOW) || {}).abs).length, 0);
  const go = (v, t, c) => `<button class="wkb" data-a="bd-week" data-v="${v}" aria-label="${t}">${c}</button>`;
  const G = grades(days[3]), pick = G.includes(B.grade) ? B.grade : '', gr = s => gAt(s, days[3]); // 학년도 주차 이름처럼 목요일 날짜로 정해요
  const own = ST.map((s, i) => [s, i]).filter(([s]) => (!pick || gr(s) === pick) && (s.sb.some(u => !u.done) || days.some(q => mOn(s, q).length))).sort(([a], [b]) => gRank(gr(a)) - gRank(gr(b)) || a.name.localeCompare(b.name, 'ko'));
  // 한 학생 안에서 같은 책은 요일이 달라도 같은 줄에 와요(Haley). 요일이 겹치지 않는 책끼리는 줄을 같이 써서 칸이 길어지지 않게 해요
  const rows = (s, i) => {
    const D = days.map(q => mOn(s, q)), lanes = [];
    for (const u of s.sb.filter(u => D.some(L => L.includes(u)))) { const on = days.map((_, n) => D[n].includes(u)); let l = lanes.find(l => on.every((x, n) => !x || !l[n])); if (!l) lanes.push(l = days.map(() => null)); on.forEach((x, n) => { if (x) l[n] = u; }); }
    if (!lanes.length) lanes.push(days.map(() => null)); const n = lanes.length;
    const td = (q, k, r) => (!D[k].length ? (r ? '' : offName(q, 'm') ? `<td rowspan="${n}"></td>` : `<td class="adde" rowspan="${n}"><button data-a="bd-open" data-id="${i}" data-v="m" data-d="${q}" aria-label="${s.name} ${short(q)} 기록 넣기">+</button></td>`)
      : lanes[r][k] ? `<td data-l="${pd(q).getDate()}일 (${DOW[dow(q) + 1]})" ${q === NOW ? 'data-now' : ''}><div class="stack">${mChip(s, i, lanes[r][k], q)}</div></td>` : '<td></td>');
    return lanes.map((_, r) => `<tr class="${r < n - 1 ? 'ml' : ''}">${r ? '' : `<th scope="row" rowspan="${n}">${stName(s, i)}${pick ? '' : `<div class="mut sm">${gr(s)}</div>`}</th>`}${days.map((q, k) => td(q, k, r)).join('')}</tr>`).join('');
  };
  const body = own.length ? `<div class="tscroll"><table class="t fit dts mwk"><thead><tr><th scope="col" style="width:11%">학생</th>${days.map(q => `<th scope="col" style="width:17.8%">${pd(q).getDate()}일 (${DOW[dow(q) + 1]})${q === NOW ? ' <b class="now">오늘</b>' : ''}${offName(q, 'm') ? `<div class="sm badt">${esc(offName(q, 'm'))}</div>` : ''}</th>`).join('')}</tr></thead><tbody>
      ${own.map(([s, i]) => rows(s, i)).join('')}</tbody></table></div>` : '<div class="empty">Mbest를 하는 학생이 없어요.</div>';
  return `<div class="band"><div class="wknav wkn">${go(-7, '이전 주차', CHEV('m15 5-7 7 7 7'))}<h1>${home(name, !wk)}</h1>${go(7, '다음 주차', CHEV('m9 5 7 7-7 7'))}</div>
      <p role="status">${home(`${dl(pd(days[0]))} ~ ${dl(pd(days[4]))}`, !wk, 1)}<span class="bd2">${left ? `오늘 기록할 진도 <b>${left}개</b>` : '오늘 진도를 모두 기록했어요'}</span></p>${tabs}</div>${EX}
    <div class="tbar"><div class="optset" role="group" aria-label="학년">${['', ...G].map(g => `<button class="pickb" data-a="bd-grade" data-v="${g}" aria-pressed="${pick === g}">${g || '전체'}</button>`).join('')}</div></div>${body}`;
}
// 2. 과목 설정
const slotTxt = u => { const L = Object.keys(u.slots).sort(), g = [...new Set(L.map(q => u.slots[q]))]; return g.map(t => `${L.filter(q => u.slots[q] === t).map(q => DOW[+q + 1]).join(', ')} ${t}`).join(' / ') || '요일 없음'; };
function mPlan(tabs) {
  const L = ST.map((s, i) => [s, i]).filter(([s]) => !B.grade || s.grade === B.grade).sort(([a], [b]) => gRank(a.grade) - gRank(b.grade) || a.name.localeCompare(b.name, 'ko')), on = L.filter(([s]) => s.sb.some(u => !u.done)), fin = L.flatMap(([s]) => s.sb.filter(u => u.done).map(u => [s, u]));
  return top('학생별 과목 설정', 'Mbest를 듣는 학생만 나와요. 정한 요일에 진도 칸이 생겨요.', tabs) + `<div class="tbar"><div class="optset" role="group" aria-label="학년">${['', ...grades()].map(g => `<button class="pickb" data-a="bd-grade" data-v="${g}" aria-pressed="${B.grade === g}">${g || '전체'}</button>`).join('')}</div><span class="push two"></span><button class="b s" data-a="bd-sadds">학생 추가</button><button class="b s" data-a="bd-sadd">여러 명에게 책 추가</button></div>
    ${on.length ? `<div class="tscroll"><table class="t fit plt mpl"><thead><tr><th scope="col" style="width:13%">학생</th><th scope="col" style="width:25%">과목</th><th scope="col" style="width:16%">요일과 시간</th><th scope="col" style="width:12%">표시할 항목</th><th scope="col" style="width:25%">달성률</th><th scope="col" style="width:9%"><span class="sr">수정</span></th></tr></thead><tbody>
    ${on.map(([s, i]) => s.sb.filter(u => !u.done).map((u, q) => { const head = `<th scope="row"><span class="${q ? 'again' : ''}">${q ? `<b class="sname">${s.name}</b>` : stName(s, i)}<span class="mut sm bl">${s.grade}</span></span></th>`,
      btns = `<td class="r pe">${q ? '' : `<button class="b s" data-a="bd-st" data-v="${i}" aria-label="${s.name} 과목과 책 수정">수정</button>`}</td>`;
      return `<tr class="${q ? '' : 'grp'}">${head}<td data-l="과목"><div>${bdg(u.sub)} ${esc(u.course)}${u.kind === 't' ? ' <span class="mut sm">(수업)</span>' : ''}</div></td><td data-l="요일과 시간">${slotTxt(u)}</td><td data-l="표시할 항목">${['mem', 'prob'].filter(k => u[k]).map(k => esc(mkN(u, k))).join(', ')}</td><td data-l="달성률">${rateBar(u).replace('class="pg"', `class="pg" data-x`).replace('--p:', `${sj(u.sub).slice(7, -1)};--p:`)}</td>${btns}</tr>`; }).join('')).join('')}</tbody></table></div>` : `<div class="empty">${B.grade ? B.grade + '에는 ' : ''}Mbest를 듣는 학생이 없어요. "학생 추가"로 넣어 주세요.</div>`}
    ${fin.length ? `<h2 class="bh">다 끝낸 책</h2>${fin.map(([s, u]) => `<div class="mrow3"><b>${s.name}</b><span>${u.sub} ${esc(u.course)}</span><button class="g" data-a="bd-sredo" data-v="${u.id}">다시 하기</button></div>`).join('')}` : ''}`;
}
// 3. 수업: 시간 × 요일
function mTimes(tabs) {
  const T3 = {}; ST.forEach((s, i) => s.sb.filter(u => !u.done).forEach(u => { for (const q in u.slots) { const c = ((T3[u.slots[q]] = T3[u.slots[q]] || {})[q] = T3[u.slots[q]][q] || new Map()); c.set(i, [...(c.get(i) || []), u]); } })); const H = Object.keys(T3).sort((a, b) => tmin(a) - tmin(b)), days = mDays();
  return top('수업 시간표', '학생을 누르면 그 주 진도로 가요.', tabs) + (H.length ? `<div class="tscroll"><table class="t fit dts mtm"><thead><tr><th scope="col" style="width:10%">시간</th>${days.map((q, n) => `<th scope="col" style="width:18%">${DOW[n + 1]}</th>`).join('')}</tr></thead><tbody>${H.map(t => `<tr><th scope="row"><span class="num tm">${t}</span></th>${days.map((q, n) => (T3[t][n] ? `<td data-l="${DOW[n + 1]}요일"><div class="stack">${[...T3[t][n]].map(([i, us]) => `<button class="tb1" data-a="bd-mday" data-v="${q}" data-go="1" aria-label="${ST[i].name} ${long(q)} 진도 보기"><b>${ST[i].name}</b>${us.map(u => bdg(u.sub)).join('')}</button>`).join('')}</div></td>` : '<td></td>')).join('')}</tr>`).join('')}</tbody></table></div>` : '<div class="empty">정한 수업이 없어요. 과목 설정에서 요일과 시간을 넣어 주세요.</div>');
}
// 4. 기록: 한 학생의 한 달을 날짜 × 과목으로
function mHist(tabs) {
  if (!ST.some(s => s.sb.length)) return top('기록', '', tabs) + '<div class="empty">Mbest를 하는 학생이 없어요.</div>';
  const own = ST.map((s, i) => [s, i]).filter(([s]) => s.sb.length), w = ST[B.who], all = w.sb.flatMap(u => mRecs(u.id)), ms = [...new Set([...all.map(r => r.date.slice(0, 7)), NOW.slice(0, 7)])].sort(), mon = ms.includes(B.mm) ? B.mm : ms[ms.length - 1], at = ms.indexOf(mon);
  const C = w.sb.filter(u => (!B.mu || u.id === B.mu) && (!u.done || B.mu || mRecs(u.id).some(r => r.date.startsWith(mon)))), rs = C.flatMap(u => mRecs(u.id).filter(r => r.date.startsWith(mon))), ds = [...new Set(rs.map(r => r.date))].sort().reverse();
  const go = (n, t, c) => `<button class="wkb" data-a="bd-mm" data-v="${ms[at + n] || ''}" aria-label="${t}" ${ms[at + n] ? '' : 'disabled'}>${c}</button>`;
  return `<div class="band"><div class="wknav calnav">${go(-1, '이전 달', CHEV('m15 5-7 7 7 7'))}<h1><button class="homeb" data-a="bd-mm" data-v="" ${at < ms.length - 1 ? 'data-away' : ''} title="누르면 이번 달로 돌아와요">${+mon.slice(0, 4)}년 ${+mon.slice(5)}월</button></h1>${go(1, '다음 달', CHEV('m9 5 7 7-7 7'))}</div><p role="status">학생을 고르면 과목별 기록이 나와요.</p>${tabs}</div>${EX}
    <div class="pane"><div class="plist" role="group" aria-label="학생 고르기">${own.map(([s, i]) => `<button data-a="bd-who" data-v="${i}" aria-pressed="${B.who === i}">${s.name} <span class="sm">${gAt(s, mon + '-15')}</span></button>`).join('')}</div>
    <div class="pbody"><div class="tbar"><h2 class="ph2">${w.name}</h2><span class="push"></span><button class="b s" data-a="bd-mpdf" ${all.length ? '' : 'disabled'}>PDF 받기</button></div>
    ${w.sb.length > 1 ? `<div class="optset bktabs" role="group" aria-label="과목 고르기">${[{ id: '', sub: '모두', course: '' }, ...w.sb].map(u => `<button class="pickb" data-a="bd-mu" data-v="${u.id}" aria-pressed="${B.mu === u.id}">${u.sub} ${esc(u.course)}${u.done ? ' (끝냄)' : ''}</button>`).join('')}</div>` : ''}
    <div class="stack mrates">${C.map(u => `<div class="lrow" ${sj(u.sub)}>${sjb(u.sub)}<b>${esc(u.course)}</b>${rateBar(u)}</div>`).join('')}</div>
    ${ds.length ? `<table class="t fit"><thead><tr><th scope="col" style="width:15%">날짜</th>${C.map(u => `<th scope="col">${sjb(u.sub)}${C.filter(x => x.sub === u.sub).length > 1 ? ` <span class="sm">${esc(u.course)}</span>` : ''}</th>`).join('')}<th scope="col" style="width:30%">메모</th></tr></thead><tbody>${ds.map(d => { const memo = C.map(u => [u, mAt(u, d)]).filter(([, r]) => r && r.memo);
      return `<tr><th scope="row">${short(d)}</th>${C.map(u => { const r = mAt(u, d); return r ? `<td data-l="${esc(u.sub)}"><button class="tb1" data-a="bd-open" data-id="${B.who}" data-v="m${u.id}" data-d="${d}" aria-label="${short(d)} ${esc(u.sub)} 기록 고치기">${r.abs ? '<b class="absb">결석</b>' : `<b class="num">${esc(lecTxt(u, r.lec)) || '-'}</b>${oxs(u, r)}`}</button></td>` : '<td></td>'; }).join('')}${memo.length ? `<td data-l="메모"><div>${memo.map(([u, r]) => `<div class="sm">${C.length > 1 ? `<b>${u.sub}</b> ` : ''}${esc(r.memo)}</div>`).join('')}</div></td>` : '<td></td>'}</tr>`; }).join('')}</tbody></table>` : '<div class="empty">이달에는 기록이 없어요.</div>'}</div></div>`;
}
// 책 추가 창(여러 명에게)과 학생 진도 수정 창. B.st = { i, sub, L:[책마다 적고 있는 내용] }이면 학생 창이고, B.dl은 그중 보고 있는 책이에요
const draftOf = u => ({ t: 'sub', sub: '수학', course: '', kind: 'l', total: '', unit: '강', mem: false, prob: false, memN: '', probN: '', who: [], days: [], ...(u ? { ...u, total: u.total || '', days: Object.keys(u.slots).map(Number), ...Object.fromEntries(Object.entries(u.slots).map(([q, t]) => ['t' + q, t])) } : {}) });
const emptyD = k => !k.id && !k.course.trim() && !k.days.length && !k.total, inSub = v => B.st.L.filter(x => x.sub === v && !x.rm);
function goBook(v, x) { const S = B.st; S.sub = v; S.L = S.L.filter(q => q === x || !emptyD(q)); if (!x) { x = { ...draftOf(), sub: v, who: [S.i] }; S.L.push(x); } B.dl = x; }
function subForm(k) {
  const inp = (key, label, more = '') => `<label>${label}<input class="i" data-ch="bd-bk" data-k="${key}" value="${esc(k[key])}" autocomplete="off" ${more}></label>`, grp = (l, h) => `<div><span class="fl">${l}</span><div class="optset" role="group" aria-label="${l}">${h}</div></div>`;
  // 암기·문제는 누르면 그 자리가 글자 칸으로 바뀌어요
  const item = q => (k[q] ? `<span class="chin"><input data-ch="bd-bk" data-k="${q}N" value="${esc(k[q + 'N'] || mk1[q])}" maxlength="10" autocomplete="off" aria-label="${mk1[q]} 이름"><button type="button" data-a="bd-bset" data-id="${q}" data-v="1" aria-label="${mk1[q]} 끄기">×</button></span>` : `<button type="button" class="pickb chof" data-a="bd-bset" data-id="${q}" data-v="1" aria-pressed="false">${mk1[q]}</button>`);
  return `<div class="w sf"><div class="sfa">${inp('course', '책 이름', 'maxlength="40" placeholder="예: 일차함수"')}${grp('종류', pick('kind', 'l', k.kind === 'l', '강의') + pick('kind', 't', k.kind === 't', '수업'))}</div>
      <div class="sfb">${inp('total', '전체', 'inputmode="numeric" maxlength="4" placeholder="비워도 돼요"')}${inp('unit', '단위', 'maxlength="8" placeholder="강"')}${grp('진도에 같이 적을 것', item('mem') + item('prob'))}</div></div>
    ${B.st ? '' : whoPick(k.who)}
    <div class="w"><span class="fl">요일과 시간</span><div class="d5" role="group" aria-label="요일과 시간">${[0, 1, 2, 3, 4].map(q => `<div>${pick('days', q, k.days.includes(q), DOW[q + 1])}${k.days.includes(q) ? `<input class="i" data-ch="bd-bk" data-k="t${q}" value="${esc(k['t' + q] || '')}" maxlength="8" autocomplete="off" placeholder="3:30" aria-label="${DOW[q + 1]}요일 시간">` : '<span class="i0"></span>'}</div>`).join('')}</div></div>`;
}
function subDialog() {
  const k = B.dl, cancel = '<button class="b" data-a="bd-close">취소</button>';
  if (!B.st) return shell('책 추가', '여러 명에게', `<div class="w"><span class="fl">과목</span><div class="optset" role="group" aria-label="과목">${SUBS.map(v => pick('sub', v, k.sub === v, v)).join('')}</div></div>${subForm(k)}`, `${cancel}<button class="b k" data-a="bd-ssave">추가</button>`);
  const S = B.st, s = ST[S.i], L = S.sub ? inSub(S.sub) : [], u = k.id && subj(k.id), last = u && lastLec(u, '9999-12-31'), rt = u && mRate(u);
  return shell(s.name, `${s.grade}, 진도 수정`, `<div class="w sixs" role="group" aria-label="과목">${[...new Set([...SUBS, ...S.L.map(x => x.sub)])].map(v => { const n = inSub(v).filter(x => !emptyD(x)).length; return `<button type="button" class="six" ${sj(v)} data-a="bd-ssub" data-v="${v}" data-has="${n ? 1 : ''}" aria-pressed="${S.sub === v}" aria-label="${v} 책 ${n}권">${v}${n ? `<span class="sm">${n}권</span>` : ''}</button>`; }).join('')}</div>
    ${!S.sub ? '<p class="w mut">과목을 누르면 책을 넣거나 고칠 수 있어요.</p>' : `<div class="w optset bkt" role="group" aria-label="${S.sub} 책">${L.map(x => `<button type="button" class="pickb" data-a="bd-stab" data-v="${S.L.indexOf(x)}" aria-pressed="${x === k}">${esc(x.course.trim()) || '새 책'}${x.done ? ' (끝냄)' : ''}</button>`).join('')}${L.some(emptyD) ? '' : '<button type="button" class="b s" data-a="bd-snew">+ 책 추가</button>'}</div>
      ${last || rt ? `<p class="w pv">${last ? `지금 진도: <b>${esc(cntU(u, last))}</b>` : ''}${rt ? `${last ? ", " : ""}전체의 ${rt.pct}` : ''} <button type="button" class="g" data-a="bd-sthist">지난 기록 고치기</button></p>` : ''}${subForm(k)}`}`,
    `${S.sub && !emptyD(k) ? `<button class="g danger" data-a="bd-strm">책 빼기</button>${k.id ? `<button class="b" data-a="bd-stfin">${k.done ? '다시 하기' : '다 끝냈어요'}</button>` : ''}` : ''}${goneB(S.i)}${cancel}<button class="b k" data-a="bd-stsave">저장</button>`);
}
// 적은 내용을 확인해요. 잘못되면 알려 줄 말, 괜찮으면 저장할 값
function readSub(k) {
  const slots = {}; if (!k.course.trim()) return '책 이름을 적어 주세요'; if (!k.days.length) return '요일을 골라 주세요';
  for (const q of k.days) { const v = (k['t' + q] || '').trim(), t = tread(v); if (v && !t) return `${DOW[q + 1]}요일 시간을 3:30처럼 적어 주세요`; slots[q] = t; }
  return { v: { sub: k.sub, course: k.course.trim(), kind: k.kind, total: +k.total || 0, unit: k.unit.trim() || '강', mem: !!k.mem, prob: !!k.prob, memN: k.memN.trim(), probN: k.probN.trim() }, put: i => Object.fromEntries(Object.entries(slots).map(([q, t]) => [q, t || ST[i].time])) };
}
function saveStu() { const S = B.st, s = ST[S.i], out = [];
  for (const k of S.L) { if (k.rm || emptyD(k) || S.was.get(k) === JSON.stringify(k)) continue; const x = readSub(k), two = typeof x !== 'string' && S.L.some(q => q !== k && !q.rm && q.sub === k.sub && q.course.trim() === x.v.course); if (typeof x === 'string' || two) { B.dl = k; S.sub = k.sub; return two ? '같은 이름의 책이 두 권 있어요' : `${k.sub} ${k.course.trim()}: ${x}`; } out.push([k, x]); }
  for (const k of S.L) if (k.rm && k.id) { s.sb = s.sb.filter(u => u.id !== k.id); for (const q of Object.keys(M)) if (M[q].uid === k.id) delete M[q]; if (B.mu === k.id) B.mu = ''; }
  for (const [k, x] of out) { const v = { ...x.v, slots: x.put(S.i), done: !!k.done }, u = k.id && subj(k.id); if (u) Object.assign(u, v); else s.sb.push(mSubj(S.i, { ...v, id: mid(S.i) })); }
  return ''; }
function saveSub() {
  const k = B.dl; if (!k.who.length) return '학생을 골라 주세요'; const x = readSub(k); if (typeof x === 'string') return x;
  const L = k.who.filter(i => !ST[i].sb.some(u => !u.done && u.sub === x.v.sub && u.course === x.v.course)); if (!L.length) return '고른 학생은 이미 이 책을 쓰고 있어요';
  for (const i of L) ST[i].sb.push(mSubj(i, { ...x.v, id: mid(i), slots: x.put(i) })); return [`${L.length}명에게 책을 넣었어요${L.length < k.who.length ? `. 이미 쓰고 있는 ${k.who.length - L.length}명은 그대로예요` : ''}`];
}

// 하루 기록 창 (Today와 Mbest가 같이 써요)
const mRow = r => ({ lec: '', mem: '', prob: '', memo: '', abs: false, ...r });
function openDay(i, d, one = '') { const s = ST[i], T2 = d === NOW ? onDay(s, NOW) : [], L = mOn(s, d); B.at = i; B.fresh = true;
  B.d = { date: d, one, b: Object.fromEntries(T2.map(q => [q.id, { ...val(q, NOW), abs: (recAt(q, NOW) || {}).status === 'absent' }])), m: Object.fromEntries(L.map(u => [u.id, mRow(mAt(u, d))])), out: {} }; }
const mNext = d => { const F = mList(d.date).flatMap(([s, i, us]) => us.map(u => ({ i, u: u.id, left: !wrote(mAt(u, d.date)) && !(mAt(u, d.date) || {}).abs }))), at = F.findIndex(x => x.i === B.at && (!d.one || x.u === d.one)); return [...F.slice(at + 1), ...F.slice(0, Math.max(0, at))].find(x => x.left && (d.one ? x.u !== d.one : x.i !== B.at)); };
function hwDialog() {
  const n = HW.data ? (HW.data.hw || []).length : 0, x = '<button class="b" data-a="bd-close">닫기</button>';
  if (HW.on && !HW.err) return shell('학원앱 연결', '', `<p class="w">${HW.data ? `학원앱에서 낸 숙제 ${n}개를 읽어 왔어요. 학생이 숙제를 하면 저절로 바뀌어요.` : '학원앱 숙제를 불러오는 중이에요…'}</p>`, `<button class="g danger" data-a="bd-hwoff">연결 끊기</button>${x}<button class="b k" data-a="bd-hwre" ${HW.busy ? 'disabled' : ''}>${HW.busy ? '불러오는 중…' : '새로 불러오기'}</button>`);
  return shell('학원앱 연결하기', '', `<label class="w">학원앱 선생님 비밀번호<input class="i" type="password" id="bd-hwp" autocomplete="off" maxlength="60"></label><p class="w ${HW.err ? 'err' : 'mut'}" role="status">${HW.err ? esc(HW.err) : '한 번만 적으면 이 컴퓨터에 저장되고, 로그아웃하면 지워져요.'}</p>`, `${HW.on ? '<button class="g danger" data-a="bd-hwoff">연결 끊기</button>' : ''}${x}<button class="b k" data-a="bd-hwon" ${HW.busy ? 'disabled' : ''}>${HW.busy ? '연결 중…' : '연결'}</button>`);
}
function dialog(tab) {
  if (B.bk || B.ps) return bookDialog();
  if (B.dl && B.dl.t === 'hwk') return hwDialog();
  if (hwOpen()) return hwRepDialog();
  if (B.dl) return B.dl.t === 'sub' ? subDialog() : smallDialog();
  if (B.at === null) return '';
  const s = ST[B.at], d = B.d, tests = tab === 'mbest' || d.one ? [] : onDay(s, NOW), f = B.fresh ? 'data-autofocus' : ''; B.fresh = false;
  const cell = (on, bad, label, attrs) => `<button class="mk mini" data-s="${bad && on ? 'abs' : on ? 'on' : ''}" aria-pressed="${on}" ${attrs}>${label}</button>`;
  const all = s.sb.filter(u => d.m[u.id]), us = d.one ? all.filter(u => u.id === d.one) : all, more = d.one ? [] : s.sb.filter(u => !u.done && !d.m[u.id]), next = tab === 'mbest' && mNext(d);
  return `<div class="dback" data-a="bd-close"></div><div class="dlg pin" role="dialog" aria-modal="true" aria-labelledby="bd-t" tabindex="-1" ${f}>
    <div class="dhead"><h2 id="bd-t">${s.name}</h2><span>${tab === 'mbest' ? `${gAt(s, d.date)}, ${short(d.date)}` : meta(s)}</span>${d.one ? (all.length > 1 ? '<button class="b push" data-a="bd-dall">이날 책 모두</button>' : '') : ''}</div>
    <div class="dbody">${`
      ${tests.map(p => `<section><div class="dh"><span class="mtag">Test</span><b class="num big">${esc(unitTxt(p, NOW))}</b><span class="mut grow">${esc(p.book)}</span><button class="b s ${d.b[p.id].abs ? 'red' : ''}" data-a="bd-tab1" data-id="${p.id}" aria-pressed="${d.b[p.id].abs}" aria-label="${esc(p.book)} ${d.b[p.id].abs ? '결석 취소' : '결석'}">${d.b[p.id].abs ? '결석 취소' : '결석'}</button></div>${d.b[p.id].abs ? '' : `<div class="ins">${numIn(d.b[p.id], 'bd-dnum', s.name, B.at, p)}</div>`}</section>`).join('')}
      ${us.map(u => { const r = d.m[u.id], last = lastLec(u, d.date), at = `data-id="${u.id}"`;
        const head = b => `<div class="dh dh2">${bdg(u.sub)}<span class="grow">${esc(u.course)}</span>${b}</div>`;
        if (d.out[u.id]) return `<section ${sj(u.sub)}>${head(`<span class="sm">이날만 빼요</span><button class="g" data-a="bd-mout" ${at}>취소</button>`)}</section>`;
        return `<section ${sj(u.sub)}>${head(`<button class="g" data-a="bd-mout" ${at}>하루만 빼기</button><button class="b s ${r.abs ? 'red' : ''}" data-a="bd-mab" ${at} aria-pressed="${r.abs}">${r.abs ? '결석 취소' : '결석'}</button>`)}${r.abs ? '' : `
        <div class="dr2"><div class="dr lec" role="group" aria-label="${u.sub} 진도"><span>진도</span><input class="i lin" data-ch="bd-m" data-b="${u.id}" data-k="lec" value="${esc(r.lec)}" maxlength="40" autocomplete="off" placeholder="${last ? '지난 ' + esc(cntU(u, last)) : isPg(u) ? '예: 45~52' : '예: 3, 5~6'}" aria-label="${u.sub} 진도 직접 적기"></div>${['mem', 'prob'].filter(k => u[k] || r[k]).map(k => `<div class="dr" role="group" aria-label="${u.sub} ${esc(mkN(u, k))}"><span>${esc(mkN(u, k))}</span>${cell(r[k] === 'O', false, 'O', `data-a="bd-ox" ${at} data-v="${k}O"`)}${cell(r[k] === 'X', true, 'X', `data-a="bd-ox" ${at} data-v="${k}X"`)}</div>`).join('')}</div>`}
        <div class="dr"><span>메모</span><input class="i memo" data-ch="bd-m" data-b="${u.id}" data-k="memo" value="${esc(r.memo)}" maxlength="200" autocomplete="off" aria-label="${u.sub} 메모"></div></section>`; }).join('')}
      ${tab === 'mbest' && more.length ? `<section class="dr more"><b class="sm">이날 안 하는 책 넣기</b>${more.map(u => `<button class="b s" data-a="bd-min" data-id="${u.id}">${u.sub} ${esc(u.course)}</button>`).join('')}</section>` : ''}`}
      <div class="pf-btns"><button class="b" data-a="bd-close">취소</button>${next ? '<button class="b" data-a="bd-save" data-v="next">저장하고 다음</button>' : ''}<button class="b k" data-a="bd-save">저장</button></div></div></div>`;
}
function saveDay(tab) { const d = B.d, s = ST[B.at], L = d.date === NOW && !d.one ? onDay(s, NOW) : [], out = [];
  for (const id in d.m) { const u = subj(id), r = d.m[id], big = !r.abs && !d.out[id] && u.total && plain(r.lec) && Math.max(...nums(r.lec)); if (big > u.total) return `${u.sub} 전체는 ${cntU(u, u.total)}까지예요. 번호를 확인해 주세요`; }
  if (tab !== 'mbest') for (const q of L) { const v = d.b[q.id]; if (v.abs) { if ((recAt(q, NOW) || {}).status !== 'absent') out.push([q, { status: 'absent' }]); continue; } if (isBook(q) ? !v.pg : v.wr === '') { out.push([q, null]); continue; } const r = toRec(q, v); if (typeof r === 'string') return r; out.push([q, r]); }
  for (const [q, r] of out) if (r) setRec(q, NOW, r); else delete R[q.id + '_' + NOW];
  for (const id in d.m) { const u = subj(id), k = id + '_' + d.date, r = d.m[id]; if (d.out[id]) { delete M[k]; if (mDue(u, d.date)) ONE[k] = 'out'; else delete ONE[k]; continue; }
    if (mDue(u, d.date)) delete ONE[k]; else ONE[k] = 'in';
    const v = { ...r, lec: r.lec.trim(), memo: r.memo.trim(), abs: r.abs, uid: id, i: u.i, date: d.date }; if (v.abs || v.lec || v.mem || v.prob || v.memo) M[k] = v; else delete M[k]; }
  return ''; }

// 교재 추가·수정 창. B.bk = 적고 있는 내용 (who: 고른 학생 번호들, edit: 고치는 교재 번호)
const wBooks = () => D.books.map(b => { const L = D.sets.filter(x => x.bookId === b.id).sort((x, y) => (x.order || 0) - (y.order || 0)), c = D.cats.find(x => x.id === b.categoryId);
  return { id: b.id, name: [c && c.name, b.group, b.name].filter(Boolean).join(' '), titles: L.map(x => x.title), kind: L.length && L.every(x => x.type === 'sentence') ? 'sentence' : 'word' }; }).filter(b => b.titles.length);
const bkTitles = k => k.titles || null;
// 적은 대로 보면 어떤 순서로 나오는지 미리 보여 줘요
const bkP = k => ({ kind: k.kinds[0], book: bkName(k), titles: bkTitles(k), wb: k.wb }), bkNew = k => !k.edit || !recsOf(k.edit).length;
// 창에서 Words 책을 골랐을 때: 이름과 종류를 채우고 전체 개수를 이어요. 아직 기록이 없으면 유닛 이름까지 가져와요(기록이 있으면 하던 번호 그대로)
function bkTake(k, id) { const w = wBooks().find(x => x.id === id), blank = bkNew(k); k.wb = w ? id : '';
  if (w) { k.name = w.name; k.kinds = [w.kind]; if (blank) Object.assign(k, { titles: w.titles, n: 1, total: '' }); } else if (blank && k.titles) Object.assign(k, { titles: undefined, n: 1, total: '' }); }
function preview(k) {
  const step = Math.max(1, +k.step || 1), over = +k.over || 0, titles = bkTitles(k), total = +k.total || (titles ? titles.length : 0), q = { ...bkP(k), label: '' }, out = []; let a = +k.n || 1;
  if (over >= step) return '겹칠 유닛 수는 시험 유닛 수보다 적어야 해요.';
  for (; out.length < 3 && (!total || a <= total); a += step - over) { const z = total ? Math.min(a + step - 1, total) : a + step - 1; const c = wCount(q, [a, z]); out.push(fmtU(q, [a, z]) + (c ? ` (${c}개)` : '')); if (total && z >= total) break; }
  return `시험 순서: ${out.join(', ')}${total && a + step - 1 >= total ? '' : ' …'}`;
}
function bookDialog() {
  const P = B.ps, k = B.bk || newBk([P.i]), titles = bkTitles(k), only = k.kinds[0] === 'book', ln = linkOf(bkP(k)), on = k.wb === '' ? '' : k.wb || (ln ? ln.id : '');
  const inp = (key, label, more = '', num = false) => `<label>${label}<input class="i" data-ch="bd-bk" data-k="${key}" value="${esc(k[key])}" ${num ? 'inputmode="numeric" maxlength="4"' : 'maxlength="60"'} autocomplete="off" ${more}></label>`;
  const sel = (key, label, v) => `<label>${label}<select class="i" data-ch="bd-bk" data-k="${key}">${titles.map((t, q) => `<option value="${q + 1}" ${v === q + 1 ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
  // 유닛 이름으로 기록해 온 교재는 다른 책으로 바꾸면 지난 기록의 이름이 달라져서, 지금 책만 보여 줘요
  const WB = wBooks().filter(b => bkNew(k) || !k.titles || b.id === on || (linkOf({ ...bkP(k), wb: undefined }) || {}).id === b.id);
  const chips = (key, label, L, more = '') => `<div><span class="fl">${label}</span><div class="optset" role="group" aria-label="${label}">${L}</div>${more}</div>`;
  const form = `
    <div class="w bk2">${inp('name', '교재 이름', 'placeholder="예: 능률 VOCA 중등 기본"')}<label>Words에서 고르기<select class="i" data-ch="bd-bk" data-k="wb" ${WB.length ? '' : 'disabled'}><option value="">${WB.length ? '직접 적기' : 'Words에 책이 없어요'}</option>${WB.map(b => `<option value="${b.id}" ${b.id === on ? 'selected' : ''}>${esc(b.name)} (${KIND[b.kind]})</option>`).join('')}</select></label><label class="lapf">회독<select class="i" data-ch="bd-bk" data-k="lap">${Array.from({ length: Math.max(5, (k.lap0 || 1) + 1, +k.lap) }, (_, q) => `<option value="${q + 1}" ${+k.lap === q + 1 ? 'selected' : ''}>${q + 1}회독</option>`).join('')}</select></label></div>
    <div class="w bk3">${chips('kinds', '시험 종류', ['word', 'sentence', 'book'].map(v => pick('kinds', v, k.kinds[0] === v, KIND[v])).join(''))}${chips('days', '시험 요일', [0, 1, 2, 3, 4].map(q => pick('days', q, k.days.includes(q), DOW[q + 1])).join(''))}${inp('from', '시작 날짜', 'type="date"')}</div>
    ${only ? `<div class="w bkl">${inp('last', '마지막 페이지', 'placeholder="없음"', true)}<p class="mut">마지막 페이지를 적으면 진도율이 나와요.</p></div>` : `<div class="w bk6 ${titles ? 'un' : ''}">${titles ? sel('n', k.edit ? '다음 시험' : '첫 시험', +k.n) + sel('total', '마지막 시험', +k.total || titles.length) : inp('label', '단위', 'placeholder="UNIT"') + inp('n', k.edit ? '다음 번호' : '시작 번호', '', true) + inp('total', '마지막 번호', 'placeholder="없음"', true)}${inp('step', '시험 유닛 수', '', true)}${inp('over', '겹칠 유닛 수', '', true)}${ln ? '<label>전체 개수<input class="i" disabled placeholder="자동" title="Words 유닛의 단어 수로 저절로 정해져요"></label>' : inp('count', '전체 개수', '', true)}</div>
    <div class="w pvr"><p class="pv" role="status">${esc(preview(k))}</p>${P ? '' : '<span class="mut sm">요일을 안 고르면 오는 날마다 봐요.</span>'}</div>`}
    ${P ? '' : whoPick(k.who)}`;
  const cancel = '<button class="b" data-a="bd-close">취소</button>';
  if (!P) return shell('교재 추가', '여러 명에게', form, `${cancel}<button class="b k" data-a="bd-bsave">추가</button>`);
  const L = P.L.filter(x => !x.rm);
  return shell(ST[P.i].name, `${ST[P.i].grade}, 진도 설정`, `<div class="w optset pstabs" role="group" aria-label="교재 고르기">${L.map(x => `<button type="button" class="pickb" data-a="bd-pstab" data-v="${P.L.indexOf(x)}" aria-pressed="${x === B.bk}">${x.done ? '<span class="mut sm">끝냄</span>' : x.kinds.length ? kd({ kind: x.kinds[0] }) : ''}<span class="ptn">${esc(bkName(x)) || '새 교재'}</span></button>`).join('')}<button type="button" class="b s" data-a="bd-psnew">+ 교재 추가</button></div>
    ${!B.bk ? '<p class="w mut">교재 추가를 누르면 새 교재를 넣을 수 있어요.</p>' : k.done ? `<p class="w"><b>${esc(k.name)}</b><br><span class="mut">끝낸 교재예요. 다시 하려면 아래에서 다시 하기를 눌러 주세요.</span></p>` : form}`,
    `${B.bk ? `<button class="g danger" data-a="bd-bdel">교재 빼기</button>${k.edit ? `<button class="b" data-a="bd-bfin">${k.done ? '다시 하기' : '다 끝냈어요'}</button>` : ''}` : ''}${goneB(P.i)}${cancel}<button class="b k" data-a="bd-pssave">저장</button>`);
}
const bkName = k => k.name.trim();
// 관리 명단에 없는 예전 학생은 여기서 목록에서 뺄 수 있어요
const goneB = i => (LV && !ST[i].uid ? `<button class="g danger" data-a="bd-gone" data-id="${i}">학생 빼기</button>` : '');
const newBk = who => { return { kinds: ['word'], titles: undefined, wb: undefined, name: '', label: 'UNIT', n: 1, step: 1, over: 0, total: '', last: '', count: 30, lap: 1, from: NOW, who, days: who.length === 1 ? [...ST[who[0]].days] : [] }; };
const lapK = p => { const n = laps(p).now; return { lap: n, lap0: n, n0: unitAt(p, nextDate(p, NOW) || NOW)[0] }; };
const bkOf = p => ({ ...newBk([p.i]), edit: p.id, titles: p.titles, name: p.book, kinds: [p.kind], label: p.label, n: unitAt(p, nextDate(p, NOW) || NOW)[0], step: p.step, over: p.step - p.adv, total: p.total || '', last: p.last || '', count: p.count, from: p.from, days: [...p.days], done: !!p.done, wb: p.wb, ...lapK(p) });
// Words 책과 이은 것은 같은 교재를 하는 모든 학생에게 똑같이 넣어요 (학생마다 따로 잇지 않게)
const tie = (name, kinds, wb) => { if (wb !== undefined) for (const s of ST) for (const p of s.books) if (flatN(p.book) === flatN(name) && kinds.includes(p.kind)) p.wb = wb; };
// 학생 한 명의 교재를 한 번에 저장해요. 하나라도 잘못되면 모두 그대로 두고, 그 교재를 열어서 알려 줘요
function savePlans() {
  const { i, L, was } = B.ps, s = ST[i], old = s.books.map(p => ({ ...p })), gone = L.filter(k => k.rm && k.edit).map(k => k.edit);
  s.books = s.books.filter(p => !gone.includes(p.id));
  for (const k of L) { if (k.rm || JSON.stringify(k) === was.get(k) || (!k.edit && !bkName(k) && L.length > 1)) continue; // 빈 채로 둔 새 교재는 지나가요
    const p = k.edit && plan(k.edit); if (p && k.done) { p.done = true; continue; }
    if (p) p.done = false; B.bk = k; const m = saveBook(); if (!Array.isArray(m)) { s.books = old; return bkName(k) ? `${bkName(k)}: ${m}` : m; } }
  for (const id of gone) for (const r of recsOf(id)) delete R[rkey(r)];
  for (const k of L) { const o = JSON.parse(was.get(k) || '{}'); if (k.rm || k.done || k.wb === o.wb) continue; tie(bkName(k), k.kinds, k.wb); if (o.name) tie(o.name, k.kinds, k.wb); }
  return '';
}
let seq = 0;
const nid = pre => (LV ? `n${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}` : pre + ++seq); // 실제 기록은 겹치지 않는 번호로
const mid = i => (LV ? `${ST[i].md}-${nid()}` : `m${i}n${++seq}`);
// 창에 적은 내용을 학생에게 넣어요. 잘못된 곳이 있으면 알려 줄 말을 돌려줘요
// 회독이 바뀐 날들
const lapMarks = p => { const L = laps(p), out = []; let was = 1; for (const r of recsOf(p.id)) { const n = L.of(r); if (n !== was) out.push({ d: r.date, n }); was = n; } return out.concat((p.laps || []).filter(m => m.d > NOW)); };
function saveBook() {
  const k = B.bk, ed = !!k.edit, titles = bkTitles(k) || undefined;
  const name = bkName(k), only = k.kinds[0] === 'book', n = Math.max(1, +k.n || 1), total = only ? 0 : +k.total || (titles ? titles.length : 0), step = Math.max(1, +k.step || 1), over = +k.over || 0;
  if (!name) return '교재 이름을 적어 주세요';
  if (!k.kinds.length) return '시험 종류를 골라 주세요';
  if (total && total < n) return '마지막 번호가 시작 번호보다 작아요';
  if (over >= step) return '겹칠 유닛 수는 시험 유닛 수보다 적어야 해요';
  if (!k.who.length) return '학생을 골라 주세요';
  if (ed && !k.days.length) return '시험 요일을 골라 주세요';
  const base = { book: name, label: k.label.trim(), total, step, adv: step - over, count: +k.count || '', titles, wb: bkP(k).wb, last: only ? +k.last || 0 : 0 }, days = [...k.days].sort(), from = k.from || NOW;
  const has = (i, kind, not) => ST[i].books.some(p => !p.done && p !== not && p.book === name && p.kind === kind), put = (i, kind, f = from) => ST[i].books.push(mkPlan(i, { ...base, id: nid(`${i}n`), kind, start: n, from: f, base: f, ...(+k.lap > 1 ? { laps: [{ d: f, n: +k.lap }] } : {}), days: days.length ? days : ST[i].days }));
  if (ed) { const p = plan(k.edit), first = k.kinds.includes(p.kind) ? p.kind : k.kinds[0]; if (has(p.i, first, p)) return `이 교재의 ${KIND[first]} 시험이 이미 있어요`;
    const lap = +k.lap || 1, moved = lap !== laps(p).now, keepL = (p.total !== total || (p.last || 0) !== base.last) && lapMarks(p); // 마지막 번호를 바꿔도 지난 기록의 회독은 그대로
    if (keepL && keepL.length) p.laps = keepL;
    Object.assign(p, base, { kind: first, days, from }); const nd = nextDate(p, NOW) || NOW; if (moved || unitAt(p, nd)[0] !== n) { p.start = n; p.base = nd; }
    if (laps(p).now !== lap) p.laps = [...(p.laps || []).filter(m => m.d < nd), ...(laps({ ...p, laps: (p.laps || []).filter(m => m.d < nd) }).now === lap ? [] : [{ d: nd, n: lap }])];
    let more = 0; for (const v of k.kinds) if (v !== first && !has(p.i, v)) { put(p.i, v, NOW); more++; }
    return [more ? `저장하고 시험 종류를 ${more}개 더 넣었어요` : '저장했어요']; }
  const did = new Set(), skip = new Set(); for (const i of k.who) for (const v of k.kinds) if (has(i, v)) skip.add(i); else { put(i, v); did.add(i); }
  if (!did.size) return B.ps ? '이미 하고 있는 교재예요' : '고른 학생은 이미 이 교재를 하고 있어요';
  const dup = [...skip].filter(i => !did.has(i)).length;
  return [`${did.size}명에게 교재를 넣었어요${dup ? `. 이미 하고 있는 ${dup}명은 그대로예요` : ''}`];
}

export const board = (tab, data) => { D = data; WC = null; return (tab === 'today' ? todayBoard() : tab === 'hw' ? hwBoard() : tab === 'wtest' ? testBoard() : mbestBoard()) + dialog(tab); };
export const subOf = tab => B.sub[tab] || 0, setSub = (tab, i) => { if (tab in B.sub) B.sub[tab] = i || 0; };
export const isOpen = () => B.at !== null || !!B.bk || !!B.ps || !!B.dl;
const num = v => String(v).replace(/\D/g, ''), page = v => (num(v) ? `~${num(v)}p` : '');
let from = null;
const NUMK = ['n', 'step', 'over', 'total', 'last', 'count'];
export function change(name, el, render) {   // 다시 그리지 않아요: 숫자를 적고 바로 버튼을 눌러도 눌리게
  const { b, k } = el.dataset;
  if (name === 'bd-m') { const r = B.d && B.d.m[b]; if (!r) return; r[k] = el.value; return; }
  if (name === 'bd-xc' || name === 'bd-xi') { const o = B.dl; if (!o || o.t !== 'x') return; // 추가 시험: 반을 바꾸면 학생부터 다시. 고른 반은 다음에 창을 열 때도 그대로
    Object.assign(o, { pid: '', rt: '' }, name === 'bd-xc' ? { c: B.xc = el.value, i: null } : { i: el.value === '' ? null : +el.value }); keep(render); const f = document.querySelector(`.dlg [data-ch="${name}"]`); if (f) f.focus({ preventScroll: true }); return; }
  if (name === 'bd-bk') { const o = B.bk || B.dl; if (!o) return; if (NUMK.includes(k)) el.value = num(el.value); o[k] = el.value;
    if (k === 'wb') { bkTake(o, el.value); keep(render); const f = document.querySelector('.dlg [data-k="wb"]'); if (f) f.focus({ preventScroll: true }); return; }
    // 회독을 바꾸면 처음 번호부터, 원래 회독으로 돌리면 하던 번호로
    if (k === 'lap') { o.lap = +el.value; if (o.edit) o.n = o.lap === o.lap0 ? o.n0 : 1; keep(render); const f = document.querySelector('.dlg [data-k="lap"]'); if (f) f.focus({ preventScroll: true }); return; }
    if (k === 'name' && B.ps) { const t = document.querySelector('.pstabs [aria-pressed=true] .ptn'); if (t) t.textContent = el.value.trim() || '새 교재'; }
    const v = document.querySelector('.dlg .pv'); if (B.bk && v) v.textContent = preview(B.bk); return; }
  el.value = k === 'pg' ? page(el.value) : num(el.value);
  if (name === 'bd-dnum') { if (B.d) B.d.b[b] = { ...B.d.b[b], [k]: el.value }; }
  else B.ty[b + '_' + B.cur] = { ...B.ty[b + '_' + B.cur], [k]: el.value };
}
// Enter는 어느 칸에서든 그 시험을 바로 기록하고 그 자리에 있어요. 다음 칸으로 넘어가지 않아요(Haley)
let only = '';
if (typeof document !== 'undefined') { document.addEventListener('keydown', e => { const el = e.target; if (e.key !== 'Enter' || e.isComposing || !el.matches('[data-ch=bd-num]')) return; e.preventDefault(); const row = el.closest('.tsr'), id = el.dataset.b;
    el.blur(); only = id; row.querySelector('.tsok').click(); only = '';
    const me = document.querySelector(`.tsl [data-b="${id}"][data-k=${el.dataset.k}]`); if (me) me.focus({ preventScroll: true }); });
  document.addEventListener('focusin', e => { if (e.target.matches('[data-ch=bd-num]')) e.target.select(); }); }
// 창 안에서 고를 때 스크롤 자리가 그대로 있게
const keep = render => { const o = document.querySelector('.dlg'), y = o ? o.scrollTop : 0; render(); const n = document.querySelector('.dlg'); if (n && o) n.scrollTop = y; };
// 적은 값을 기록으로 바꿔요. 잘못되면 알려 줄 말을 돌려줘요
const toRec = (p, v) => { if (isBook(p)) return { status: 'done', page: page(v.pg) }; if (!+v.tot) return '전체 개수를 적어 주세요'; if (+v.wr > +v.tot) return '틀린 수가 전체보다 많아요'; return { status: 'done', total: +v.tot, wrong: +v.wr || 0 }; };
const anyPlan = id => plan(id) || DT.flatMap(t => t.sids.map(i => dtPlan(t, i))).find(p => p.id === id);
async function copy(t) { try { await navigator.clipboard.writeText(t); return true; } catch { const a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(a); a.select(); let ok = false; try { ok = document.execCommand('copy'); } catch {} a.remove(); return ok; } }
// Mbest만 듣는 새 학생: 관리 명단에 넣고(app.js의 addStu), 그 학생의 진도 수정 창을 바로 열어요
async function mNew({ render, toast, addStu }) {
  const k = B.dl, name = k.name.trim().replace(/\s+/g, ' '); if (!name) return toast('학생 이름을 적어 주세요'); if (!k.grade) return toast('학년을 골라 주세요');
  const uid = await addStu({ name, grade: k.grade }); if (!uid) return;
  if (B.dl === k) B.dl = null;
  if (!LV) { const c = '반 없음'; if (!CLS.some(x => x[0] === c)) CLS.push([c, '', [], '']); ST.push({ name: esc(name), grade: k.grade, cls: c, time: '', days: [], test: null, mb: [], words: null, past: [], books: [], sb: [], uid }); }
  render();
  for (let n = 0; n < 30; n++) { const i = ST.findIndex(s => s.uid === uid); // 저장 중이면 새 명단이 화면에 들어올 때까지 잠깐 기다려요
    if (i >= 0) { if (!isOpen()) act('bd-st', { v: String(i) }, 'mbest', { render, toast }); return; }
    await new Promise(r => setTimeout(r, 200)); if (isOpen()) return; render(); }
}
export function act(a, ds, tab, { render, toast, sure, pdf, addStu, hw }) {
  if (a === 'bd-hwk') { from = '[data-a="bd-hwk"]'; B.fresh = true; B.dl = { t: 'hwk' }; return render(); }
  if (a === 'bd-hg') { B.hg = ds.v; return render(); }
  if (a === 'bd-ho') { B.ho = !B.ho; return render(); }
  if (a === 'bd-ha') { B.ha = !B.ha; return render(); }
  if (['bd-hws', 'bd-hwn', 'bd-hwq', 'bd-hwb', 'bd-hwrr'].includes(a)) { const was = hwOpen() ? B.dl : null; if (!was) { from = `[data-a="${a}"][data-v="${CSS.escape(ds.v)}"]`; B.fresh = true; }
    if (a === 'bd-hwq') was.q = +ds.v; else if (a === 'bd-hwb') B.dl = was.back; else if (a !== 'bd-hwrr') B.dl = { ...(a === 'bd-hws' ? { t: 'hws', k: ds.v } : { t: 'hwn', id: ds.v, q: +ds.q || 0 }), ...(was ? { back: { ...was, back: null } } : {}) };
    if (hw) hw.report(hMats(), a === 'bd-hwrr'); return a === 'bd-hwq' || a === 'bd-hwrr' ? keep(render) : render(); }
  if (a === 'bd-hwon') { const pw = (document.getElementById('bd-hwp') || {}).value || ''; if (!pw.trim()) return toast('비밀번호를 적어 주세요');
    if (hw) return hw.on(pw.trim()); setHw({ on: true, err: '', data: exHw(), rep: exRep() }); B.dl = null; toast('예시 숙제를 보여 줘요'); return render(); }
  if (a === 'bd-hwre') { if (hw) return hw.load(true); B.dl = null; toast('숙제를 새로 불러왔어요'); return render(); }
  if (a === 'bd-hwoff') { if (hw) hw.off(); else setHw({ on: false, err: '', data: null, rep: {} }); B.dl = null; toast('학원앱 숙제 연결을 끊었어요'); return render(); }
  if (a === 'bd-mnew') return mNew({ render, toast, addStu });
  const i = +ds.id, d = B.d, p = ds.v && anyPlan(ds.v);
  if (a === 'bd-sub') B.sub[ds.v] = +ds.i;
  if (a === 'bd-week') B.mc = add(B.mc, +ds.v);
  if (a === 'bd-home') B.mc = NOW;
  if (a === 'bd-by') B.by = +ds.v;
  if (a === 'bd-cls') { B.cls = ds.v; B.hp = 0; }
  if (a === 'bd-mday') { B.mc = ds.v; if (ds.go) { B.sub.mbest = 0; B.grade = ''; } }
  if (a === 'bd-mm') B.mm = ds.v;
  if (a === 'bd-mu') B.mu = ds.v;
  if (a === 'bd-mpdf') return pdf(mbestDoc(B.who), `${ST[B.who].name} Mbest 진도 기록 ${NOW}.pdf`);
  if (a === 'bd-sadds') { from = '[data-a="bd-sadds"]'; B.fresh = true; B.st = null; B.dl = { t: 'mwho', name: '', grade: '' }; }
  if (a === 'bd-sadd') { from = '[data-a="bd-sadd"]'; B.fresh = true; B.st = null; B.dl = draftOf(); }
  if (a === 'bd-st') { from = B.dl && B.dl.t === 'mwho' ? '[data-a="bd-sadds"]' : `[data-a="bd-st"][data-v="${ds.v}"]${ds.u ? `[data-u="${ds.u}"]` : ''}`; B.fresh = true; const L = ST[+ds.v].sb.map(draftOf), x = L.find(k => k.id === ds.u) || (ds.u ? null : L.find(k => !k.done)); B.st = { i: +ds.v, sub: x ? x.sub : '', L, was: new Map(L.map(k => [k, JSON.stringify(k)])) }; B.dl = x || { ...draftOf(), none: true }; }
  if (['bd-ssub', 'bd-stab', 'bd-snew', 'bd-strm', 'bd-stfin'].includes(a)) { const k = B.dl, again = () => { keep(render); const f = document.querySelector(a === 'bd-ssub' ? `.dlg [data-a="bd-ssub"][data-v="${ds.v}"]` : '.dlg [data-k="course"]'); if (f) f.focus({ preventScroll: true }); };
    if (a === 'bd-ssub') goBook(ds.v, inSub(ds.v).find(x => !x.done) || inSub(ds.v)[0]); if (a === 'bd-stab') goBook(B.st.sub, B.st.L[+ds.v]); if (a === 'bd-snew') goBook(B.st.sub); if (a === 'bd-stfin') { k.done = !k.done; toast(k.done ? '저장하면 끝낸 책으로 옮겨요. 기록은 그대로 남아요' : '저장하면 다시 진도에 나와요'); }
    if (a === 'bd-strm') { const drop = () => { k.rm = true; goBook(k.sub, inSub(k.sub)[0]); again(); }; if (!k.id) return drop(); return sure(`"${k.sub} ${k.course}" 책을 뺄까요? 저장을 누르면 기록도 함께 없어져요.`).then(ok => { if (ok && B.st) drop(); }); }
    return again(); }
  if (a === 'bd-stsave') { const m = saveStu(); if (m) { toast(m); return keep(render); } toast('저장했어요'); }
  if (a === 'bd-sthist') { B.who = B.st.i; B.mu = B.dl.id; B.mm = ''; B.sub.mbest = 3; }
  if (a === 'bd-dall') { d.one = ''; return keep(render); }
  if (a === 'bd-ssave') { const m = saveSub(); if (!Array.isArray(m)) return toast(m); toast(m[0]); }
  if (a === 'bd-sredo') { subj(ds.v).done = false; toast('다시 진도에 나와요'); }
  if (a === 'bd-who') { B.who = +ds.v; B.mu = ''; B.mm = ''; }
  if (a === 'bd-go') B.cur = wday(B.cur, +ds.v);
  if (a === 'bd-now') B.cur = NOW;
  if (a === 'bd-grade') B.grade = ds.v;
  if (a === 'bd-tk') B.tk[B.sub.today] = ds.v;
  if (a === 'bd-sort') B.byG = !B.byG;
  if (a === 'bd-hp') B.hp = +ds.v ? Math.max(0, B.hp + +ds.v) : 0;
  if (a === 'bd-stu') { B.hs = +ds.v; B.hb = ''; B.sub.wtest = 2; B.cls = ST[B.hs].cls; requestAnimationFrame(() => { const e = document.querySelector('.sturec'); if (e && e.getBoundingClientRect().top > innerHeight - 160) e.scrollIntoView({ block: 'center' }); }); }
  if (a === 'bd-hb') B.hb = ds.v;
  // 한 줄(한 학생)의 기록과 결석. 틀림을 비워 두면 0으로 기록해요(Haley). 시험이 둘인데 하나만 적었으면 적은 것만, 결석한 시험은 숫자를 적어야 기록해요
  if (a === 'bd-recl') { const q = (only || ds.v).split(',').map(anyPlan), out = [], wrote = p => Object.values(B.ty[p.id + '_' + B.cur] || {}).some(x => x !== ''), one = q.some(wrote); for (const p of q) { const k = p.id + '_' + B.cur, v = val(p, B.cur); if (!isBook(p) && v.tot === '') v.tot = cntOf(p, B.cur); const st = (recAt(p, B.cur) || {}).status; if (!only && !wrote(p) && (one ? st !== 'done' : st === 'absent')) continue; if (isBook(p) && !v.pg && q.length > 1) continue; const x = toRec(p, v); if (typeof x === 'string') return toast(`${ST[p.i].name}, ${x}`); out.push([p, k, x]); }
    if (!out.length) return toast(`${ST[q[0].i].name}, 결석한 시험이에요. 시험을 봤으면 틀린 개수를 적어 주세요`); for (const [p, k, x] of out) { setRec(p, B.cur, x); delete B.ty[k]; } }
  if (a === 'bd-absl') { const q = ds.v.split(',').map(anyPlan), had = q.some(p => (recAt(p, B.cur) || {}).status === 'done') || q.every(p => recAt(p, B.cur)); for (const p of q) { delete B.ty[p.id + '_' + B.cur]; if (had) delete R[p.id + '_' + B.cur]; else setRec(p, B.cur, { status: 'absent', n: Date.now() }); } }
  if (a === 'bd-delrec') return sure('이 기록을 지울까요? 지우면 진도도 그만큼 돌아가요.').then(ok => { if (ok) { delete R[ds.v]; render(); } });
  if (a === 'bd-redo') { p.done = false; toast('다시 진행 중인 교재로 옮겼어요'); }
  if (a === 'bd-csv') return copy(csv(ds.v)).then(ok => toast(ok ? '표를 복사했어요. 엑셀에 붙여 넣으세요' : '이 화면에서는 복사가 막혀 있어요'));
  if (a === 'bd-pdf') return pdf(testDoc(B.hs), `${ST[B.hs].name} 진도 기록 ${NOW}.pdf`);
  if (a === 'bd-dl') { from = `[data-a="bd-dl"][data-v="${ds.v}"]`; B.fresh = true; const t = DT.find(t => String(t.id) === ds.id);
    B.dl = ds.v === 'x' ? { t: 'x', c: B.xc, i: null, pid: '', rt: '' } : ds.v === 'miss' ? { t: 'miss' } : { t: 'dt', book: '', range: '', date: B.cur, count: 30, ...t, who: t ? [...t.sids] : [] }; }
  if (a === 'bd-xsave') { const x = xPick(xBooks(B.dl.i), B.dl.pid), rt = !!B.dl.rt, L = rt && lastDone(x, B.cur); XT.push({ pid: (x.of || x).id, date: B.cur, rt, ...(x.of ? { sl: x.sl, ...(L && !isBook(x) ? { u: L.unit } : {}) } : {}) }); toast('목록에 넣었어요. 결과를 기록해 주세요'); }
  if (a === 'bd-xrm') { const [q, n] = cut(ds.v), at = XT.findIndex(x => x.pid === q && slN(x) === n && x.date === B.cur); if (at >= 0) XT.splice(at, 1); toast('이날 목록에서 뺐어요'); return keep(render); }
  if (a === 'bd-gone') return sure(`${ST[i].name} 학생을 목록에서 뺄까요? 적어 둔 기록은 지우지 않아요.`).then(ok => { if (!ok) return; ST[i].gone = true; B.ps = null; B.bk = null; B.st = null; B.dl = null; toast('목록에서 뺐어요'); render(); });
  if (a === 'bd-dtsave') { const k = B.dl; if (!k.book.trim()) return toast('책 이름을 적어 주세요'); if (!k.date) return toast('날짜를 골라 주세요'); if (!k.who.length) return toast('학생을 골라 주세요');
    const v = { book: k.book.trim(), range: k.range.trim(), date: k.date, count: +k.count || '', sids: [...k.who].sort() }, old = DT.find(t => t.id === k.id), id = old ? old.id : LV ? nid() : ++seq;
    if (old) for (const r of Object.values(R)) if (r.pid.startsWith(`dt${id}-`)) { delete R[r.pid + '_' + r.date]; if (v.sids.includes(r.i)) R[r.pid + '_' + v.date] = { ...r, date: v.date }; }
    if (old) Object.assign(old, v); else DT.push({ id, ...v }); B.cur = v.date; toast('일일테스트를 저장했어요'); }
  if (a === 'bd-dtdel') return sure('이 일일테스트와 그 기록을 삭제할까요?').then(ok => { if (!ok) return; const id = B.dl.id; DT.splice(DT.findIndex(t => t.id === id), 1); for (const q of Object.keys(R)) if (q.startsWith(`dt${id}-`)) delete R[q]; B.dl = null; toast('일일테스트를 삭제했어요'); render(); });
  if (a === 'bd-mabs') { setRec(p, ds.id, { status: 'absent' }); if (!missed().length) B.dl = null; return keep(render); }
  if (a === 'bd-mgo') { B.cur = ds.id; B.by = 0; }
  if (a === 'bd-mall') return sure(`빠진 기록 ${missed().length}개를 모두 결석으로 남길까요?`).then(ok => { if (!ok) return; for (const [, q, day] of missed()) setRec(q, day, { status: 'absent' }); B.dl = null; toast('모두 결석으로 남겼어요'); render(); });
  if (a === 'bd-badd') { from = '[data-a="bd-badd"]'; B.fresh = true; B.ps = null; B.bk = newBk([]); }
  if (a === 'bd-ps') { B.dl = null; from = `[data-a="bd-ps"][data-id="${i}"]`; B.fresh = true; const L = [...act1(ST[i]).sort(byName), ...ST[i].books.filter(p => p.done)].map(bkOf), was = new Map(L.map(k => [k, JSON.stringify(k)])); if (!L.some(k => !k.done)) L.push(newBk([i])); B.ps = { i, L, was }; B.bk = L.find(k => !k.done); }
  if (['bd-pstab', 'bd-psnew', 'bd-bdel', 'bd-bfin'].includes(a)) { const S = B.ps, k = B.bk, again = q => { keep(render); const f = document.querySelector(q || '.pstabs [aria-pressed=true]') || document.querySelector('.dlg'); if (f) f.focus({ preventScroll: true }); };
    if (a === 'bd-pstab') B.bk = S.L[+ds.v];
    if (a === 'bd-psnew') S.L.push(B.bk = newBk([S.i]));
    if (a === 'bd-bfin') { k.done = !k.done; toast(k.done ? '저장하면 끝낸 교재로 옮겨요. 기록은 그대로 남아요' : '저장하면 다시 진도에 나와요'); return again('.dlg [data-a="bd-bfin"]'); }
    if (a === 'bd-bdel') { const drop = () => { k.rm = true; B.bk = S.L.find(x => !x.rm && !x.done) || S.L.find(x => !x.rm) || null; again(); }; if (!k.edit) return drop(); return sure(`"${k.name}" 교재를 뺄까요? 저장을 누르면 기록도 함께 없어져요.`).then(ok => { if (ok && B.ps) drop(); }); }
    return again(); }
  if (a === 'bd-pssave') { const m = savePlans(); if (m) { toast(m); return keep(render); } toast('저장했어요'); }
  if (a === 'bd-bset') { const k = B.bk || B.dl, flip = (L, v) => (L.includes(v) ? L.filter(x => x !== v) : [...L, v]);
    if (ds.id === 'kinds') k.kinds = [ds.v]; else if (['rt', 'sub', 'kind', 'unit', 'pid'].includes(ds.id)) k[ds.id] = ds.v; else if (ds.id === 'mem' || ds.id === 'prob') k[ds.id] = !k[ds.id]; else if (ds.id === 'cls') { const L = ST.map((s, q) => q).filter(q => ST[q].cls === ds.v); k.who = L.every(q => k.who.includes(q)) ? k.who.filter(q => !L.includes(q)) : [...new Set([...k.who, ...L])]; } else k[ds.id] = flip(k[ds.id], +ds.v);
    if (k.t === 'sub' && ds.id === 'days' && k.days.includes(+ds.v) && !k['t' + ds.v]) k['t' + ds.v] = k.days.map(q => k['t' + q]).find(Boolean) || (ST[k.who[0]] || {}).time || '';
    keep(render); const nm = (ds.id === 'mem' || ds.id === 'prob') && k[ds.id], f = document.querySelector(nm ? `.dlg [data-k="${ds.id}N"]` : `.dlg [data-a="bd-bset"][data-id="${ds.id}"][data-v="${ds.v}"]`); if (f) { f.focus({ preventScroll: true }); if (nm) f.select(); } return; }
  if (a === 'bd-bsave') { const m = saveBook(); if (!Array.isArray(m)) return toast(m); tie(bkName(B.bk), B.bk.kinds, B.bk.wb); toast(m[0]); }
  if (a === 'bd-open') { from = `[data-a="bd-open"][data-id="${ds.id}"][data-v="${ds.v}"]${ds.d ? `[data-d="${ds.d}"]` : ''}`; openDay(i, ds.d || NOW, /^m./.test(ds.v) ? ds.v.slice(1) : ''); }
  if (a === 'bd-tab1') { d.b[ds.id].abs = !d.b[ds.id].abs; return keep(render); }
  if (['bd-mab', 'bd-mout', 'bd-min', 'bd-ox'].includes(a)) { const r = d.m[ds.id];
    if (a === 'bd-mab') r.abs = !r.abs; if (a === 'bd-mout') d.out[ds.id] = !d.out[ds.id]; if (a === 'bd-min') d.m[ds.id] = mRow(null);
    if (a === 'bd-ox') { const k = ds.v.slice(0, -1), v = ds.v.slice(-1); r[k] = r[k] === v ? '' : v; }
    keep(render); const f = document.querySelector(a === 'bd-min' ? `.dlg [data-b="${ds.id}"]` : `.dlg [data-a="${a}"]${ds.id ? `[data-id="${ds.id}"]` : ''}${ds.v ? `[data-v="${ds.v}"]` : ''}`); if (f) f.focus({ preventScroll: true }); return; }
  if (a === 'bd-save') { const m = saveDay(tab); if (m) return toast(m);
    if (ds.v === 'next') { const n = mNext(d); toast(`${ST[B.at].name} 저장했어요`); if (n) { openDay(n.i, d.date, d.one ? n.u : ''); return render(); } } }
  const close = ['bd-save', 'bd-close', 'bd-bsave', 'bd-pssave', 'bd-xsave', 'bd-dtsave', 'bd-mgo', 'bd-ssave', 'bd-stsave', 'bd-sthist'].includes(a); if (close) { B.at = null; B.d = null; B.bk = null; B.ps = null; B.dl = null; B.st = null; }
  render();
  if (close && from) { const el = document.querySelector(from); if (el) el.focus({ preventScroll: true }); }
}
export const reset = () => { B.xc = undefined; B.bk = null; B.ps = null; B.dl = null; B.st = null; B.cur = NOW; B.hp = 0; B.at = null; B.d = null; B.mc = NOW; B.mm = ''; };

/* ───────── 실제 사이트: 예전 진도표에서 불러온 기록으로 바꿔 끼우기 ─────────
   v = records.js의 toBoard 결과. null이면 모두 비워요. 예시 학생과 기록은 남지 않아요 */
export const tabs = tab => segs(tab);
// 기록을 교재·학생·과목별로 미리 묶어 둬요. 화면에서 적을 때마다 다시 묶어요
export function index() {
  const group = (o, k) => { const g = {}; for (const r of Object.values(o).sort(byWhen)) (g[r[k]] = g[r[k]] || []).push(r); return g; };
  Object.assign(LV, { byP: group(R, 'pid'), byI: group(R, 'i'), byU: group(M, 'uid') });
}
export const now = () => ({ ST, R, DT, XT, M, ONE });
export function live(v) {
  if (!LV || !v) setHw({ data: null, on: false, busy: false, err: '', rep: {} }); // 예시 숙제는 지워요
  const first = !LV, was = LV ? { who: (ST[B.who] || {}).key, hs: (ST[B.hs] || {}).key } : {};
  v = v || { ST: [], R: {}, DT: [], M: {}, ONE: {}, CLS: [], XT: [], off: { t: [], m: [] } };
  LV = { off: v.off };
  for (const [a, b] of [[ST, v.ST], [DT, v.DT], [XT, v.XT], [CLS, v.CLS]]) a.splice(0, a.length, ...b);
  for (const [a, b] of [[R, v.R], [M, v.M], [ONE, v.ONE]]) { for (const k of Object.keys(a)) delete a[k]; Object.assign(a, b); }
  index();
  const t = schoolDay(), n = iso(t); if (n !== NOW) { if (B.cur === NOW) B.cur = n; if (B.mc === NOW) B.mc = n; T = t; NOW = n; wd = t.getDay() - 1; title = `${dl(t)} ${DOW[t.getDay()]}요일`; }
  if (first) { B.sub = { today: 0, wtest: 0, mbest: 0, hw: 0 }; B.ty = {}; reset(); }
  TC = mkTC(); EX = '';
  if (!CLS.some(c => c[0] === B.cls)) B.cls = CLS[0] ? CLS[0][0] : '';
  const find = (k, ok) => { const i = ST.findIndex(s => s.key === k); return i >= 0 ? i : Math.max(0, ST.findIndex(ok)); };
  B.who = find(was.who, s => s.sb.length); B.hs = find(was.hs, s => s.cls === B.cls && s.books.length);
}
