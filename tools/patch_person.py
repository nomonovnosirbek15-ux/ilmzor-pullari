# Bitta o'quvchi — bir nechta fan: baho serveri (src/worker.js va dist/worker.js), men.html, admin UI
import json, re, sys
R = '/home/claude/ilmzor-pullari/'
def rep(s, a, b, cnt=1):
    n = s.count(a); assert n == cnt, (n, a[:120]); return s.replace(a, b)

SERVER = [
# 1) jadval
("    env.DB.prepare('CREATE TABLE IF NOT EXISTS claims(student_id TEXT PRIMARY KEY, tg TEXT, ts INTEGER)'),",
 "    env.DB.prepare('CREATE TABLE IF NOT EXISTS claims(student_id TEXT PRIMARY KEY, tg TEXT, ts INTEGER)'),\n    env.DB.prepare('CREATE TABLE IF NOT EXISTS plinks(student_id TEXT PRIMARY KEY, pid TEXT, ts INTEGER)'),"),
# 2) balans — shaxs bo'yicha (bitta umumiy hamyon)
("async function balances(env, ids) {\n  if (!ids) {",
 """/* ---------- bitta o'quvchi — bir nechta fan ----------
   Har fan/guruh uchun alohida o'quvchi yozuvi qoladi (reyting guruhda o'z fani bo'yicha),
   plinks jadvali ularni bitta shaxsga bog'laydi: umumiy hamyon, bitta kod va bitta kabinet. */
async function personMap(env) {
  const { results } = await env.DB.prepare('SELECT student_id, pid FROM plinks').all();
  const grp = {}; for (const r of results) { const g = grp[r.pid] = grp[r.pid] || [r.pid]; if (!g.includes(r.student_id)) g.push(r.student_id); }
  const m = {}; for (const arr of Object.values(grp)) for (const id of arr) m[id] = arr; return m;
}
const pidsOf = (pm, id) => pm[id] || [id];
const nameKey = s => norm(s).replace(/x/g, 'h').replace(/[^a-zа-яё ]/g, '').split(' ').filter(Boolean).sort().join(' ');
async function personLinks(env) {
  const pm = await personMap(env);
  const { results } = await env.DB.prepare("SELECT id, data, teacher_id FROM docs WHERE coll='students'").all();
  const st = results.map(r => ({ id: r.id, d: JSON.parse(r.data), t: r.teacher_id })).filter(x => !x.d.archived);
  const seen = new Set(), links = [];
  for (const ids of Object.values(pm)) { const k = ids[0]; if (seen.has(k)) continue; seen.add(k); links.push(ids); }
  const by = {}; for (const x of st) (by[nameKey(x.d.name)] = by[nameKey(x.d.name)] || []).push(x);
  const dups = [];
  for (const [k, arr] of Object.entries(by)) {
    if (k.split(' ').length < 2 || arr.length < 2) continue;
    const prim = [...new Set(arr.map(x => pidsOf(pm, x.id)[0]))]; if (prim.length < 2) continue;
    const pick = prim.map(p => arr.find(x => x.id === p) || arr.find(x => pidsOf(pm, x.id)[0] === p));
    if (new Set(pick.map(x => x.t + '|' + (x.d.group || ''))).size < 2) continue;
    dups.push(pick.map(x => x.id));
  }
  return { links, dups };
}
async function personLink(env, ids) {
  const pm = await personMap(env); const all = [];
  for (const id of ids) for (const x of pidsOf(pm, id)) if (!all.includes(x)) all.push(x);
  if (all.length < 2) throw new Error('Kamida 2 ta o‘quvchi kerak');
  const { results: cl } = await env.DB.prepare(`SELECT student_id FROM claims WHERE student_id IN (${all.map(() => '?').join(',')})`).bind(...all).all();
  const old = all.find(x => pm[x] && pm[x][0] === x);
  const prim = old || (cl[0] && cl[0].student_id) || all[0];
  const now = Date.now(); const st = all.map(id => env.DB.prepare('INSERT OR REPLACE INTO plinks(student_id,pid,ts) VALUES(?,?,?)').bind(id, prim, now));
  if (!cl.some(r => r.student_id === prim) && cl.length) st.push(env.DB.prepare('UPDATE claims SET student_id=? WHERE student_id=?').bind(prim, cl[0].student_id));
  await env.DB.batch(st); return prim;
}
async function personUnlink(env, id) {
  const pm = await personMap(env); const ids = pidsOf(pm, id); if (ids.length < 2) return;
  const rest = ids.filter(x => x !== id); const st = [env.DB.prepare('DELETE FROM plinks WHERE student_id=?').bind(id)];
  if (rest.length === 1) st.push(env.DB.prepare('DELETE FROM plinks WHERE student_id=?').bind(rest[0]));
  else if (ids[0] === id) st.push(env.DB.prepare('UPDATE plinks SET pid=? WHERE pid=?').bind(rest[0], id));
  await env.DB.batch(st);
}
async function balances(env, ids) {
  { const { results } = await env.DB.prepare('SELECT student_id, SUM(amount) b FROM coins GROUP BY student_id').all();
    const raw = Object.fromEntries(results.map(r => [r.student_id, r.b || 0])); const pm = await personMap(env);
    const tot = id => pidsOf(pm, id).reduce((a, x) => a + (raw[x] || 0), 0);
    const keys = ids ? [...ids] : [...new Set([...Object.keys(raw), ...Object.keys(pm)])];
    return Object.fromEntries(keys.map(id => [id, tot(id)])); }
  if (!ids) {"""),
# 3) o'quvchi hamyoni: tarix/buyurtmalar butun shaxs bo'yicha
("  const { results: rec } = await env.DB.prepare('SELECT amount,kind,reason,ts FROM coins WHERE student_id=? ORDER BY ts DESC LIMIT 12').bind(s.id).all();",
 "  const P = pidsOf(await personMap(env), s.id), PQ = P.map(() => '?').join(',');\n  const { results: rec } = await env.DB.prepare(`SELECT amount,kind,reason,ts FROM coins WHERE student_id IN (${PQ}) ORDER BY ts DESC LIMIT 12`).bind(...P).all();"),
("  const mm = await env.DB.prepare('SELECT SUM(amount) m FROM coins WHERE student_id=? AND amount>0 AND ts>=?').bind(s.id, Date.parse(ms + 'T00:00:00Z') - 5 * 3600e3).first();",
 "  const mm = await env.DB.prepare(`SELECT SUM(amount) m FROM coins WHERE student_id IN (${PQ}) AND amount>0 AND ts>=?`).bind(...P, Date.parse(ms + 'T00:00:00Z') - 5 * 3600e3).first();"),
("  const { results: orders } = await env.DB.prepare(\"SELECT id,name,qty,cost,status,ts FROM orders WHERE student_id=? ORDER BY ts DESC LIMIT 15\").bind(s.id).all();",
 "  const { results: orders } = await env.DB.prepare(`SELECT id,name,qty,cost,status,ts FROM orders WHERE student_id IN (${PQ}) ORDER BY ts DESC LIMIT 15`).bind(...P).all();"),
# 4) bot voqealari: shaxsning har bir kodiga
("  const { results: orders } = await env.DB.prepare('SELECT o.id,o.name,o.cost,o.status,o.ts,o.done_ts,o.by_user,c.code FROM orders o LEFT JOIN codes c ON c.student_id=o.student_id WHERE (o.ts>? AND o.ts<=?) OR (o.done_ts>? AND o.done_ts<=?)').bind(since, now, since, now).all();",
 """  const pmE = await personMap(env); const { results: csAll } = await env.DB.prepare('SELECT student_id, code FROM codes').all(); const cmA = Object.fromEntries(csAll.map(r => [r.student_id, r.code]));
  const codesOf = id => pidsOf(pmE, id).map(x => cmA[x]).filter(Boolean);
  const { results: ordRaw } = await env.DB.prepare('SELECT o.id,o.name,o.cost,o.status,o.ts,o.done_ts,o.by_user,o.student_id sid FROM orders o WHERE (o.ts>? AND o.ts<=?) OR (o.done_ts>? AND o.done_ts<=?)').bind(since, now, since, now).all();
  const orders = ordRaw.flatMap(({ sid, ...o }) => { const cs = codesOf(sid); return (cs.length ? cs : [null]).map(code => ({ ...o, code })); });"""),
("    const bal = await balances(env, ch.map(r => r.student_id)); const { results: cs } = await env.DB.prepare('SELECT student_id, code FROM codes').all(); const cm = Object.fromEntries(cs.map(r => [r.student_id, r.code]));\n    coins = ch.filter(r => cm[r.student_id]).map(r => ({ code: cm[r.student_id], delta: r.d, balance: bal[r.student_id] || 0 }));",
 "    const agg = {}; for (const r of ch) { const k = pidsOf(pmE, r.student_id)[0]; agg[k] = (agg[k] || 0) + r.d; }\n    const bal = await balances(env, Object.keys(agg));\n    coins = Object.entries(agg).flatMap(([k, d]) => codesOf(k).map(code => ({ code, delta: d, balance: bal[k] || 0 })));"),
# 5) kodlar: bog'langan o'quvchida bitta (asosiy) kod ko'rsatiladi; eski kodlar ham ishlayveradi
("async function ensureCodes(env, ids) {\n  if (!ids.length) return {};",
 "async function ensureCodes(env, ids0) {\n  if (!ids0.length) return {};\n  const pmC = await personMap(env); const ids = [...new Set(ids0.flatMap(id => [id, pidsOf(pmC, id)[0]]))];"),
("  return Object.fromEntries(ids.map(id => [id, map[id]]));\n}\nasync function studentByCode",
 "  return Object.fromEntries(ids0.map(id => [id, map[pidsOf(pmC, id)[0]] || map[id]]));\n}\nasync function studentByCode"),
# 6) kabinet: bir nechta fan
("async function studentView(env, s) {", 
 """async function studentView(env, s, sel) {
  const pm = await personMap(env); const ids = pidsOf(pm, s.id);
  if (ids.length < 2) return studentView1(env, s);
  const docs = [];
  for (const id of ids) { const d = id === s.id ? s : await getDoc(env, 'students', id); if (d && !d.data.archived) docs.push({ id, data: d.data, teacher_id: d.teacher_id }); }
  if (docs.length < 2) return studentView1(env, docs[0] || s);
  const views = await Promise.all(docs.map(d => studentView1(env, d)));
  const subjects = views.map((v, i) => ({ sid: docs[i].id, group: v.student.group, teacher: v.student.teacher, month: v.month, week: v.week }));
  if (sel === 'all') {
    const tasks = views.flatMap((v, i) => v.tasks.map(t => ({ ...t, sid: docs[i].id, subject: v.student.group }))).sort((a, b) => b.date.localeCompare(a.date));
    const oylik = views.flatMap(v => v.oylik.map(o => ({ ...o, subject: v.student.group }))).sort((a, b) => a.date.localeCompare(b.date));
    return { ...views[0], tasks, oylik, subjects, sel: 'all' };
  }
  let k = docs.findIndex(d => d.id === sel); if (k < 0) k = Math.max(0, docs.findIndex(d => d.id === s.id));
  return { ...views[k], subjects, sel: docs[k].id };
}
async function studentView1(env, s) {"""),
("        if (M === 'GET' && p === '/api/s/me') return json(await studentView(env, s));",
 "        if (M === 'GET' && p === '/api/s/me') return json(await studentView(env, s, url.searchParams.get('all') ? 'all' : url.searchParams.get('s')));"),
("          const V = await studentView(env, s);\n          const png",
 "          const V = await studentView(env, s, url.searchParams.get('s') || s.id);\n          const png"),
# 7) buyurtma: kutilayotganlar va bekor qilish — butun shaxs
("          const pend = await env.DB.prepare(\"SELECT COUNT(*) n FROM orders WHERE student_id=? AND status='kutilmoqda'\").bind(s.id).first();",
 "          const PO = pidsOf(await personMap(env), s.id); const pend = await env.DB.prepare(`SELECT COUNT(*) n FROM orders WHERE student_id IN (${PO.map(() => '?').join(',')}) AND status='kutilmoqda'`).bind(...PO).first();"),
("          const b = await req.json().catch(() => ({})); const o = await env.DB.prepare(\"SELECT * FROM orders WHERE id=? AND student_id=?\").bind(String(b.id || ''), s.id).first();",
 "          const b = await req.json().catch(() => ({})); const o0 = await env.DB.prepare(\"SELECT * FROM orders WHERE id=?\").bind(String(b.id || '')).first(); const o = o0 && pidsOf(await personMap(env), s.id).includes(o0.student_id) ? o0 : null;"),
# 8) «Bajardim»: vazifa qaysi fandagi yozuvga tegishli bo'lsa, o'shanga
("          const b = await req.json().catch(() => ({})); const t = await getDoc(env, 'tasks', String(b.taskId || ''));\n          if (!t || !(t.data.studentIds || []).includes(s.id)) return err('Vazifa topilmadi', 404, 'not_found');",
 "          const b = await req.json().catch(() => ({})); const t = await getDoc(env, 'tasks', String(b.taskId || ''));\n          const sid0 = t && pidsOf(await personMap(env), s.id).find(x => (t.data.studentIds || []).includes(x)); if (sid0) s = { ...s, id: sid0 };\n          if (!t || !(t.data.studentIds || []).includes(s.id)) return err('Vazifa topilmadi', 404, 'not_found');"),
# 9) bot: ism bo'yicha topishda bitta shaxs — bitta variant
("        if (b.sid) cands = cands.filter(x => x.id === b.sid);\n        if (!cands.length) return json({ status: 'notfound' });",
 "        if (b.sid) cands = cands.filter(x => x.id === b.sid);\n        { const pmC = await personMap(env); const seen = new Set(); cands = cands.sort((a, c) => (pidsOf(pmC, a.id)[0] === a.id ? 0 : 1) - (pidsOf(pmC, c.id)[0] === c.id ? 0 : 1)).filter(x => { const k = pidsOf(pmC, x.id)[0]; if (seen.has(k)) return false; seen.add(k); return true; }); }\n        if (!cands.length) return json({ status: 'notfound' });"),
# 10) rahbar: bog'lash API
("      if (p === '/api/codes' && M === 'GET') {",
 """      if (p === '/api/students/links' && M === 'GET') { if (user.role !== 'admin') return err('Ruxsat yo‘q', 403, 'permission_denied'); return json(await personLinks(env)); }
      if (p === '/api/students/link' && M === 'POST') { if (user.role !== 'admin') return err('Ruxsat yo‘q', 403, 'permission_denied');
        const b = await req.json(); const ids = [...new Set((b.ids || []).map(String))];
        for (const id of ids) { const d = await getDoc(env, 'students', id); if (!d) return err('O‘quvchi topilmadi', 404, 'not_found'); }
        try { return json({ ok: true, pid: await personLink(env, ids), ...(await personLinks(env)) }); } catch (e) { return err(e.message); } }
      if (p === '/api/students/unlink' && M === 'POST') { if (user.role !== 'admin') return err('Ruxsat yo‘q', 403, 'permission_denied');
        const b = await req.json(); await personUnlink(env, String(b.id || '')); return json({ ok: true, ...(await personLinks(env)) }); }
      if (p === '/api/codes' && M === 'GET') {"""),
]
def patch_server(s):
    for a, b in SERVER: s = rep(s, a, b)
    # o'quvchi hamyon tarixi (ustoz/sotuvchi ko'radi) — butun shaxs
    a = "const { results } = await env.DB.prepare('SELECT id,amount,kind,reason,by_user,ts FROM coins WHERE student_id=? ORDER BY ts DESC LIMIT 300').bind(cmm[1]).all();"
    b = "const PH = pidsOf(await personMap(env), cmm[1]); const { results } = await env.DB.prepare(`SELECT id,amount,kind,reason,by_user,ts FROM coins WHERE student_id IN (${PH.map(() => '?').join(',')}) ORDER BY ts DESC LIMIT 300`).bind(...PH).all();"
    s = rep(s, a, b)
    # 's' must be reassignable in submit branch
    return s

