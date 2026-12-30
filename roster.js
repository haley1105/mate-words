// 예전 진도표(TEST·MBEST) 모양의 학생 명단을 읽는 계산만 모아 둔 파일이에요. (records.js가 기록과 학생을 이을 때 써요)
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
