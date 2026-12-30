// 예전 진도표(TEST·MBEST)에 저장된 기록을 새 화면(demo.js의 board)이 쓰는 모양으로 바꾸는 계산만 모아 둔 파일이에요.
// 예전 자료는 읽기만 해요. 여기서 만든 값은 화면에만 쓰고 어디에도 저장하지 않아요.
import { readOld } from './roster.js?v=20261230042125';
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const norm = v => String(v ?? '').trim().replace(/\s+/g, '');
const vals = o => (Array.isArray(o) ? o : Object.values(o || {}));
const n0 = (v, d = 0) => (v === null || v === undefined || v === '' || !Number.isFinite(+v) ? d : +v);
const day0 = d => (+d + 6) % 7; // 예전 0=일 → 새 화면 0=월

/* ── Mbest: 적은 글에서 번호만 골라요 (예전 진도표와 같은 규칙) ── */
const nums = t => { const o = []; for (const m of String(t || '').replace(/\d+(\s*[~\-–]\s*\d+)?\s*(쪽|페이지|p|단원|번)/gi, ' ').matchAll(/(\d+)(?:\s*강?\s*[~\-–]\s*(\d+))?/g)) { const a = +m[1], b = +(m[2] || a); if (b >= a && b - a < 300) for (let i = a; i <= b; i++) o.push(i); else o.push(a, b); } return o; };
const PG = /(?:p\.?\s*)?\d+(\s*[~\-–]\s*\d+)?\s*(?:쪽|페이지|p(?![a-z]))|p\.?\s*\d+(\s*[~\-–]\s*\d+)?/gi, UN = /단원|unit|과|강|챕터|chapter/i;
const tnums = (u, t) => { t = String(t || ''); const m = t.match(PG); return nums((u.tu === 'p' ? (m ? m.join(' ') : UN.test(t) ? '' : t) : t.replace(PG, ' ').replace(/\d+(\s*[~\-–]\s*\d+)?\s*번/g, ' ')).replace(/[^\d~\-–,\s]/g, ' ')); };
const range = r => (r.lec ? String(r.lec) : r.from ? (r.to && r.to !== r.from ? `${r.from}~${r.to}` : `${r.from}`) : '');
const lecOf = r => { const g = range(r); return g ? g + (r.st === 'part' ? ' 일부' : '') : { part: '일부 수강', miss: '미수강' }[r.st] || ''; };

/* 예전 교재 진도: 쪽수는 "~23p"로 */
const page = v => { v = String(v || '').trim(); const c = v.replace(/^~+\s*/, '').replace(/\s*p+$/i, ''); return !c ? '' : v.startsWith('~') ? `~${c}p` : `p.${c}`; };