for f in ['src/worker.js', 'dist/worker.js']:
    s = open(R + f).read()
    if 'personMap' in s: print(f, 'already'); continue
    s = patch_server(s)
    open(R + f, 'w').write(s); print(f, 'ok')

# ---------- men.html (o'quvchi kabineti) ----------
MEN = [
("let CODE=(new URLSearchParams(location.search).get('kod')||store.get()).toUpperCase(),D=null,BUSY=false;",
 "let CODE=(new URLSearchParams(location.search).get('kod')||store.get()).toUpperCase(),D=null,BUSY=false,SEL='';"),
("  try{D=await api('GET','/api/s/me');store.set(CODE);render();}",
 "  try{D=await api('GET','/api/s/me'+(SEL?'?s='+encodeURIComponent(SEL):''));store.set(CODE);render();}"),
("    ${w?`<p class=\"muted\" style=\"margin:10px 0 0\">📅 Bu hafta:",
 "    ${D.subjects&&D.subjects.length>1?`<div class=\"sj\">${D.subjects.map(x=>`<button class=\"sjb${x.sid===D.sel?' on':''}\" data-sj=\"${x.sid}\">📚 ${esc(x.group)}${x.teacher?' · '+esc(x.teacher):''}${x.month?` <b>${x.month.pct}%</b>`:''}</button>`).join('')}</div><p class=\"muted\" style=\"margin:6px 0 0;font-size:12.5px\">Siz ${D.subjects.length} ta fandan oʻqiysiz — fanni tanlang. Ilmzor puli hamma fanlar uchun bitta.</p>`:''}\n    ${w?`<p class=\"muted\" style=\"margin:10px 0 0\">📅 Bu hafta:"),
("href=\"/api/s/card.png?code=${CODE}&p=week&dl=1\"", "href=\"/api/s/card.png?code=${CODE}&p=week&dl=1${D.sel?'&s='+D.sel:''}\""),
("href=\"/api/s/card.png?code=${CODE}&p=month&dl=1\"", "href=\"/api/s/card.png?code=${CODE}&p=month&dl=1${D.sel?'&s='+D.sel:''}\""),
("href=\"/api/s/card.png?code=${CODE}&p=oylik&dl=1\"", "href=\"/api/s/card.png?code=${CODE}&p=oylik&dl=1${D.sel?'&s='+D.sel:''}\""),
("  document.getElementById('out').onclick=()=>{store.set('');CODE='';login();};",
 "  document.getElementById('out').onclick=()=>{store.set('');CODE='';SEL='';login();};\n  app.querySelectorAll('[data-sj]').forEach(b=>b.onclick=()=>{if(BUSY)return;SEL=b.dataset.sj;load();});"),
("</style>", ".sj{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}.sjb{border:1.5px solid #d6dee8;background:#fff;border-radius:999px;padding:8px 12px;font:inherit;font-weight:700;font-size:13.5px;color:#0e223a;cursor:pointer}.sjb.on{background:#0e223a;border-color:#0e223a;color:#fff}.sjb b{margin-left:4px}\n</style>"),
]
def patch_men(h):
    for a, b in MEN:
        if a == '</style>': assert a in h; h = h.replace(a, b, 1); continue
        h = rep(h, a, b)
    return h

