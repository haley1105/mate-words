// 예전 진도표(TEST·MBEST)에 저장된 기록을 새 화면(demo.js의 board)이 쓰는 모양으로 바꾸는 계산만 모아 둔 파일이에요.
// toBoard: 저장된 모양 → 화면 모양. snap·changes: 화면에서 바뀐 것만 찾아 저장된 모양으로 되돌려요.
// 저장하는 자리는 예전 진도표와 같아서 지금까지의 기록이 그대로 이어져요. 모르는 값은 지우지 않고 남겨 둬요.
import { readOld } from './roster.js?v=20261230130017';
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const norm = v => String(v ?? '').trim().replace(/\s+/g, '');
const vals = o => (Array.isArray(o) ? o : Object.values(o || {}));
const n0 = (v, d = 0) => (v === null || v === undefined || v === '' || !Number.isFinite(+v) ? d : +v);
const day0 = d => (+d + 6) % 7; // 예전 0=일 → 새 화면 0=월

/* ── Mbest: 적은 글에서 번호만 골라요 (예전 진도표와 같은 규칙) ── */
const nums = t => { const o = []; for (const m of String(t || '').replace(/\d+(\s*[~\-–]\s*\d+)?\s*(쪽|페이지|p|단원|번)/gi, ' ').matchAll(/(\d+)(?:\s*강?\s*[~\-–]\s*(\d+))?/g)) { const a = +m[1], b = +(m[2] || a); if (b >= a && b - a < 300) for (let i = a; i <= b; i++) o.push(i); else o.push(a, b); } return o; };
const PG = /(?:p\.?\s*)?\d+(\s*[~\-–]\s*\d+)?\s*(?:쪽|페이지|p(?![a-z]))|p\.?\s*\d+(\s*[~\-–]\s*\d+)?/gi, UN = /단원|unit|과|강|챕터|chapter/i;
const tnums = (u, t) => { t = String(t || ''); const m = t.match(PG); return nums((u.tu === 'p' ? (m ? m.join(' ') : UN.test(t) ? '' : t) : t.replace(PG, ' ').replace(/\d+(\s*[~\-–]\s*\d+)?\s*번/g, ' ')).replace(/[^\d~\-–,\s]/g, ' ')); };
const isPg = v => /^(p|쪽|페이지)$/i.test(v);
const range = r => (r.lec ? String(r.lec) : r.from ? (r.to && r.to !== r.from ? `${r.from}~${r.to}` : `${r.from}`) : '');
const lecOf = r => { const g = range(r); return g ? g + (r.st === 'part' ? ' 일부' : '') : { part: '일부 수강', miss: '미수강' }[r.st] || ''; };

/* 예전 교재 진도: 쪽수는 "~23p"로 */
const page = v => { v = String(v || '').trim(); const c = v.replace(/^~+\s*/, '').replace(/\s*p+$/i, ''); return !c ? '' : v.startsWith('~') ? `~${c}p` : `p.${c}`; };

