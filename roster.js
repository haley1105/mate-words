// 예전 진도표(TEST·MBEST)의 학생 명단을 지금 명단과 맞춰 보는 계산만 모아 둔 파일이에요. (저장·화면은 app.js)
const norm = v => String(v ?? '').trim().replace(/\s+/g, '');
const normT = v => norm(v).replace(/(선생님|쌤)$/, '');
const clsKey = (teacher, name) => (norm(name) ? normT(teacher) + '|' + norm(name) : '');
const vals = o => (Array.isArray(o) ? o : Object.values(o || {}));

// "15:30" → "3:30" (관리 화면에서 쓰는 모양). 밤 9시 이후와 오전은 그대로 둬요
function timeText(t) {
  const m = String(t || '').match(/^(\d{1,2}):(\d{2})$/); if (!m) return '';
  const h = +m[1]; return `${h > 12 && h < 21 ? h - 12 : h}:${m[2]}`;
}
// 요일마다 오는 시간이 모두 같을 때만 등원 시간으로 써요
function mbestTime(s) {
  const all = new Set();
  for (const u of s.subs || []) if (!u.off && !u.done) for (const x of Object.values(u.slots || {})) if (x && x.a) all.add(x.a);
  return all.size === 1 ? timeText([...all][0]) : '';
}
const mbestGrade = g => { const t = norm(g).replace(/학년$/, ''), m = t.match(/^(예비)?(초|중|고)\D*(\d)$/); return m ? (m[1] || '') + m[2] + m[3] : /^[1-3]$/.test(t) ? '중' + t : /^[4-6]$/.test(t) ? '초' + t : t; };

/* 예전 자료 → 사람 목록. H: { schoolYear, nextGrade, cleanGrade } */
export function readOld(old, H) {
  const now = H.schoolYear();
  const grade = (g, gy) => { g = H.cleanGrade(g); for (let y = gy || now; y < now && g !== '졸업'; y++) g = H.nextGrade(g); return g; };
  const people = [], byKey = {};
  // TEST는 이름·학년·반이 같은 문서를 한 학생으로 묶어 보여 줘요. 여기서도 똑같이 묶어요
  for (const s of vals(old.test.students)) {
    if (!norm(s.name)) continue;
    const k = [norm(s.name), norm(s.grade), norm(s.cls)].join('|');
    const x = byKey[k];
    if (x) { x.ids.push(s.id); x.teacher = x.teacher || s.teacher || ''; x.plans.push(...(s.plans || [])); continue; }
    people.push(byKey[k] = { src: 'test', ids: [s.id], name: String(s.name).trim(), grade: grade(s.grade, s.gy), cls: String(s.cls || '').trim(), teacher: s.teacher || '', plans: [...(s.plans || [])], time: '' });
  }
  for (const s of vals(old.mbest.students)) {
    if (!norm(s.name)) continue;
    people.push({ src: 'mbest', ids: [s.id], name: String(s.name).trim(), grade: grade(mbestGrade(s.grade), s.gy ?? (s.made ? H.schoolYear(new Date(s.made)) : null)), cls: '', teacher: '', plans: [], time: mbestTime(s), hidden: !!s.hidden });
  }
  for (const p of people) { p.ids.sort(); p.key = p.src + ':' + p.ids[0]; p.away = p.hidden ? '목록에서 뺀 학생' : p.grade === '졸업' ? '졸업' : ''; }
  // 반 요일 = 그 반 교재를 보는 요일을 모두 합친 것
  const days = {}, reg = {};
  const add = (k, plans) => { for (const p of plans || []) if (!p.done) for (const d of p.days || []) (days[k] = days[k] || new Set()).add(+d); };
  for (const c of vals(old.test.classes)) { const k = clsKey(c.teacher, c.name); if (k && (c.plans || []).length) { reg[k] = true; add(k, c.plans); } }
  for (const p of people) { const k = clsKey(p.teacher, p.cls); if (k && !reg[k]) add(k, p.plans); }
  const holidays = [];
  const hol = (from, to, title, off) => {
    if (!from) return; to = to && to > from ? to : '';
    const same = holidays.find(h => h.from === from && h.to === to);
    if (same) same.off = same.off || off; else holidays.push({ from, to, title, off });
  };
  for (const e of vals(old.test.events)) hol(e.from, e.to, String(e.name || '').trim() || (e.kind === 'vac' ? '방학' : '일정'), !!e.noTest);
  for (const b of vals(old.mbest.breaks)) hol(b.from, b.to, String(b.name || '').trim() || '방학', true);
  return { people, days: Object.fromEntries(Object.entries(days).map(([k, v]) => [k, [...v].sort()])), holidays };
}

