// 문장 순서 배열: 문장을 문법 단위 묶음으로 나누고, 묶음마다 어떤 문법인지 알려 줘요.
// 선생님이 괄호로 직접 나눈 문장(w.gs: 묶음마다 낱말 수)은 그대로 따라가요.
const L = s => new Set(s.trim().split(/\s+/));
const SUBJ = L('i you he she it we they');
const DET = L('a an the my your his her its our their this these those some any no every each another both all');
const BE = L('is am are was were');
const AUX = L("will would can could shall should may might must do does did have has had don't doesn't didn't can't couldn't won't wouldn't shouldn't mustn't haven't hasn't hadn't cannot");
const NEGBE = L("isn't aren't wasn't weren't");
const PREP = L('in on at for with from by about into onto during without through under over between among around across behind near like of against toward towards within despite beside along outside inside beyond above below except per upon throughout');
const CONJ = L('because when whenever if while although though since after before until unless once whether where wherever whereas');
const REL = L('who whom whose which that');
const WH = L('what whatever how why whoever whichever');
const ADV = L('always usually often sometimes never ever also just still already really only even almost probably finally suddenly quickly slowly heavily freely first soon again');
const TIMEW = L('last next every this that yesterday today tomorrow tonight');
const TIMEN = L('night day days week weekend month year years morning afternoon evening time summer winter spring fall monday tuesday wednesday thursday friday saturday sunday');
const IRR = L('went came saw said told gave got made took knew thought found left felt kept held brought bought caught taught sent spent met ran sat stood wrote read spoke broke chose drove ate drank began sang swam won lost paid put let cut hit hurt set became grew flew drew threw wore built heard led fell forgot understood slept sold rose woke hid rode shook stole');
const PP = L('been gone come seen said told given gotten got made taken known thought found left felt kept held brought bought caught taught sent spent met run sat stood written read spoken broken chosen driven eaten drunk begun sung swum won lost paid put let cut hit hurt set become grown flown drawn thrown worn built heard led fallen forgotten understood slept sold risen woken hidden ridden shaken stolen done born shown');
const VB = 'accept add affect agree allow answer appear arrive ask attend avoid become begin believe belong bring build buy call care carry catch cause change choose clean close come communicate consider contain continue cook cost create cry cut dance decide deliver depend describe develop die discover discuss do draw drink drive earn eat encourage end enjoy enter exist expect experience explain express fail fall feel fight fill find finish follow forget forgive gain get give go grow happen hate have hear help hide hold hope hurt imagine improve include increase inspire invent invite join jump keep know land last laugh lead learn leave lend let lie like listen live look lose love make mean measure meet mind move need offer open order own paint pass pay plan play practice prefer prepare prevent produce promise protect prove provide pull push put reach read realize receive recommend reduce refuse remain remember remind repeat represent require respect return ride rise run save say see seem sell send serve share show shut sing sit sleep smell smile solve speak spend stand start stay stop study succeed suffer suggest support swim take talk taste teach tell tend think throw touch train travel treat try turn understand use visit wait wake walk want warn wash watch wear win wish wonder work worry write'.split(' ');
const BASE = new Set(VB), V3 = new Set(VB.map(v => (/(s|x|ch|sh|o)$/.test(v) ? v + 'es' : /[^aeiou]y$/.test(v) ? v.slice(0, -1) + 'ies' : v + 's'))); V3.add('has');
const SUPER = /^(most|least|best|worst|(?!west$|rest$|forest$|test$|guest$|interest$|nest$|chest$|request$|contest$|harvest$|honest$|invest$|suggest$)\w{2,}est)$/;
// to 다음에 동사가 와서 하나의 표현이 되는 말
const TO_SET = L('supposed going able about willing likely used want wants wanted need needs needed have has had ought try tries tried hope hopes hoped decide decides decided plan plans planned like likes love loves would order forward seem seems seemed begin began start started learn learned get');
const KEEP = L(["as_soon", 'soon_as', 'as_well', 'well_as', 'in_front', 'front_of', 'because_of', 'according_to', 'instead_of', 'such_as', 'so_that', 'even_though', 'even_if', 'as_if', 'as_though', 'rather_than', 'out_of', 'in_order', 'each_other', 'one_another', 'at_least', 'at_most', 'a_lot', 'lot_of', 'lots_of', 'kind_of', 'sort_of', 'thanks_to', 'due_to', 'up_to', 'next_to', 'more_than', 'less_than', 'as_many', 'as_much', 'no_longer', 'any_longer', 'not_only', 'but_also', 'how_many', 'how_much', 'how_long', 'how_often', 'how_far', 'how_old', 'what_kind', 'which_one', 'had_better', 'would_rather', 'one_of', 'any_of', 'each_of', 'none_of', 'some_of', 'many_of', 'most_of', 'all_of', 'number_of', 'variety_of', 'as_long', 'long_as', 'as_far', 'far_as', 'now_that', 'close_to', 'no_matter', 'take_care', 'care_of', 'free_time'].join(' '));
const low = x => String(x || '').toLowerCase().replace(/[’‘]/g, "'").replace(/[^a-z0-9'-]/g, '');
const stop = x => /[,;:.!?]["”’]?$/.test(String(x || ''));

function verbs(w, raw) { // 동사로 쓰인 자리 (주어 다음에 오는 본동사만)
  const n = w.length, v = Array(n).fill(false);
  const subjBefore = i => SUBJ.has(w[i - 1]) || (ADV.has(w[i - 1]) && SUBJ.has(w[i - 2]));
  for (let i = 0; i < n; i++) {
    let p = i - 1; while (p >= 0 && (ADV.has(w[p]) || w[p] === 'not')) p--;
    const b = p >= 0 ? w[p] : '';
    if (BE.has(w[i]) || NEGBE.has(w[i])) { v[i] = true; continue; }
    if (AUX.has(w[i])) { v[i] = b !== 'to' && !AUX.has(b); continue; }
    if (/^(i|you|he|she|it|we|they|that|there|who|what)'(m|re|s|ll|d|ve)$/.test(w[i])) { v[i] = true; continue; }
    if (!i || DET.has(b) || PREP.has(b) || b === 'to' || AUX.has(b) || BE.has(b) || NEGBE.has(b) || /'(m|re|s|ll|d|ve)$/.test(b) || SUPER.test(b) || b === 'more' || b === 'and' || b === 'or') continue;
    if (stop(raw[i - 1]) && !ADV.has(w[i - 1])) continue;
    if (subjBefore(i) && (BASE.has(w[i]) || IRR.has(w[i]) || /ed$/.test(w[i]) || V3.has(w[i]))) { v[i] = true; continue; }
    if (IRR.has(w[i]) && (() => { for (let q = i - 1; q >= 0 && !v[q]; q--) if (REL.has(w[q])) return true; return false; })()) v[i] = true;
    else if (IRR.has(w[i]) && !(PP.has(w[i]) && PREP.has(w[i + 1]))) v[i] = true;
    else if (V3.has(w[i]) && !DET.has(w[i - 2])) v[i] = true;
    else if (V3.has(w[i]) && (DET.has(w[i + 1]) || PREP.has(w[i + 1]) || w[i + 1] === 'to' || REL.has(w[i + 1]))) v[i] = true;
    else if (/[^e]ed$/.test(w[i]) && w[i].length > 4 && !(PREP.has(w[i + 1]))) v[i] = true;
    else if (BASE.has(w[i]) && /[^s]s$|^(people|children|who|that)$/.test(b) && !V3.has(b)) v[i] = true;
  }
  return v;
}
function segment(t) {
  const n = t.length; if (n <= 6) return [t];
  const w = t.map(low), v = verbs(w, t), at = i => (i >= 0 && i < n ? w[i] : '');
  const end = i => i < 0 || stop(t[i]);
  const clauseStart = i => SUBJ.has(at(i)) || DET.has(at(i)) || /'(m|re|s|ll|d|ve)$/.test(at(i));
  const hasVerb = (a, b) => { for (let i = a; i < b; i++) if (v[i]) return true; return false; };
  const cEnd = i => { let e = i; while (e < n && !stop(t[e])) e++; return Math.min(n, e + 1); };
  const inf = i => at(i) === 'to' && !DET.has(at(i + 1)) && !SUBJ.has(at(i + 1)) && !/ing$/.test(at(i + 1)) && BASE.has(at(i + 1)) || at(i) === 'to' && at(i + 1) === 'be';
  // 단순 나열(A, B, C and D)은 한 묶음으로
  const list = Array(n + 1).fill(false);
  for (let i = 0; i < n; i++) {
    if (!/,$/.test(t[i]) || v[i]) continue;
    let k = i, commas = 0, last = i;
    while (k < n) { let m = k + (k === i ? 0 : 1); if (k !== i) { let q = m; while (q < n && q - m < 3 && !stop(t[q]) && !['and', 'or'].includes(w[q])) q++;
      if (q - m > 2 || hasVerb(m, q + 1) || CONJ.has(w[m]) || SUBJ.has(w[m])) break; if (/,$/.test(t[q] || '')) { commas++; last = q; k = q; continue; }
      if (['and', 'or'].includes(w[q]) && (q > m || commas) && !SUBJ.has(at(q + 1)) && !v[q + 2]) { last = q + 1; commas++; } break; } commas++; k = i + 0; if (commas) { const q = i + 1; k = i; let m2 = q; while (m2 < n && m2 - q < 3 && !stop(t[m2]) && !['and', 'or'].includes(w[m2])) m2++;
      if (m2 - q > 2 || hasVerb(q, m2 + 1) || CONJ.has(w[q]) || SUBJ.has(w[q])) break; if (/,$/.test(t[m2] || '')) { commas++; last = m2; k = m2; continue; } if (['and', 'or'].includes(w[m2]) && !SUBJ.has(at(m2 + 1)) && !v[m2 + 2]) { last = m2 + 1; commas++; } break; } }
    if (commas > 1 && last > i) { for (let j = i + 1; j <= last; j++) list[j] = true; i = last; }
  }
  const s = Array(n + 1).fill(-9); // j 앞에서 끊을 때의 점수 (높을수록 자연스러운 끊김)
  for (let j = 1; j < n; j++) {
    const p = at(j - 1), c = at(j), x = at(j + 1);
    if (list[j]) { s[j] = -99; continue; }
    if (end(j - 1)) { s[j] = 12; continue; }
    if (KEEP.has(p + '_' + c)) { s[j] = -99; continue; }
    if (DET.has(p) || SUBJ.has(p) && v[j] || SUPER.test(p) && !clauseStart(j) && c !== 'to' && !REL.has(c)) { s[j] = -30; continue; }
    if (PREP.has(p) || CONJ.has(p) || (REL.has(p) && !v[j - 1]) || WH.has(p) || ['and', 'or', 'but', 'so', 'than', 'as', 'very', 'too', 'more', 'such', 'not'].includes(p)) { s[j] = -30; continue; }
    // be supposed to | experience a variety of moods 처럼 표현을 살려서 끊기 (뒤가 넉넉할 때만)
    if (p === 'to') { s[j] = ['supposed', 'forward'].includes(at(j - 2)) && n - j >= 4 ? 5 : -30; continue; }
    if (['supposed', 'forward'].includes(p) && c === 'to') { s[j] = -30; continue; }
    if (AUX.has(p) || BE.has(p) || NEGBE.has(p) || /'(m|re|ll|ve|s)$/.test(p) && c !== 'to') { s[j] = -20; continue; }
    if (['in', 'on', 'for', 'to', 'with', 'by', 'at', 'from', 'of', 'about'].includes(c) && ['which', 'whom'].includes(x)) { s[j] = 8; continue; }
    if (REL.has(c)) {
      if (c === 'that' && (TIMEN.has(x) || BE.has(x) && v[j - 1])) { s[j] = TIMEN.has(x) ? 3 : -9; continue; }
      s[j] = 8; continue; }
    if (WH.has(c)) { s[j] = c === 'how' && x === 'to' || true ? 6 : 0; continue; }
    if (CONJ.has(c)) { s[j] = hasVerb(j + 1, cEnd(j)) ? 8 : 4; if (['where', 'when'].includes(c)) s[j] = 8; continue; }
    if (['but', 'so', 'yet'].includes(c) && (clauseStart(j + 1) || x === 'also')) { s[j] = 9; continue; }
    if (c === 'so') { s[j] = -6; continue; }
    if (['and', 'or', 'but'].includes(c)) { s[j] = SUBJ.has(x) || (DET.has(x) && hasVerb(j + 2, Math.min(n, j + 6))) ? 8 : BASE.has(x) || IRR.has(x) || V3.has(x) ? 4 : -6; continue; }
    if (c === 'as') { let q = -1; for (let i = j - 1; i >= Math.max(0, j - 4); i--) if (at(i) === 'as') { q = i; break; } s[j] = q >= 0 ? -3 : SUBJ.has(x) ? 5 : at(j + 2) === 'as' ? 3 : 0; continue; }
    if (c === 'than') { s[j] = -1; continue; }
    if (['such', 'too'].includes(c)) { s[j] = v[j - 1] ? -9 : 0; if (c === 'such') s[j] = 2; continue; }
    if (BE.has(c) && !end(j - 2) && (BASE.has(p) || IRR.has(p)) && hasVerb(Math.max(0, j - 6), j)) { s[j] = 9; continue; }
    if (v[j]) { // 긴 주어 다음의 동사 앞
      let a = j - 1; while (a > 0 && !end(a - 1) && !(CONJ.has(at(a)) && hasVerb(a, j) === false)) a--;
      const seen = hasVerb(a, j), len = j - a;
      const rel = (() => { for (let i = j - 1; i >= a; i--) if (REL.has(w[i]) || WH.has(w[i]) || ['where', 'when', 'whether'].includes(w[i])) return i; return -1; })();
      let cnt = 0; if (rel >= 0) for (let i = rel; i < j; i++) if (v[i]) cnt++;
      if (rel >= 0 && cnt >= 1 && !AUX.has(at(j - 1)) && !SUBJ.has(p)) { s[j] = rel > a && hasVerb(a, rel) ? -4 : 9; continue; }
      if (rel === j - 1 || rel >= 0 && !cnt) { s[j] = -12; continue; }
      s[j] = !seen && len >= 3 ? 4 : -9; continue;
    }
    if (c === 'to') { s[j] = inf(j) ? (TO_SET.has(p) ? -12 : v[j - 1] ? -4 : 4) : -2; continue; }
    if (c === 'of') { s[j] = -6; continue; }
    if (PREP.has(c)) { s[j] = v[j - 1] || BASE.has(p) || /ing$|ed$/.test(p) || PP.has(p) ? -1 : 3; continue; }
    if (TIMEW.has(c) && TIMEN.has(x)) { s[j] = 3; continue; }
    if (/ing$/.test(c) && c.length > 4 && !TO_SET.has(p) && /[a-z]/.test(p) && !v[j - 1] && !BASE.has(p) && !/^(morning|evening|thing|something|nothing|anything|everything|during|king|building|spring)$/.test(c)) { s[j] = 2; continue; }
    if (PP.has(c) && !v[j - 1] && PREP.has(x)) { s[j] = 1; continue; }
    if (SUBJ.has(c) && c !== 'it' && c !== 'you' && !v[j - 1] && !BASE.has(p)) { s[j] = 5; continue; } // 관계사가 빠진 자리 (the way | we communicate)
    if (DET.has(c)) { s[j] = BASE.has(p) || IRR.has(p) || /ing$|ed$/.test(p) || PP.has(p) ? -1.5 : v[j - 1] ? -3 : -4; continue; }
  }
  const cost = k => (k === 1 ? 14 : k === 2 ? 7 : k === 3 ? 2 : k <= 6 ? 0 : k === 7 ? 1.5 : k === 8 ? 5 : k === 9 ? 10 : 10 + (k - 9) * 6);
  const best = Array(n + 1).fill(Infinity), from = Array(n + 1).fill(0); best[0] = 0;
  for (let e = 1; e <= n; e++) for (let a = 0; a < e; a++) {
    const c = best[a] + cost(e - a) - (a ? s[a] - 2 : 0);
    if (c < best[e]) { best[e] = c; from[e] = a; }
  }
  const out = []; for (let e = n; e > 0; e = from[e]) out.unshift(t.slice(from[e], e));
  return out;
}

// 낱말(또는 /로 나눈 덩어리). 마지막 마침표·물음표는 떼서 힌트가 되지 않게
export function tokensOf(w) {
  const t = (w.chunks && w.chunks.length ? [...w.chunks] : String(w.en).trim().split(/\s+/));
  if (t.length) t[t.length - 1] = t[t.length - 1].replace(/[.!?]+$/, '');
  return t.filter(Boolean);
}
// 묶음마다 { t: 낱말들, p: 괄호 밖에 둘 쉼표 }
export function groupsOf(w) {
  const t = tokensOf(w), gs = Array.isArray(w.gs) && w.gs.reduce((a, b) => a + b, 0) === t.length ? w.gs : null;
  let k = 0; const g = gs ? gs.map(n => t.slice(k, k += n)) : segment(t);
  return g.map(x => { const last = x[x.length - 1], m = x.length && last.match(/^(.+?)([,;:]+)$/); return m ? { t: [...x.slice(0, -1), m[1]], p: m[2] } : { t: x, p: '' }; });
}
// "(Strange as it seems), (it's okay)" 처럼 괄호로 나눈 문장 읽기
export function readGroups(en) {
  const s = String(en).trim(); if (!/^\(.*\)[.!?]*$/.test(s) || /\([^)]*\(/.test(s)) return null;
  const parts = [...s.matchAll(/\(([^()]*)\)\s*([^()]*)/g)].map(m => ({ s: m[1].trim(), out: m[2].trim() })).filter(p => p.s);
  if (!parts.length || parts.some(p => /[a-z]/i.test(p.out))) return null;
  const slash = parts.some(p => p.s.includes('/')), chunks = [], gs = [];
  for (const p of parts) { const x = slash ? p.s.split('/').map(y => y.trim()).filter(Boolean) : p.s.split(/\s+/); x[x.length - 1] += p.out; chunks.push(...x); gs.push(x.length); }
  return { en: chunks.join(' '), gs, ...(slash ? { chunks } : {}) };
}
export const writeGroups = w => { const g = groupsOf(w), sep = w.chunks ? ' / ' : ' ', e = (String(w.en).trim().match(/[.!?]+$/) || [''])[0]; return g.map(x => `(${x.t.join(sep)})${x.p}`).join(' ') + e; };

// 문장에 든 중·고등 문법 이름 (또렷한 것만, 중요한 것부터 최대 3개)
const VLIST = VB.join('|'), OBJ = "(?:me|him|her|us|them|you|people|someone|somebody|anyone|(?:the|my|his|her|our|their|your|a) \\w+)", ED = `(?:(?!hundred|indeed)\\w{3,}(?<!e)ed|agreed|${[...PP].join('|')})`;
const ADJ = 'important|difficult|easy|hard|possible|impossible|necessary|natural|dangerous|strange|useful|helpful|better|good|fun|okay|nice|exciting|interesting|essential|wise|kind';
const G = [
  ['It ~ that 강조', /^it (?:is|was) (?:in|on|at|because|not until|the \w+|\w+) (?:[\w']+ ){0,4}?(?:that|who) (?!it )/, s => !new RegExp(`^it (is|was) (${ADJ}|clear|true|certain|likely|said|believed|known|so|such) `).test(s)],
  ['가주어 It', new RegExp(`^it(?:'s| is| was) (?:[\\w]+ )?(?:${ADJ}|clear|true|certain|likely) (?:(?:for|of) [\\w' ]+? )?(?:to|that) `)],
  ['가주어 It', new RegExp(`(?:,|think|thinks|thought|believe|that|because|but|and|so) it(?:'s| is| was) (?:${ADJ}) (?:for [\\w' ]+? )?to `)],
  ['가목적어 it', new RegExp(`(?:find|finds|found|make|makes|made|think|thinks|thought) it (?:\\w+ly )?\\w+ (?:for \\w+ )?to `)],
  ['so ~ that', /\bso (?!that)\w+ (?:\w+ )?that\b/], ['such ~ that', /\bsuch (?:a |an )?[\w ]{3,25} that\b/], ['so that', /\w so that\b/],
  ['too ~ to부정사', new RegExp(`\\btoo \\w+ (?:for \\w+ )?to (?:be|${VLIST})\\b`)], ['enough to부정사', /\w+ enough to \w+/],
  ['not only A but also B', /\bnot only\b.*\bbut\b/], ['both A and B', /\bboth \w+.* and\b/], ['either A or B', /\beither .* or\b/], ['neither A nor B', /\bneither .* nor\b/],
  ['the 비교급, the 비교급', /^the (?:more|less|\w+er)\b.*, the (?:more|less|\w+er)\b/],
  ['도치', /^(?:never|rarely|seldom|hardly|little|not only|only [\w ]+?) (?:do|does|did|have|has|had|is|was|were|can|could|will) \w+/],
  ['가정법 과거완료', /\bif [^,]*\bhad (?:not )?\w+.*(?:would|could|might)(?: not)? have\b|(?:would|could|might) have .*\bif .* had\b/],
  ['가정법 과거', /\bif (?!.*\bhad\b.*have)[^,]*\b(?:were|could|\w+ed|had|knew)\b[^,]*, .*\b(?:would|could|might) (?!have)/], ['가정법 (if 생략)', /^were (?:i|he|she|it|we|they)\b|^had (?:i|he|she|it|we|they) \w+.*(?:would|could|might) have/],
  ['I wish 가정법', /\bwish(?:es)? (?:i|he|she|it|we|they) (?:could|were|had|would|\w+ed|knew)\b/], ['as if', /\bas (?:if|though) \w+/],
  ['양보의 as', /^\w+ as (?:it|he|she|they|i|we) (?:may |might )?(?:seems?|is|was|were|be|are|am|looks?|sounds?)\b/],
  ['with + 명사 + 분사', new RegExp(`\\bwith (?:his|her|my|their|its|your|the) \\w+ (?:closed|crossed|folded|turned|(?!during)\\w+ing)\\b`)],
  ['분사구문', /^(?:not |having )?(?!during|nothing|everything|something|anything|spring|morning|evening|according)\w+ing\b[^,]*, (?!and|or)\w+/, s => !/^\w+ing\b[^,]*\b(?:is|was|makes|made)\b/.test(s)],
  ['동명사 주어', /^(?!during|nothing|everything|something|anything|spring|morning|evening|according)\w+ing\b[^,]{0,40}? (?:is|was|makes|made|helps|can)\b/, s => !/^\w+ing\b[^,]*,/.test(s)],
  ['사역동사', new RegExp(`\\b(?:make|makes|made|let|lets) ${OBJ} (?:${VLIST}|be)\\b`)],
  ['have + 목적어 + p.p.', /\b(?:had|have|has|get|got) (?:my|his|her|their|our|your|the) \w+ (?:cut|repaired|fixed|stolen|checked|painted|washed|broken|done|cleaned|delivered)\b/],
  ['지각동사', new RegExp(`\\b(?:see|saw|hear|heard|watch|watched|feel|felt|notice|noticed) ${OBJ} (?!during|and\\b)(?:\\w+ing|${VLIST})\\b`)],
  ['목적어 + to부정사', new RegExp(`\\b(?:ask|want|tell|told|allow|encourage|expect|advise|order|enable|force|cause|help)(?:s|es|ed|d)? ${OBJ} (?:not )?to (?:be|${VLIST})\\b`)],
  ['조동사 + have p.p.', new RegExp(`\\b(?:must|should|may|might|could|cannot|can't)(?: not)? have ${ED}\\b`), s => !/\bif\b|^had /.test(s)],
  ['be supposed to', /\b(?:is|are|am|was|were|'re|'s|'m) (?:not )?supposed to\b|'(?:re|s|m) (?:not )?supposed to\b/], ['had better', /\bhad better\b/], ['used to', /\b(?:i|you|he|she|it|we|they|there|people|\w+) used to \w+/, s => !/(?:is|are|was|were|be|get|got) used to/.test(s)],
  ['look forward to -ing', /\blook\w* forward to\b/], ['mind + -ing', /\bmind \w+ing\b/], ['spend + 시간 + -ing', /\bsp(?:end|ends|ent) [\w ]+? (?!during|morning|evening)\w+ing\b/, s => !/\bspen\w+ (?:the |every )?(?:morning|evening)/.test(s)],
  ['cannot help -ing', /\b(?:cannot|can't|couldn't) help \w+ing\b/],
  ['동격의 that', /\b(?:fact|idea|news|belief|hope|rumor|opinion) that\b/],
  ['전치사 + 관계대명사', /\b(?:in|on|at|for|to|with|by|from|of|about) (?:which|whom)\b/],
  ['관계대명사 which (계속적 용법)', /, which\b/], ['소유격 관계대명사 whose', /\w whose\b/, s => !/\b(?:know|knows|wonder|ask|asked|tell) whose\b/.test(s)],
  ['관계대명사 what', /^what (?:i|you|he|she|we|they|\w+) [^,]*\b(?:is|was|made|makes)\b/, s => !/^what (?:is|are|was|were|do|does|did|a|an|kind|time)\b/.test(s) && !/\?/.test(s)],
  ['관계대명사 what', /^what (?:is|was) \w+ (?:is|was) /],
  ['간접의문문', /\b(?:realize|realized|find out|show|see|know|knows|knew|wonder|wondered|ask me|asked me|tell me|told me|depends on|understand|remember) (?:who|what|where|when|why|how|whether|if) (?!to\b)\w+/],
  ['의문사 + to부정사', new RegExp(`\\b(?:how|what|where|when|which) to (?:be|${VLIST})\\b`)],
  ['관계부사', /\b(?:place|house|city|town|school|country|room|day|time|year|moment|reason) (?:where|when|why) (?!to\b)\w+/],
  ['관계대명사 who', /\b(?!know|knows|knew|ask|wonder|tell|told|me|was|is|only)\w+ who\b/, s => !/^it (is|was)\b/.test(s)], ['관계대명사 which', /\b(?!know|in|on|at|for|to|with|by|from|of|about)\w+ which\b/, s => !/, which/.test(s)],
  ['접속사 that', /\b(?:say|says|said|(?:problem|point|truth|reason|important thing) is|think|thinks|thought|believe|believes|believed|know|knows|knew|hope|hopes|hear|heard|tell me|tells me|told (?:me|him|her|us|them)|realized?|found|show|shows|showed) that (?!is\b|was\b)\w+/],
  ['관계대명사 that', /\b(?:the|a|an|this|these|those|every|all|everything|something|anything|nothing) (?:\w+ )?(?!is\b|was\b|are\b|were\b|fact|idea|news|belief|hope|rumor|opinion)\w+ that (?:i|you|he|she|it|we|they|is|are|was|were|has|have|can|will|\w+s|\w+ed)\b/, s => !/^it (is|was)\b|\b(?:so|such) .* that\b/.test(s)],
  ['현재완료 진행', /\b(?:have|has|'ve|'s) been \w+ing\b/], ['과거완료', new RegExp(`\\bhad (?:never |already |just |not )?${ED}\\b`), s => !/\bif\b|^had |wish/.test(s)],
  ['one of the 최상급', /\bone of the (?:most \w+|\w+est|best|worst)\b/], ['최상급', /\bthe (?:most \w+|(?!west|rest|forest|test|guest|nest|chest|contest|harvest)\w+est|best|worst)\b/, s => !/one of the/.test(s)],
  ['원급 비교 as ~ as', /\bas (?!soon|long|far|well\b)\w+ as\b|\bas well as (?:i|you|he|she|we|they)\b/], ['비교급', /\b(?:more \w+|less \w+|\w+er) than\b/, s => !/(?:more|less|rather|other) than/.test(s)],
  ['수동태', new RegExp(`\\b(?:is|are|was|were|be|been|being) (?:not |\\w+ly )?(?!interested|excited|tired|surprised|worried|scared|bored|pleased|supposed|satisfied|used|closed|gone|come|married|relaxed|amazed|shocked|run|put)${ED}\\b`)],
  ['It takes + 시간 + to부정사', /^it (?:takes|took|will take) [\w ]*?(?:seconds?|minutes?|hours?|days?|weeks?|months?|years?|time) (?:for \w+ )?to \w+/],
  ['명사를 꾸미는 분사', /^(?:the|a) \w+ (?!is|was|during|and\b)(?:\w+ing|written|made|\w+ed|taken|called|built|spoken) (?:in|by|on|to|at|from|next|with|the|a|under|over)\b.* (?:is|was|are|were|has|looks)\b/],
  ['명령문, and/or', /^(?!i\b|he\b|she\b|we\b|they\b|you\b|it\b)\w+ [^,]*, (?:and|or) you(?:'ll| will)\b/],
  ['현재완료', new RegExp(`\\b(?:have|has|haven't|hasn't) (?:never |ever |already |just |not |i |you |he |she |we |they )?${ED}\\b`), s => !/(?:must|should|may|might|could|would|cannot|can't)(?: not)? have|have been \w+ing|has been \w+ing/.test(s)],
  ['접속사 although', /\b(?:al)?though\b/], ['접속사 even if', /\beven if\b/], ['접속사 unless', /\bunless\b/], ['접속사 as soon as', /\bas soon as\b/], ['because of + 명사', /\bbecause of\b/], ['접속사 because', /\bbecause (?!of)\w+/], ['접속사 while', /\bwhile (?!ago)\w+ \w+/], ['접속사 if', /^if .*, .*\bwill\b|\bwill\b.*\bif\b/]
];
export function grammarOf(w) {
  const s = String(w.en).toLowerCase().replace(/[’‘]/g, "'").replace(/["“”]/g, '').replace(/\s+/g, ' ').trim(), out = [];
  for (const [name, re, ok] of G) if (out.length < 3 && !out.includes(name) && re.test(s) && (!ok || ok(s))) out.push(name);
  return out;
}