# ---------- admin ilovasi: bog'lash bloki ----------
LINKJS = r"""
/* ---------- 🔗 Bir nechta fanda o'qiydigan o'quvchilar (rahbar) ---------- */
function lnkName(id){const x=S.stuById[id];if(!x)return '<span class="muted">o‘chirilgan</span>';const t=(S.users||[]).find(u=>u.id===x.teacherId);return `<b>${esc(x.name)}</b> <span class="muted" style="font-size:12px">${esc(x.group||'Guruhsiz')}${t?' · '+esc(t.name):''}</span>`;}
function linkBlock(){
  if(!isAdmin())return '';
  if(S.lnk===undefined){S.lnk=null;window.__api('GET','/api/students/links').then(j=>{S.lnk=j;render();}).catch(()=>{S.lnk={links:[],dups:[]};});return '';}
  if(!S.lnk)return '';
  const L=S.lnk;const act=activeStudents().slice().sort((a,b)=>a.name.localeCompare(b.name));
  const opts=sel=>act.map(x=>`<option value="${x.id}" ${sel===x.id?'selected':''}>${esc(x.name)} — ${esc(x.group||'Guruhsiz')}</option>`).join('');
  if(!L.links.length&&!L.dups.length&&!S.lnkOpen)return `<div class="card" style="margin-bottom:14px;display:flex;gap:10px;align-items:center;flex-wrap:wrap"><b>🔗 Bir nechta fanda oʻqiydiganlar</b><span class="muted" style="font-size:13px">— hozircha yoʻq</span><button class="btn sm" data-act="lnkOpen" style="margin-left:auto">Qoʻlda bogʻlash</button></div>`;
  return `<div class="card" style="margin-bottom:14px"><h2 style="margin:0 0 6px">🔗 Bir nechta fanda oʻqiydiganlar</h2>
   <p class="muted" style="font-size:13px;margin:0 0 8px">Bitta bola ikki fandan oʻqisa, har ustozda alohida turadi (reyting oʻz fani boʻyicha), lekin bogʻlangach: <b>bitta kod</b>, <b>bitta kabinet</b> va <b>bitta Ilmzor puli hamyoni</b>.</p>
   ${L.dups.length?`<div style="background:#fff7e6;border-radius:10px;padding:10px;margin-bottom:10px"><b>⚠️ Ikki marta yozilganga oʻxshaydi (${L.dups.length})</b>${L.dups.map(ids=>`<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:7px 0;border-top:1px solid #f0e0bd"><div style="flex:1;min-width:220px">${ids.map(lnkName).join('<br>')}</div><button class="btn pri sm" data-act="lnkDo" data-ids="${ids.join(',')}">🔗 Bitta oʻquvchi</button></div>`).join('')}</div>`:''}
   ${L.links.length?`<table><tbody>${L.links.map(ids=>`<tr><td>${ids.map(id=>`<div style="display:flex;gap:6px;align-items:center;justify-content:space-between;padding:2px 0">${lnkName(id)}<button class="btn sm" data-act="lnkUn" data-id="${id}" title="Shu fanni ajratish">✂️</button></div>`).join('')}</td></tr>`).join('')}</tbody></table>`:''}
   <details style="margin-top:8px" ${S.lnkOpen?'open':''}><summary style="cursor:pointer;font-weight:700">➕ Qoʻlda bogʻlash</summary>
   <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px"><select class="inp" id="lnk_a" style="flex:1;min-width:220px">${opts('')}</select><select class="inp" id="lnk_b" style="flex:1;min-width:220px">${opts('')}</select><button class="btn pri" data-act="lnkManual">🔗 Bogʻlash</button></div></details></div>`;
}
async function linkAction(a,el){
  if(a==='lnkOpen'){S.lnkOpen=true;render();return;}
  let ids=null;
  if(a==='lnkDo')ids=el.dataset.ids.split(',');
  if(a==='lnkManual'){const x=document.getElementById('lnk_a').value,y=document.getElementById('lnk_b').value;if(!x||!y||x===y){toast('Ikki xil oʻquvchini tanlang');return;}ids=[x,y];}
  if(ids){if(!confirm(ids.map(i=>(S.stuById[i]||{}).name+' — '+((S.stuById[i]||{}).group||'')).join('\n')+'\n\nBular bitta bola — bogʻlansinmi? Ilmzor pullari bitta hamyonga qoʻshiladi.'))return;
    try{S.lnk=await window.__api('POST','/api/students/link',{ids});toast('🔗 Bogʻlandi');}catch(e){toast(e.message);}render();return;}
  if(a==='lnkUn'){const x=S.stuById[el.dataset.id];if(!confirm((x?x.name+' — '+(x.group||''):'')+'\nShu fan boshqalaridan ajratilsinmi? Bu fanda topilgan Ilmzor puli ham shu yozuvda qoladi.'))return;
    try{S.lnk=await window.__api('POST','/api/students/unlink',{id:el.dataset.id});toast('Ajratildi');}catch(e){toast(e.message);}render();return;}
}
"""
def patch_app(h):
    h = rep(h, "/* ---------- render ---------- */", LINKJS + "\n/* ---------- render ---------- */")
    h = rep(h, "  return `${codesBlock()}${dl}<div class=\"grid2\">", "  return `${linkBlock()}${codesBlock()}${dl}<div class=\"grid2\">")
    h = rep(h, "  if(['codesOpen','codesClose',", "  if(['lnkOpen','lnkDo','lnkUn','lnkManual'].includes(a)){await linkAction(a,el);return;}\n  if(['codesOpen','codesClose',")
    return h

