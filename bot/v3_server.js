
// =====================================================================
// ==== v3 (09.12.2026): yozma javoblar, A–E, taymer, mashq, mavzular, ota-ona ====
// =====================================================================
// Kalit formati: harflar a–e; yozma javob kvadrat qavsda: "ab[12]c[3/4|0.75]d" yoki "1a 2b 3[12] 4c".
// answer_key ichida yozma savol oʻrni '_' bilan saqlanadi; toʻgʻri javoblar — tests.wkey (JSON {index: [variantlar]}).
// results.answers ichida yozma savol: '_' = toʻgʻri, '!' = xato, '-' = javobsiz. Shu sabab eski solishtirishlar oʻzgarmaydi.
const WCH = '_';
function parseKey(raw) {
  const s = String(raw || '').replace(/[абвгдсцАБВГДСЦ]/g, (ch) => CYR[ch.toLowerCase()] || ch);
  const alts = (x) => x.split('|').map((v) => v.trim()).filter(Boolean).slice(0, 6).map((v) => v.slice(0, 40));
  const w = {}; let key = '';
  const bare = s.replace(/\[[^\]]*\]/g, '[]');
  if (/\d/.test(bare)) {
    const out = []; const re = /(\d+)\s*[-.):=]?\s*(\[([^\]]*)\]|[a-eA-E])/g; let m;
    while ((m = re.exec(s))) {
      const qn = +m[1]; if (qn < 1 || qn > 200) return null;
      if (m[3] !== undefined) { const a = alts(m[3]); if (!a.length) return null; out[qn - 1] = WCH; w[qn - 1] = a; } else out[qn - 1] = m[2].toLowerCase();
    }
    if (!out.length) return null;
    for (let i = 0; i < out.length; i++) { if (!out[i]) return null; key += out[i]; }
  } else {
    const re = /\[([^\]]*)\]|([a-eA-E])/g; let m;
    while ((m = re.exec(s))) {
      if (m[1] !== undefined) { const a = alts(m[1]); if (!a.length) return null; w[key.length] = a; key += WCH; } else key += m[2].toLowerCase();
    }
    if (!key) return null;
  }
  if (key.length > 200) return null;
  return {key, w};
}
const wkeyOf = (tt) => { try { return JSON.parse(tt.wkey || '{}') || {}; } catch (e) { return {}; } };
function keyText(tt) {
  const W = wkeyOf(tt); let s = '';
  for (let i = 0; i < (tt.answer_key || '').length; i++) { const c = tt.answer_key[i]; s += c === WCH ? '[' + (W[i] || []).join('|') + ']' : c.toUpperCase(); }
  return s;
}
const keyShow = (tt, i) => tt.answer_key[i] === WCH ? (wkeyOf(tt)[i] || ['?'])[0] : tt.answer_key[i].toUpperCase();
const normW = (v) => String(v == null ? '' : v).toLowerCase().replace(/\s+/g, '').replace(/,/g, '.').replace(/[−–—]/g, '-').replace(/[ʻ’`‘]/g, "'");
function numVal(v) {
  if (/^-?\d+(\.\d+)?$/.test(v)) return Number(v);
  const m = /^(-?\d+)\/(\d+)$/.exec(v); if (m && +m[2]) return +m[1] / +m[2];
  return null;
}
function wOk(alts, ans) {
  const n = normW(ans); if (!n) return false;
  for (const a of alts || []) {
    const na = normW(a); if (na === n) return true;
    const x = numVal(na), y = numVal(n); if (x !== null && y !== null && Math.abs(x - y) < 1e-9) return true;
  }
  return false;
}
// tanlov javoblari (satr) + yozma javoblar (obyekt) → results.answers satri
function buildAns(tt, choice, wans) {
  const W = wkeyOf(tt); const key = tt.answer_key; let a = '';
  for (let i = 0; i < key.length; i++) {
    if (key[i] === WCH) { const v = wans && wans[i] != null ? String(wans[i]).trim() : ''; a += !v ? '-' : (wOk(W[i], v) ? WCH : '!'); } else { const c = String(choice || '')[i]; a += c && /[a-e]/.test(c) ? c : '-'; }
  }
  return a;
}
const optsOf = (tt) => tt.opts === 5 || /e/.test(tt.answer_key || '') ? 5 : 4;
const kindsOf = (tt) => (tt.answer_key || '').split('').map((c) => c === WCH ? 'w' : 'c').join('');
function topicsOf(tt) { try { const a = JSON.parse(tt.topics || 'null'); return Array.isArray(a) ? a : null; } catch (e) { return null; } }
// "1-5: Kasrlar; 6-10: Tenglamalar" yoki har qatorda bittadan
function parseTopics(raw, n) {
  const s = String(raw || '').trim(); if (!s) return null;
  const arr = new Array(n).fill('');
  for (const part of s.split(/[;\n]+/)) {
    const m = /^\s*([\d\s,\-–]+?)\s*[:.)=]\s*(.+)$/.exec(part); if (!m) continue;
    const name = m[2].trim().slice(0, 40); if (!name) continue;
    for (const r of m[1].split(',')) {
      const mm = /^\s*(\d+)\s*(?:[-–]\s*(\d+))?\s*$/.exec(r); if (!mm) continue;
      const a = +mm[1], b = mm[2] ? +mm[2] : a;
      for (let q = Math.max(1, a); q <= Math.min(n, b); q++) arr[q - 1] = name;
    }
  }
  return arr.some(Boolean) ? arr : null;
}
function topicsText(arr) {
  if (!arr) return '';
  const out = []; let i = 0;
  while (i < arr.length) { if (!arr[i]) { i++; continue; } let j = i; while (j + 1 < arr.length && arr[j + 1] === arr[i]) j++; out.push(`${i + 1}${j > i ? '-' + (j + 1) : ''}: ${arr[i]}`); i = j + 1; }
  return out.join('; ');
}
// mavzular boʻyicha hisob: rows = [{answers, key, topics}]
function topicStats(rows) {
  const m = {};
  for (const r of rows) {
    if (!r.topics) continue;
    for (let i = 0; i < r.key.length; i++) { const t = r.topics[i]; if (!t) continue; const x = m[t] || (m[t] = {t, ok: 0, n: 0}); x.n++; if (r.answers[i] === r.key[i]) x.ok++; }
  }
  return Object.values(m).map((x) => Object.assign(x, {pct: pct(x.ok, x.n)})).sort((a, b) => a.pct - b.pct);
}
// natijalarni qayta hisoblash (kalit oʻzgarganda)
async function regradeTest(env, tt) {
  const rs = (await env.DB.prepare('SELECT id, answers, wans FROM results WHERE code = ?').bind(tt.code).all()).results || [];
  const stm = [];
  for (const r of rs) {
    let w = {}; try { w = JSON.parse(r.wans || '{}') || {}; } catch (e) { w = {}; }
    const a = buildAns(tt, r.answers, w);
    stm.push(env.DB.prepare('UPDATE results SET answers = ?, correct = ? WHERE id = ?').bind(a, check(tt.answer_key, a).ok, r.id));
  }
  for (const part of chunks(stm, 40)) await env.DB.batch(part);
  return rs.length;
}
async function v3Db(env) {
  if (v3Db.ok) return;
  await env.DB.batch([
    env.DB.prepare('CREATE TABLE IF NOT EXISTS tstart (code TEXT, user_id INTEGER, started INTEGER, mode TEXT, draft TEXT, PRIMARY KEY (code, user_id))'),
    env.DB.prepare('CREATE TABLE IF NOT EXISTS attempts (id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT, user_id INTEGER, answers TEXT, wans TEXT, correct INTEGER, total INTEGER, secs INTEGER, created INTEGER)'),
    env.DB.prepare('CREATE INDEX IF NOT EXISTS attempts_u ON attempts (user_id, code)'),
    env.DB.prepare('CREATE TABLE IF NOT EXISTS plink (code TEXT PRIMARY KEY, sid INTEGER UNIQUE, created INTEGER)'),
    env.DB.prepare('CREATE TABLE IF NOT EXISTS parents (sid INTEGER, pid INTEGER, pname TEXT, created INTEGER, PRIMARY KEY (sid, pid))'),
  ]);
  // bir martalik: CEO ning 30 talik saralash testlari — 50 daqiqa (5-sinf rasmiy vaqti) va mashq uchun qayta-qayta
  try {
    await env.DB.prepare('CREATE TABLE IF NOT EXISTS bot_kv (k TEXT PRIMARY KEY, v TEXT)').run();
    if (!(await env.DB.prepare("SELECT 1 FROM bot_kv WHERE k = 'v3_saralash'").first())) {
      await env.DB.prepare("UPDATE tests SET tlimit = 50, retake = 1 WHERE n = 30 AND tlimit IS NULL AND created < ? AND teacher_id IN (SELECT id FROM users WHERE role = 'ceo')").bind(Date.parse('2026-12-09T05:00:00Z')).run();
      await env.DB.prepare("INSERT OR REPLACE INTO bot_kv (k, v) VALUES ('v3_saralash', ?)").bind(String(Date.now())).run();
    }
  } catch (e) { console.log('v3_saralash', e && e.message); }
  v3Db.ok = true;
}
const fmtSecs = (s) => { s = Math.max(0, Math.round(s || 0)); const m = Math.floor(s / 60); return m ? `${m} daq ${s % 60} s` : `${s} s`; };
const GRACE = 90e3;

// ---- ota-onaga xabar ----
async function notifyParents(env, u, tt, r, extra) {
  await v3Db(env);
  const ps = (await env.DB.prepare('SELECT pid FROM parents WHERE sid = ?').bind(u.id).all()).results || [];
  if (!ps.length) return;
  const p = pct(r.ok, r.total);
  const txt = `👨‍👩‍👧 <b>${esc(u.name || 'Farzandingiz')}</b> test topshirdi\n📝 ${esc(tt.title)}\n${p >= 90 ? '🏆' : p >= 70 ? '👏' : p >= 50 ? '🙂' : '📚'} <b>${r.ok} / ${r.total} (${p}%)</b>\n${bar(p)}` + (extra || '') + '\n\n🌱 Ilmzor — bilim bogʻingiz!';
  for (const x of ps) await send(env, x.pid, txt).catch(() => {});
}
function weakText(tt, ans) {
  const tp = topicsOf(tt); if (!tp) return '';
  const st = topicStats([{answers: ans, key: tt.answer_key, topics: tp}]).filter((x) => x.pct < 70).slice(0, 3);
  return st.length ? '\n📉 Qiyinroq mavzular: ' + st.map((x) => `${esc(x.t)} (${x.pct}%)`).join(', ') : '';
}
async function parentLinkStart(env, chat, u, from, code) {
  await v3Db(env);
  const l = await env.DB.prepare('SELECT sid FROM plink WHERE code = ?').bind(code).first();
  if (!l) return send(env, chat, '❌ Havola eskirgan. Farzandingizdan yangi havola soʻrang.');
  if (l.sid === u.id) return send(env, chat, 'ℹ️ Bu havolani <b>ota-onangizga</b> yuboring — ular ochganda natijalaringiz ularga ham boradi.');
  const st = await env.DB.prepare('SELECT name FROM users WHERE id = ?').bind(l.sid).first();
  const pname = [from.first_name, from.last_name].filter(Boolean).join(' ').slice(0, 60) || 'Ota-ona';
  await env.DB.prepare('INSERT OR REPLACE INTO parents (sid, pid, pname, created) VALUES (?, ?, ?, ?)').bind(l.sid, u.id, pname, Date.now()).run();
  if (u.state === 'ask_name' && !u.name) await env.DB.prepare("UPDATE users SET state = 'idle', name = ? WHERE id = ?").bind(pname, u.id).run();
  await send(env, l.sid, `👨‍👩‍👧 <b>${esc(pname)}</b> endi test natijalaringizni kuzatadi.`).catch(() => {});
  return send(env, chat, `✅ Ulandingiz! Endi <b>${esc(st && st.name || 'farzandingiz')}</b> har safar test topshirganda natija shu yerga keladi.\n\n🌱 Ilmzor — bilim bogʻingiz!`);
}

// ---- vaqti tugagan testlarni avtomatik topshirish (Cron) ----
async function finishExpired(env) {
  await v3Db(env);
  const rows = (await env.DB.prepare('SELECT s.code, s.user_id, s.started, s.mode, s.draft, t.tlimit FROM tstart s JOIN tests t ON t.code = s.code WHERE t.tlimit > 0 AND s.started + t.tlimit * 60000 + ? < ? LIMIT 25').bind(GRACE, Date.now()).all()).results || [];
  for (const s of rows) {
    const tt = await env.DB.prepare('SELECT * FROM tests WHERE code = ?').bind(s.code).first();
    const u = await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(s.user_id).first();
    if (!tt || !u) { await env.DB.prepare('DELETE FROM tstart WHERE code = ? AND user_id = ?').bind(s.code, s.user_id).run(); continue; }
    const r = await finalizeAttempt(env, u, tt, s, null, true);
    if (r && !r.error) await send(env, u.id, `⏰ <b>${esc(tt.title)}</b> — vaqt tugadi, javoblaringiz avtomatik topshirildi.\nNatija: <b>${r.ok}/${r.n}</b> (${r.pct}%)${r.practice ? ' · mashq' : ''}`).catch(() => {});
  }
}
// draft yoki yuborilgan javoblardan natijani yozish. s — tstart qatori (boʻlishi mumkin emas)
async function finalizeAttempt(env, u, tt, s, sub, auto) {
  let d = {}; try { d = JSON.parse((s && s.draft) || '{}') || {}; } catch (e) { d = {}; }
  const late = s && tt.tlimit > 0 && Date.now() > s.started + tt.tlimit * 60e3 + GRACE;
  const src = sub && !late ? sub : {c: d.c || '', w: d.w || {}};
  const ans = buildAns(tt, src.c, src.w);
  const r = check(tt.answer_key, ans);
  const secs = s ? Math.round(Math.min(Date.now() - s.started, (tt.tlimit > 0 ? tt.tlimit * 60e3 + GRACE : 864e5)) / 1000) : null;
  const wj = JSON.stringify(src.w || {});
  const done = await env.DB.prepare('SELECT id FROM results WHERE code = ? AND user_id = ?').bind(tt.code, u.id).first();
  let practice = false, tries = 0;
  if (done) {
    if (!tt.retake) { await env.DB.prepare('DELETE FROM tstart WHERE code = ? AND user_id = ?').bind(tt.code, u.id).run(); return {error: 'Siz bu testni avval topshirgansiz. Natija bir marta hisoblanadi.'}; }
    practice = true;
    await env.DB.prepare('INSERT INTO attempts (code, user_id, answers, wans, correct, total, secs, created) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').bind(tt.code, u.id, ans, wj, r.ok, r.total, secs, Date.now()).run();
    tries = ((await env.DB.prepare('SELECT COUNT(*) c FROM attempts WHERE code = ? AND user_id = ?').bind(tt.code, u.id).first()) || {}).c || 0;
  } else {
    try {
      await env.DB.prepare('INSERT INTO results (code, user_id, name, answers, correct, total, created, wans, secs) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)').bind(tt.code, u.id, u.name || '—', ans, r.ok, r.total, Date.now(), wj, secs).run();
    } catch (e) { return {error: 'Siz bu testni avval topshirgansiz. Natija bir marta hisoblanadi.'}; }
  }
  await env.DB.prepare('DELETE FROM tstart WHERE code = ? AND user_id = ?').bind(tt.code, u.id).run();
  const p = pct(r.ok, r.total);
  if (!practice) {
    await send(env, tt.teacher_id, `🔔 <b>${esc(u.name)}</b> — ${tt.code} (${esc(tt.title)}): <b>${r.ok}/${r.total}</b> (${p}%)${secs ? ' · ⏱ ' + fmtSecs(secs) : ''}${auto ? ' · vaqt tugadi' : ''}`).catch(() => {});
    await notifyParents(env, u, tt, r, (secs ? `\n⏱ ${fmtSecs(secs)}` : '') + weakText(tt, ans)).catch((e) => console.log('parents', e));
  }
  const W = wkeyOf(tt); const topics = topicsOf(tt);
  return {ok: r.ok, n: r.total, pct: p, wrong: r.wrong, title: tt.title, code: tt.code, practice, tries, secs, retake: !!tt.retake,
    topics: topics ? topicStats([{answers: ans, key: tt.answer_key, topics}]) : null, wcount: Object.keys(W).length};
}

// ---- mini ilova: test ochish / qoralama / topshirish ----
async function taTestOpen3(env, u, b) {
  await v3Db(env);
  const code = String(b.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!/^[A-Z0-9]{4}$/.test(code)) return TE('Kod 4 belgidan iborat boʻladi, masalan: A7K3');
  const tt = await env.DB.prepare('SELECT * FROM tests WHERE code = ?').bind(code).first();
  if (!tt) return TE('Bunday kodli test topilmadi. Kodni tekshirib qayta yozing.', 404);
  let s = await env.DB.prepare('SELECT * FROM tstart WHERE code = ? AND user_id = ?').bind(code, u.id).first();
  // vaqti oʻtib ketgan qoralama — avtomatik topshiriladi
  if (s && tt.tlimit > 0 && Date.now() > s.started + tt.tlimit * 60e3 + GRACE) { await finalizeAttempt(env, u, tt, s, null, true); s = null; }
  const done = await env.DB.prepare('SELECT correct, total FROM results WHERE code = ? AND user_id = ?').bind(code, u.id).first();
  const open = isOpen(tt);
  const tries = done ? (((await env.DB.prepare('SELECT COUNT(*) c FROM attempts WHERE code = ? AND user_id = ?').bind(code, u.id).first()) || {}).c || 0) : 0;
  if (done && !(b.practice && tt.retake && open) && !(s && s.mode === 'p')) {
    return TA({code, title: tt.title, done: {ok: done.correct, n: done.total, pct: pct(done.correct, done.total)}, canReveal: !open && tt.reveal !== 0, canRetake: !!tt.retake && open, tries, tlimit: tt.tlimit || 0});
  }
  if (!open) return TE('🔒 Bu test yopilgan.');
  if (!s) {
    await env.DB.prepare('INSERT OR IGNORE INTO tstart (code, user_id, started, mode, draft) VALUES (?, ?, ?, ?, ?)').bind(code, u.id, Date.now(), done ? 'p' : 'o', '{}').run();
    s = await env.DB.prepare('SELECT * FROM tstart WHERE code = ? AND user_id = ?').bind(code, u.id).first();
  }
  let d = {}; try { d = JSON.parse(s.draft || '{}') || {}; } catch (e) { d = {}; }
  const files = [];
  for (const f of JSON.parse(tt.files || '[]')) files.push({type: f.type, url: await furl(env, f)});
  return TA({code, title: tt.title, n: tt.n, deadline: tt.deadline || null, files, kinds: kindsOf(tt), opts: optsOf(tt),
    tlimit: tt.tlimit || 0, endsAt: tt.tlimit > 0 ? s.started + tt.tlimit * 60e3 : null, now: Date.now(), practice: s.mode === 'p', tries, draft: {c: d.c || '', w: d.w || {}}});
}
async function taTestDraft(env, u, b) {
  await v3Db(env);
  const code = String(b.code || '').toUpperCase();
  const c = String(b.c || '').toLowerCase().replace(/[^a-e-]/g, '').slice(0, 200);
  const w = {}; for (const [k, v] of Object.entries(b.w || {}).slice(0, 200)) if (/^\d+$/.test(k)) w[k] = String(v).slice(0, 40);
  await env.DB.prepare('UPDATE tstart SET draft = ? WHERE code = ? AND user_id = ?').bind(JSON.stringify({c, w}), code, u.id).run();
  return TA({ok: true});
}
async function taTestSubmit3(env, u, b) {
  await v3Db(env);
  if (!u.name) return TE('Avval ism va familiyangizni kiriting');
  const tt = await env.DB.prepare('SELECT * FROM tests WHERE code = ?').bind(String(b.code || '').toUpperCase()).first();
  if (!tt) return TE('Test topilmadi', 404);
  const s = await env.DB.prepare('SELECT * FROM tstart WHERE code = ? AND user_id = ?').bind(tt.code, u.id).first();
  if (!isOpen(tt) && !(s && tt.tlimit > 0)) return TE('🔒 Bu test yopilgan.');
  const c = String(b.answers || '').toLowerCase().replace(/[^a-e-]/g, '').slice(0, 200);
  const w = {}; for (const [k, v] of Object.entries(b.w || {}).slice(0, 200)) if (/^\d+$/.test(k)) w[k] = String(v).slice(0, 40);
  const r = await finalizeAttempt(env, u, tt, s, {c, w}, false);
  if (r.error) return TE(r.error);
  return TA(r);
}
async function taMine3(env, u) {
  await v3Db(env);
  const rows = (await env.DB.prepare('SELECT r.code, r.correct, r.total, r.created, r.answers, r.secs, t.title, t.open, t.deadline, t.reveal, t.answer_key, t.topics, t.retake, (SELECT COUNT(*) FROM attempts a WHERE a.code = r.code AND a.user_id = r.user_id) AS tries, (SELECT MAX(a.correct * 100 / a.total) FROM attempts a WHERE a.code = r.code AND a.user_id = r.user_id) AS best FROM results r LEFT JOIN tests t ON t.code = r.code WHERE r.user_id = ? ORDER BY r.created DESC LIMIT 40').bind(u.id).all()).results || [];
  const tr = rows.filter((r) => r.answer_key).map((r) => ({answers: r.answers, key: r.answer_key, topics: topicsOf(r)}));
  return TA({results: rows.map((r) => ({code: r.code, title: r.title || r.code, ok: r.correct, n: r.total, pct: pct(r.correct, r.total), at: r.created, secs: r.secs || null,
    reveal: !!r.title && !isOpen(r) && r.reveal !== 0, tries: r.tries || 0, best: r.best == null ? null : Math.round(r.best), retake: !!r.retake && !!r.title && isOpen(r)})),
  topics: topicStats(tr)});
}
async function taReveal3(env, u, b) {
  const res = await taReveal(env, u, b);
  if (res.status !== 200) return res;
  const j = await res.json();
  const tt = await env.DB.prepare('SELECT * FROM tests WHERE code = ?').bind(j.code).first();
  j.w = wkeyOf(tt); j.key = tt.answer_key;
  if (j.me) { const m = await env.DB.prepare('SELECT wans FROM results WHERE code = ? AND user_id = ?').bind(tt.code, u.id).first(); try { j.me.wans = JSON.parse(m && m.wans || '{}'); } catch (e) { j.me.wans = {}; } }
  const tp = topicsOf(tt); if (tp && j.me) j.me.topics = topicStats([{answers: j.me.answers, key: tt.answer_key, topics: tp}]);
  return TA(j);
}
// ---- ota-ona ulash (oʻquvchi profili) ----
let BOT_UN = '';
async function botUser(env) { if (!BOT_UN) { const r = await tg(env, 'getMe', {}); BOT_UN = r && r.result && r.result.username || 'ilmzor_test_bot'; } return BOT_UN; }
async function taParents(env, u, b, op) {
  await v3Db(env);
  if (op === 'p_unlink') await env.DB.prepare('DELETE FROM parents WHERE sid = ? AND pid = ?').bind(u.id, +b.pid || 0).run();
  let l = await env.DB.prepare('SELECT code FROM plink WHERE sid = ?').bind(u.id).first();
  if (!l && op === 'p_link') {
    let c = ''; const r = crypto.getRandomValues(new Uint8Array(8)); for (const x of r) c += ALPH[x % ALPH.length];
    await env.DB.prepare('INSERT OR REPLACE INTO plink (code, sid, created) VALUES (?, ?, ?)').bind(c, u.id, Date.now()).run(); l = {code: c};
  }
  const ps = (await env.DB.prepare('SELECT pid, pname, created FROM parents WHERE sid = ? ORDER BY created').bind(u.id).all()).results || [];
  return TA({url: l ? `https://t.me/${await botUser(env)}?start=ota_${l.code}` : null, parents: ps.map((p) => ({id: p.pid, name: p.pname, at: p.created}))});
}
// ---- ustoz: test ma'lumoti (v3 maydonlari bilan) ----
async function taTTGet3(env, u, b) {
  const res = await taTTGet(env, u, b);
  if (res.status !== 200) return res;
  const j = await res.json();
  const tt = await env.DB.prepare('SELECT * FROM tests WHERE code = ?').bind(j.code).first();
  await v3Db(env);
  const rows = (await env.DB.prepare('SELECT answers FROM results WHERE code = ?').bind(tt.code).all()).results || [];
  const tp = topicsOf(tt);
  const att = await env.DB.prepare('SELECT COUNT(*) c, COUNT(DISTINCT user_id) u FROM attempts WHERE code = ?').bind(tt.code).first();
  return TA(Object.assign(j, {key: tt.answer_key, keyText: keyText(tt), w: wkeyOf(tt), opts: optsOf(tt), tlimit: tt.tlimit || 0, retake: !!tt.retake,
    topicsText: topicsText(tp), topicStats: tp ? topicStats(rows.map((r) => ({answers: r.answers, key: tt.answer_key, topics: tp}))) : [], practice: {n: att ? att.c : 0, users: att ? att.u : 0}}));
}
async function taTTSet3(env, u, b) {
  const tt = await ownTest(env, u, b.code); if (!tt) return TE('Test topilmadi', 404);
  if (b.key !== undefined) {
    const pk = parseKey(b.key);
    if (!pk || pk.key.length !== tt.n) return TE(`Kalit aynan ${tt.n} ta javobdan iborat boʻlishi kerak`);
    await env.DB.prepare('UPDATE tests SET answer_key = ?, wkey = ? WHERE code = ?').bind(pk.key, JSON.stringify(pk.w), tt.code).run();
    await regradeTest(env, Object.assign({}, tt, {answer_key: pk.key, wkey: JSON.stringify(pk.w)}));
    delete b.key;
  }
  if (b.tlimit !== undefined) { const m = Math.round(Number(b.tlimit)); if (!(m >= 0 && m <= 600)) return TE('Vaqt notoʻgʻri'); await env.DB.prepare('UPDATE tests SET tlimit = ? WHERE code = ?').bind(m || null, tt.code).run(); }
  if (b.retake !== undefined) await env.DB.prepare('UPDATE tests SET retake = ? WHERE code = ?').bind(b.retake ? 1 : 0, tt.code).run();
  if (b.opts !== undefined) { if (!b.opts5 && /e/.test(tt.answer_key)) return TE('Kalitda E javob bor — 5 variant kerak'); await env.DB.prepare('UPDATE tests SET opts = ? WHERE code = ?').bind(b.opts5 ? 5 : 4, tt.code).run(); }
  if (b.topics !== undefined) { const tp = parseTopics(b.topics, tt.n); if (String(b.topics).trim() && !tp) return TE('Mavzularni tushunmadim. Masalan: 1-5: Kasrlar; 6-10: Tenglamalar'); await env.DB.prepare('UPDATE tests SET topics = ? WHERE code = ?').bind(tp ? JSON.stringify(tp) : null, tt.code).run(); }
  const rest = Object.keys(b).filter((k) => !['code', 'tlimit', 'retake', 'opts', 'opts5', 'topics', 'initData'].includes(k));
  if (rest.length) { const r2 = await taTTSet(env, u, b); if (r2.status !== 200) return r2; }
  return taTTGet3(env, u, {code: tt.code});
}
async function taTTNew3(env, u, form) {
  const pk = parseKey(form.get('key') || '');
  if (!pk) return TE('Kalitni tushunmadim. Masalan: abcdabcd, 1a 2b 3c yoki yozma javob uchun ab[12]c');
  const title = String(form.get('title') || '').trim().slice(0, 80) || 'Test';
  const files = [];
  for (const f of form.getAll('files')) {
    if (!f || typeof f === 'string') continue;
    if (f.size > 20 * 1024 * 1024) return TE('Har bir fayl 20 MB dan oshmasin');
    const up = await tbUpload(env, u.id, f, files.length ? '' : `📄 «${title}» test fayli (ilovadan)`);
    if (!up) return TE('Faylni yuklab boʻlmadi, qayta urinib koʻring', 502);
    files.push({type: up.type, id: up.id});
  }
  if (!files.length) return TE('Test faylini (rasm yoki PDF) tanlang');
  const n = pk.key.length;
  const tl = Math.round(Number(form.get('tlimit') || 0)); const tlimit = tl >= 1 && tl <= 600 ? tl : null;
  const retake = form.get('retake') === '1' ? 1 : 0;
  const opts = form.get('opts') === '5' || /e/.test(pk.key) ? 5 : 4;
  const tp = parseTopics(form.get('topics') || '', n);
  const code = await newCode(env);
  await env.DB.prepare('INSERT INTO tests (code, title, teacher_id, files, answer_key, n, open, created, wkey, tlimit, retake, opts, topics) VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?, ?)')
    .bind(code, title, u.id, JSON.stringify(files), pk.key, n, Date.now(), JSON.stringify(pk.w), tlimit, retake, opts, tp ? JSON.stringify(tp) : null).run();
  return TA({ok: true, code, n, title});
}