/* raw: store.old가 준 자료, now: { students:[{id,name,grade,cls,teacher,time,days,links}], classes:[{name,teacher,days,time}] }, H: 학년 계산 */
export function toBoard(raw, now, H) {
  const keepS = o => ({ ...o, students: vals(o.students).filter(d => !d.gone) }), old = readOld({ test: keepS(raw.test), mbest: keepS(raw.mbest) }, H), ST = [], R = {}, DT = [], XT = [], M = {}, ONE = {};
  const linked = (w, p) => ((w.links || {})[p.src] || []).some(id => p.ids.includes(id));
  const same = (a, b) => !a || !b || a === b;
  const mk = v => { const s = { tl: { test: !v.uid, mbest: !v.uid, ...v.tools }, name: '', grade: '', cls: '', tch: '', time: '', days: [], books: [], sb: [], uid: '', key: '', ...v }; ST.push(s); return s; };
  // 1) 지금 명단의 학생. 이어 둔 번호(links)가 먼저, 없으면 이름이 같은 사람이 딱 한 명일 때만 이어요
  const P = old.people.filter(p => !p.away), at = new Map(), W = now.students.map(w => [w, mk({ ...w, key: 'w' + w.id, uid: w.id, tch: w.teacher || '', days: w.days || [] })]);
  for (const p of P) { const hit = W.filter(([w]) => linked(w, p)); if (hit.length) at.set(p, hit[0][1]); }
  for (const p of P) { if (at.has(p)) continue;
    const me = W.filter(([w]) => norm(w.name) === norm(p.name) && same(w.grade, p.grade) && !((w.links || {})[p.src] || []).length), other = P.filter(q => q !== p && q.src === p.src && norm(q.name) === norm(p.name));
    if (me.length === 1 && !other.length) at.set(p, me[0][1]); }
  // 2) 명단에 없는 학생도 빠뜨리지 않고 따로 한 줄. Mbest는 이름·학년이 같은 Test 학생이 한 명이면 같은 줄에
  for (const p of [...P].sort((a, b) => (a.src === 'test' ? 0 : 1) - (b.src === 'test' ? 0 : 1))) { if (at.has(p)) continue;
    const L = p.src === 'mbest' ? ST.filter(s => !s.uid && !s.mb && norm(s.name) === norm(p.name) && same(s.grade, p.grade)) : [], s = L.length === 1 && P.filter(q => q.src === 'mbest' && norm(q.name) === norm(p.name)).length === 1 ? L[0] : mk({ name: p.name, grade: p.grade, cls: p.cls, tch: p.teacher, time: p.time, key: p.key });
    if (p.src === 'mbest') { s.mb = true; s.time = s.time || p.time; } at.set(p, s); }
  const RK = g => { const m = /^(예비)?(초|중|고)(\d)/.exec(g || ''); return m ? { 초: 0, 중: 10, 고: 20 }[m[2]] + +m[3] - (m[1] ? .5 : 0) : 99; };
  ST.sort((a, b) => RK(a.grade) - RK(b.grade) || a.name.localeCompare(b.name, 'ko'));
  const idx = new Map(ST.map((s, i) => [s, i])), tid = {}, mid = {};
  for (const [p, s] of at) for (const id of p.ids) (p.src === 'test' ? tid : mid)[id] = idx.get(s);

  // 적을 때 쓸 문서 번호. 아직 문서가 없는 학생은 새 번호를 미리 정해 둬요 (tnew, mnew)
  const nid = () => 'n' + Math.random().toString(36).slice(2, 12) + Date.now().toString(36).slice(-3);
  for (const s of ST) { s.nm = s.name; s.rg = s.grade; s.rc = s.cls; const l = s.links || {}, a = [...at].filter(([, x]) => x === s).map(([p]) => p), t = a.filter(p => p.src === 'test').flatMap(p => p.ids), m = a.filter(p => p.src === 'mbest').flatMap(p => p.ids);
    s.tnew = !t.length; s.mnew = !m.length; s.td = t.length ? t : [(l.test || [])[0] || nid()]; s.mds = m; s.md = m[0] || (l.mbest || [])[0] || nid(); }

  /* Test: 교재 */
  const own = {};
  for (const d of vals(raw.test.students)) { const i = tid[d.id]; if (i === undefined) continue;
    for (const p of d.plans || []) { if (!p || !p.id || p.rm || own[p.id]) continue; const step = Math.max(1, n0(p.step, 1)), book = p.type === 'book';
      own[p.id] = { id: esc(p.id), rid: p.id, doc: d.id, i, kind: ['sentence', 'book'].includes(p.type) ? p.type : 'word', book: String(p.book || '').trim() || '이름 없는 교재', label: String(p.label || ''), start: n0(p.start, 1), step, adv: Math.max(1, n0(p.adv, 0) || step), total: book ? 0 : n0(p.total), ...(book && n0(p.last) ? { last: n0(p.last) } : {}), count: p.count ?? p.max ?? '', days: (p.days || []).filter(q => q >= 1 && q <= 5).map(day0).sort(), base: p.base || '', from: p.from || '', done: !!p.done, ...(Array.isArray(p.titles) && p.titles.length ? { titles: p.titles.map(String) } : {}), ...(typeof p.wb === 'string' ? { wb: p.wb } : {}), ...(Array.isArray(p.laps) ? { laps: p.laps.filter(m => m && m.d && m.n > 0).map(m => ({ d: String(m.d), n: +m.n })) } : {}) };
      ST[i].books.push(own[p.id]); }
    for (const x of d.xt || []) if (own[x.pid]) XT.push({ pid: own[x.pid].id, date: x.date, rt: !!x.rt, ...(x.sl > 1 ? { sl: x.sl, ...(Array.isArray(x.u) ? { u: x.u } : {}) } : {}) }); }
  /* Test: 일일테스트와 기록 */
  for (const t of vals(raw.test.dtests)) DT.push({ id: esc(t.id), raw: t.sids || [], book: String(t.book || ''), range: String(t.range || ''), date: t.date, count: t.count ?? '', sids: [...new Set((t.sids || []).map(q => tid[q]).filter(q => q !== undefined))] });
  for (const r of vals(raw.test.records)) { if (!r.date) continue;
    const dt = r.dt || String(r.pid || '').startsWith('dt:'), p = dt ? null : own[r.pid], i = dt ? tid[r.sid] : p && p.i; if (i === undefined || (!dt && !p)) continue;
    const pid = dt ? `dt${esc(r.tid || String(r.pid).slice(3))}-${i}` : p.id, u = Array.isArray(r.unit) ? r.unit.map(q => n0(q, 1)) : [1, 1], ab = r.status === 'absent';
    if (p && p.total && u[0] <= p.total) u[1] = Math.min(u[1], p.total);
    const x = { pid, i, date: r.date, unit: dt ? [0, 0] : u, retest: !!r.retest || r.status === 'retest', status: ab ? 'absent' : 'done', doc: r.id, ...(!dt && r.sl > 1 ? { sl: r.sl } : {}) };
    if (ab) x.n = r.at || 0;
    if (r.status === 'retest') x.old = true; // 아주 예전 방식의 재시험: 진도가 넘어가지 않아요
    if (!ab) { if (r.total !== null && r.total !== undefined) { x.total = n0(r.total); x.wrong = n0(r.wrong); } else if (r.score !== null && r.score !== undefined) x.sc = `${n0(r.score)}${r.max ? '/' + n0(r.max) : ''}점`; if (r.page) x.page = page(r.page); }
    if (dt) { x.book = String(r.book || '일일테스트'); x.range = String(r.range || ''); }
    R[`${pid}${x.sl ? '~' + x.sl : ''}_${r.date}`] = x; }

  /* Mbest: 과목 */
  const logs = vals(raw.mbest.logs), used = new Set(); for (const l of logs) for (const d of Object.values(l.e || {})) for (const k of Object.keys(d || {})) if (d[k]) used.add(l.s + '|' + k);
  const sj = {}, bySt = {};
  for (const d of vals(raw.mbest.students)) { const i = mid[d.id]; if (i === undefined) continue; const subs = (d.subs || []).filter(u => u && u.id && !u.rm), slotDays = new Set(subs.filter(u => !u.off).flatMap(u => Object.keys(u.slots || {}).map(day0)));
    for (const u of subs) { const k = d.id + '|' + u.id; if (u.off && !used.has(k)) continue; const t = u.kind === 't', slots = {};
      for (const [q, v] of Object.entries(u.slots || {})) if (day0(q) < 5) { const m = /^(\d{1,2}):(\d{2})$/.exec((v && v.a) || ''); slots[day0(q)] = m ? `${+m[1] > 12 && +m[1] < 21 ? +m[1] - 12 : +m[1]}:${m[2]}` : esc((v && v.a) || ''); }
      const x = { id: esc(`${d.id}-${u.id}`), doc: d.id, k: u.id, i, sub: esc(u.name || '과목'), course: String(u.course || (t ? '수업' : '')), kind: t ? 't' : 'l', total: n0(t ? u.ttl : u.total), unit: String(u.un || (t ? (u.tu === 'p' ? 'p' : 'Unit') : '강')), slots, mem: !!u.mem, prob: !!u.prob, memN: String(u.memN || ''), probN: String(u.probN || ''), from: u.from || (d.made ? H.iso(new Date(d.made)) : ''), done: !!(u.done || u.off),
        fd: !Object.keys(u.slots || {}).length && (u.mem || u.prob) && !u.off ? [...slotDays] : [], tu: u.tu };
      sj[k] = x; ST[i].sb.push(x); (bySt[d.id] = bySt[d.id] || []).push(x); } }
  /* Mbest: 기록. logs/{학생}_{달} = { s:학생, e:{ 날짜:{ 과목:{…}, _abs, _skip:{ids}, _add:{ids} } } } */
  for (const l of logs) for (const [date, e] of Object.entries(l.e || {})) { const L = bySt[l.s]; if (!L || !e) continue;
    const q = (new Date(date + 'T12:00:00').getDay() + 6) % 7;
    for (const [k, w] of [['_skip', 'out'], ['_add', 'in']]) for (const id of (e[k] && e[k].ids) || []) { const x = sj[l.s + '|' + id]; if (x) ONE[x.id + '_' + date] = w; }
    for (const [k, r] of Object.entries(e)) { const x = r && sj[l.s + '|' + k]; if (!x) continue; const ab = r.st === 'abs', g = range(r), ox = v => ({ o: 'O', x: 'X' })[v] || '';
      M[x.id + '_' + date] = { uid: x.id, i: x.i, date, lec: ab ? '' : lecOf(r), mem: ab ? '' : ox(r.mem), prob: ab ? '' : ox(r.prob), memo: [r.unit, r.memo].filter(Boolean).join(' / '), ns: ab ? [] : (isPg(x.unit) ? tnums({ tu: 'p' }, g) : x.kind === 't' ? tnums(x, g) : nums(g)).filter(n => n > 0), ...(ab ? { abs: true } : {}) }; }
    if (e._abs) { const live = L.filter(x => !x.done && ONE[x.id + '_' + date] !== 'out'), due = live.filter(x => q in x.slots || x.fd.includes(q) || ONE[x.id + '_' + date] === 'in'); // 하루 결석: 그날 할 과목에
      for (const x of due.length ? due : live) if (!M[x.id + '_' + date]) M[x.id + '_' + date] = { uid: x.id, i: x.i, date, lec: '', mem: '', prob: '', memo: '', ns: [], abs: true }; } }

  /* 반: 지금 반 + 예전에만 있는 반 */
  const CLS = now.classes.map(c => [c.name, c.teacher || '', c.days || [], c.time || '']);
  for (const s of ST) { s.cls = s.cls || '반 없음'; if (!CLS.some(c => c[0] === s.cls)) CLS.push([s.cls, s.uid ? '' : s.tch, [], '']); if (!s.tch) s.tch = (CLS.find(c => c[0] === s.cls) || [])[1] || ''; }
  const has = new Set(ST.map(s => s.cls)), cls = CLS.filter(c => has.has(c[0])).map(c => [esc(c[0]), ...c.slice(1)]);
  for (const s of ST) { s.name = esc(s.name); s.grade = esc(s.grade) || '학년 없음'; s.cls = esc(s.cls); s.time = esc(s.time); }
  // 쉬는 날은 관리 탭이 기준. 아직 관리로 옮기지 않은 예전 방학·일정만 더해요
  const off = L => vals(L).filter(h => h.from && !h.moved && !(now.holidays || []).some(x => x.from === h.from && (x.to || x.from) === (h.to || h.from))).map(h => ({ from: h.from, to: h.to || h.from, title: String(h.name || '').trim() || '방학' }));
  return { ST, R, DT, XT, M, ONE, CLS: cls, off: { t: off(vals(raw.test.events).filter(e => e.noTest)), m: off(raw.mbest.breaks) } };
}

