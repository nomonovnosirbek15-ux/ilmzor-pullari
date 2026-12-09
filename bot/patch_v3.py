#!/usr/bin/env python3
"""Ilmzor test boti v3 yangilanishini worker fayliga qo'llaydi.
Foydalanish: python3 patch_v3.py WORKER.js  (fayl joyida o'zgaradi)
Har bir almashtirish aniq bir marta topilishi tekshiriladi."""
import json, sys, os, re
HERE = os.path.dirname(os.path.abspath(__file__))
path = sys.argv[1]
w = open(path, encoding='utf-8').read()
if 'v3 (09.12.2026)' in w:
    sys.exit('v3 allaqachon qo\'llangan')

def rep(a, b, cnt=1):
    global w
    n = w.count(a)
    assert n == cnt, (n, a[:120])
    w = w.replace(a, b)

# 1) yangi ustunlar
rep("const MIGRATIONS = [", "const MIGRATIONS = ['ALTER TABLE tests ADD COLUMN wkey TEXT', 'ALTER TABLE tests ADD COLUMN topics TEXT', 'ALTER TABLE tests ADD COLUMN tlimit INTEGER', 'ALTER TABLE tests ADD COLUMN retake INTEGER DEFAULT 0', 'ALTER TABLE tests ADD COLUMN opts INTEGER', 'ALTER TABLE results ADD COLUMN wans TEXT', 'ALTER TABLE results ADD COLUMN secs INTEGER', ")

# 2) v3 server kodi — routerdan oldin
v3 = open(os.path.join(HERE, 'v3_server.js'), encoding='utf-8').read()
rep("// ---------- router ----------\nasync function tbApi(", v3 + "\n// ---------- router ----------\nasync function tbApi(")

# 3) router
rep("  if (op === 't_open') return taTestOpen(env, u, b);\n  if (op === 't_submit') return taTestSubmit(env, u, b);\n  if (op === 't_mine') return taMine(env, u);\n  if (op === 't_reveal') return taReveal(env, u, b);",
    "  if (op === 't_open') return taTestOpen3(env, u, b);\n  if (op === 't_draft') return taTestDraft(env, u, b);\n  if (op === 't_submit') return taTestSubmit3(env, u, b);\n  if (op === 't_mine') return taMine3(env, u);\n  if (op === 't_reveal') return taReveal3(env, u, b);\n  if (op === 'p_get' || op === 'p_link' || op === 'p_unlink') return taParents(env, u, b, op);")
rep("    if (op === 'tt_get') return taTTGet(env, u, b);\n    if (op === 'tt_new' && form) return taTTNew(env, u, form);\n    if (op === 'tt_set') return taTTSet(env, u, b);",
    "    if (op === 'tt_get') return taTTGet3(env, u, b);\n    if (op === 'tt_new' && form) return taTTNew3(env, u, form);\n    if (op === 'tt_set') return taTTSet3(env, u, b);")

# 4) cron: vaqti tugagan testlar
rep("    try { await closeExpired(env); } catch (e) { console.log('closeExpired', e && e.message); }",
    "    try { await closeExpired(env); } catch (e) { console.log('closeExpired', e && e.message); }\n    try { await finishExpired(env); } catch (e) { console.log('finishExpired', e && e.message); }")

# 5) ota-ona havolasi (kanal obunasidan oldin)
rep("  const u = await getUser(env, msg.from);\n  if (!(await subOk(env, u))) return subAsk(env, chat);",
    "  const u = await getUser(env, msg.from);\n  if (/^\\/start\\s+ota_[A-Za-z0-9]{8}$/.test(t)) return parentLinkStart(env, chat, u, msg.from, t.split('ota_')[1].toUpperCase());\n  if (!(await subOk(env, u))) return subAsk(env, chat);")

# 6) chatda: yozma / vaqtli / mashq testlari ilovada ochiladi
rep("  for (const f of JSON.parse(tt.files || '[]')) await tg(env, f.type === 'photo' ? 'sendPhoto' : 'sendDocument', {chat_id: chat, [f.type === 'photo' ? 'photo' : 'document']: f.id});\n  await setState(env, u, 'answering', {code});",
    "  if (tt.answer_key.includes(WCH) || tt.tlimit > 0 || tt.retake) { await setState(env, u, 'idle'); return send(env, chat, `📝 <b>${esc(tt.title)}</b> — ${tt.n} ta savol${tt.tlimit > 0 ? ' · ⏱ ' + tt.tlimit + ' daqiqa' : ''}\\n\\nBu test <b>ilovada</b> topshiriladi 👇`, {reply_markup: {inline_keyboard: [[{text: '📱 Testni ilovada ochish', web_app: {url: APP_URL + '/app#t=' + tt.code}}]]}}); }\n  for (const f of JSON.parse(tt.files || '[]')) await tg(env, f.type === 'photo' ? 'sendPhoto' : 'sendDocument', {chat_id: chat, [f.type === 'photo' ? 'photo' : 'document']: f.id});\n  await setState(env, u, 'answering', {code});")

