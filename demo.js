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
const here = ST.map((s, i) => [s, i]).filter(([s]) => s.days.includes(wd)).sort(([a], [b]) => a.time.localeCompare(b.time));
const blank = s => ({ abs: false, tot: '30', wr: '', t: false, m: s.mb.map(() => ({ lec: [], k: {} })) });
const B = { sub: { wtest: 0, mbest: 0 }, r: {}, at: null, d: null, by: 0, cls: here[0][0].cls, day: wd, who: 4, week: 0, fresh: false };
here.slice(0, 2).forEach(([s, i], q) => { const r = blank(s); r.t = !!s.test; r.wr = q ? '0' : '2'; if (!q && s.mb.length && s.mb[0][4].includes(wd)) r.m[0].lec = [s.mb[0][2] + 1]; B.r[i] = r; });
const rec = i => B.r[i] || blank(ST[i]);
const meta = s => `${s.grade}, ${s.cls}`;
const hl = (on, abs, k = '') => `class="mk ${k}" data-s="${abs ? 'abs' : on ? 'on' : ''}"`;
const pg = (p, l, r = '') => `<div class="pg" style="--p:${p}"><span class="grow">${l}</span><span class="num">${r}</span></div>`;
const seg = (tab, names) => `<div class="tseg" role="group" aria-label="하위 메뉴">${names.map((n, i) => `<button data-a="bd-sub" data-v="${tab}" data-i="${i}" aria-pressed="${B.sub[tab] === i}">${n}</button>`).join('')}</div>`;
const later = (label, cls = 'b') => `<button class="${cls}" data-a="bd-later">${label}</button>`;
const EX = '<p class="exnote">예시 화면이에요. 눌러 볼 수 있지만 지어낸 학생이고, 새로고침하면 기록이 처음으로 돌아가요.</p>';
const CHEV = d => `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
// 제목의 주차·날짜를 누르면 이번 주와 오늘로 돌아와요. 다른 주나 요일을 볼 때는 밑줄로 알려 줘요
const home = (t, away, i = 0) => `<button class="homeb" data-a="bd-home" data-i="${i}" ${away ? 'data-away' : ''} title="누르면 이번 주, 오늘로 돌아와요">${t}</button>`;
const top = (h, p, extra = '') => `<div class="band"><h1>${h}</h1><p role="status">${p}</p>${extra}</div>${EX}`;

// 전체를 먼저, 틀림을 다음에. 이름을 칸 안에 넣어 두 칸을 구별해요
const numIn = (v, ch, name, i = '') => [['tot', '전체', '전체 단어 수'], ['wr', '틀림', '틀린 수']].map(([k, t, l]) => `<label class="nin"><span>${t}</span><input class="num" inputmode="numeric" maxlength="3" data-ch="${ch}" data-id="${i}" data-k="${k}" value="${v[k]}" placeholder="0" aria-label="${name} ${l}"></label>`).join('');
function todayBoard() {
  const c = { t: [0, 0], m: [0, 0] };
  const rows = here.map(([s, i], q) => {
    const x = rec(i), mb = s.mb.map((m, j) => [m, x.m[j]]).filter(([m]) => m[4].includes(wd)), first = !q || here[q - 1][0].time !== s.time;
    const tv = x.abs ? '결석' : x.t ? `-${x.wr || 0} / ${x.tot}` : '기록하기';
    if (s.test) { c.t[1]++; if (x.t || x.abs) c.t[0]++; }
    const test = s.test ? `<button ${hl(x.t, x.abs, 'k-test')} data-a="bd-open" data-id="${i}" data-v="t" aria-label="${s.name} 단어시험 ${s.test[1]} ${s.test[2]}, ${tv}"><b class="num rg">${s.test[1]} ${s.test[2]}</b><span class="grow sm">${s.test[0]}</span><span class="num">${tv}</span></button>` : '<span class="mut sm">시험 없음</span>';
    const mbs = mb.map(([m, y], j) => { const ok = y.lec.length > 0, v = x.abs ? '결석' : ok ? y.lec.join(', ') + '강' : '기록하기'; c.m[1]++; if (ok || x.abs) c.m[0]++;
      return `<button ${hl(ok, x.abs, 'k-mbest')} data-a="bd-open" data-id="${i}" data-v="m${j}" aria-label="${s.name} ${m[0]}, ${v}"><b>${m[0]}</b><span class="grow">${m[1]}</span><span class="num">${v}</span></button>`; }).join('');
    return `<tr class="${first ? 'grp' : ''}"><td><span class="num tm">${first ? s.time : `<span class="sr">${s.time}</span>`}</span></td><th scope="row"><b class="sname">${s.name}</b><div class="mut sm">${meta(s)}</div></th>
      <td>${test}</td><td><div class="stack">${mbs || '<span class="mut sm">수업 없음</span>'}</div></td><td>${s.words ? `<div class="strong">${s.words[0]}</div><div class="mut sm">${s.words[1]}</div>` : '<span class="mut">쓰지 않음</span>'}</td></tr>`;
  }).join('');
  const left = c.t[1] - c.t[0] + c.m[1] - c.m[0];
  return top(title, `오늘 ${here.length}명이 와요. ${left ? `기록할 것이 <b>${left}개</b> 남았어요.` : '모두 기록했어요.'}`, `<div class="tcount"><span>단어시험 <b class="num">${c.t[0]} / ${c.t[1]}</b></span><span>엠베스트 <b class="num">${c.m[0]} / ${c.m[1]}</b></span></div>`)
    + `<div class="tscroll"><table class="t" style="min-width:1000px"><thead><tr><th scope="col" style="width:9%">시간</th><th scope="col" style="width:13%">학생</th><th scope="col" style="width:29%">단어시험</th><th scope="col" style="width:32%">엠베스트</th><th scope="col" style="width:17%">WORDS</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}