/* ───────── 화면에서 바뀐 것을 저장할 일로 바꾸기 ─────────
   snap: 지금 화면 자료를 짧게 적어 둬요. changes: 적어 둔 것과 견줘서 [문서 자리, 그 문서를 고치는 함수]를 돌려줘요.
   함수는 서버의 최신 문서를 받아 바뀐 곳만 고쳐요(다른 선생님이 같은 때 적은 것이 지워지지 않게). null을 돌려주면 문서를 지워요 */
const nR = r => JSON.stringify([r.status, r.total, r.wrong, r.page || '', r.sc, !!r.retest, r.unit]);
const nM = r => JSON.stringify([r.lec || '', r.mem || '', r.prob || '', r.memo || '', !!r.abs]);
const nP = p => JSON.stringify([p.kind, p.book, p.label, p.start, p.step, p.adv, p.total, p.count ?? '', p.days, p.base || '', p.from || '', !!p.done, p.titles, p.wb, p.laps, p.last || 0]);
const nU = u => JSON.stringify([u.sub, u.course, u.kind, u.total, u.unit, u.slots, !!u.mem, !!u.prob, u.memN, u.probN, u.from || '', !!u.done]);
const nT = t => JSON.stringify([t.book, t.range, t.date, t.count ?? '', t.sids]);
const map = (L, k, f) => new Map(L.map(x => [k(x), f(x)]));
export function snap(b) {
  const m = o => new Map(Object.entries(o));
  return { R: m(b.R), M: new Map(Object.entries(b.M).map(([k, r]) => [k, { n: nM(r), r }])), ONE: m(b.ONE), DT: map(b.DT, t => t.id, t => ({ n: nT(t), t: { ...t } })), P: map(b.ST.flatMap(s => s.books), p => p.id, p => ({ n: nP(p), p })), U: map(b.ST.flatMap(s => s.sb), u => u.id, u => ({ n: nU(u), u })), X: b.ST.map((s, i) => xOf(b, i)), gone: b.ST.map(s => !!s.gone) };
}
const xOf = (b, i) => { const ids = b.ST[i].books.map(p => p.id); return JSON.stringify(b.XT.filter(x => ids.includes(x.pid)).map(x => [x.pid, x.date, !!x.rt, ...(x.sl ? [x.sl, x.u || null] : [])])); };
const to24 = t => { const m = /^(\d{1,2}):(\d{2})$/.exec(t || ''); return m ? `${String(+m[1] < 9 ? +m[1] + 12 : +m[1]).padStart(2, '0')}:${m[2]}` : t || ''; };
const PRE = { 국어: 'kor', 영어: 'eng', 수학: 'math', 사회: 'soc', 역사: 'his', 과학: 'sci' };
const clean = o => JSON.parse(JSON.stringify(o)); // undefined는 저장할 수 없어요