/* raw: store.old가 준 자료, now: { students:[{id,name,grade,cls,teacher,time,days,links}], classes:[{name,teacher,days,time}] }, H: 학년 계산 */
export function toBoard(raw, now, H) {
  const old = readOld({ test: raw.test, mbest: raw.mbest }, H), ST = [], R = {}, DT = [], M = {}, ONE = {};
  const linked = (w, p) => ((w.links || {})[p.src] || []).some(id => p.ids.includes(id));
  const same = (a, b) => !a || !b || a === b;
  const mk = v => { const s = { name: '', grade: '', cls: '', tch: '', time: '', days: [], books: [], sb: [], uid: '', key: '', ...v }; ST.push(s); return s; };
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

  /* Test: 교재 */
  const own = {};
  for (const d of vals(raw.test.students)) { const i = tid[d.id]; if (i === undefined) continue;
    for (const p of d.plans || []) { if (!p || !p.id || own[p.id]) continue; const step = Math.max(1, n0(p.step, 1)), book = p.type === 'book';
      own[p.id] = { id: esc(p.id), i, kind: ['sentence', 'book'].includes(p.type) ? p.type : 'word', book: String(p.book || '').trim() || '이름 없는 교재', label: String(p.label || ''), start: n0(p.start, 1), step, adv: Math.max(1, n0(p.adv, 0) || step), total: book ? 0 : n0(p.total), count: p.count ?? p.max ?? '', days: (p.days || []).filter(q => q >= 1 && q <= 5).map(day0).sort(), base: p.base || '', from: p.from || '', done: !!p.done };
      ST[i].books.push(own[p.id]); } }
  /* Test: 일일테스트와 기록 */
  for (const t of vals(raw.test.dtests)) DT.push({ id: esc(t.id), book: String(t.book || ''), range: String(t.range || ''), date: t.date, count: t.count ?? '', sids: [...new Set((t.sids || []).map(q => tid[q]).filter(q => q !== undefined))] });
  for (const r of vals(raw.test.records)) { if (!r.date) continue;
    const dt = r.dt || String(r.pid || '').startsWith('dt:'), p = dt ? null : own[r.pid], i = dt ? tid[r.sid] : p && p.i; if (i === undefined || (!dt && !p)) continue;
    const pid = dt ? `dt${esc(r.tid || String(r.pid).slice(3))}-${i}` : p.id, u = Array.isArray(r.unit) ? r.unit.map(q => n0(q, 1)) : [1, 1], ab = r.status === 'absent';
    if (p && p.total && u[0] <= p.total) u[1] = Math.min(u[1], p.total);
    const x = { pid, i, date: r.date, unit: dt ? [0, 0] : u, retest: !!r.retest || r.status === 'retest', status: ab ? 'absent' : 'done' };
    if (r.status === 'retest') x.old = true; // 아주 예전 방식의 재시험: 진도가 넘어가지 않아요
    if (!ab) { if (r.total !== null && r.total !== undefined) { x.total = n0(r.total); x.wrong = n0(r.wrong); } else if (r.score !== null && r.score !== undefined) x.sc = `${n0(r.score)}${r.max ? '/' + n0(r.max) : ''}점`; if (r.page) x.page = page(r.page); }
    if (dt) { x.book = String(r.book || '일일테스트'); x.range = String(r.range || ''); }
    R[pid + '_' + r.date] = x; }

  /* Mbest: 과목 */
  const logs = vals(raw.mbest.logs), used = new Set(); for (const l of logs) for (const d of Object.values(l.e || {})) for (const k of Object.keys(d || {})) if (d[k]) used.add(l.s + '|' + k);
  const sj = {}, bySt = {};
  for (const d of vals(raw.mbest.students)) { const i = mid[d.id]; if (i === undefined) continue; const subs = (d.subs || []).filter(u => u && u.id), slotDays = new Set(subs.filter(u => !u.off).flatMap(u => Object.keys(u.slots || {}).map(day0)));
    for (const u of subs) { const k = d.id + '|' + u.id; if (u.off && !used.has(k)) continue; const t = u.kind === 't', slots = {};
      for (const [q, v] of Object.entries(u.slots || {})) if (day0(q) < 5) { const m = /^(\d{1,2}):(\d{2})$/.exec((v && v.a) || ''); slots[day0(q)] = m ? `${+m[1] > 12 && +m[1] < 21 ? +m[1] - 12 : +m[1]}:${m[2]}` : esc((v && v.a) || ''); }
      const x = { id: esc(`${d.id}-${u.id}`), i, sub: esc(u.name || '과목'), course: String(u.course || (t ? '수업' : '')), kind: t ? 't' : 'l', total: n0(t ? u.ttl : u.total), unit: t ? (u.tu === 'p' ? 'p' : 'Unit') : '강', slots, mem: !!u.mem, prob: !!u.prob, memN: String(u.memN || ''), probN: String(u.probN || ''), from: d.made ? H.iso(new Date(d.made)) : '', done: !!(u.done || u.off),
        fd: !Object.keys(u.slots || {}).length && (u.mem || u.prob) && !u.off ? [...slotDays] : [], tu: u.tu };
      sj[k] = x; ST[i].sb.push(x); (bySt[d.id] = bySt[d.id] || []).push(x); } }
  /* Mbest: 기록. logs/{학생}_{달} = { s:학생, e:{ 날짜:{ 과목:{…}, _abs, _skip:{ids}, _add:{ids} } } } */
  for (const l of logs) for (const [date, e] of Object.entries(l.e || {})) { const L = bySt[l.s]; if (!L || !e) continue;
    const q = (new Date(date + 'T12:00:00').getDay() + 6) % 7;
    for (const [k, w] of [['_skip', 'out'], ['_add', 'in']]) for (const id of (e[k] && e[k].ids) || []) { const x = sj[l.s + '|' + id]; if (x) ONE[x.id + '_' + date] = w; }
    for (const [k, r] of Object.entries(e)) { const x = r && sj[l.s + '|' + k]; if (!x) continue; const ab = r.st === 'abs', g = range(r), ox = v => ({ o: 'O', x: 'X' })[v] || '';
      M[x.id + '_' + date] = { uid: x.id, i: x.i, date, lec: ab ? '' : lecOf(r), mem: ab ? '' : ox(r.mem), prob: ab ? '' : ox(r.prob), memo: [r.unit, r.memo].filter(Boolean).join(' / '), ns: ab ? [] : (x.kind === 't' ? tnums(x, g) : nums(g)).filter(n => n > 0), ...(ab ? { abs: true } : {}) }; }
    if (e._abs) { const live = L.filter(x => !x.done && ONE[x.id + '_' + date] !== 'out'), due = live.filter(x => q in x.slots || x.fd.includes(q) || ONE[x.id + '_' + date] === 'in'); // 하루 결석: 그날 할 과목에
      for (const x of due.length ? due : live) if (!M[x.id + '_' + date]) M[x.id + '_' + date] = { uid: x.id, i: x.i, date, lec: '', mem: '', prob: '', memo: '', ns: [], abs: true }; } }

  /* 반: 지금 반 + 예전에만 있는 반 */
  const CLS = now.classes.map(c => [c.name, c.teacher || '', c.days || [], c.time || '']);
  for (const s of ST) { s.cls = s.cls || '반 없음'; if (!CLS.some(c => c[0] === s.cls)) CLS.push([s.cls, s.uid ? '' : s.tch, [], '']); if (!s.tch) s.tch = (CLS.find(c => c[0] === s.cls) || [])[1] || ''; }
  const has = new Set(ST.filter(s => s.books.length).map(s => s.cls)), cls = CLS.filter(c => has.has(c[0])).map(c => [esc(c[0]), ...c.slice(1)]);
  for (const s of ST) { s.name = esc(s.name); s.grade = esc(s.grade) || '학년 없음'; s.cls = esc(s.cls); s.time = esc(s.time); }
  const off = L => vals(L).filter(h => h.from).map(h => ({ from: h.from, to: h.to || h.from, title: String(h.name || '').trim() || '방학' }));
  return { ST, R, DT, M, ONE, CLS: cls, off: { t: off(vals(raw.test.events).filter(e => e.noTest)), m: off(raw.mbest.breaks) }, skipped: old.people.length - P.length };
}