function testBoard() {
  const sub = B.sub.wtest, tabs = seg('wtest', ['오늘 시험', '진도 설정', '기록표']);
  if (sub === 1) return top('학생별 진도 설정', '시험이 끝나면 다음 범위로 저절로 넘어가요.', tabs) + `<div class="tscroll"><table class="t" style="min-width:900px"><thead><tr><th scope="col">학생</th><th scope="col">교재</th><th scope="col">요일</th><th scope="col">다음 시험</th><th scope="col" style="width:24%">진행</th><th scope="col"><span class="sr">설정</span></th></tr></thead><tbody>
    ${ST.filter(s => s.test).map(s => { const p = pct(s.test[2] - 1, s.test[3]); return `<tr><th scope="row"><b class="sname">${s.name}</b><div class="mut sm">${meta(s)}</div></th><td>${s.test[0]}</td><td>${s.days.length === 5 ? '월–금' : s.days.map(d => DOW[d + 1]).join(', ')}</td><td><b class="num rg">${s.test[1]} ${s.test[2]}</b></td><td>${pg(p, `<span class="num">${p}</span>`)}</td><td class="r">${later('진도 설정')}</td></tr>`; }).join('')}</tbody></table></div>`;
  if (sub === 2) {
    const cd = CLS.find(c => c[0] === B.cls)[2], dates = []; for (let d = T; dates.length < 5; d = addDays(d, -1)) if (cd.includes(d.getDay())) dates.unshift(d);
    const isT = iso(dates[4]) === iso(T);
    const rows = ST.map((s, i) => [s, i]).filter(([s]) => s.test && s.cls === B.cls).map(([s, i]) => {
      const x = rec(i), v = [...s.past]; if (isT) { v.shift(); v.push(x.abs ? null : x.t ? +x.wr || 0 : undefined); }
      const num = v.filter(k => typeof k === 'number'); let n = s.test[2] - v.slice(0, isT ? 4 : 5).filter(k => typeof k === 'number').length;
      return `<tr><th scope="row"><b class="sname">${s.name}</b><div class="mut sm">${meta(s)}</div></th>${v.map(k => `<td><div ${hl(typeof k === 'number', k === null)}><b class="num grow">${k === undefined ? '기록 전' : k === null ? '결석' : `${s.test[1]} ${n++}`}</b><span class="num">${typeof k === 'number' ? '-' + k : ''}</span></div></td>`).join('')}<td><b class="num tm">${pct(num.length * 30 - num.reduce((a, b) => a + b, 0), num.length * 30)}</b></td></tr>`; }).join('');
    return top('진도 기록표', '칠해진 칸은 기록한 날이에요.', tabs) + `<div class="tbar"><div class="optset" role="group" aria-label="반">${CLS.map(c => `<button class="pickb" data-a="bd-cls" data-v="${c[0]}" aria-pressed="${B.cls === c[0]}">${c[0]}</button>`).join('')}</div><span class="push"></span>${later('표 전체 CSV 복사')}</div>
      <div class="tscroll"><table class="t" style="min-width:940px"><thead><tr><th scope="col" style="width:14%">학생</th>${dates.map(d => `<th scope="col">${d.getMonth() + 1}/${d.getDate()} (${DOW[d.getDay()]})</th>`).join('')}<th scope="col" style="width:11%">정답률</th></tr></thead><tbody>${rows}</tbody></table></div>`;
  }
  const L = here.filter(([s]) => s.test);
  const row = ([s, i]) => { const x = rec(i), done = x.t && !x.abs;
    return `<div class="trow"><div class="who"><b class="sname">${s.name}</b><div class="mut sm">${meta(s)}</div></div>
      <div ${hl(done, x.abs)}><b class="num big">${s.test[1]} ${s.test[2]}</b><span class="grow">${s.test[0]}</span><b class="num">${x.abs ? '결석' : done ? `-${x.wr || 0} / ${x.tot}` : ''}</b></div>
      <div class="ins">${x.abs ? '<span>다음 시험도 같은 범위예요.</span>' : done ? '' : numIn(x, 'bd-num', s.name, i)}</div>
      <div class="btns"><button class="g" data-a="bd-abs" data-id="${i}">${x.abs ? '결석 취소' : '결석'}</button>${x.abs ? '' : `<button class="b" data-a="bd-rec" data-id="${i}" aria-label="${s.name} ${done ? '수정' : '기록'}">${done ? '수정' : '기록'}</button>`}</div></div>`; };
  const books = [...new Set(L.map(([s]) => s.test[0]))].sort();
  return top(title, `시험 ${L.length}개 중 ${L.filter(([, i]) => rec(i).t || rec(i).abs).length}개를 기록했어요.`, tabs)
    + `<div class="tbar"><div class="optset" role="group" aria-label="보기 방식">${['학생별', '교재별'].map((n, i) => `<button class="pickb" data-a="bd-by" data-v="${i}" aria-pressed="${B.by === i}">${n}</button>`).join('')}</div><span class="push"></span>${later('추가 시험 넣기')}${later('일일테스트 넣기')}</div>`
    + (B.by ? books.map(b => { const q = L.filter(([s]) => s.test[0] === b); return `<h2 class="bh">${b} ${q.length}명</h2>${q.map(row).join('')}`; }).join('') : L.map(row).join(''));
}