export function changes(b, was, env) { // env: { today, year(학년도), at }
  const { ST } = b, by = new Map(), touch = new Set(), out = { ops: [], links: [] };
  const op = (path, fn) => by.set(path, [...(by.get(path) || []), fn]);
  const student = (i, src) => { const s = ST[i], id = src === 'test' ? s.td[0] : s.md; touch.add(src + '|' + i); return id; };
  // Test 학생 문서를 고쳐요. 문서가 없던 학생이면 새로 만들어요
  const tDoc = (i, id, fn) => op('students/' + id, d => { const s = ST[i]; if (!d) { if (!s.tnew || id !== s.td[0]) throw new Error('이 학생의 문서를 찾지 못했어요'); d = { id, name: s.nm, grade: s.rg || '', gy: env.year, cls: s.rc === '반 없음' ? '' : s.rc || '', teacher: s.tch || '', memo: '', plans: [] }; } return fn(d); });
  const mDoc = (i, id, fn) => op('embest/main/students/' + id, d => { const s = ST[i]; if (!d) { if (!s.mnew || id !== s.md) throw new Error('이 학생의 문서를 찾지 못했어요'); d = { name: s.nm, grade: s.rg || '', memo: '', hidden: false, gy: env.year, made: env.at, subs: [] }; } return fn(d); });

  /* 교재 */
  const P = map(ST.flatMap(s => s.books), p => p.id, p => p);
  for (const p of P.values()) { const o = was.P.get(p.id); if (o && o.n === nP(p)) continue; const doc = p.doc || student(p.i, 'test'), rid = p.rid || p.id; p.doc = doc; p.rid = rid; student(p.i, 'test');
    const v = { id: rid, type: p.kind, book: p.book, label: p.label || '', start: p.start, step: p.step, adv: p.adv, total: p.total || null, count: p.count === '' || p.count === undefined ? null : +p.count, base: p.base || '', from: p.from || null, done: !!p.done, titles: p.titles || null, ...(p.last === undefined ? {} : { last: p.last || null }), ...(p.wb === undefined ? {} : { wb: p.wb }), ...(p.laps ? { laps: p.laps } : {}) }, days = [...p.days];
    tDoc(p.i, doc, d => { const L = [...(d.plans || [])], at = L.findIndex(x => x.id === rid), old = at < 0 ? {} : L[at], { max, ...rest } = old; L[at < 0 ? L.length : at] = { ...rest, ...v, days: [...days.map(q => q + 1), ...(old.days || []).filter(q => q < 1 || q > 5)] }; return { ...d, plans: L }; }); }
  for (const [id, { p }] of was.P) if (!P.has(id)) tDoc(p.i, p.doc, d => ({ ...d, plans: (d.plans || []).map(x => (x.id === p.rid ? { ...x, rm: true } : x)) })); // 뺀 교재: 화면에서만 빼고 기록은 남겨 둬요
  ST.forEach((s, i) => { const x = xOf(b, i); if (x !== was.X[i]) { const L = JSON.parse(x).filter(q => q[1] >= env.keep).map(([pid, date, rt, sl, u]) => ({ pid: (P.get(pid) || {}).rid || pid, date, rt, ...(sl ? { sl, ...(u ? { u } : {}) } : {}) })); tDoc(i, student(i, 'test'), d => ({ ...d, xt: L })); }
    if (s.gone && !was.gone[i]) { if (!s.tnew) for (const id of s.td) tDoc(i, id, d => ({ ...d, gone: true })); for (const id of s.mds) mDoc(i, id, d => ({ ...d, gone: true })); } });

  /* 일일테스트 */
  const T = map(b.DT, t => t.id, t => t), sidOf = i => ST[i].td[0], tst = pid => { const m = /^dt(.*)-(\d+)$/.exec(pid); return m && { tid: m[1], i: +m[2] }; };
  const newT = i => { if (ST[i].tnew) tDoc(i, student(i, 'test'), d => d); }; // 문서가 없던 학생은 문서부터
  for (const t of T.values()) { const o = was.DT.get(t.id); if (o && o.n === nT(t)) continue; const sids = t.sids.map(i => { newT(i); return (t.raw || []).find(q => ST[i].td.includes(q)) || sidOf(i); });
    op('dtests/' + t.id, d => ({ skip: true, ...d, id: String(t.id), date: t.date, book: t.book, range: t.range || '', count: t.count === '' ? null : +t.count, sids })); }
  for (const id of was.DT.keys()) if (!T.has(id)) op('dtests/' + id, () => null);

  /* 시험 기록 */
  const gone = [], puts = [];
  for (const [k, r] of Object.entries(b.R)) { const o = was.R.get(k); if (o !== r && !(o && nR(o) === nR(r))) puts.push(r); }
  for (const [k, r] of was.R) if (!b.R[k] && (tst(r.pid) || P.has(r.pid))) gone.push(r); // 교재를 빼면서 없어진 기록은 지우지 않아요
  const path = r => { const t = tst(r.pid); return 'records/' + (r.doc || (t ? `dt_${t.tid}_${sidOf(t.i)}` : `${P.get(r.pid).rid}${r.sl ? '~' + r.sl : ''}_${r.date}`)); };
  for (const r of gone) op(path(r), () => null);
  for (const r of puts) { const t = tst(r.pid), id = path(r).slice(8), done = r.status === 'done', p = t ? null : P.get(r.pid), test = t && b.DT.find(x => x.id === t.tid);
    const v = { id, date: r.date, status: r.status, unit: r.unit, total: done ? r.total ?? null : null, wrong: done ? r.wrong ?? null : null, page: (done && r.page) || null, retest: r.retest || null, at: r.n || env.at };
    op('records/' + id, d => ({ ...(t ? { dt: true, tid: t.tid, pid: 'dt:' + t.tid, sid: sidOf(t.i), book: test ? test.book : r.book, range: test ? test.range || '' : r.range } : { sid: p.doc, pid: p.rid, ...(r.sl ? { sl: r.sl } : {}) }), ...(d && d.id ? { sid: d.sid } : {}), ...v })); }

  /* 과목 */
  const U = map(ST.flatMap(s => s.sb), u => u.id, u => u);
  for (const u of U.values()) { const o = was.U.get(u.id); if (o && o.n === nU(u)) continue; if (!u.doc) { u.doc = ST[u.i].md; u.k = u.id.slice(u.doc.length + 1); } student(u.i, 'mbest');
    const x = { ...u, slots: { ...u.slots } };
    mDoc(u.i, u.doc, d => { const L = [...(d.subs || [])], at = L.findIndex(q => q.id === x.k), old = at < 0 ? { p: PRE[x.sub] || '' } : L[at], slots = {};
      for (const [q, v] of Object.entries(old.slots || {})) if (q === '0' || q === '6') slots[q] = v; // 주말 수업은 화면에 없으니 그대로 둬요
      for (const [q, t] of Object.entries(x.slots)) { const w = String(+q + 1), a = ((old.slots || {})[w] || {}).a; slots[w] = { ...(old.slots || {})[w], a: a && to24(t) === to24(a.replace(/^0/, '')) ? a : to24(t) }; }
      const same = esc(old.name || '') === x.sub;
      L[at < 0 ? L.length : at] = { ...old, id: x.k, name: same ? old.name : x.sub, p: same ? old.p || '' : PRE[x.sub] || '', course: x.course, kind: x.kind, un: x.unit, tu: x.kind === 't' ? (isPg(x.unit) ? 'p' : 'u') : old.tu || '', [x.kind === 't' ? 'ttl' : 'total']: x.total || 0, slots, mem: !!x.mem, prob: !!x.prob, memN: x.memN || '', probN: x.probN || '', from: x.from || '', off: false, done: x.done ? old.done || env.today : '' };
      return { ...d, subs: L }; }); }
  for (const [id, { u }] of was.U) if (!U.has(id)) mDoc(u.i, u.doc, d => ({ ...d, subs: (d.subs || []).map(x => (x.id === u.k ? { ...x, rm: true } : x)) }));

  /* Mbest 기록. 한 학생의 한 달이 문서 하나 */
  const uOf = k => k.slice(0, -11), dOf = k => k.slice(-10), days = new Map();
  const day = (k, f) => { const u = U.get(uOf(k)); if (!u) return; const date = dOf(k), id = `${u.doc}|${date}`, x = days.get(id) || { doc: u.doc, i: u.i, date, r: {}, one: {} }; days.set(id, x); f(x, u); };
  for (const [k, r] of Object.entries(b.M)) { const o = was.M.get(k); if (o && o.n === nM(r)) continue; day(k, (x, u) => { x.r[u.k] = clean(r.abs ? { st: 'abs', k: u.kind, at: env.at } : { st: 'done', k: u.kind, lec: r.lec || '', mem: r.mem ? r.mem.toLowerCase() : '', prob: r.prob ? r.prob.toLowerCase() : '', unit: '', memo: r.memo || '', at: env.at }); }); }
  for (const k of was.M.keys()) if (!b.M[k]) day(k, (x, u) => { x.r[u.k] = null; });
  for (const k of new Set([...Object.keys(b.ONE), ...was.ONE.keys()])) if (b.ONE[k] !== was.ONE.get(k)) day(k, (x, u) => { x.one[u.k] = b.ONE[k] || ''; });
  for (const x of days.values()) { const s = ST[x.i]; if (s.mnew) mDoc(x.i, student(x.i, 'mbest'), d => d);
    const abs = Object.entries(b.M).filter(([k, r]) => r.abs && r.date === x.date && (U.get(uOf(k)) || {}).doc === x.doc).map(([k]) => U.get(uOf(k)).k), m = x.date.slice(0, 7);
    op(`embest/main/logs/${x.doc}_${m}`, d => { d = d || { s: x.doc, m, e: {} }; const e = { ...((d.e || {})[x.date] || {}) };
      if (e._abs) { delete e._abs; for (const k of abs) if (!e[k]) e[k] = { st: 'abs', at: env.at }; } // 하루 결석 표시는 과목마다 결석으로 풀어서 적어요
      for (const [k, r] of Object.entries(x.r)) if (r) e[k] = r; else delete e[k];
      for (const [f, v] of [['_skip', 'out'], ['_add', 'in']]) { let ids = (e[f] && e[f].ids) || []; for (const [k, w] of Object.entries(x.one)) { ids = ids.filter(q => q !== k); if (w === v) ids.push(k); } if (ids.length) e[f] = { ids }; else delete e[f]; }
      return { ...d, e: { ...d.e, [x.date]: e } }; }); }

  for (const [path, L] of by) out.ops.push([path, d => { for (const f of L) d = f(d); return d ? clean(d) : d; }]);
  // 관리 명단의 학생과 문서를 이어 둬요(번호만, 점수는 넣지 않아요)
  for (const k of touch) { const [src, i] = k.split('|'), s = ST[i], ids = src === 'test' ? s.td : [s.md, ...s.mds]; if (s.uid) out.links.push([s.uid, src, [...new Set(ids)]]); }
  return out;
}