# 7) chatda ustoz test yaratishi: yozma javobli kalit
rep("    const key = parseAnswers(t);\n    if (!key || key.length > 200) return send(env, chat, 'Kalitni tushunmadim.",
    "    const pk0 = parseKey(t); const key = pk0 && pk0.key;\n    if (!key || key.length > 200) return send(env, chat, 'Kalitni tushunmadim.")
rep("    await setState(env, u, 't_title', Object.assign(u.d, {key}));\n    return send(env, chat, `🔑 Kalit: <b>${key.length} ta savol</b> — <code>${key.toUpperCase()}</code>",
    "    await setState(env, u, 't_title', Object.assign(u.d, {key, wk: pk0.w}));\n    return send(env, chat, `🔑 Kalit: <b>${key.length} ta savol</b> — <code>${esc(keyText({answer_key: key, wkey: JSON.stringify(pk0.w)}))}</code>")
rep("    await env.DB.prepare('INSERT INTO tests (code, title, teacher_id, files, answer_key, n, open, created) VALUES (?, ?, ?, ?, ?, ?, 1, ?)').bind(code, title, u.id, JSON.stringify(u.d.files), key, key.length, Date.now()).run();",
    "    await env.DB.prepare('INSERT INTO tests (code, title, teacher_id, files, answer_key, n, open, created, wkey, opts) VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?, ?)').bind(code, title, u.id, JSON.stringify(u.d.files), key, key.length, Date.now(), JSON.stringify(u.d.wk || {}), /e/.test(key) ? 5 : 4).run();")

# 8) chatda kalitni tahrirlash
old_ekey = re.search(r"    const key = parseAnswers\(t\);\n    if \(!key \|\| key\.length !== tt\.n \|\| key\.includes\('-'\)\) return send\(env, chat, `Kalit aynan <b>\$\{tt\.n\}</b>.*?\n    \}\n    await setState\(env, u, 'idle'\);\n    return send\(env, chat, `✅ Kalit yangilandi\. <b>\$\{rs\.length\}</b>", w, re.S)
assert old_ekey and w.count(old_ekey.group(0)) == 1
rep(old_ekey.group(0),
    "    const pk1 = parseKey(t);\n    if (!pk1 || pk1.key.length !== tt.n) return send(env, chat, `Kalit aynan <b>${tt.n}</b> ta javobdan iborat boʻlishi kerak. Qayta yozing:`);\n    await env.DB.prepare('UPDATE tests SET answer_key = ?, wkey = ? WHERE code = ?').bind(pk1.key, JSON.stringify(pk1.w), tt.code).run();\n    const rs = {length: await regradeTest(env, Object.assign({}, tt, {answer_key: pk1.key, wkey: JSON.stringify(pk1.w)}))};\n    await setState(env, u, 'idle');\n    return send(env, chat, `✅ Kalit yangilandi. <b>${rs.length}</b>")

# 9) chatdagi javoblar/kalit ko'rinishi
rep("wrong.push(`${i + 1}-savol: <s>${(mine.answers[i] || '-').toUpperCase()}</s> → <b>${tt.answer_key[i].toUpperCase()}</b>`);",
    "wrong.push(`${i + 1}-savol: <s>${mine.answers[i] === '!' ? 'xato' : (mine.answers[i] || '-').toUpperCase()}</s> → <b>${esc(keyShow(tt, i))}</b>`);")
rep("\\n\\n🔑 <b>Kalit:</b> <code>${tt.answer_key.toUpperCase()}</code>`, menuKb(u));",
    "\\n\\n🔑 <b>Kalit:</b> <code>${esc(keyText(tt))}</code>`, menuKb(u));")
# 10) CSV
rep("fmtDate(r.created), String(r.answers).toUpperCase()];",
    "fmtDate(r.created), String(r.answers).toUpperCase().replace(/_/g, '✓').replace(/!/g, '✗')];")

# 11) mini ilova HTML
line = [l for l in w.split('\n') if l.startswith('const TB_HTML = ')]
assert len(line) == 1
html = json.loads(line[0][len('const TB_HTML = '):].rstrip().rstrip(';'))
sys.path.insert(0, HERE)
import patch_v3_html
html = patch_v3_html.apply(html)
rep(line[0], 'const TB_HTML = ' + json.dumps(html, ensure_ascii=False) + ';')

open(path, 'w', encoding='utf-8').write(w)
print('OK', len(w) // 1024, 'KB')