function mbestBoard() {
  const sub = B.sub.mbest, tabs = seg('mbest', ['진도', '수업', '기록']), own = ST.map((s, i) => [s, i]).filter(([s]) => s.mb.length);
  if (sub === 1) return top(home(`${DOW[B.day + 1]}요일 수업`, B.day !== wd), '칠해진 만큼 강의를 들었어요.', tabs) + `<div class="tbar"><div class="optset" role="group" aria-label="요일">${[0, 1, 2, 3, 4].map(d => `<button class="pickb dw" data-a="bd-day" data-v="${d}" aria-pressed="${B.day === d}">${DOW[d + 1]}</button>`).join('')}</div></div>
    ${own.filter(([s]) => s.mb.some(m => m[4].includes(B.day))).sort(([a], [b]) => a.time.localeCompare(b.time)).map(([s]) => `<div class="trow"><span class="num tm">${s.time}</span><div class="who"><b class="sname">${s.name}</b><div class="mut sm">${s.grade}</div></div><div class="stack grow2">${s.mb.filter(m => m[4].includes(B.day)).map(m => `<div class="lrow"><b>${m[0]}</b><span>${m[1]}</span>${pg(pct(m[2], m[3]), `지난 진도 <b class="num">${m[2]}강</b>`, pct(m[2], m[3]))}</div>`).join('')}</div></div>`).join('') || '<div class="empty">이 요일에는 수업이 없어요.</div>'}`;
  if (sub === 2) { const w = ST[B.who];
    return top('진도 기록', '학생을 고르면 과목별 기록이 나와요.', tabs) + `<div class="pane"><div class="plist" role="group" aria-label="학생 고르기">${own.map(([s, i]) => `<button data-a="bd-who" data-v="${i}" aria-pressed="${B.who === i}">${s.name} <span class="sm">${s.grade}</span></button>`).join('')}</div>
      <div class="pbody"><div class="tbar"><h2 class="ph2">${w.name}</h2><span class="push"></span>${later('PDF 다운로드')}</div>${w.mb.map(m => { const ds = []; for (let d = addDays(T, -1); ds.length < 4; d = addDays(d, -1)) if (m[4].includes(d.getDay() - 1)) ds.push(d);
        return `<section class="hist"><div class="lrow"><b>${m[0]}</b><b>${m[1]}</b>${pg(pct(m[2], m[3]), `<span class="num">${m[2]} / ${m[3]}강</span>`, pct(m[2], m[3]))}</div><table class="t"><thead><tr><th scope="col">날짜</th><th scope="col">진도</th><th scope="col">암기</th><th scope="col">문제</th></tr></thead><tbody>${ds.map((d, q) => `<tr><th scope="row">${dl(d)} (${DOW[d.getDay()]})</th><td><b class="num">${m[2] - q}강</b></td><td>${m[5].includes('암기') ? (q === 2 ? 'X' : 'O') : '없음'}</td><td>${m[5].includes('문제') ? (q === 1 ? 'X' : 'O') : '없음'}</td></tr>`).join('')}</tbody></table></section>`; }).join('')}</div></div>`; }
  let left = 0; const wk = B.week, week = [0, 1, 2, 3, 4].map(d => addDays(T, d - wd + wk * 7));
  const past = (m, d) => m[2] + wk * m[4].length - m[4].filter(k => k > d).length + m[4].filter(k => k >= wd).length; // 그날까지 들은 강의
  const rows = own.map(([s, i]) => { const x = rec(i);
    return `<tr><th scope="row"><b class="sname">${s.name}</b><div class="mut sm">${s.grade}</div></th>${week.map((_, d) => `<td><div class="stack">${s.mb.map((m, j) => {
      if (!m[4].includes(d)) return ''; const l = x.m[j].lec;
      if (wk < 0 || (!wk && d < wd)) return past(m, d) > 0 ? `<div ${hl(true)}><b>${m[0]}</b><span class="num">${past(m, d)}강</span></div>` : '';
      if (wk > 0 || d > wd) return `<div class="plan"><b>${m[0]}</b> <span class="mut sm">${m[1]}</span></div>`;
      const v = x.abs ? '결석' : l.length ? l.join(', ') + '강' : '기록하기'; if (!x.abs && !l.length) left++;
      return `<button ${hl(l.length, x.abs)} data-a="bd-open" data-id="${i}" data-v="m${j}" aria-label="${s.name} ${m[0]}, ${v}"><b>${m[0]}</b><span class="grow">${m[1]}</span><span class="num">${v}</span></button>`; }).join('')}</div></td>`).join('')}</tr>`; }).join('');
  const isNow = q => !wk && q === wd, th = week[3], name = `${th.getMonth() + 1}월 ${Math.ceil(th.getDate() / 7)}주차`; // 목요일이 든 달로 몇 주차인지 세요
  const go = (v, t, c) => `<button class="wkb" data-a="bd-week" data-v="${v}" aria-label="${t}">${c}</button>`;
  return `<div class="band"><div class="wknav">${go(-1, '이전 주차', CHEV('m15 5-7 7 7 7'))}<h1>${home(name, wk)}</h1>${go(1, '다음 주차', CHEV('m9 5 7 7-7 7'))}</div>
      <p role="status">${home(`${dl(week[0])} ~ ${dl(week[4])}`, wk, 1)}${wk ? '' : left ? `, 오늘 기록할 진도 <b>${left}개</b>` : ', 오늘 진도를 모두 기록했어요'}</p>${tabs}</div>${EX}${pickMb()}
    <div class="tscroll"><table class="t" style="min-width:1000px"><thead><tr><th scope="col" style="width:11%">학생</th>${week.map((d, q) => `<th scope="col" style="width:${wk ? 17.8 : q === wd ? 30 : 14.7}%">${isNow(q) ? `<b class="now">${d.getDate()}일 (${DOW[d.getDay()]}) 오늘</b>` : `${d.getDate()}일 (${DOW[d.getDay()]})`}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>`;
}

// 엠베스트 기록 칸 색 고르기(시안). 하나로 정해지면 지우고 style.css의 --mark에 적어요
const MBC = [['살구', '#ffcb94'], ['귤', '#ffc266'], ['꿀', '#ffd45e'], ['복숭아', '#ffc7ae']];
const pickMb = () => `<div class="tbar"><span class="mut sm">기록 칸 색 고르기</span><div class="optset" role="group" aria-label="기록 칸 색">${MBC.map(([n, c], i) => `<button class="chip ${(B.mbc || 0) === i ? 'on' : ''}" style="background:${c}" data-a="bd-mbc" data-v="${i}" aria-pressed="${(B.mbc || 0) === i}">${n}</button>`).join('')}</div></div>`;

function dialog(tab) {
  if (B.at === null) return '';
  const s = ST[B.at], d = B.d, withT = tab !== 'mbest' && s.test, f = B.fresh ? 'data-autofocus' : ''; B.fresh = false;
  const cell = (on, bad, label, attrs) => `<button class="mk mini" data-s="${bad && on ? 'abs' : on ? 'on' : ''}" aria-pressed="${on}" ${attrs}>${label}</button>`;
  const mb = s.mb.map((m, j) => [m, j]).filter(([m]) => m[4].includes(wd));
  return `<div class="dback" data-a="bd-close"></div><div class="dlg" role="dialog" aria-modal="true" aria-labelledby="bd-t" tabindex="-1" ${f}>
    <div class="dhead"><h2 id="bd-t">${s.name}</h2><span>${meta(s)}</span><button class="b push ${d.abs ? 'red' : ''}" data-a="bd-dabs" aria-pressed="${d.abs}">${d.abs ? '결석 취소' : '결석'}</button></div>
    <div class="dbody">${d.abs ? `<p>${withT ? '이날 시험과 수업이 모두 결석으로 남아요. 시험 범위는 다음 시험일에 그대로 나와요.' : '이날 듣는 과목이 모두 결석으로 남아요.'}</p>` : `
      ${withT ? `<section><div class="dh"><span class="mtag">단어시험</span><b class="num big">${s.test[1]} ${s.test[2]}</b><span class="mut">${s.test[0]}</span></div><div class="ins">${numIn(d, 'bd-dnum', s.name)}</div></section>` : ''}
      ${mb.map(([m, j]) => `<section><div class="dh"><span class="mtag">엠베스트</span><b>${m[0]}</b><span class="mut">${m[1]}</span></div>
        <div class="dr" role="group" aria-label="${m[0]} 진도"><span>진도</span>${[1, 2, 3, 4].map(q => { const n = m[2] + q; return cell(d.m[j].lec.includes(n), false, n + '강', `data-a="bd-lec" data-id="${j}" data-v="${n}"`); }).join('')}</div>
        ${m[5].map(k => `<div class="dr" role="group" aria-label="${m[0]} ${k}"><span>${k}</span>${cell(d.m[j].k[k] === 'O', false, 'O', `data-a="bd-ox" data-id="${j}" data-v="${k}O"`)}${cell(d.m[j].k[k] === 'X', true, 'X', `data-a="bd-ox" data-id="${j}" data-v="${k}X"`)}</div>`).join('')}</section>`).join('')}`}
      <div class="pf-btns"><button class="b" data-a="bd-close">취소</button><button class="b k" data-a="bd-save">저장</button></div></div></div>`;
}

export const board = tab => (tab === 'today' ? todayBoard() : tab === 'wtest' ? testBoard() : mbestBoard()) + dialog(tab);
export const isOpen = () => B.at !== null;
const num = v => String(v).replace(/\D/g, '');
let from = null;
export function change(name, el) {   // 다시 그리지 않아요: 숫자를 적고 바로 버튼을 눌러도 눌리게
  el.value = num(el.value);
  if (name === 'bd-dnum') { if (B.d) B.d[el.dataset.k] = el.value; }
  else B.r[el.dataset.id] = { ...rec(+el.dataset.id), [el.dataset.k]: el.value };
}
export function act(a, ds, tab, { render, toast }) {
  const i = +ds.id, d = B.d, set = x => (B.r[i] = { ...rec(i), ...x });
  const bad = x => +(x.wr || 0) > +(x.tot || 0);
  if (a === 'bd-later') return toast('예시 화면이라 이 버튼은 아직 움직이지 않아요');
  if (a === 'bd-sub') B.sub[ds.v] = +ds.i;
  if (a === 'bd-week') B.week += +ds.v;
  if (a === 'bd-home') { B.week = 0; B.day = wd; }
  if (a === 'bd-mbc') { B.mbc = +ds.v; document.documentElement.style.setProperty('--mb', MBC[B.mbc][1]); }
  if (a === 'bd-by') B.by = +ds.v;
  if (a === 'bd-cls') B.cls = ds.v;
  if (a === 'bd-day') B.day = +ds.v;
  if (a === 'bd-who') B.who = +ds.v;
  if (a === 'bd-abs') set({ abs: !rec(i).abs });
  if (a === 'bd-rec') { const x = rec(i); if (!x.t && bad(x)) return toast('틀린 수가 전체보다 많아요'); set({ t: !x.t, wr: x.wr || '0' }); }
  if (a === 'bd-open') { from = `[data-a="bd-open"][data-id="${ds.id}"][data-v="${ds.v}"]`; B.at = i; B.d = JSON.parse(JSON.stringify(rec(i))); B.fresh = true; }
  if (a === 'bd-dabs') d.abs = !d.abs;
  if (a === 'bd-lec') { const n = +ds.v, l = d.m[i].lec; d.m[i].lec = l.includes(n) ? l.filter(v => v !== n) : [...l, n].sort((x, y) => x - y); }
  if (a === 'bd-ox') { const k = ds.v.slice(0, -1), v = ds.v.slice(-1); d.m[i].k[k] = d.m[i].k[k] === v ? '' : v; }
  if (a === 'bd-save') { if (tab !== 'mbest' && bad(d)) return toast('틀린 수가 전체보다 많아요'); if (tab !== 'mbest' && ST[B.at].test) d.t = d.wr !== ''; B.r[B.at] = d; }
  const close = a === 'bd-save' || a === 'bd-close'; if (close) { B.at = null; B.d = null; }
  render();
  if (close && from) { const el = document.querySelector(from); if (el) el.focus({ preventScroll: true }); }
}
export const reset = () => { B.at = null; B.d = null; };