const linkedTo = (w, p) => ((w.links || {})[p.src] || []).some(id => p.ids.includes(id));
const sameGrade = L => new Set(L.filter(Boolean)).size <= 1;

/* 지금 명단과 맞춰 보기.
   now: { students, classes, holidays, today, gradeNow }
   ch(선생님이 고른 것): picks{key: 'new'|'skip'|'w:id'|'p:key'}, split{이름}, off{key}, back{key} */
export function planImport(old, now, ch) {
  const groups = {}, away = [], rows = [], asks = [];
  let already = 0;
  for (const p of old.people) {
    if (now.students.some(w => linkedTo(w, p))) { already++; continue; }
    if (p.away) { away.push(p); if (!ch.back[p.key]) continue; }
    (groups[norm(p.name)] = groups[norm(p.name)] || []).push(p);
  }
  for (const [name, L] of Object.entries(groups)) {
    const W = now.students.filter(w => norm(w.name) === name), one = src => L.filter(p => p.src === src).length <= 1;
    const taken = W.some(w => L.some(p => ((w.links || {})[p.src] || []).length)); // 같은 진도표의 다른 학생과 이미 이어져 있음
    const auto = !ch.split[name] && W.length <= 1 && one('test') && one('mbest') && !taken && sameGrade([...W.map(now.gradeNow), ...L.map(p => p.grade)]);
    if (auto) { rows.push({ w: W[0] || null, from: L, name, auto: true }); continue; }
    const mine = W.map(w => ({ id: 'w:' + w.id, w, from: [] })), ask = { name, title: L[0].name, items: [], left: 0 };
    for (const p of L) {
      const targets = mine.map(r => ({ id: r.id, w: r.w, p: r.from[0] }));
      let v = ch.picks[p.key];
      if (v && v !== 'new' && v !== 'skip' && !mine.some(r => r.id === v)) v = '';   // 앞에서 고른 게 바뀌어 없어진 경우
      if (!v && !mine.length) v = 'new';
      if (!v) ask.left++;
      ask.items.push({ p, targets, v: v || '' });
      if (v === 'new') mine.push({ id: 'p:' + p.key, w: null, from: [p] });
      else if (v && v !== 'skip') mine.find(r => r.id === v).from.push(p);
    }
    asks.push(ask);
    for (const r of mine) if (r.from.length) rows.push({ w: r.w, from: r.from, name });
  }
  // 반 맞추기
  const need = new Map(), have = id => now.classes.some(c => c.id === id);
  const names = {}; for (const p of old.people) if (p.cls) (names[norm(p.cls)] = names[norm(p.cls)] || new Set()).add(normT(p.teacher));
  const findCls = (teacher, cls) => {
    const exact = now.classes.find(c => clsKey(c.teacher, c.name) === clsKey(teacher, cls)); if (exact) return exact;
    const L = now.classes.filter(c => norm(c.name) === norm(cls));   // 선생님 이름이 한쪽만 비어 있으면 같은 반으로 봐요
    return L.length === 1 && names[norm(cls)].size === 1 && (!normT(L[0].teacher) || !normT(teacher)) ? L[0] : null;
  };
  for (const r of rows) {
    const t = r.from.find(p => p.cls), first = f => (r.from.find(p => p[f]) || {})[f] || '';
    r.key = r.from[0].key; r.on = !ch.off[r.key];
    r.title = r.w ? r.w.name : r.from[0].name;
    r.grade = (r.w && now.gradeNow(r.w)) || first('grade');
    r.time = (r.w && r.w.time) || first('time');
    r.src = ['test', 'mbest'].filter(k => r.from.some(p => p.src === k));
    r.classId = r.w && have(r.w.classId) ? r.w.classId : ''; r.newCls = '';
    if (!t) continue;
    const k = clsKey(t.teacher, t.cls), c = findCls(t.teacher, t.cls);
    if (r.classId) r.otherCls = c && c.id === r.classId ? '' : t.cls;
    else if (c) r.classId = c.id;
    else r.newCls = k;
    if (r.on && (c || r.newCls) && !need.has(k)) need.set(k, { key: k, id: c ? c.id : '', name: t.cls, teacher: String(t.teacher || '').trim(), days: old.days[k] || [], old: c || null, use: false });
    if (r.on && r.newCls) need.get(k).use = true;
  }
  const classes = [...need.values()].filter(c => c.id || c.use);
  const holidays = old.holidays.filter(h => (h.to || h.from) >= now.today && !now.holidays.some(x => x.from === h.from && (x.to || '') === h.to));
  rows.sort((a, b) => a.title.localeCompare(b.title, 'ko'));
  return { rows, asks, away, already, classes, holidays, left: asks.reduce((n, a) => n + a.left, 0), count: rows.filter(r => r.on).length };
}