s = open(R + 'dist/worker.js').read()
for n, fn in [('STU_HTML', patch_men), ('APP_HTML', patch_app)]:
    i = s.index('const ' + n + ' = '); j = s.index(';\nconst ', i)
    h = json.loads(s[i + len(n) + 9:j])
    if (n == 'STU_HTML' and 'SEL=' in h) or (n == 'APP_HTML' and 'linkBlock' in h): print(n, 'already'); continue
    h = fn(h); s = s[:i + len(n) + 9] + json.dumps(h, ensure_ascii=False) + s[j:]
    print(n, 'ok')
open(R + 'dist/worker.js', 'w').write(s)
m = open(R + 'src/men.html').read()
if 'SEL=' not in m: open(R + 'src/men.html', 'w').write(patch_men(m))
a = open(R + 'src/admin.js').read()
if 'linkBlock' not in a: open(R + 'src/admin.js', 'w').write(a + LINKJS)
b = open(R + 'build.py').read()
if 'linkBlock' not in b:
    b = b.replace("return `${codesBlock()}${dl}<div class=\"grid2\">", "return `${linkBlock()}${codesBlock()}${dl}<div class=\"grid2\">")
    b = b.replace("  if(['codesOpen','codesClose','codeCopy'", "  if(['lnkOpen','lnkDo','lnkUn','lnkManual'].includes(a)){await linkAction(a,el);return;}\n  if(['codesOpen','codesClose','codeCopy'")
    open(R + 'build.py', 'w').write(b)
print('done')
