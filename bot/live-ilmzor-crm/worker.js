var __defProp = Object.defineProperty;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __esm = (fn, res) => function __init() {
  return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// src/calc.js
function monthDays(month) {
  const [y, m] = month.split("-").map(Number);
  const n = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const out = [];
  for (let d = 1; d <= n; d++) out.push(`${month}-${String(d).padStart(2, "0")}`);
  return out;
}
function weekday(dateStr) {
  const w = (/* @__PURE__ */ new Date(dateStr + "T00:00:00Z")).getUTCDay();
  return w === 0 ? 7 : w;
}
function addMonths(month, k) {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + k, 1));
  return d.toISOString().slice(0, 7);
}
function monthsBetween(from, to) {
  const out = [];
  let m = from;
  while (m <= to && out.length < 240) {
    out.push(m);
    m = addMonths(m, 1);
  }
  return out;
}
function lessonDates(group, month, ctx = {}) {
  const days = String(group.days || "").split(",").map(Number).filter(Boolean);
  const res = [];
  for (const d of monthDays(month)) {
    const key = group.id + "|" + d;
    const isExtra = ctx.extra && ctx.extra.has(key);
    if (!isExtra) {
      if (!days.includes(weekday(d))) continue;
      if (group.start_date && d < group.start_date) continue;
      if (group.end_date && d > group.end_date) continue;
      if (ctx.holidays && ctx.holidays.has(d)) continue;
      if (ctx.cancelled && ctx.cancelled.has(key)) continue;
    }
    res.push(d);
  }
  return res;
}
function billableOn(enroll2, date, freezes = []) {
  if (!enroll2.activated_at || date < enroll2.activated_at) return false;
  if (enroll2.left_at && date >= enroll2.left_at) return false;
  for (const f of freezes) if (date >= f.from_date && (!f.to_date || date <= f.to_date)) return false;
  return true;
}
function discountFor(discounts, month) {
  let s = 0;
  for (const d of discounts) if (month >= d.from_month && (!d.to_month || month <= d.to_month)) s += Number(d.amount) || 0;
  return s;
}
function monthCharge(group, enroll2, month, ctx = {}, freezes = [], discounts = []) {
  const all = lessonDates(group, month, ctx);
  if (!all.length) return null;
  const active = all.filter((d) => billableOn(enroll2, d, freezes));
  if (!active.length) return null;
  const price = Number(enroll2.price ?? group.price) || 0;
  const disc = Math.min(discountFor(discounts, month), price);
  const base = price - disc;
  const amount = active.length === all.length ? base : roundMoney(base * active.length / all.length);
  const formula = active.length === all.length ? `${fmt(base)}${disc ? ` (${fmt(price)} \u2212 ${fmt(disc)} chegirma)` : ""} \xB7 to'liq oy (${all.length} dars)` : `${fmt(base)}${disc ? ` (${fmt(price)} \u2212 ${fmt(disc)} chegirma)` : ""} \xD7 ${active.length}/${all.length} dars = ${fmt(amount)}`;
  return { month, group_id: group.id, amount, lessons: active.length, total: all.length, price, discount: disc, formula };
}
function studentCharges(enrolls, groupsById, nowMonth2, ctx, freezesByEnroll = {}, discountsByEnroll = {}) {
  const out = [];
  for (const e of enrolls) {
    if (!e.activated_at) continue;
    const g = groupsById[e.group_id];
    if (!g) continue;
    const endMonth = e.left_at ? monthKey(e.left_at) < nowMonth2 ? monthKey(e.left_at) : nowMonth2 : nowMonth2;
    for (const m of monthsBetween(monthKey(e.activated_at), endMonth)) {
      const c = monthCharge(g, e, m, ctx, freezesByEnroll[e.id] || [], discountsByEnroll[e.id] || []);
      if (c) out.push({ ...c, enroll_id: e.id });
    }
  }
  return out;
}
function sum(arr, f = (x) => x) {
  let s = 0;
  for (const a of arr) s += Number(f(a)) || 0;
  return s;
}
function teacherSalary(groups, payments, activeCounts, month) {
  const rows = [];
  for (const g of groups) {
    const type = g.teacher_salary_type || "foiz";
    const val = Number(g.teacher_salary_value) || 0;
    const paid = sum(payments.filter((p) => p.group_id === g.id && p.month === month && !p.deleted_at), (p) => p.amount);
    let amount = 0, formula = "";
    if (type === "foiz") {
      amount = Math.round(paid * val / 100);
      formula = `${fmt(paid)} \xD7 ${val}% = ${fmt(amount)}`;
    } else if (type === "summa") {
      amount = val;
      formula = `qat'iy ${fmt(val)}`;
    } else {
      const n = activeCounts[g.id] || 0;
      amount = val * n;
      formula = `${fmt(val)} \xD7 ${n} o'quvchi = ${fmt(amount)}`;
    }
    rows.push({ group_id: g.id, group: g.name, type, value: val, paid, amount, formula });
  }
  return { rows, total: sum(rows, (r) => r.amount) };
}
function fmt(n) {
  return Math.round(Number(n) || 0).toLocaleString("ru-RU").replace(/ /g, " ");
}
function suspiciousAmount(amount, price) {
  const a = Number(amount) || 0;
  if (a <= 0) return "Summa noldan katta bo'lishi kerak";
  if (a < 1e3) return `Summa juda kichik (${fmt(a)} so'm). To'g'rimi?`;
  if (a % 1e3 !== 0) return `Summa 1 000 ga bo'linmaydi (${fmt(a)} so'm). To'g'rimi?`;
  if (price && a > price * 6) return `Summa guruh narxidan 6 baravar katta (${fmt(a)} so'm). To'g'rimi?`;
  return null;
}
var ROUND, roundMoney, monthKey;
var init_calc = __esm({
  "src/calc.js"() {
    ROUND = 1e3;
    roundMoney = (x) => Math.round(x / ROUND) * ROUND;
    monthKey = (dateStr) => String(dateStr).slice(0, 7);
  }
});

// src/panel_api.js
var panel_api_exports = {};
__export(panel_api_exports, {
  handlePanelApi: () => handlePanelApi,
  newSession: () => newSession,
  panelSchema: () => panelSchema,
  todayT: () => todayT,
  userForTg: () => userForTg
});
async function panelSchema(db) {
  if (ready) return;
  const T = (s) => db.prepare(s);
  await db.batch([
    T(`CREATE TABLE IF NOT EXISTS p_users (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, phone TEXT UNIQUE, pass TEXT, role TEXT, teacher_id INTEGER, tg_id INTEGER, salary INTEGER DEFAULT 0, salary_type TEXT DEFAULT 'summa', active INTEGER DEFAULT 1, created_at TEXT)`),
    T(`CREATE TABLE IF NOT EXISTS p_sessions (token TEXT PRIMARY KEY, user_id INTEGER, exp TEXT)`),
    T(`CREATE TABLE IF NOT EXISTS p_courses (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, price INTEGER, lessons INTEGER, color TEXT, active INTEGER DEFAULT 1)`),
    T(`CREATE TABLE IF NOT EXISTS p_rooms (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, capacity INTEGER, active INTEGER DEFAULT 1)`),
    T(`CREATE TABLE IF NOT EXISTS p_teachers (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, phone TEXT, gender TEXT, birth TEXT, salary_type TEXT DEFAULT 'foiz', salary_value INTEGER DEFAULT 50, tg TEXT, note TEXT, active INTEGER DEFAULT 1, created_at TEXT)`),
    T(`CREATE TABLE IF NOT EXISTS p_groups (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, course_id INTEGER, price INTEGER, room_id INTEGER, teacher_id INTEGER, teacher_salary_type TEXT DEFAULT 'foiz', teacher_salary_value INTEGER DEFAULT 50, days TEXT, start_time TEXT, end_time TEXT, start_date TEXT, end_date TEXT, mode TEXT DEFAULT 'offline', chat_id TEXT, note TEXT, active INTEGER DEFAULT 1, created_at TEXT, deleted_reason TEXT)`),
    T(`CREATE TABLE IF NOT EXISTS p_students (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, phone TEXT, birth TEXT, gender TEXT, address TEXT, father TEXT, mother TEXT, parent_phone TEXT, extra_phone TEXT, telegram TEXT, note TEXT, tags TEXT, lead_id INTEGER, tg_id INTEGER, active INTEGER DEFAULT 1, created_at TEXT, deleted_reason TEXT)`),
    T(`CREATE TABLE IF NOT EXISTS p_enroll (id INTEGER PRIMARY KEY AUTOINCREMENT, student_id INTEGER, group_id INTEGER, status TEXT, joined_at TEXT, activated_at TEXT, left_at TEXT, left_reason TEXT, price INTEGER, created_at TEXT)`),
    T(`CREATE TABLE IF NOT EXISTS p_freeze (id INTEGER PRIMARY KEY AUTOINCREMENT, enroll_id INTEGER, from_date TEXT, to_date TEXT, reason TEXT)`),
    T(`CREATE TABLE IF NOT EXISTS p_attendance (group_id INTEGER, student_id INTEGER, date TEXT, status TEXT, reason TEXT, by_user INTEGER, at TEXT, PRIMARY KEY (group_id, student_id, date))`),
    T(`CREATE TABLE IF NOT EXISTS p_lesson_changes (group_id INTEGER, date TEXT, type TEXT, note TEXT, PRIMARY KEY (group_id, date))`),
    T(`CREATE TABLE IF NOT EXISTS p_holidays (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, date TEXT, affects INTEGER DEFAULT 1)`),
    T(`CREATE TABLE IF NOT EXISTS p_payments (id INTEGER PRIMARY KEY AUTOINCREMENT, student_id INTEGER, group_id INTEGER, amount INTEGER, method TEXT, month TEXT, date TEXT, note TEXT, kind TEXT DEFAULT 'tolov', created_by INTEGER, created_at TEXT, deleted_at TEXT, deleted_reason TEXT, deleted_by INTEGER)`),
    T(`CREATE TABLE IF NOT EXISTS p_discounts (id INTEGER PRIMARY KEY AUTOINCREMENT, enroll_id INTEGER, amount INTEGER, from_month TEXT, to_month TEXT, affects_teacher INTEGER DEFAULT 0, note TEXT, created_by INTEGER, created_at TEXT)`),
    T(`CREATE TABLE IF NOT EXISTS p_expenses (id INTEGER PRIMARY KEY AUTOINCREMENT, category TEXT, reason TEXT, amount INTEGER, method TEXT, source TEXT, date TEXT, fixed INTEGER DEFAULT 0, created_by INTEGER, created_at TEXT, deleted_at TEXT)`),
    T(`CREATE TABLE IF NOT EXISTS p_salaries (id INTEGER PRIMARY KEY AUTOINCREMENT, person_type TEXT, person_id INTEGER, amount INTEGER, method TEXT, source TEXT, month TEXT, date TEXT, note TEXT, created_by INTEGER, created_at TEXT, deleted_at TEXT)`),
    T(`CREATE TABLE IF NOT EXISTS p_bonus (id INTEGER PRIMARY KEY AUTOINCREMENT, person_type TEXT, person_id INTEGER, type TEXT, amount INTEGER, date TEXT, note TEXT, created_at TEXT)`),
    T(`CREATE TABLE IF NOT EXISTS p_reasons (id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT, name TEXT, color TEXT)`),
    T(`CREATE TABLE IF NOT EXISTS p_history (id INTEGER PRIMARY KEY AUTOINCREMENT, student_id INTEGER, group_id INTEGER, event TEXT, by_user INTEGER, at TEXT)`),
    T(`CREATE TABLE IF NOT EXISTS p_kassa (id INTEGER PRIMARY KEY AUTOINCREMENT, type TEXT, amount INTEGER, method TEXT, date TEXT, note TEXT, created_by INTEGER, created_at TEXT)`),
    T(`CREATE TABLE IF NOT EXISTS p_notes (id INTEGER PRIMARY KEY AUTOINCREMENT, student_id INTEGER, text TEXT, by_user INTEGER, at TEXT)`),
    T(`CREATE INDEX IF NOT EXISTS p_enroll_s ON p_enroll(student_id)`),
    T(`CREATE INDEX IF NOT EXISTS p_enroll_g ON p_enroll(group_id)`),
    T(`CREATE INDEX IF NOT EXISTS p_pay_s ON p_payments(student_id)`)
  ]);
  const r = await db.prepare(`SELECT COUNT(*) c FROM p_reasons`).first();
  if (!r.c) {
    const seed = [
      ["kelmadi", "Sababli", "#f0427f"],
      ["kelmadi", "Kasal bo'lgani uchun", "#5900ff"],
      ["kelmadi", "Uyida ishi chiqib qolgan", "#00b8c4"],
      ["kelmadi", "Uzoqqa ketib qolgan", "#e0b000"],
      ["kelmadi", "Dars yoqmagani uchun", "#2fb300"],
      ["kelmadi", "Sababsiz", "#e202f2"],
      ["chiqdi", "Kursni tugatib chiqib ketdi", "#002aff"],
      ["chiqdi", "Guruh to'g'ri kelmadi", "#59d251"],
      ["chiqdi", "Moddiy sharoit yo'qligi", "#e0b000"],
      ["chiqdi", "Sog'lig'ida muammo", "#006eff"],
      ["chiqdi", "Dars o'zlashtirolmadi", "#7f4729"],
      ["chiqdi", "Administrator aybi bilan", "#fc03e8"],
      ["chiqdi", "O'qituvchi aybi bilan", "#f00000"],
      ["muzlatish", "Kasallik", "#5900ff"],
      ["muzlatish", "Safar", "#e0b000"],
      ["muzlatish", "Boshqa", "#888888"],
      ["tolov_ochirish", "Xato kiritildi", "#d64545"],
      ["tolov_ochirish", "Qaytarildi", "#e0b000"],
      ["xarajat", "Arenda", ""],
      ["xarajat", "Svet", ""],
      ["xarajat", "Wifi", ""],
      ["xarajat", "Soliq", ""],
      ["xarajat", "Marketing", ""],
      ["xarajat", "Kanstovar", ""],
      ["xarajat", "Printer", ""],
      ["xarajat", "Olimpiada", ""],
      ["xarajat", "Aloqa", ""],
      ["xarajat", "Dastur", ""],
      ["xarajat", "Boshqalar", ""]
    ];
    await db.batch(seed.map((s) => db.prepare(`INSERT INTO p_reasons (kind, name, color) VALUES (?,?,?)`).bind(...s)));
  }
  ready = true;
}
async function hashPass(p, salt) {
  salt = salt || hex(crypto.getRandomValues(new Uint8Array(8)));
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(p), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt: new TextEncoder().encode(salt), iterations: 5e4, hash: "SHA-256" }, key, 256);
  return salt + ":" + hex(bits);
}
async function checkPass(p, stored) {
  if (!stored) return false;
  const [salt] = stored.split(":");
  return await hashPass(p, salt) === stored;
}
async function newSession(db, userId, days = 30) {
  const token = hex(crypto.getRandomValues(new Uint8Array(24)));
  await db.prepare(`INSERT INTO p_sessions (token, user_id, exp) VALUES (?,?,?)`).bind(token, userId, new Date(Date.now() + days * 864e5).toISOString()).run();
  return token;
}
function cookieOf(req, name) {
  const m = (req.headers.get("cookie") || "").match(new RegExp("(?:^|; )" + name + "=([^;]+)"));
  return m ? m[1] : null;
}
async function userForTg(db, tgUser) {
  let u = await db.prepare(`SELECT * FROM p_users WHERE tg_id=? AND active=1`).bind(tgUser.id).first();
  if (u) return u;
  const st = await db.prepare(`SELECT * FROM crm_staff WHERE tg_id=? AND active=1`).bind(tgUser.id).first();
  if (!st) return null;
  const role = st.role === "rahbar" ? "rahbar" : "qabul";
  const r = await db.prepare(`INSERT INTO p_users (name, role, tg_id, created_at) VALUES (?,?,?,?)`).bind(st.name, role, tgUser.id, nowIso()).run();
  return db.prepare(`SELECT * FROM p_users WHERE id=?`).bind(r.meta.last_row_id).first();
}
async function authUser(req, env, checkInitData2) {
  const db = env.DB;
  const tok = cookieOf(req, "ps") || req.headers.get("x-ps");
  if (tok) {
    const s = await db.prepare(`SELECT u.* FROM p_sessions s JOIN p_users u ON u.id=s.user_id WHERE s.token=? AND s.exp>? AND u.active=1`).bind(tok, nowIso()).first();
    if (s) return s;
  }
  const init = req.headers.get("x-init-data");
  if (init) {
    const tg2 = await checkInitData2(env, init);
    if (tg2) return userForTg(db, tg2);
  }
  return null;
}
async function loadCtx(db) {
  const [hol, ch] = await Promise.all([
    db.prepare(`SELECT date FROM p_holidays WHERE affects=1`).all(),
    db.prepare(`SELECT group_id, date, type FROM p_lesson_changes`).all()
  ]);
  const ctx = { holidays: new Set(hol.results.map((h) => h.date)), cancelled: /* @__PURE__ */ new Set(), extra: /* @__PURE__ */ new Set() };
  for (const c of ch.results) (c.type === "extra" ? ctx.extra : ctx.cancelled).add(c.group_id + "|" + c.date);
  return ctx;
}
async function loadAll(db) {
  const [groups, enrolls, freezes, discounts, payments] = await Promise.all([
    db.prepare(`SELECT * FROM p_groups`).all(),
    db.prepare(`SELECT * FROM p_enroll`).all(),
    db.prepare(`SELECT * FROM p_freeze`).all(),
    db.prepare(`SELECT * FROM p_discounts`).all(),
    db.prepare(`SELECT * FROM p_payments WHERE deleted_at IS NULL`).all()
  ]);
  const ctx = await loadCtx(db);
  const groupsById = Object.fromEntries(groups.results.map((g) => [g.id, g]));
  const fz = {}, ds = {};
  for (const f of freezes.results) (fz[f.enroll_id] = fz[f.enroll_id] || []).push(f);
  for (const d of discounts.results) (ds[d.enroll_id] = ds[d.enroll_id] || []).push(d);
  return { groups: groups.results, groupsById, enrolls: enrolls.results, fz, ds, payments: payments.results, ctx };
}
function balancesFor(all, studentIds = null, month = nowMonth()) {
  const bySt = {};
  for (const e of all.enrolls) {
    if (studentIds && !studentIds.has(e.student_id)) continue;
    (bySt[e.student_id] = bySt[e.student_id] || []).push(e);
  }
  const paid = {};
  for (const p of all.payments) {
    if (studentIds && !studentIds.has(p.student_id)) continue;
    paid[p.student_id] = (paid[p.student_id] || 0) + (p.kind === "qaytarish" ? -p.amount : p.amount);
  }
  const out = {};
  const ids = studentIds ? [...studentIds] : [...new Set([...Object.keys(bySt), ...Object.keys(paid)].map(Number))];
  for (const sid of ids) {
    const ch = studentCharges(bySt[sid] || [], all.groupsById, month, all.ctx, all.fz, all.ds);
    out[sid] = { charged: sum(ch, (c) => c.amount), paid: paid[sid] || 0, balance: (paid[sid] || 0) - sum(ch, (c) => c.amount) };
  }
  return out;
}
function liveStatus(e, freezes = [], today = todayT()) {
  if (e.left_at && e.left_at <= today) return "chiqgan";
  for (const f of freezes) if (today >= f.from_date && (!f.to_date || today <= f.to_date)) return "muzlatilgan";
  if (e.activated_at && e.activated_at <= today) return "aktiv";
  return "sinov";
}
async function freezeMap(db) {
  const fz = {};
  for (const f of (await db.prepare(`SELECT * FROM p_freeze`).all()).results) (fz[f.enroll_id] = fz[f.enroll_id] || []).push(f);
  return fz;
}
async function hist(db, sid, gid, ev, uid) {
  await db.prepare(`INSERT INTO p_history (student_id, group_id, event, by_user, at) VALUES (?,?,?,?,?)`).bind(sid, gid, ev, uid, nowIso()).run();
}
async function handlePanelApi(req, env, url, checkInitData2) {
  const db = env.DB;
  await panelSchema(db);
  const path = url.pathname.replace(/^\/p\/api/, "");
  const q = url.searchParams;
  const body = req.method === "POST" ? await req.json().catch(() => ({})) : {};
  if (path === "/login" && req.method === "POST") {
    const u = await db.prepare(`SELECT * FROM p_users WHERE phone=? AND active=1`).bind(normPhone(body.phone)).first();
    if (!u || !await checkPass(String(body.password || ""), u.pass)) return bad("Telefon raqam yoki parol noto'g'ri", 401);
    const tok = await newSession(db, u.id);
    return J({ ok: true, token: tok }, 200, { "set-cookie": `ps=${tok}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=2592000` });
  }
  if (path === "/logout") return J({ ok: true }, 200, { "set-cookie": `ps=; Path=/; Max-Age=0` });
  const me = await authUser(req, env, checkInitData2);
  if (!me) return bad("Kirish talab qilinadi", 401);
  const isBoss = me.role === "rahbar";
  const isStaff = isBoss || me.role === "admin" || me.role === "qabul";
  const isTeacher = me.role === "teacher";
  const need = (ok) => {
    if (!ok) throw new Error("Bu amal uchun ruxsat yo'q");
  };
  const id = (re) => {
    const m = path.match(re);
    return m ? Number(m[1]) : null;
  };
  if (path === "/me") {
    const [courses, rooms, teachers, groups, reasons, users] = await Promise.all([
      db.prepare(`SELECT * FROM p_courses WHERE active=1 ORDER BY name`).all(),
      db.prepare(`SELECT * FROM p_rooms WHERE active=1 ORDER BY name`).all(),
      db.prepare(`SELECT id, name, salary_type, salary_value FROM p_teachers WHERE active=1 ORDER BY name`).all(),
      db.prepare(`SELECT g.id, g.name, g.price, g.days, g.start_time, g.end_time, g.teacher_id, g.course_id, g.room_id FROM p_groups g WHERE g.active=1 ORDER BY g.name`).all(),
      db.prepare(`SELECT * FROM p_reasons ORDER BY kind, id`).all(),
      isBoss ? db.prepare(`SELECT id, name, phone, role, teacher_id, salary, active FROM p_users ORDER BY id`).all() : { results: [] }
    ]);
    return J({ me: { id: me.id, name: me.name, role: me.role, teacher_id: me.teacher_id }, courses: courses.results, rooms: rooms.results, teachers: teachers.results, groups: groups.results, reasons: reasons.results, users: users.results, today: todayT() });
  }
  if (path === "/students" && req.method === "GET") {
    need(isStaff);
    const st = (await db.prepare(`SELECT * FROM p_students WHERE active=1 ORDER BY name`).all()).results;
    const all = await loadAll(db);
    const bal = balancesFor(all, new Set(st.map((s) => s.id)));
    const enr = {};
    for (const e of all.enrolls) {
      const st2 = liveStatus(e, all.fz[e.id]);
      if (st2 !== "chiqgan") (enr[e.student_id] = enr[e.student_id] || []).push({ id: e.id, group_id: e.group_id, status: st2 });
    }
    return J({ students: st.map((s) => ({ ...s, balance: bal[s.id]?.balance || 0, enrolls: enr[s.id] || [] })) });
  }
  if (path === "/students" && req.method === "POST") {
    need(isStaff);
    if (!String(body.name || "").trim()) return bad("FISH kiritilmagan");
    if (!normPhone(body.phone)) return bad("Telefon raqam kiritilmagan");
    const f = ["name", "birth", "gender", "address", "father", "mother", "telegram", "note", "tags"];
    const vals = f.map((k) => body[k] || null);
    let sid2 = body.id;
    if (sid2) {
      await db.prepare(`UPDATE p_students SET ${f.map((k) => k + "=?").join(",")}, phone=?, parent_phone=?, extra_phone=? WHERE id=?`).bind(...vals, normPhone(body.phone), normPhone(body.parent_phone) || null, normPhone(body.extra_phone) || null, sid2).run();
    } else {
      // bitta o'quvchi ikkinchi fanga kelsa — yangi talaba emas, mavjudiga yangi guruh qo'shiladi
      const dups = (await db.prepare(`SELECT id, name FROM p_students WHERE phone=? AND active=1`).bind(normPhone(body.phone)).all()).results;
      const same = dups.find((d) => crmNameKey(d.name) === crmNameKey(body.name));
      if (same) {
        if (!body.force) return J({ error: `${same.name} allaqachon talaba. Yangi talaba yaratilmaydi — ${body.group_id ? "u tanlangan guruhga ham qo'shiladi (bitta o'quvchi, bir nechta fan)" : "mavjud kartasi ochiladi"}. Davom etasizmi?`, duplicate: same.id }, 409);
        if (body.group_id) { const er = await enroll(db, me, same.id, Number(body.group_id), body.status || "sinov", body.date || todayT()); if (er && er.error) return bad(er.error); }
        await hist(db, same.id, null, "qayta yozildi (yangi fan/guruh)", me.id);
        return J({ ok: true, id: same.id, existing: true });
      }
      const dup = dups[0];
      if (dup && !body.force) return J({ error: `Bu raqam bilan boshqa talaba bor: ${dup.name} (aka-uka/opa-singil bo'lsa — davom eting)`, duplicate: dup.id }, 409);
      const r = await db.prepare(`INSERT INTO p_students (${f.join(",")}, phone, parent_phone, extra_phone, lead_id, created_at) VALUES (${f.map(() => "?").join(",")},?,?,?,?,?)`).bind(...vals, normPhone(body.phone), normPhone(body.parent_phone) || null, normPhone(body.extra_phone) || null, body.lead_id || null, nowIso()).run();
      sid2 = r.meta.last_row_id;
      await hist(db, sid2, null, body.lead_id ? "liddan talaba yaratildi" : "talaba yaratildi", me.id);
      if (body.group_id) await enroll(db, me, sid2, Number(body.group_id), body.status || "sinov", body.date || todayT());
    }
    return J({ ok: true, id: sid2 });
  }
  let sid = id(/^\/students\/(\d+)$/);
  if (sid && req.method === "GET") {
    need(isStaff);
    const s = await db.prepare(`SELECT * FROM p_students WHERE id=?`).bind(sid).first();
    if (!s) return bad("Topilmadi", 404);
    const all = await loadAll(db);
    const enrolls = all.enrolls.filter((e) => e.student_id === sid).map((e) => ({ ...e, status: liveStatus(e, all.fz[e.id]) }));
    const charges = studentCharges(enrolls, all.groupsById, nowMonth(), all.ctx, all.fz, all.ds);
    const pays = (await db.prepare(`SELECT p.*, u.name AS by_name FROM p_payments p LEFT JOIN p_users u ON u.id=p.created_by WHERE p.student_id=? ORDER BY p.date DESC, p.id DESC`).bind(sid).all()).results;
    const paid = sum(pays.filter((p) => !p.deleted_at), (p) => p.kind === "qaytarish" ? -p.amount : p.amount);
    const disc = (await db.prepare(`SELECT d.*, e.group_id FROM p_discounts d JOIN p_enroll e ON e.id=d.enroll_id WHERE e.student_id=?`).bind(sid).all()).results;
    const history = (await db.prepare(`SELECT h.*, u.name AS by_name FROM p_history h LEFT JOIN p_users u ON u.id=h.by_user WHERE student_id=? ORDER BY id DESC LIMIT 100`).bind(sid).all()).results;
    const notes = (await db.prepare(`SELECT n.*, u.name AS by_name FROM p_notes n LEFT JOIN p_users u ON u.id=n.by_user WHERE student_id=? ORDER BY id DESC`).bind(sid).all()).results;
    const att = (await db.prepare(`SELECT * FROM p_attendance WHERE student_id=? ORDER BY date DESC LIMIT 200`).bind(sid).all()).results;
    return J({ student: s, enrolls: enrolls.map((e) => ({ ...e, freezes: all.fz[e.id] || [], group: all.groupsById[e.group_id] })), charges, payments: pays, discounts: disc, history, notes, attendance: att, balance: paid - sum(charges, (c) => c.amount), paid, charged: sum(charges, (c) => c.amount) });
  }
  if (sid = id(/^\/students\/(\d+)\/delete$/)) {
    need(isStaff);
    await db.prepare(`UPDATE p_students SET active=0, deleted_reason=? WHERE id=?`).bind(body.reason || null, sid).run();
    await db.prepare(`UPDATE p_enroll SET left_at=COALESCE(left_at, ?), status='chiqgan', left_reason=COALESCE(left_reason, ?) WHERE student_id=? AND left_at IS NULL`).bind(body.date || todayT(), body.reason || null, sid).run();
    await hist(db, sid, null, "talaba arxivlandi" + (body.reason ? ": " + body.reason : ""), me.id);
    return J({ ok: true });
  }
  if (sid = id(/^\/students\/(\d+)\/note$/)) {
    need(isStaff || isTeacher);
    await db.prepare(`INSERT INTO p_notes (student_id, text, by_user, at) VALUES (?,?,?,?)`).bind(sid, String(body.text || "").slice(0, 1e3), me.id, nowIso()).run();
    return J({ ok: true });
  }
  if (path === "/enroll" && req.method === "POST") {
    need(isStaff);
    const r = await enroll(db, me, Number(body.student_id), Number(body.group_id), body.status || "sinov", body.date || todayT());
    return r.error ? bad(r.error) : J(r);
  }
  let eid;
  if (eid = id(/^\/enroll\/(\d+)\/(activate|freeze|unfreeze|leave|trial|transfer|price|dates)$/)) {
    need(isStaff);
    const act = path.split("/").pop();
    const e = await db.prepare(`SELECT * FROM p_enroll WHERE id=?`).bind(eid).first();
    if (!e) return bad("Topilmadi", 404);
    const g = await db.prepare(`SELECT name FROM p_groups WHERE id=?`).bind(e.group_id).first();
    const date = body.date || todayT();
    if (act === "activate") {
      await db.prepare(`UPDATE p_enroll SET status='aktiv', activated_at=? WHERE id=?`).bind(date, eid).run();
      await hist(db, e.student_id, e.group_id, `guruhda aktivlashtirildi (${date})`, me.id);
    } else if (act === "dates") {
      if (body.activated_at !== void 0) await db.prepare(`UPDATE p_enroll SET activated_at=? WHERE id=?`).bind(body.activated_at || null, eid).run();
      if (body.left_at !== void 0) await db.prepare(`UPDATE p_enroll SET left_at=? WHERE id=?`).bind(body.left_at || null, eid).run();
      await hist(db, e.student_id, e.group_id, `sanalar o'zgartirildi (faollashtirish: ${body.activated_at ?? e.activated_at ?? "\u2014"}, chiqish: ${body.left_at ?? e.left_at ?? "\u2014"})`, me.id);
    } else if (act === "freeze") {
      if (!body.reason) return bad("Muzlatish sababini tanlang");
      await db.prepare(`INSERT INTO p_freeze (enroll_id, from_date, to_date, reason) VALUES (?,?,?,?)`).bind(eid, date, body.to_date || null, body.reason).run();
      if (date <= todayT()) await db.prepare(`UPDATE p_enroll SET status='muzlatilgan' WHERE id=?`).bind(eid).run();
      await hist(db, e.student_id, e.group_id, `muzlatildi (${date}${body.to_date ? " \u2014 " + body.to_date : ""}): ${body.reason}`, me.id);
    } else if (act === "unfreeze") {
      await db.prepare(`UPDATE p_freeze SET to_date=? WHERE enroll_id=? AND (to_date IS NULL OR to_date>=?)`).bind(prevDay(date), eid, date).run();
      await db.prepare(`UPDATE p_enroll SET status='aktiv' WHERE id=?`).bind(eid).run();
      await hist(db, e.student_id, e.group_id, `muzlatishdan chiqarildi (${date})`, me.id);
    } else if (act === "leave") {
      if (!body.reason) return bad("Chiqish sababini tanlang");
      await db.prepare(`UPDATE p_enroll SET status='chiqgan', left_at=?, left_reason=? WHERE id=?`).bind(date, body.reason, eid).run();
      await hist(db, e.student_id, e.group_id, `guruhdan chiqarildi (${date}): ${body.reason}`, me.id);
    } else if (act === "trial") {
      await db.prepare(`UPDATE p_enroll SET status='sinov', activated_at=NULL WHERE id=?`).bind(eid).run();
      await hist(db, e.student_id, e.group_id, `sinov darsiga qaytarildi`, me.id);
    } else if (act === "transfer") {
      const to = Number(body.group_id);
      if (!to || to === e.group_id) return bad("Yangi guruhni tanlang");
      if (!body.keep) await db.prepare(`UPDATE p_enroll SET status='chiqgan', left_at=?, left_reason=? WHERE id=?`).bind(date, "Boshqa guruhga o'tkazildi", eid).run();
      const r = await enroll(db, me, e.student_id, to, e.activated_at ? "aktiv" : "sinov", date);
      if (r.error) return bad(r.error);
    } else if (act === "price") {
      await db.prepare(`UPDATE p_enroll SET price=? WHERE id=?`).bind(body.price ? Number(body.price) : null, eid).run();
      await hist(db, e.student_id, e.group_id, `shaxsiy narx: ${body.price ? fmt(body.price) : "guruh narxi"}`, me.id);
    }
    return J({ ok: true, group: g && g.name });
  }
  if (path === "/discounts" && req.method === "POST") {
    need(isStaff);
    if (!(Number(body.amount) > 0)) return bad("Miqdor kiritilmagan");
    if (!body.from_month) return bad("Boshlanish oyini tanlang");
    const e = await db.prepare(`SELECT * FROM p_enroll WHERE id=?`).bind(body.enroll_id).first();
    if (!e) return bad("Guruhni tanlang");
    await db.prepare(`INSERT INTO p_discounts (enroll_id, amount, from_month, to_month, affects_teacher, note, created_by, created_at) VALUES (?,?,?,?,?,?,?,?)`).bind(e.id, Number(body.amount), body.from_month, body.to_month || null, body.affects_teacher ? 1 : 0, body.note || null, me.id, nowIso()).run();
    await hist(db, e.student_id, e.group_id, `chegirma: ${fmt(body.amount)} so'm (${body.from_month}${body.to_month ? " \u2014 " + body.to_month : " dan"})`, me.id);
    return J({ ok: true });
  }
  let did;
  if (did = id(/^\/discounts\/(\d+)\/delete$/)) {
    need(isBoss);
    await db.prepare(`DELETE FROM p_discounts WHERE id=?`).bind(did).run();
    return J({ ok: true });
  }
  if (path === "/payments" && req.method === "POST") {
    need(isStaff);
    const amount = Math.round(Number(String(body.amount).replace(/\s/g, "")));
    const g = body.group_id ? await db.prepare(`SELECT price FROM p_groups WHERE id=?`).bind(body.group_id).first() : null;
    const warn = suspiciousAmount(amount, g && g.price);
    if (amount <= 0) return bad(warn);
    if (warn && !body.confirm) return J({ warn }, 409);
    if (!body.method) return bad("To'lov usulini tanlang");
    if (!body.month) return bad("Qaysi oy uchun ekanini tanlang");
    const r = await db.prepare(`INSERT INTO p_payments (student_id, group_id, amount, method, month, date, note, kind, created_by, created_at) VALUES (?,?,?,?,?,?,?,?,?,?)`).bind(body.student_id, body.group_id || null, amount, body.method, body.month, body.date || todayT(), body.note || null, body.kind === "qaytarish" ? "qaytarish" : "tolov", me.id, nowIso()).run();
    await hist(db, body.student_id, body.group_id || null, `${body.kind === "qaytarish" ? "to'lov qaytarildi" : "to'lov qabul qilindi"}: ${fmt(amount)} so'm (${body.method}, ${body.month})`, me.id);
    return J({ ok: true, id: r.meta.last_row_id });
  }
  let pid;
  if (pid = id(/^\/payments\/(\d+)\/delete$/)) {
    need(isStaff);
    if (!body.reason) return bad("O'chirish sababini yozing");
    const p = await db.prepare(`SELECT * FROM p_payments WHERE id=?`).bind(pid).first();
    await db.prepare(`UPDATE p_payments SET deleted_at=?, deleted_reason=?, deleted_by=? WHERE id=?`).bind(nowIso(), body.reason, me.id, pid).run();
    await hist(db, p.student_id, p.group_id, `to'lov o'chirildi: ${fmt(p.amount)} so'm \u2014 ${body.reason}`, me.id);
    return J({ ok: true });
  }
  if (pid = id(/^\/payments\/(\d+)\/edit$/)) {
    need(isBoss);
    const p = await db.prepare(`SELECT * FROM p_payments WHERE id=?`).bind(pid).first();
    const amount = Math.round(Number(body.amount));
    if (!(amount > 0)) return bad("Summa noto'g'ri");
    await db.prepare(`UPDATE p_payments SET amount=?, note=?, month=COALESCE(?, month), method=COALESCE(?, method) WHERE id=?`).bind(amount, body.note || p.note, body.month || null, body.method || null, pid).run();
    await hist(db, p.student_id, p.group_id, `to'lov tahrirlandi: ${fmt(p.amount)} \u2192 ${fmt(amount)} so'm`, me.id);
    return J({ ok: true });
  }
  if (path === "/payments" && req.method === "GET") {
    need(isStaff);
    const from = q.get("from") || nowMonth() + "-01", to = q.get("to") || todayT();
    const archived = q.get("archived") === "1";
    let sql = `SELECT p.*, s.name AS student, g.name AS grp, t.name AS teacher, u.name AS by_name FROM p_payments p LEFT JOIN p_students s ON s.id=p.student_id LEFT JOIN p_groups g ON g.id=p.group_id LEFT JOIN p_teachers t ON t.id=g.teacher_id LEFT JOIN p_users u ON u.id=p.created_by WHERE ${archived ? "p.deleted_at IS NOT NULL" : "p.deleted_at IS NULL"}`;
    const args = [];
    if (q.get("month")) {
      sql += ` AND p.month=?`;
      args.push(q.get("month"));
    } else {
      sql += ` AND p.date>=? AND p.date<=?`;
      args.push(from, to);
    }
    for (const [k, col] of [["method", "p.method"], ["teacher", "g.teacher_id"], ["group", "p.group_id"], ["by", "p.created_by"]]) if (q.get(k)) {
      sql += ` AND ${col}=?`;
      args.push(q.get(k));
    }
    sql += ` ORDER BY p.date DESC, p.id DESC LIMIT 2000`;
    const rows = (await db.prepare(sql).bind(...args).all()).results;
    return J({ payments: rows, total: sum(rows, (p) => p.kind === "qaytarish" ? -p.amount : p.amount), count: rows.length, students: new Set(rows.map((r) => r.student_id)).size });
  }
  if (path === "/debtors") {
    need(isStaff);
    const st = (await db.prepare(`SELECT * FROM p_students WHERE active=1`).all()).results;
    const all = await loadAll(db);
    const bal = balancesFor(all, new Set(st.map((s) => s.id)));
    const enr = {};
    for (const e of all.enrolls) {
      const st2 = liveStatus(e, all.fz[e.id]);
      if (st2 !== "chiqgan") (enr[e.student_id] = enr[e.student_id] || []).push({ group_id: e.group_id, status: st2 });
    }
    const notes = {};
    for (const n of (await db.prepare(`SELECT student_id, text FROM p_notes ORDER BY id`).all()).results) notes[n.student_id] = n.text;
    const rows = st.filter((s) => bal[s.id] && bal[s.id].balance < 0).map((s) => ({ id: s.id, name: s.name, phone: s.phone, parent_phone: s.parent_phone, balance: bal[s.id].balance, enrolls: enr[s.id] || [], note: notes[s.id] || "" })).sort((a, b) => a.balance - b.balance);
    return J({ debtors: rows, total: sum(rows, (r) => r.balance) });
  }
  if (path === "/groups" && req.method === "GET") {
    need(isStaff || isTeacher);
    let gs = (await db.prepare(`SELECT g.*, c.name AS course, r.name AS room, t.name AS teacher FROM p_groups g LEFT JOIN p_courses c ON c.id=g.course_id LEFT JOIN p_rooms r ON r.id=g.room_id LEFT JOIN p_teachers t ON t.id=g.teacher_id WHERE g.active=? ORDER BY g.name`).bind(q.get("archived") === "1" ? 0 : 1).all()).results;
    if (isTeacher) gs = gs.filter((g) => g.teacher_id === me.teacher_id);
    const fzm = await freezeMap(db);
    const by = {};
    for (const e of (await db.prepare(`SELECT e.* FROM p_enroll e JOIN p_students s ON s.id=e.student_id WHERE s.active=1`).all()).results) {
      const st = liveStatus(e, fzm[e.id]);
      if (st === "chiqgan") continue;
      by[e.group_id] = by[e.group_id] || { aktiv: 0, sinov: 0, muzlatilgan: 0 };
      by[e.group_id][st]++;
    }
    return J({ groups: gs.map((g) => ({ ...g, counts: by[g.id] || { aktiv: 0, sinov: 0, muzlatilgan: 0 } })) });
  }
  if (path === "/groups" && req.method === "POST") {
    need(isStaff);
    for (const [k, m] of [["name", "Guruh nomi"], ["course_id", "Kurs"], ["price", "Guruh narxi"], ["room_id", "Xona"], ["start_date", "Boshlanish sanasi"], ["teacher_id", "O'qituvchi"], ["days", "Dars kunlari"], ["start_time", "Boshlanish vaqti"]]) if (!body[k]) return bad(m + " kiritilmagan");
    if (!body.end_time) body.end_time = addMin(body.start_time, 90);
    const conflict = await roomConflict(db, body);
    if (conflict && !body.force && !body.confirm) return J({ warn: conflict }, 409);
    const f = ["name", "course_id", "price", "room_id", "teacher_id", "teacher_salary_type", "teacher_salary_value", "days", "start_time", "end_time", "start_date", "end_date", "mode", "chat_id", "note"];
    const v = f.map((k) => body[k] === "" || body[k] === void 0 ? null : body[k]);
    if (body.id) await db.prepare(`UPDATE p_groups SET ${f.map((k) => k + "=?").join(",")} WHERE id=?`).bind(...v, body.id).run();
    else {
      const r = await db.prepare(`INSERT INTO p_groups (${f.join(",")}, created_at) VALUES (${f.map(() => "?").join(",")},?)`).bind(...v, nowIso()).run();
      body.id = r.meta.last_row_id;
    }
    return J({ ok: true, id: body.id });
  }
  let gid = id(/^\/groups\/(\d+)$/);
  if (gid && req.method === "GET") {
    const g = await db.prepare(`SELECT g.*, c.name AS course, r.name AS room, t.name AS teacher FROM p_groups g LEFT JOIN p_courses c ON c.id=g.course_id LEFT JOIN p_rooms r ON r.id=g.room_id LEFT JOIN p_teachers t ON t.id=g.teacher_id WHERE g.id=?`).bind(gid).first();
    if (!g) return bad("Topilmadi", 404);
    need(isStaff || isTeacher && g.teacher_id === me.teacher_id);
    const month = q.get("month") || nowMonth();
    const ctx = await loadCtx(db);
    const dates = lessonDates(g, month, ctx);
    const studs = (await db.prepare(`SELECT e.*, s.name, s.phone, s.parent_phone FROM p_enroll e JOIN p_students s ON s.id=e.student_id WHERE e.group_id=? AND s.active=1 ORDER BY s.name`).bind(gid).all()).results;
    const att = (await db.prepare(`SELECT * FROM p_attendance WHERE group_id=? AND date LIKE ?`).bind(gid, month + "%").all()).results;
    let balances = {};
    if (isStaff) {
      const all = await loadAll(db);
      balances = balancesFor(all, new Set(studs.map((s) => s.student_id)));
    }
    const passed = (await db.prepare(`SELECT COUNT(DISTINCT date) c FROM p_attendance WHERE group_id=?`).bind(gid).first()).c;
    const changes = (await db.prepare(`SELECT * FROM p_lesson_changes WHERE group_id=? AND date LIKE ?`).bind(gid, month + "%").all()).results;
    const fzm = await freezeMap(db);
    return J({ group: { ...g, passed }, month, dates, changes, students: studs.map((s) => ({ ...s, status: liveStatus(s, fzm[s.id]), balance: balances[s.student_id] ? balances[s.student_id].balance : null })), attendance: att });
  }
  if (gid = id(/^\/groups\/(\d+)\/delete$/)) {
    need(isBoss);
    if (!body.reason) return bad("Sabab yozing");
    await db.prepare(`UPDATE p_groups SET active=0, deleted_reason=?, end_date=COALESCE(end_date, ?) WHERE id=?`).bind(body.reason, todayT(), gid).run();
    return J({ ok: true });
  }
  if (gid = id(/^\/groups\/(\d+)\/lesson$/)) {
    need(isStaff);
    if (body.type === "reset") await db.prepare(`DELETE FROM p_lesson_changes WHERE group_id=? AND date=?`).bind(gid, body.date).run();
    else await db.prepare(`INSERT OR REPLACE INTO p_lesson_changes (group_id, date, type, note) VALUES (?,?,?,?)`).bind(gid, body.date, body.type === "extra" ? "extra" : "cancel", body.note || null).run();
    return J({ ok: true });
  }
  if (gid = id(/^\/groups\/(\d+)\/attendance$/)) {
    const g = await db.prepare(`SELECT * FROM p_groups WHERE id=?`).bind(gid).first();
    need(isStaff || isTeacher && g.teacher_id === me.teacher_id);
    if (!body.date) return bad("Sana yo'q");
    if (body.date > todayT()) return bad("Kelajakdagi dars uchun davomat qilib bo'lmaydi");
    const items = body.items || [{ student_id: body.student_id, status: body.status, reason: body.reason }];
    const st = [];
    for (const it of items) {
      if (!it.status) st.push(db.prepare(`DELETE FROM p_attendance WHERE group_id=? AND student_id=? AND date=?`).bind(gid, it.student_id, body.date));
      else st.push(db.prepare(`INSERT OR REPLACE INTO p_attendance (group_id, student_id, date, status, reason, by_user, at) VALUES (?,?,?,?,?,?,?)`).bind(gid, it.student_id, body.date, it.status, it.reason || null, me.id, nowIso()));
    }
    if (st.length) await db.batch(st);
    return J({ ok: true });
  }
  if (path === "/teachers" && req.method === "GET") {
    need(isStaff);
    const ts = (await db.prepare(`SELECT * FROM p_teachers WHERE active=? ORDER BY name`).bind(q.get("archived") === "1" ? 0 : 1).all()).results;
    const gs = (await db.prepare(`SELECT id, teacher_id FROM p_groups WHERE active=1`).all()).results;
    const fzt = await freezeMap(db);
    const cm = {};
    for (const e of (await db.prepare(`SELECT e.*, g.teacher_id FROM p_enroll e JOIN p_groups g ON g.id=e.group_id JOIN p_students s ON s.id=e.student_id WHERE s.active=1`).all()).results) {
      const st = liveStatus(e, fzt[e.id]);
      if (st === "aktiv" || st === "sinov") cm[e.teacher_id] = (cm[e.teacher_id] || 0) + 1;
    }
    return J({ teachers: ts.map((t) => ({ ...t, groups: gs.filter((g) => g.teacher_id === t.id).length, students: cm[t.id] || 0 })) });
  }
  if (path === "/teachers" && req.method === "POST") {
    need(isBoss);
    if (!body.name || !normPhone(body.phone)) return bad("FISH va telefon kerak");
    const f = ["name", "gender", "birth", "salary_type", "salary_value", "tg", "note"];
    const v = f.map((k) => body[k] ?? null);
    let tid2 = body.id;
    if (tid2) await db.prepare(`UPDATE p_teachers SET ${f.map((k) => k + "=?").join(",")}, phone=? WHERE id=?`).bind(...v, normPhone(body.phone), tid2).run();
    else {
      const r = await db.prepare(`INSERT INTO p_teachers (${f.join(",")}, phone, created_at) VALUES (${f.map(() => "?").join(",")},?,?)`).bind(...v, normPhone(body.phone), nowIso()).run();
      tid2 = r.meta.last_row_id;
    }
    if (body.password) {
      const ex = await db.prepare(`SELECT id FROM p_users WHERE teacher_id=?`).bind(tid2).first();
      const ph = await hashPass(String(body.password));
      if (ex) await db.prepare(`UPDATE p_users SET pass=?, phone=?, name=?, active=1 WHERE id=?`).bind(ph, normPhone(body.phone), body.name, ex.id).run();
      else await db.prepare(`INSERT INTO p_users (name, phone, pass, role, teacher_id, created_at) VALUES (?,?,?,?,?,?)`).bind(body.name, normPhone(body.phone), ph, "teacher", tid2, nowIso()).run();
    }
    return J({ ok: true, id: tid2 });
  }
  let tid = id(/^\/teachers\/(\d+)$/);
  if (tid && req.method === "GET") {
    need(isStaff || isTeacher && me.teacher_id === tid);
    const t = await db.prepare(`SELECT * FROM p_teachers WHERE id=?`).bind(tid).first();
    const month = q.get("month") || nowMonth();
    const gs = (await db.prepare(`SELECT * FROM p_groups WHERE teacher_id=? AND active=1`).bind(tid).all()).results;
    const gids = gs.map((g) => g.id);
    const pays = gids.length ? (await db.prepare(`SELECT p.*, s.name AS student FROM p_payments p JOIN p_students s ON s.id=p.student_id WHERE p.deleted_at IS NULL AND p.month=? AND p.group_id IN (${gids.map(() => "?").join(",")})`).bind(month, ...gids).all()).results : [];
    const cnt = {};
    const fzt = await freezeMap(db);
    const ref = month < todayT().slice(0, 7) ? monthDays(month).pop() : todayT();
    for (const e of (await db.prepare(`SELECT * FROM p_enroll`).all()).results) if (gids.includes(e.group_id) && liveStatus(e, fzt[e.id], ref) === "aktiv") cnt[e.group_id] = (cnt[e.group_id] || 0) + 1;
    const salary = teacherSalary(gs, pays, cnt, month);
    const paidOut = (await db.prepare(`SELECT * FROM p_salaries WHERE person_type='teacher' AND person_id=? AND deleted_at IS NULL ORDER BY date DESC`).bind(tid).all()).results;
    const bonus = (await db.prepare(`SELECT * FROM p_bonus WHERE person_type='teacher' AND person_id=? AND date LIKE ?`).bind(tid, month + "%").all()).results;
    const bonusSum = sum(bonus, (b) => b.type === "jarima" ? -b.amount : b.amount);
    const at = gids.length ? (await db.prepare(`SELECT status, COUNT(*) c FROM p_attendance WHERE date LIKE ? AND group_id IN (${gids.map(() => "?").join(",")}) GROUP BY status`).bind(month + "%", ...gids).all()).results : [];
    const atTot = sum(at, (a) => a.c), atYes = sum(at.filter((a) => a.status !== "kelmadi"), (a) => a.c);
    return J({ teacher: t, month, groups: gs, salary, payments: pays, paidOut, bonus, bonusSum, payable: salary.total + bonusSum, paidThisMonth: sum(paidOut.filter((p) => p.month === month), (p) => p.amount), attendance: atTot ? Math.round(atYes * 1e3 / atTot) / 10 : null, students: sum(Object.entries(cnt).filter(([k]) => gids.includes(Number(k))), ([, v]) => v) });
  }
  if (path === "/expenses" && req.method === "GET") {
    need(isStaff);
    const from = q.get("from") || nowMonth() + "-01", to = q.get("to") || todayT();
    const rows = (await db.prepare(`SELECT x.*, u.name AS by_name FROM p_expenses x LEFT JOIN p_users u ON u.id=x.created_by WHERE x.deleted_at IS NULL AND x.date>=? AND x.date<=? ORDER BY x.date DESC, x.id DESC`).bind(from, to).all()).results;
    return J({ expenses: rows, total: sum(rows, (r) => r.amount) });
  }
  if (path === "/expenses" && req.method === "POST") {
    need(isStaff);
    const a = Math.round(Number(body.amount));
    if (!(a > 0)) return bad("Summa kiritilmagan");
    if (!body.category) return bad("Xarajat turini tanlang");
    await db.prepare(`INSERT INTO p_expenses (category, reason, amount, method, source, date, fixed, created_by, created_at) VALUES (?,?,?,?,?,?,?,?,?)`).bind(body.category, body.reason || null, a, body.method || "Naqd pul", body.source || "kassa", body.date || todayT(), body.fixed ? 1 : 0, me.id, nowIso()).run();
    return J({ ok: true });
  }
  let xid;
  if (xid = id(/^\/expenses\/(\d+)\/delete$/)) {
    need(isBoss);
    await db.prepare(`UPDATE p_expenses SET deleted_at=? WHERE id=?`).bind(nowIso(), xid).run();
    return J({ ok: true });
  }
  if (path === "/salaries" && req.method === "GET") {
    need(isStaff);
    const from = q.get("from") || nowMonth() + "-01", to = q.get("to") || todayT();
    const rows = (await db.prepare(`SELECT s.*, CASE WHEN s.person_type='teacher' THEN t.name ELSE w.name END AS person, u.name AS by_name FROM p_salaries s LEFT JOIN p_teachers t ON t.id=s.person_id AND s.person_type='teacher' LEFT JOIN p_users w ON w.id=s.person_id AND s.person_type='worker' LEFT JOIN p_users u ON u.id=s.created_by WHERE s.deleted_at IS NULL AND s.date>=? AND s.date<=? ORDER BY s.date DESC, s.id DESC`).bind(from, to).all()).results;
    return J({ salaries: rows, total: sum(rows, (r) => r.amount) });
  }
  if (path === "/salaries" && req.method === "POST") {
    need(isBoss);
    const a = Math.round(Number(body.amount));
    if (!(a > 0)) return bad("Summa kiritilmagan");
    if (!body.person_id) return bad("Xodimni tanlang");
    await db.prepare(`INSERT INTO p_salaries (person_type, person_id, amount, method, source, month, date, note, created_by, created_at) VALUES (?,?,?,?,?,?,?,?,?,?)`).bind(body.person_type || "teacher", body.person_id, a, body.method || "Naqd pul", body.source || "kassa", body.month || nowMonth(), body.date || todayT(), body.note || null, me.id, nowIso()).run();
    return J({ ok: true });
  }
  if (xid = id(/^\/salaries\/(\d+)\/delete$/)) {
    need(isBoss);
    await db.prepare(`UPDATE p_salaries SET deleted_at=? WHERE id=?`).bind(nowIso(), xid).run();
    return J({ ok: true });
  }
  if (path === "/bonus" && req.method === "POST") {
    need(isBoss);
    await db.prepare(`INSERT INTO p_bonus (person_type, person_id, type, amount, date, note, created_at) VALUES (?,?,?,?,?,?,?)`).bind(body.person_type || "teacher", body.person_id, body.type === "jarima" ? "jarima" : "bonus", Math.round(Number(body.amount)) || 0, body.date || todayT(), body.note || null, nowIso()).run();
    return J({ ok: true });
  }
  if (path === "/kassa" && req.method === "GET") {
    need(isStaff);
    const methods = ["Naqd pul", "Plastik karta", "Bank hisobi"];
    const inc = (await db.prepare(`SELECT method, SUM(CASE WHEN kind='qaytarish' THEN -amount ELSE amount END) s FROM p_payments WHERE deleted_at IS NULL GROUP BY method`).all()).results;
    const exp = (await db.prepare(`SELECT method, source, SUM(amount) s FROM p_expenses WHERE deleted_at IS NULL GROUP BY method, source`).all()).results;
    const sal = (await db.prepare(`SELECT method, source, SUM(amount) s FROM p_salaries WHERE deleted_at IS NULL GROUP BY method, source`).all()).results;
    const mv = (await db.prepare(`SELECT * FROM p_kassa ORDER BY date DESC, id DESC LIMIT 300`).all()).results;
    const res = {};
    for (const m of methods) {
      const income = sum(inc.filter((r) => r.method === m), (r) => r.s);
      const out = sum([...exp, ...sal].filter((r) => r.method === m), (r) => r.s);
      const moved = sum(mv.filter((r) => r.method === m && r.type === "hisobga"), (r) => r.amount);
      const taken = sum(mv.filter((r) => r.method === m && r.type === "olish"), (r) => r.amount);
      const put = sum(mv.filter((r) => r.method === m && r.type === "qoyish"), (r) => r.amount);
      res[m] = { income, out, kassa: income - sum([...exp, ...sal].filter((r) => r.method === m && r.source !== "hisob"), (r) => r.s) - moved - taken + put, hisob: moved - sum([...exp, ...sal].filter((r) => r.method === m && r.source === "hisob"), (r) => r.s) };
    }
    return J({ methods: res, moves: mv });
  }
  if (path === "/kassa" && req.method === "POST") {
    need(isBoss);
    const a = Math.round(Number(body.amount));
    if (!(a > 0)) return bad("Summa kiritilmagan");
    await db.prepare(`INSERT INTO p_kassa (type, amount, method, date, note, created_by, created_at) VALUES (?,?,?,?,?,?,?)`).bind(body.type, a, body.method || "Naqd pul", body.date || todayT(), body.note || null, me.id, nowIso()).run();
    return J({ ok: true });
  }
  if (path === "/dashboard") {
    need(isStaff);
    const range = q.get("range") || "month";
    const t = todayT();
    let from = t.slice(0, 7) + "-01", pFrom, pTo;
    if (range === "today") {
      from = t;
      pFrom = pTo = prevDay(t);
    } else if (range === "week") {
      const d = /* @__PURE__ */ new Date(t + "T00:00:00Z");
      const dow = (d.getUTCDay() + 6) % 7;
      from = shiftDay(t, -dow);
      pFrom = shiftDay(from, -7);
      pTo = shiftDay(from, -1);
    } else if (range === "custom") {
      from = q.get("from") || from;
    } else {
      pFrom = addMonths(t.slice(0, 7), -1) + "-01";
      pTo = shiftDay(from, -1);
    }
    const to = range === "custom" ? q.get("to") || t : t;
    if (!pFrom) {
      const span = (new Date(to) - new Date(from)) / 864e5;
      pTo = shiftDay(from, -1);
      pFrom = shiftDay(pTo, -span);
    }
    const S = async (sql, ...a) => await db.prepare(sql).bind(...a).first();
    const payIn = async (a, b) => await S(`SELECT COALESCE(SUM(CASE WHEN kind='qaytarish' THEN -amount ELSE amount END),0) s, COUNT(*) c FROM p_payments WHERE deleted_at IS NULL AND date>=? AND date<=?`, a, b);
    const [pay, payPrev, exp, sal, leads, leadsPrev, won] = await Promise.all([
      payIn(from, to),
      payIn(pFrom, pTo),
      S(`SELECT COALESCE(SUM(amount),0) s FROM p_expenses WHERE deleted_at IS NULL AND date>=? AND date<=?`, from, to),
      S(`SELECT COALESCE(SUM(amount),0) s FROM p_salaries WHERE deleted_at IS NULL AND date>=? AND date<=?`, from, to),
      S(`SELECT COUNT(*) c FROM crm_leads WHERE substr(created_at,1,10)>=? AND substr(created_at,1,10)<=?`, from, to),
      S(`SELECT COUNT(*) c FROM crm_leads WHERE substr(created_at,1,10)>=? AND substr(created_at,1,10)<=?`, pFrom, pTo),
      S(`SELECT COUNT(*) c FROM crm_leads WHERE stage='guruhga' AND substr(created_at,1,10)>=? AND substr(created_at,1,10)<=?`, from, to)
    ]);
    const enr = (await db.prepare(`SELECT e.*, g.course_id, g.teacher_id FROM p_enroll e JOIN p_groups g ON g.id=e.group_id JOIN p_students s ON s.id=e.student_id WHERE s.active=1`).all()).results;
    const fzd = await freezeMap(db);
    for (const e of enr) e.status = liveStatus(e, fzd[e.id], t);
    const live = enr.filter((e) => e.status !== "chiqgan");
    const uniq = (arr) => new Set(arr.map((e) => e.student_id)).size;
    const activeNow = uniq(live.filter((e) => e.status === "aktiv"));
    const activeAtStart = uniq(enr.filter((e) => e.activated_at && e.activated_at < from && (!e.left_at || e.left_at >= from)));
    const activated = uniq(enr.filter((e) => e.activated_at && e.activated_at >= from && e.activated_at <= to));
    const left = enr.filter((e) => e.left_at && e.left_at >= from && e.left_at <= to && e.left_reason !== "Boshqa guruhga o'tkazildi");
    const leftReasons = {};
    for (const e of left) leftReasons[e.left_reason || "Belgilanmagan"] = (leftReasons[e.left_reason || "Belgilanmagan"] || 0) + 1;
    const all = await loadAll(db);
    const bal = balancesFor(all);
    const debt = Object.values(bal).filter((b) => b.balance < 0);
    const courses = Object.fromEntries((await db.prepare(`SELECT id, name FROM p_courses`).all()).results.map((c) => [c.id, c.name]));
    const teachers = Object.fromEntries((await db.prepare(`SELECT id, name FROM p_teachers`).all()).results.map((c) => [c.id, c.name]));
    const byCourse = {}, byTeacher = {};
    for (const e of live.filter((x) => x.status === "aktiv")) {
      byCourse[courses[e.course_id] || "\u2014"] = (byCourse[courses[e.course_id] || "\u2014"] || 0) + 1;
      byTeacher[teachers[e.teacher_id] || "\u2014"] = (byTeacher[teachers[e.teacher_id] || "\u2014"] || 0) + 1;
    }
    const groupsByCourse = {};
    for (const g of all.groups.filter((g2) => g2.active)) groupsByCourse[courses[g.course_id] || "\u2014"] = (groupsByCourse[courses[g.course_id] || "\u2014"] || 0) + 1;
    const absent = (await db.prepare(`SELECT reason, COUNT(*) c FROM p_attendance WHERE status='kelmadi' AND date>=? AND date<=? GROUP BY reason`).bind(from, to).all()).results;
    const atAll = (await db.prepare(`SELECT status, COUNT(*) c FROM p_attendance WHERE date>=? AND date<=? GROUP BY status`).bind(from, to).all()).results;
    const atTot = sum(atAll, (a) => a.c), atYes = sum(atAll.filter((a) => a.status !== "kelmadi"), (a) => a.c);
    const y = t.slice(0, 4);
    const chart = [];
    for (let m = 1; m <= 12; m++) {
      const mk = `${y}-${String(m).padStart(2, "0")}`;
      if (mk > t.slice(0, 7)) break;
      const [a, b, c] = await Promise.all([
        S(`SELECT COALESCE(SUM(CASE WHEN kind='qaytarish' THEN -amount ELSE amount END),0) s FROM p_payments WHERE deleted_at IS NULL AND substr(date,1,7)=?`, mk),
        S(`SELECT COALESCE(SUM(amount),0) s FROM p_salaries WHERE deleted_at IS NULL AND substr(date,1,7)=?`, mk),
        S(`SELECT COALESCE(SUM(amount),0) s FROM p_expenses WHERE deleted_at IS NULL AND substr(date,1,7)=?`, mk)
      ]);
      chart.push({ month: mk, income: a.s, salary: b.s, expense: c.s });
    }
    return J({
      from,
      to,
      prevFrom: pFrom,
      prevTo: pTo,
      students: { active: activeNow, activeAtStart, trial: uniq(live.filter((e) => e.status === "sinov")), frozen: uniq(live.filter((e) => e.status === "muzlatilgan")), activated, left: left.length, leftReasons },
      groups: all.groups.filter((g) => g.active).length,
      money: { income: pay.s, incomeCount: pay.c, incomePrev: payPrev.s, expenses: exp.s, salary: sal.s, out: exp.s + sal.s, profit: pay.s - exp.s - sal.s, debt: sum(debt, (d) => d.balance), debtors: debt.length },
      leads: { count: leads.c, prev: leadsPrev.c, won: won.c },
      byCourse,
      byTeacher,
      groupsByCourse,
      absent,
      attendance: atTot ? Math.round(atYes * 1e3 / atTot) / 10 : null,
      chart
    });
  }
  const simple = { "/courses": ["p_courses", ["name", "price", "lessons", "color"]], "/rooms": ["p_rooms", ["name", "capacity"]], "/holidays": ["p_holidays", ["name", "date", "affects"]], "/reasons": ["p_reasons", ["kind", "name", "color"]] };
  if (simple[path]) {
    const [tb, f] = simple[path];
    if (req.method === "GET") return J({ rows: (await db.prepare(`SELECT * FROM ${tb} ${tb === "p_holidays" || tb === "p_reasons" ? "" : "WHERE active=1"} ORDER BY id`).all()).results });
    need(isBoss);
    if (body.delete) {
      await db.prepare(tb === "p_holidays" || tb === "p_reasons" ? `DELETE FROM ${tb} WHERE id=?` : `UPDATE ${tb} SET active=0 WHERE id=?`).bind(body.id).run();
      return J({ ok: true });
    }
    if (!body.name) return bad("Nomi kiritilmagan");
    const v = f.map((k) => body[k] ?? null);
    if (body.id) await db.prepare(`UPDATE ${tb} SET ${f.map((k) => k + "=?").join(",")} WHERE id=?`).bind(...v, body.id).run();
    else await db.prepare(`INSERT INTO ${tb} (${f.join(",")}) VALUES (${f.map(() => "?").join(",")})`).bind(...v).run();
    return J({ ok: true });
  }
  if (path === "/users" && req.method === "POST") {
    need(isBoss);
    if (!body.name) return bad("FISH kiritilmagan");
    const ph = normPhone(body.phone);
    if (body.id) {
      await db.prepare(`UPDATE p_users SET name=?, phone=?, role=?, salary=?, active=? WHERE id=?`).bind(body.name, ph || null, body.role, Number(body.salary) || 0, body.active === 0 ? 0 : 1, body.id).run();
      if (body.password) await db.prepare(`UPDATE p_users SET pass=? WHERE id=?`).bind(await hashPass(String(body.password)), body.id).run();
    } else {
      if (!ph || !body.password) return bad("Telefon va parol kerak");
      await db.prepare(`INSERT INTO p_users (name, phone, pass, role, salary, created_at) VALUES (?,?,?,?,?,?)`).bind(body.name, ph, await hashPass(String(body.password)), body.role || "qabul", Number(body.salary) || 0, nowIso()).run();
    }
    return J({ ok: true });
  }
  if (path === "/history") {
    need(isBoss);
    return J({ rows: (await db.prepare(`SELECT h.*, s.name AS student, g.name AS grp, u.name AS by_name FROM p_history h LEFT JOIN p_students s ON s.id=h.student_id LEFT JOIN p_groups g ON g.id=h.group_id LEFT JOIN p_users u ON u.id=h.by_user ORDER BY h.id DESC LIMIT 300`).all()).results });
  }
  if (path === "/archive/students") {
    need(isStaff);
    return J({ rows: (await db.prepare(`SELECT * FROM p_students WHERE active=0 ORDER BY id DESC`).all()).results });
  }
  if (sid = id(/^\/students\/(\d+)\/restore$/)) {
    need(isBoss);
    await db.prepare(`UPDATE p_students SET active=1, deleted_reason=NULL WHERE id=?`).bind(sid).run();
    return J({ ok: true });
  }
  let lid;
  if (lid = id(/^\/leads\/(\d+)\/to-student$/)) {
    need(isStaff);
    const l = await db.prepare(`SELECT * FROM crm_leads WHERE id=?`).bind(lid).first();
    if (!l) return bad("Lid topilmadi", 404);
    const ex = await db.prepare(`SELECT id FROM p_students WHERE lead_id=?`).bind(lid).first();
    if (ex) return J({ ok: true, id: ex.id });
    // shu o'quvchi boshqa fandan allaqachon o'qiyotgan bo'lsa (telefon + ism bir xil) — yangi talaba yaratilmaydi
    const same = normPhone(l.phone) ? (await db.prepare(`SELECT id, name FROM p_students WHERE phone=? AND active=1`).bind(normPhone(l.phone)).all()).results.find((d) => crmNameKey(d.name) === crmNameKey(l.name)) : null;
    if (same) {
      await hist(db, same.id, null, "yangi lid (" + [l.fan, l.sinf && l.sinf + "-sinf"].filter(Boolean).join(", ") + ") — mavjud talabaga qo'shildi", me.id);
      if (body.group_id) { const er = await enroll(db, me, same.id, Number(body.group_id), body.status || "sinov", body.date || todayT()); if (er && er.error) return bad(er.error); }
      return J({ ok: true, id: same.id, existing: true });
    }
    const r = await db.prepare(`INSERT INTO p_students (name, phone, note, lead_id, created_at) VALUES (?,?,?,?,?)`).bind(l.name, normPhone(l.phone), [l.fan, l.sinf && l.sinf + "-sinf", l.vaqt, l.note].filter(Boolean).join(" \xB7 "), lid, nowIso()).run();
    const s = r.meta.last_row_id;
    await hist(db, s, null, "liddan talaba yaratildi", me.id);
    if (body.group_id) await enroll(db, me, s, Number(body.group_id), body.status || "sinov", body.date || todayT());
    return J({ ok: true, id: s });
  }
  return bad("Topilmadi", 404);
}
function crmNameKey(s) { return String(s || "").toLowerCase().replace(/[\u2018\u2019\u02BB\u02BC`']/g, "").replace(/x/g, "h").replace(/[^a-z\u0430-\u044f\u0451 ]/g, "").split(/\s+/).filter(Boolean).sort().join(" "); }
async function enroll(db, me, studentId, groupId, status, date) {
  const g = await db.prepare(`SELECT * FROM p_groups WHERE id=? AND active=1`).bind(groupId).first();
  if (!g) return { error: "Guruh topilmadi" };
  const ex = await db.prepare(`SELECT id FROM p_enroll WHERE student_id=? AND group_id=? AND (left_at IS NULL OR left_at>?)`).bind(studentId, groupId, date).first();
  if (ex) return { error: "Talaba bu guruhda allaqachon bor" };
  const st = status === "aktiv" ? "aktiv" : "sinov";
  const r = await db.prepare(`INSERT INTO p_enroll (student_id, group_id, status, joined_at, activated_at, created_at) VALUES (?,?,?,?,?,?)`).bind(studentId, groupId, st, date, st === "aktiv" ? date : null, nowIso()).run();
  await hist(db, studentId, groupId, st === "aktiv" ? `guruhga qo'shildi va aktivlashtirildi (${date})` : `guruhga sinov darsiga qo'shildi (${date})`, me.id);
  return { ok: true, id: r.meta.last_row_id };
}
async function roomConflict(db, b) {
  if (!b.room_id || !b.days || !b.start_time) return null;
  const others = (await db.prepare(`SELECT name, days, start_time, end_time FROM p_groups WHERE room_id=? AND active=1 AND id<>?`).bind(b.room_id, b.id || 0).all()).results;
  const d1 = String(b.days).split(","), s1 = b.start_time, e1 = b.end_time || addMin(s1, 90);
  for (const o of others) {
    const common = String(o.days || "").split(",").some((x) => d1.includes(x));
    const s2 = o.start_time, e2 = o.end_time || addMin(s2, 90);
    if (common && s1 < e2 && s2 < e1) return `Bu xona shu vaqtda band: ${o.name} (${s2}\u2013${e2}). Baribir saqlansinmi?`;
  }
  return null;
}
var nowIso, TZ, todayT, nowMonth, J, bad, hex, ready, normPhone, addMin, shiftDay, prevDay;
var init_panel_api = __esm({
  "src/panel_api.js"() {
    init_calc();
    nowIso = () => (/* @__PURE__ */ new Date()).toISOString();
    TZ = 5 * 3600 * 1e3;
    todayT = () => new Date(Date.now() + TZ).toISOString().slice(0, 10);
    nowMonth = () => todayT().slice(0, 7);
    J = (d, s = 200, h = {}) => new Response(JSON.stringify(d), { status: s, headers: { "content-type": "application/json; charset=utf-8", ...h } });
    bad = (m, s = 400) => J({ error: m }, s);
    hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
    ready = false;
    normPhone = (s) => {
      let d = String(s || "").replace(/\D/g, "");
      if (d.length === 9) d = "998" + d;
      return d ? "+" + d : "";
    };
    addMin = (t, m) => {
      const [h, mi] = String(t).split(":").map(Number);
      const x = h * 60 + mi + m;
      return `${String(Math.floor(x / 60)).padStart(2, "0")}:${String(x % 60).padStart(2, "0")}`;
    };
    shiftDay = (d, k) => new Date((/* @__PURE__ */ new Date(d + "T00:00:00Z")).getTime() + k * 864e5).toISOString().slice(0, 10);
    prevDay = (d) => shiftDay(d, -1);
  }
});

// src/bot.js
init_panel_api();

// src/panel.html
var panel_default = '<!DOCTYPE html>\n<html lang="uz"><head><meta charset="utf-8">\n<meta name="theme-color" content="#0e223a"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1">\n<title>Ilmzor CRM</title>\n<link rel="icon" href="/a/mark.png">\n<script src="https://telegram.org/js/telegram-web-app.js"></script>\n<style>\n@font-face{font-family:Satoshi;src:url(/a/s-400.woff2) format("woff2");font-weight:400;font-display:swap}\n@font-face{font-family:Satoshi;src:url(/a/s-500.woff2) format("woff2");font-weight:500 600;font-display:swap}\n@font-face{font-family:Satoshi;src:url(/a/s-700.woff2) format("woff2");font-weight:700 900;font-display:swap}\n:root{--navy:#0e223a;--acc:#4ad496;--acc2:#2fb87c;--bg:#f4f6fa;--card:#fff;--line:#e6eaf0;--mut:#6b7a90;--red:#e04848;--yel:#e8a400;--blue:#3c6fe0;--pri:#0e223a}\n*{box-sizing:border-box;margin:0;padding:0}\nhtml,body{height:100%}\nbody{font-family:Satoshi,-apple-system,Segoe UI,Roboto,sans-serif;background:var(--bg);color:var(--navy);font-size:14px}\ninput,select,textarea,button{font-family:inherit;font-size:14px;color:inherit}\na{color:var(--blue);text-decoration:none;cursor:pointer}\n/* sidebar */\n#side{position:fixed;left:0;top:0;bottom:0;width:78px;background:#fff;border-right:1px solid var(--line);overflow-y:auto;z-index:30;padding:8px 6px}\n.nav{display:flex;flex-direction:column;align-items:center;gap:3px;padding:8px 2px;border-radius:12px;color:var(--mut);font-size:11px;font-weight:600;cursor:pointer;position:relative;text-align:center;margin-bottom:2px}\n.nav i{font-style:normal;font-size:19px;line-height:1}\n.nav:hover{background:#f2f5f9;color:var(--navy)}\n.nav.on{background:var(--navy);color:#fff}\n.nav .ch{position:absolute;right:4px;top:8px;font-size:9px;opacity:.6}\n#sub{position:fixed;left:78px;top:0;bottom:0;width:230px;background:#fff;border-right:1px solid var(--line);z-index:29;padding:16px 10px;display:none;box-shadow:6px 0 20px rgba(14,34,58,.06);overflow-y:auto}\n#sub.on{display:block}\n#sub h4{font-size:12px;color:var(--mut);text-transform:none;margin:4px 8px 8px;font-weight:700}\n#sub a{display:block;padding:9px 10px;border-radius:9px;color:var(--navy);font-weight:500}\n#sub a:hover,#sub a.on{background:#eef8f3;color:var(--acc2)}\n/* header */\n#top{position:fixed;left:78px;right:0;top:0;height:58px;background:#fff;border-bottom:1px solid var(--line);display:flex;align-items:center;gap:12px;padding:0 18px;z-index:20}\n#top img{height:24px}\n#search{flex:1;max-width:520px;position:relative}\n#search input{width:100%;padding:9px 12px 9px 34px;border:1px solid var(--line);border-radius:10px;background:#f7f9fb}\n#search:before{content:"\u2315";position:absolute;left:12px;top:7px;color:var(--mut);font-size:16px}\n#sres{position:absolute;top:42px;left:0;right:0;background:#fff;border:1px solid var(--line);border-radius:12px;box-shadow:0 10px 30px rgba(14,34,58,.12);max-height:360px;overflow:auto;display:none}\n#sres a{display:block;padding:9px 12px;color:var(--navy);border-bottom:1px solid #f1f3f6}\n#sres a small{color:var(--mut)}\n.who{margin-left:auto;display:flex;align-items:center;gap:10px;font-weight:600}\n.ava{width:34px;height:34px;border-radius:50%;background:var(--acc);color:var(--navy);display:flex;align-items:center;justify-content:center;font-weight:800}\n#main{margin-left:78px;padding:76px 22px 40px;min-height:100%}\n/* blocks */\n.ph{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:14px}\n.ph h1{font-size:22px;font-weight:800}\n.ph .cnt{color:var(--mut);font-size:13px;font-weight:500}\n.ph .sp{flex:1}\n.btn{display:inline-flex;align-items:center;gap:6px;padding:9px 14px;border-radius:10px;border:1px solid var(--line);background:#fff;font-weight:600;cursor:pointer;white-space:nowrap}\n.btn:hover{border-color:#cfd6df}\n.btn.pri{background:var(--navy);border-color:var(--navy);color:#fff}\n.btn.acc{background:var(--acc);border-color:var(--acc);color:var(--navy)}\n.btn.red{color:var(--red)}\n.btn.sm{padding:6px 10px;font-size:13px}\n.btn:disabled{opacity:.5;cursor:default}\n.card{background:var(--card);border:1px solid var(--line);border-radius:14px}\n.pad{padding:16px}\n.filters{display:flex;flex-wrap:wrap;gap:8px;padding:14px;border-bottom:1px solid var(--line)}\n.filters input,.filters select{padding:8px 10px;border:1px solid var(--line);border-radius:9px;background:#fff;min-width:140px;max-width:220px}\ntable{width:100%;border-collapse:collapse}\nth{text-align:left;font-size:12px;color:var(--mut);font-weight:600;padding:10px 12px;border-bottom:1px solid var(--line);white-space:nowrap;background:#fafbfd}\ntd{padding:11px 12px;border-bottom:1px solid #f1f3f6;vertical-align:middle}\ntr.click{cursor:pointer}tr.click:hover td{background:#fafcff}\ntd.num,th.num{text-align:right;white-space:nowrap}\n.tw{overflow-x:auto}\n.chip{display:inline-block;padding:3px 8px;border-radius:7px;font-size:12px;font-weight:600;background:#eef1f6;color:var(--navy);margin:1px 3px 1px 0;white-space:nowrap}\n.chip.g{background:#e3f7ec;color:#178a52}.chip.r{background:#fde4e4;color:#c43434}.chip.y{background:#fff3cd;color:#8a6d00}.chip.b{background:#e3edfd;color:#2a5cc4}.chip.n{background:var(--navy);color:#fff}\n.neg{color:var(--red);font-weight:700}.pos{color:#178a52;font-weight:700}\n.mut{color:var(--mut)}\n.kpis{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:12px;margin-bottom:14px}\n.kpi{background:#fff;border:1px solid var(--line);border-radius:14px;padding:14px;min-height:104px;display:flex;flex-direction:column;gap:6px}\n.kpi .l{display:flex;align-items:center;gap:8px;font-weight:600;font-size:13px}\n.kpi .l i{font-style:normal;width:30px;height:30px;border-radius:9px;display:flex;align-items:center;justify-content:center;font-size:15px;flex:none}\n.kpi .v{font-size:24px;font-weight:800;margin-top:auto}\n.kpi .d{font-size:12px;font-weight:700}\n.up{color:#178a52}.dn{color:var(--red)}\n.grid2{display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:12px}\n.lst .li{display:flex;justify-content:space-between;gap:10px;padding:9px 0;border-bottom:1px solid #f1f3f6}\n.lst .li:last-child{border:none}\n.card h3{font-size:15px;font-weight:800;margin-bottom:10px;display:flex;justify-content:space-between;align-items:center}\n.seg{display:inline-flex;border:1px solid var(--line);border-radius:10px;overflow:hidden;background:#fff}\n.seg button{border:none;background:none;padding:8px 14px;font-weight:600;cursor:pointer;color:var(--mut)}\n.seg button.on{background:var(--navy);color:#fff}\n.tabs{display:flex;gap:4px;border-bottom:1px solid var(--line);margin-bottom:14px;overflow-x:auto}\n.tabs a{padding:10px 12px;color:var(--mut);font-weight:600;border-bottom:2px solid transparent;white-space:nowrap}\n.tabs a.on{color:var(--navy);border-color:var(--acc)}\n.prof{display:grid;grid-template-columns:330px 1fr;gap:14px;align-items:start}\n.pc .nm{font-size:19px;font-weight:800}\n.pc .row{display:flex;justify-content:space-between;gap:10px;padding:7px 0;border-bottom:1px dashed #edf0f4;font-size:13px}\n.pc .row b{font-weight:600;text-align:right}\n.bal{font-size:22px;font-weight:800}\n.gcard{border:1px solid var(--line);border-radius:12px;padding:12px;margin-bottom:10px}\n.gcard .t{font-weight:800;margin-bottom:6px;display:flex;justify-content:space-between;gap:8px}\n.gcard .r{display:flex;justify-content:space-between;font-size:13px;padding:3px 0}\n.dot{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:6px}\n/* attendance grid */\n.att td,.att th{padding:6px 4px;text-align:center;border:1px solid #eef1f5}\n.att th{font-size:11px}\n.att td.nm{text-align:left;padding:6px 10px;white-space:nowrap;font-weight:600;position:sticky;left:0;background:#fff;z-index:1}\n.cell{width:30px;height:30px;border-radius:8px;border:1.5px solid #d6dde6;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;font-weight:800;background:#fff}\n.cell.k{background:var(--acc);border-color:var(--acc);color:var(--navy)}\n.cell.x{background:#fbd5d5;border-color:#f2a9a9;color:#b32b2b}\n.cell.l{background:#ffe7a3;border-color:#f0cf6c;color:#7a5b00}\n.cell.dis{opacity:.35;cursor:default}\n.cell.na{border-style:dashed;opacity:.25;cursor:default}\nth.cancel{background:#fde4e4;color:#c43434}\n/* drawer */\n#dw{position:fixed;inset:0;background:rgba(14,34,58,.35);z-index:50;display:none}\n#dw.on{display:block}\n#dwb{position:absolute;right:0;top:0;bottom:0;width:min(460px,100%);background:#fff;display:flex;flex-direction:column;box-shadow:-10px 0 40px rgba(14,34,58,.18)}\n#dwh{padding:16px 18px;border-bottom:1px solid var(--line);display:flex;justify-content:space-between;align-items:center;font-size:17px;font-weight:800}\n#dwh button{border:none;background:none;font-size:22px;cursor:pointer;color:var(--mut)}\n#dwc{flex:1;overflow-y:auto;padding:16px 18px}\n#dwf{padding:12px 18px;border-top:1px solid var(--line);display:flex;justify-content:flex-end;gap:8px}\n.f{margin-bottom:12px}\n.f label{display:block;font-size:12.5px;font-weight:600;margin-bottom:5px}\n.f label .rq{color:var(--red)}\n.f input,.f select,.f textarea{width:100%;padding:10px 11px;border:1px solid #d9dfe7;border-radius:10px;background:#fff}\n.f input:focus,.f select:focus,.f textarea:focus{outline:2px solid #bfeed7;border-color:var(--acc)}\n.f .hint{font-size:12px;color:var(--mut);margin-top:4px}\n.two{display:grid;grid-template-columns:1fr 1fr;gap:10px}\n.radios{display:flex;gap:8px;flex-wrap:wrap}\n.radios label{display:flex;align-items:center;gap:6px;border:1.5px solid #d9dfe7;border-radius:10px;padding:8px 12px;cursor:pointer;font-weight:600;margin:0}\n.radios input{width:auto}\n.radios label:has(input:checked){border-color:var(--acc);background:#eaf9f1}\n.days{display:flex;gap:6px;flex-wrap:wrap}\n.days label{border:1.5px solid #d9dfe7;border-radius:9px;padding:7px 9px;cursor:pointer;font-weight:600;font-size:13px}\n.days input{display:none}\n.days label:has(input:checked){background:var(--navy);color:#fff;border-color:var(--navy)}\n.warn{background:#fff7e0;border:1px solid #f3d98a;color:#7a5b00;border-radius:10px;padding:10px 12px;margin-bottom:12px;font-weight:600}\n.formula{background:#f2fbf6;border:1px solid #c9eedb;border-radius:10px;padding:10px 12px;font-size:13px;margin-bottom:12px}\n/* menu */\n.menu{position:fixed;background:#fff;border:1px solid var(--line);border-radius:12px;box-shadow:0 12px 30px rgba(14,34,58,.15);z-index:60;min-width:210px;padding:6px;display:none}\n.menu a{display:block;padding:9px 12px;border-radius:8px;color:var(--navy);font-weight:500}\n.menu a:hover{background:#f2f5f9}\n.menu a.red{color:var(--red)}\n#toast{position:fixed;bottom:20px;left:50%;transform:translateX(-50%);background:var(--navy);color:#fff;padding:11px 18px;border-radius:12px;font-weight:600;z-index:80;display:none;max-width:90%}\n#toast.err{background:var(--red)}\n.empty{padding:28px;text-align:center;color:var(--mut)}\n.pg{display:flex;gap:6px;align-items:center;justify-content:flex-end;padding:10px 14px}\n.bar{height:8px;background:#eef1f6;border-radius:4px;overflow:hidden}.bar i{display:block;height:100%;background:var(--acc)}\n.chart{display:flex;align-items:flex-end;gap:10px;height:180px;padding:8px 0 0}\n.chart .m{flex:1;display:flex;flex-direction:column;align-items:center;gap:4px;height:100%;justify-content:flex-end;font-size:11px;color:var(--mut)}\n.chart .bars{display:flex;gap:2px;align-items:flex-end;height:100%;width:100%;justify-content:center}\n.chart .bars i{display:block;width:30%;border-radius:4px 4px 0 0}\n.lg{display:flex;gap:14px;font-size:12px;color:var(--mut)}.lg span:before{content:"";display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:5px;background:var(--c)}\n/* login */\n#login{min-height:100vh;display:flex;align-items:center;justify-content:center;background:var(--bg)}\n#login .card{width:min(400px,92vw);padding:34px 30px}\n#login img{height:44px;display:block;margin:0 auto 26px}\niframe.leads{width:100%;height:calc(100vh - 110px);border:1px solid var(--line);border-radius:14px;background:#fff}\n@media(max-width:860px){\n .kpis{grid-template-columns:1fr 1fr;gap:8px}.kpi{padding:12px}.kpi .v{font-size:22px}\n #side{width:100%;height:62px;top:auto;bottom:0;display:flex;overflow-x:auto;overflow-y:hidden;border-right:none;border-top:1px solid var(--line);padding:4px}\n .nav{min-width:66px;margin:0}\n .nav .ch{display:none}\n #sub{left:0;right:0;top:auto;bottom:62px;width:auto;max-height:60vh;border-radius:16px 16px 0 0}\n #top{left:0;padding:0 12px}#top img{height:20px}\n #main{margin-left:0;padding:70px 12px 80px}\n .prof{grid-template-columns:1fr}\n .who span{display:none}\n .filters input,.filters select{min-width:0;flex:1 1 140px}\n}\n\n/* ===== ILMZOR BREND ===== */\n:root{--link:#17895a;--tint:#e9f9f1;--tint2:#d4f4e5}\na{color:var(--link)}\n#side{background:var(--navy);border-right:none;padding:10px 7px}\n#side .brand{display:flex;justify-content:center;padding:6px 0 14px;margin-bottom:6px;border-bottom:1px solid rgba(255,255,255,.08)}\n#side .brand img{height:36px}\n.nav{color:rgba(255,255,255,.62)}\n.nav svg{width:21px;height:21px}\n.nav:hover{background:rgba(255,255,255,.08);color:#fff}\n.nav.on{background:var(--acc);color:var(--navy)}\n.nav.on svg{stroke:var(--navy)}\n#sub{border-right:1px solid var(--line)}\n#sub h4{color:var(--navy);font-size:14px;font-weight:800;border-left:3px solid var(--acc);padding-left:8px}\n#top{box-shadow:0 1px 0 var(--line)}\n#search input:focus{outline:2px solid var(--tint2);border-color:var(--acc);background:#fff}\n.ava{background:var(--acc);color:var(--navy)}\n.ph h1{position:relative;padding-left:12px}\n.ph h1:before{content:"";position:absolute;left:0;top:4px;bottom:4px;width:4px;border-radius:3px;background:var(--acc)}\n.btn.pri{background:var(--navy);border-color:var(--navy)}\n.btn.pri:hover{background:#18345a}\n.btn.acc:hover{background:#3fc489}\nth{background:#f5f8f7;color:#51627a}\ntr.click:hover td{background:#f4fbf8}\n.chip.g{background:var(--tint);color:#14794e}\n.chip.n{background:var(--navy)}\n.kpi{border-color:#e3e9f0;transition:box-shadow .15s}\n.kpi:hover{box-shadow:0 6px 18px rgba(14,34,58,.06)}\n.kpi .l i{background:var(--tint)!important;color:var(--navy)}\n.kpi .l i svg{width:17px;height:17px}\n.kpi.bad .l i{background:#fde8e8!important;color:#c43434}\n.kpi.hl{background:var(--navy);border-color:var(--navy);color:#fff}\n.kpi.hl .l i{background:rgba(74,212,150,.18)!important;color:var(--acc)}\n.kpi.hl .mut,.kpi.hl .d{color:rgba(255,255,255,.7)}\n.kpi.hl .pos{color:var(--acc)}.kpi.hl .neg{color:#ff8a8a}\n.sec{display:flex;align-items:center;gap:8px;margin:6px 0 8px;font-size:12px;font-weight:800;letter-spacing:.06em;color:#51627a}\n.sec:after{content:"";flex:1;height:1px;background:var(--line)}\n.hero{background:var(--navy) url(/a/ptn.png);color:#fff;border-radius:16px;padding:18px 20px;margin-bottom:14px;display:flex;align-items:center;gap:16px;flex-wrap:wrap}\n.hero h2{font-size:20px;font-weight:800}\n.hero p{color:rgba(255,255,255,.7);margin-top:3px}\n.hero .sp{flex:1}\n.hero .seg{background:rgba(255,255,255,.08);border-color:rgba(255,255,255,.15)}\n.hero .seg button{color:rgba(255,255,255,.75)}\n.hero .seg button.on{background:var(--acc);color:var(--navy)}\n.seg button.on{background:var(--navy)}\n.tabs a.on{border-color:var(--acc);color:var(--navy)}\n.pc .ava{background:var(--navy);color:var(--acc)}\n#dwh{background:var(--navy) url(/a/ptn.png);color:#fff;border-bottom:none}\n#dwh button{color:#fff}\n.formula{background:var(--tint);border-color:var(--tint2)}\n#toast{background:var(--navy);border-left:4px solid var(--acc)}\n#login{background:var(--navy) url(/a/ptn.png)}\n#login .card{border:none;box-shadow:0 20px 60px rgba(0,0,0,.25);border-top:4px solid var(--acc)}\n#login h2{text-align:center;font-size:18px;margin:-12px 0 20px;color:var(--mut);font-weight:600}\n@media(max-width:860px){\n #side{background:var(--navy);padding:4px;border-top:none}\n #side .brand{display:none}\n .hero{padding:14px}.hero h2{font-size:17px}\n}\n</style></head><body>\n<div id="app"></div>\n<div id="dw"><div id="dwb"><div id="dwh"><span id="dwt"></span><button onclick="closeDw()">\xD7</button></div><div id="dwc"></div><div id="dwf"></div></div></div>\n<div class="menu" id="menu"></div>\n<div id="toast"></div>\n<script>/*APP*/</script>\n</body></html>\n';

// src/app.clientjs
var app_default = `// Ilmzor CRM \u2014 boshqaruv paneli (LC-UP tuzilishida)
(function () {
  "use strict";
  var tgw = window.Telegram && window.Telegram.WebApp;
  if (tgw && tgw.initData) { try { tgw.ready(); tgw.expand(); } catch (e) {} }
  var INIT = tgw && tgw.initData ? tgw.initData : "";
  var B = null; // bootstrap: me, courses, rooms, teachers, groups, reasons, users, today
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var app = $("#app");

  // ---------- yordamchilar ----------
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function money(n) { n = Math.round(Number(n) || 0); var s = Math.abs(n).toString().replace(/\\B(?=(\\d{3})+(?!\\d))/g, " "); return (n < 0 ? "\u2212" : "") + s; }
  function som(n) { return money(n) + " so'm"; }
  function balHtml(n) { n = Number(n) || 0; return '<span class="' + (n < 0 ? "neg" : n > 0 ? "pos" : "") + '">' + money(n) + "</span>"; }
  var OY = ["Yanvar", "Fevral", "Mart", "Aprel", "May", "Iyun", "Iyul", "Avgust", "Sentabr", "Oktabr", "Noyabr", "Dekabr"];
  var KUN = ["", "Du", "Se", "Chor", "Pay", "Ju", "Sha", "Ya"];
  var KUNF = ["", "Dushanba", "Seshanba", "Chorshanba", "Payshanba", "Juma", "Shanba", "Yakshanba"];
  function monthName(m) { if (!m) return ""; var p = m.split("-"); return OY[Number(p[1]) - 1] + " " + p[0]; }
  function dmy(d) { if (!d) return "\u2014"; var p = String(d).slice(0, 10).split("-"); return p[2] + "." + p[1] + "." + p[0]; }
  function addM(m, k) { var p = m.split("-").map(Number); var d = new Date(Date.UTC(p[0], p[1] - 1 + k, 1)); return d.toISOString().slice(0, 7); }
  function monthOpts(sel, back, fwd) { var cur = B.today.slice(0, 7), h = ""; for (var k = -(back || 6); k <= (fwd || 3); k++) { var m = addM(cur, k); h += '<option value="' + m + '"' + (m === sel ? " selected" : "") + ">" + monthName(m) + "</option>"; } return h; }
  function daysTxt(d) { return String(d || "").split(",").filter(Boolean).map(function (x) { return KUN[x]; }).join(", "); }
  function isJuft(d) { return String(d) === "2,4,6"; }
  function byId(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id == id) return list[i]; return null; }
  function gName(id) { var g = byId(B.groups, id); return g ? g.name : "\u2014"; }
  function tName(id) { var t = byId(B.teachers, id); return t ? t.name : "\u2014"; }
  function opts(list, sel, ph, lab) { return (ph ? '<option value="">' + esc(ph) + "</option>" : "") + list.map(function (x) { var v = x.id != null ? x.id : x, t = lab ? lab(x) : x.name != null ? x.name : x; return '<option value="' + esc(v) + '"' + (String(v) === String(sel) ? " selected" : "") + ">" + esc(t) + "</option>"; }).join(""); }
  function reasons(kind) { return B.reasons.filter(function (r) { return r.kind === kind; }); }
  function toast(m, err) { var t = $("#toast"); t.textContent = m; t.className = err ? "err" : ""; t.style.display = "block"; clearTimeout(toast._t); toast._t = setTimeout(function () { t.style.display = "none"; }, 3200); }
  function initials(n) { return String(n || "?").split(/\\s+/).map(function (w) { return w[0]; }).slice(0, 2).join("").toUpperCase(); }

  function api(path, body) {
    var h = { "content-type": "application/json" };
    if (INIT) h["x-init-data"] = INIT;
    return fetch("/p/api" + path, { method: body ? "POST" : "GET", headers: h, body: body ? JSON.stringify(body) : undefined, credentials: "same-origin" })
      .then(function (r) { return r.json().then(function (j) { j.__status = r.status; if (r.status === 401) { showLogin(); throw new Error(j.error || "Kirish kerak"); } if (r.status === 409) return j; if (!r.ok) throw new Error(j.error || "Xato"); return j; }); });
  }
  // 409 => ogohlantirish (tasdiqlash so'raladi)
  function post(path, body, done) {
    return api(path, body).then(function (j) {
      if (j.__status === 409 && (j.warn || j.duplicate)) {
        if (confirmBox(j.warn || j.error)) { var b2 = Object.assign({}, body, { confirm: 1, force: 1 }); return post(path, b2, done); }
        return;
      }
      if (done) done(j);
      return j;
    }).catch(function (e) { toast(e.message, true); });
  }
  function confirmBox(msg) { return window.confirm(msg); }

  // ---------- drawer va menyu ----------
  window.closeDw = function () { $("#dw").classList.remove("on"); };
  function drawer(title, html, onSave, saveText) {
    $("#dwt").textContent = title; $("#dwc").innerHTML = html;
    $("#dwf").innerHTML = '<button class="btn" onclick="closeDw()">Yopish</button>' + (onSave ? '<button class="btn pri" id="dwsave">' + (saveText || "Saqlash") + "</button>" : "");
    $("#dw").classList.add("on");
    if (onSave) $("#dwsave").onclick = function () { var b = this; b.disabled = true; Promise.resolve(onSave(formData($("#dwc")))).finally(function () { b.disabled = false; }); };
    var f = $("#dwc input,#dwc select"); if (f) setTimeout(function () { f.focus(); }, 50);
  }
  $("#dw").addEventListener("click", function (e) { if (e.target.id === "dw") closeDw(); });
  function formData(root) {
    var o = {};
    root.querySelectorAll("[name]").forEach(function (el) {
      if (el.type === "checkbox" && el.dataset.multi) { o[el.name] = o[el.name] || []; if (el.checked) o[el.name].push(el.value); }
      else if (el.type === "checkbox") o[el.name] = el.checked ? 1 : 0;
      else if (el.type === "radio") { if (el.checked) o[el.name] = el.value; }
      else o[el.name] = el.value.trim();
    });
    return o;
  }
  function F(label, input, req, hint) { return '<div class="f"><label>' + label + (req ? ' <span class="rq">*</span>' : "") + "</label>" + input + (hint ? '<div class="hint">' + hint + "</div>" : "") + "</div>"; }
  function inp(name, val, type, ph, extra) { return '<input name="' + name + '" type="' + (type || "text") + '" value="' + esc(val == null ? "" : val) + '" placeholder="' + esc(ph || "") + '" ' + (extra || "") + ">"; }
  function sel(name, html, extra) { return '<select name="' + name + '" ' + (extra || "") + ">" + html + "</select>"; }
  function radios(name, list, val) { return '<div class="radios">' + list.map(function (x) { return '<label><input type="radio" name="' + name + '" value="' + esc(x) + '"' + (x === val ? " checked" : "") + ">" + esc(x) + "</label>"; }).join("") + "</div>"; }
  var METHODS = ["Naqd pul", "Plastik karta", "Bank hisobi"];
  function menu(ev, items) {
    ev.stopPropagation();
    var m = $("#menu");
    m.innerHTML = items.filter(Boolean).map(function (it, i) { return '<a data-i="' + i + '" class="' + (it.red ? "red" : "") + '">' + esc(it.t) + "</a>"; }).join("");
    var fl = items.filter(Boolean);
    m.querySelectorAll("a").forEach(function (a) { a.onclick = function () { m.style.display = "none"; fl[Number(a.dataset.i)].f(); }; });
    m.style.display = "block";
    var r = ev.target.getBoundingClientRect();
    var x = Math.min(r.right - 210, window.innerWidth - 220), y = r.bottom + 4;
    if (y + m.offsetHeight > window.innerHeight) y = r.top - m.offsetHeight - 4;
    m.style.left = Math.max(8, x) + "px"; m.style.top = Math.max(8, y) + "px";
  }
  document.addEventListener("click", function () { $("#menu").style.display = "none"; $("#sub").classList.remove("on"); var s = $("#sres"); if (s) s.style.display = "none"; });

  var SV = function (d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + d + "</svg>"; };
  var IC = {
    dashboard: SV('<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>'),
    lidlar: SV('<path d="M3 4h18l-7 8.5V19l-4 2v-8.5z"/>'),
    talabalar: SV('<path d="M22 10 12 5 2 10l10 5 10-5z"/><path d="M6 12v5c3 2.5 9 2.5 12 0v-5"/>'),
    guruhlar: SV('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.5 3.4-5.5 6.5-5.5s5.7 2 6.5 5.5"/><circle cx="17.5" cy="9" r="2.5"/><path d="M17 14.5c2.5 0 4 1.6 4.5 4.5"/>'),
    oqituvchilar: SV('<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M7 20h10M12 16v4M7 9h6M7 12h4"/>'),
    moliya: SV('<rect x="2.5" y="6" width="19" height="13" rx="2.5"/><path d="M2.5 10h19M16.5 14.5h2"/><path d="M6 6V4.5h12V6"/>'),
    sozlamalar: SV('<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>'),
    hisobotlar: SV('<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>'),
    arxiv: SV('<rect x="3" y="4" width="18" height="5" rx="1.5"/><path d="M5 9v10a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 19V9M10 13h4"/>'),
    mening: SV('<rect x="2.5" y="6" width="19" height="13" rx="2.5"/><path d="M2.5 10h19M16.5 14.5h2"/>'),
    snow: SV('<path d="M12 2v20M4.9 6.5l14.2 11M4.9 17.5l14.2-11"/>'),
    spark: SV('<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>'),
    up: SV('<path d="M7 17 17 7M8 7h9v9"/>'),
    down: SV('<path d="M7 7l10 10M17 8v9H8"/>'),
    check: SV('<path d="m5 12 5 5L20 7"/>'),
    pct: SV('<path d="M19 5 5 19"/><circle cx="6.5" cy="6.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/>'),
    minus: SV('<path d="M4 7h16M4 12h10M4 17h6"/>'),
    eq: SV('<path d="M5 9h14M5 15h14"/>'),
    alert: SV('<path d="M12 8v5M12 16.5v.5"/><circle cx="12" cy="12" r="9.5"/>'),
  };
  // ---------- layout ----------
  var SUBS = {
    moliya: [["kassa", "Kassa"], ["tolovlar", "To'lovlar"], ["xarajatlar", "Xarajatlar"], ["ishhaqi", "Ish haqi"], ["qarzdorlar", "Qarzdorlar"], ["bonus", "Bonus va jarima"]],
    sozlamalar: [["kurslar", "Kurslar"], ["xonalar", "Xonalar"], ["bayramlar", "Bayram kunlari"], ["sabablar", "Sabablar"], ["xodimlar", "Xodimlar va kirish"]],
    hisobotlar: [["h-chiqish", "Guruhdan chiqish sabablari"], ["h-davomat", "Davomat hisoboti"], ["h-tarix", "Amallar tarixi"]],
    arxiv: [["a-talabalar", "Talabalar"], ["a-guruhlar", "Guruhlar"], ["a-tolovlar", "O'chirilgan to'lovlar"]],
  };
  function layout() {
    var r = B.me.role, staff = r !== "teacher";
    var items = staff ? [["dashboard", IC.dashboard, "Dashboard"], ["lidlar", IC.lidlar, "Lidlar"], ["talabalar", IC.talabalar, "Talabalar"], ["guruhlar", IC.guruhlar, "Guruhlar"], ["oqituvchilar", IC.oqituvchilar, "O'qituvchilar"], ["moliya", IC.moliya, "Moliya", 1], r === "rahbar" ? ["sozlamalar", IC.sozlamalar, "Sozlamalar", 1] : null, ["hisobotlar", IC.hisobotlar, "Hisobotlar", 1], ["arxiv", IC.arxiv, "Arxiv", 1]]
      : [["guruhlar", IC.guruhlar, "Guruhlarim"], ["mening", IC.mening, "Mening oyligim"]];
    app.innerHTML = '<nav id="side"><div class="brand"><img src="/a/mark-g.png" alt="ilmzor"></div>' + items.filter(Boolean).map(function (x) { return '<div class="nav" data-r="' + x[0] + '" data-sub="' + (x[3] ? 1 : "") + '"><i>' + x[1] + "</i>" + x[2] + (x[3] ? '<span class="ch">\u203A</span>' : "") + "</div>"; }).join("") + "</nav>" +
      '<div id="sub"></div><header id="top"><img src="/a/logo-dark.png" alt="ilmzor" onerror="this.style.display=\\'none\\'">' + (staff ? '<div id="search"><input id="q" placeholder="Qidirish: talaba, telefon, guruh\u2026" autocomplete="off"><div id="sres"></div></div>' : "") +
      '<div class="who"><span>' + esc(B.me.name || "") + ' <small class="mut">\xB7 ' + roleName(r) + '</small></span><div class="ava" id="ava">' + esc(initials(B.me.name)) + "</div></div></header><main id=\\"main\\"></main>";
    app.querySelectorAll(".nav").forEach(function (n) {
      n.onclick = function (e) {
        e.stopPropagation();
        var k = n.dataset.r;
        if (n.dataset.sub) { var s = $("#sub"); s.innerHTML = "<h4>" + n.textContent.replace("\u203A", "") + "</h4>" + SUBS[k].map(function (x) { return '<a href="#' + x[0] + '">' + x[1] + "</a>"; }).join(""); s.classList.add("on"); return; }
        location.hash = "#" + k;
      };
    });
    $("#ava").onclick = function (e) { menu(e, [{ t: "Chiqish", red: 1, f: function () { api("/logout").then(function () { location.reload(); }); } }]); };
    var q = $("#q");
    if (q) {
      q.oninput = debounce(function () { searchAll(q.value); }, 250);
      q.onclick = function (e) { e.stopPropagation(); };
      document.addEventListener("keydown", function (e) { if ((e.ctrlKey || e.metaKey) && e.key === "k") { e.preventDefault(); q.focus(); } });
    }
  }
  function roleName(r) { return { rahbar: "rahbar", admin: "administrator", qabul: "qabul xodimi", teacher: "o'qituvchi" }[r] || r; }
  function debounce(f, t) { var h; return function () { var a = arguments; clearTimeout(h); h = setTimeout(function () { f.apply(null, a); }, t); }; }
  var STCACHE = null;
  function searchAll(v) {
    var box = $("#sres"); v = v.trim().toLowerCase();
    if (v.length < 2) { box.style.display = "none"; return; }
    var go = function (list) {
      var dig = v.replace(/\\D/g, "");
      var st = list.filter(function (s) { return s.name.toLowerCase().indexOf(v) >= 0 || (dig.length >= 3 && String(s.phone || "").replace(/\\D/g, "").indexOf(dig) >= 0); }).slice(0, 8);
      var gs = B.groups.filter(function (g) { return g.name.toLowerCase().indexOf(v) >= 0; }).slice(0, 5);
      box.innerHTML = st.map(function (s) { return '<a href="#talaba/' + s.id + '">\u{1F393} ' + esc(s.name) + " <small>" + esc(s.phone || "") + "</small></a>"; }).join("") + gs.map(function (g) { return '<a href="#guruh/' + g.id + '">\u25C8 ' + esc(g.name) + "</a>"; }).join("") || '<div class="empty">Hech narsa topilmadi</div>';
      box.style.display = "block";
    };
    if (STCACHE) go(STCACHE); else api("/students").then(function (j) { STCACHE = j.students; go(STCACHE); });
  }

  // ---------- router ----------
  var routes = {};
  function route() {
    var h = (location.hash || "").slice(1) || (B.me.role === "teacher" ? "guruhlar" : "dashboard");
    var parts = h.split("/"), name = parts[0];
    app.querySelectorAll(".nav").forEach(function (n) { var k = n.dataset.r; var on = k === name || (SUBS[k] && SUBS[k].some(function (x) { return x[0] === name; })) || (name === "talaba" && k === "talabalar") || (name === "guruh" && k === "guruhlar") || (name === "oqituvchi" && k === "oqituvchilar"); n.classList.toggle("on", !!on); });
    var main = $("#main");
    main.innerHTML = '<div class="empty">Yuklanmoqda\u2026</div>';
    closeDw();
    (routes[name] || routes.dashboard)(main, parts.slice(1));
    window.scrollTo(0, 0);
  }
  window.addEventListener("hashchange", route);
  function reload() { route(); }
  function refreshBoot() { return api("/me").then(function (j) { B = j; }); }

  // ================= DASHBOARD =================
  var DR = "month";
  routes.dashboard = function (el) {
    api("/dashboard?range=" + DR).then(function (d) {
      var pct = function (a, b) { if (!b) return ""; var p = Math.round(((a - b) / Math.abs(b)) * 1000) / 10; return '<span class="d ' + (p >= 0 ? "up" : "dn") + '">' + (p >= 0 ? "\u25B2 +" : "\u25BC ") + p + "% oldingi davrga</span>"; };
      var K = function (ic, bg, l, v, d, cls) { return '<div class="kpi ' + (cls || "") + '"><div class="l"><i>' + ic + "</i>" + l + '</div><div class="v">' + v + "</div>" + (d || "") + "</div>"; };
      var s = d.students, m = d.money;
      var conv = d.leads.count ? Math.round((d.leads.won / d.leads.count) * 1000) / 10 : 0;
      var hr = new Date().getHours(), salom = hr < 11 ? "Xayrli tong" : hr < 17 ? "Xayrli kun" : "Xayrli kech";
      var h = '<div class="hero"><div><h2>' + salom + ", " + esc((function (p) { return p.length > 1 ? p[1] : p[0]; })(String(B.me.name || "").split("|")[0].trim().split(/\\s+/))) + '!</h2><p>Ilmzor o\\'quv markazi \xB7 ' + dmy(d.from) + " \u2014 " + dmy(d.to) + '</p></div><span class="sp"></span><div class="seg">' + [["today", "Bugun"], ["week", "Haftalik"], ["month", "Oy"]].map(function (x) { return '<button data-r="' + x[0] + '" class="' + (DR === x[0] ? "on" : "") + '">' + x[1] + "</button>"; }).join("") + "</div></div>";
      h += "<div class=\\"sec\\">O'QUVCHILAR</div><div class=\\"kpis\\">" +
        K(IC.talabalar, "", "Faol o'quvchilar", s.active, pct(s.active, s.activeAtStart)) +
        K(IC.spark, "", "Sinovdagi o'quvchilar", s.trial) +
        K(IC.snow, "", "Muzlatilgan", s.frozen) +
        K(IC.up, "", "Faollashtirilgan", s.activated, '<span class="d mut">shu davrda guruhga kirganlar</span>') +
        K(IC.down, "", "Guruhdan chiqqanlar", s.left, '<a class="d" href="#h-chiqish">sabablari \u2192</a>') +
        K(IC.guruhlar, "", "Guruhlar soni", d.groups) +
        K(IC.check, "", "Davomat", d.attendance == null ? "\u2014" : d.attendance + "%") + "</div>";
      h += '<div class="sec">LIDLAR</div><div class="kpis">' +
        K(IC.lidlar, "", "Ro'yxatdan o'tgan lidlar", d.leads.count, pct(d.leads.count, d.leads.prev)) +
        K(IC.check, "", "Guruhga qo'yilgan lidlar", d.leads.won) +
        K(IC.pct, "", "Sotuv konversiyasi", conv + "%", '<a class="d" href="#lidlar">varonka \u2192</a>') + "</div>";
      h += '<div class="sec">MOLIYA</div><div class="kpis">' +
        K(IC.moliya, "", "To'lovlar (kirim)", money(m.income), pct(m.income, m.incomePrev)) +
        K(IC.minus, "", "Xarajatlar", money(m.expenses)) +
        K(IC.oqituvchilar, "", "Ish haqi", money(m.salary)) +
        K(IC.down, "", "Chiqim", money(m.out), '<span class="d mut">xarajat + ish haqi</span>') +
        K(IC.eq, "", "Sof foyda", '<span class="' + (m.profit < 0 ? "neg" : "pos") + '">' + money(m.profit) + "</span>", '<span class="d mut">kirim \u2212 chiqim</span>', "hl") +
        K(IC.alert, "", "Qarzdorlik summasi", '<span class="neg">' + money(m.debt) + "</span>", '<a class="d" href="#qarzdorlar">' + m.debtors + " ta qarzdor \u2192</a>", "bad") + "</div>";
      var list = function (title, obj, link) { var ks = Object.keys(obj).sort(function (a, b) { return obj[b] - obj[a]; }); var mx = ks.length ? obj[ks[0]] : 1; return '<div class="card pad lst"><h3>' + title + (link || "") + "</h3>" + (ks.length ? ks.map(function (k, i) { return '<div class="li"><span>' + (i + 1) + ". " + esc(k) + '</span><b>' + obj[k] + "</b></div><div class=\\"bar\\"><i style=\\"width:" + Math.round((obj[k] / mx) * 100) + '%"></i></div>'; }).join("") : '<div class="mut">Hozircha yo\\'q</div>') + "</div>"; };
      var abs = {}; d.absent.forEach(function (a) { abs[a.reason || "Sabab ko'rsatilmagan"] = a.c; });
      h += '<div class="grid2">' + list("Kurslar bo'yicha o'quvchilar", d.byCourse) + list("Kurslar bo'yicha guruhlar", d.groupsByCourse) + list("O'quvchi soni bo'yicha ustozlar", d.byTeacher) + list("Guruhdan chiqish sabablari", s.leftReasons) + list("Dars qoldirish sabablari", abs) + "</div>";
      var mx = 1; d.chart.forEach(function (c) { mx = Math.max(mx, c.income, c.salary + c.expense); });
      h += '<div class="card pad" style="margin-top:12px"><h3>Daromad va chiqimlar oylar kesimida <span class="lg"><span style="--c:#4ad496">To\\'lovlar</span><span style="--c:#0e223a">Ish haqi</span><span style="--c:#e8a400">Xarajatlar</span></span></h3><div class="chart">' + d.chart.map(function (c) { return '<div class="m" title="' + monthName(c.month) + ": " + money(c.income) + '"><div class="bars"><i style="height:' + (c.income / mx) * 100 + '%;background:#4ad496"></i><i style="height:' + (c.salary / mx) * 100 + '%;background:#0e223a"></i><i style="height:' + (c.expense / mx) * 100 + '%;background:#e8a400"></i></div>' + OY[Number(c.month.slice(5)) - 1].slice(0, 3) + "</div>"; }).join("") + "</div></div>";
      el.innerHTML = h;
      el.querySelectorAll(".seg button").forEach(function (b) { b.onclick = function () { DR = b.dataset.r; reload(); }; });
    }).catch(function (e) { el.innerHTML = '<div class="empty">' + esc(e.message) + "</div>"; });
  };

  // ================= LIDLAR (bizning varonka) =================
  routes.lidlar = function (el) {
    el.innerHTML = '<div class="ph"><h1>Lidlar</h1><span class="cnt">sotuv varonkasi</span><span class="sp"></span></div><iframe class="leads" src="/app?panel=1' + (INIT ? "#tgWebAppData=" + encodeURIComponent(INIT) : "") + '"></iframe>';
  };

  // ================= TALABALAR =================
  var SF = { q: "", tel: "", group: "", status: "", course: "", teacher: "", page: 1, per: 20 };
  routes.talabalar = function (el) {
    api("/students").then(function (j) {
      STCACHE = j.students;
      var draw = function () {
        var rows = j.students.filter(function (s) {
          if (SF.q && s.name.toLowerCase().indexOf(SF.q.toLowerCase()) < 0) return false;
          if (SF.tel && String(s.phone || "").replace(/\\D/g, "").indexOf(SF.tel.replace(/\\D/g, "")) < 0 && String(s.parent_phone || "").replace(/\\D/g, "").indexOf(SF.tel.replace(/\\D/g, "")) < 0) return false;
          if (SF.group && !s.enrolls.some(function (e) { return e.group_id == SF.group; })) return false;
          if (SF.status === "qarzdor" && !(s.balance < 0)) return false;
          if (SF.status === "guruhsiz" && s.enrolls.length) return false;
          if (["aktiv", "sinov", "muzlatilgan"].indexOf(SF.status) >= 0 && !s.enrolls.some(function (e) { return e.status === SF.status; })) return false;
          if (SF.course && !s.enrolls.some(function (e) { var g = byId(B.groups, e.group_id); return g && g.course_id == SF.course; })) return false;
          if (SF.teacher && !s.enrolls.some(function (e) { var g = byId(B.groups, e.group_id); return g && g.teacher_id == SF.teacher; })) return false;
          return true;
        });
        var pages = Math.max(1, Math.ceil(rows.length / SF.per)); if (SF.page > pages) SF.page = pages;
        var part = rows.slice((SF.page - 1) * SF.per, SF.page * SF.per);
        var h = '<div class="ph"><h1>Talabalar</h1><span class="cnt">' + j.students.length + ' ta talaba</span><span class="sp"></span><button class="btn" id="xls">\u2B73 Excel</button><button class="btn pri" id="add">+ Yangi talaba qo\\'shish</button></div>';
        h += '<div class="card"><div class="filters"><input id="fq" placeholder="Ism" value="' + esc(SF.q) + '"><input id="ft" placeholder="Telefon / ota-ona raqami" value="' + esc(SF.tel) + '"><select id="fg">' + opts(B.groups, SF.group, "Guruhni tanlang") + '</select><select id="fs">' + opts([{ id: "aktiv", name: "Aktiv" }, { id: "sinov", name: "Sinovda" }, { id: "muzlatilgan", name: "Muzlatilgan" }, { id: "qarzdor", name: "Qarzdorlar" }, { id: "guruhsiz", name: "Guruhsiz" }], SF.status, "Barcha talabalar") + '</select><select id="fc">' + opts(B.courses, SF.course, "Kurs bo'yicha") + '</select><select id="fte">' + opts(B.teachers, SF.teacher, "O'qituvchi bo'yicha") + '</select><button class="btn" id="fclr">Tozalash</button></div>';
        h += '<div class="tw"><table><thead><tr><th>#</th><th>Talaba</th><th>Telefon</th><th>Guruh / xona</th><th class="num">Balans</th><th>O\\'qituvchi / kurs</th><th></th></tr></thead><tbody>' +
          (part.map(function (s, i) {
            var gs = s.enrolls.map(function (e) { var g = byId(B.groups, e.group_id); var r = g && byId(B.rooms, g.room_id); return '<span class="chip ' + (e.status === "sinov" ? "b" : e.status === "muzlatilgan" ? "y" : "") + '">' + esc(g ? g.name : "\u2014") + "</span>" + (r ? ' <small class="mut">' + esc(r.name) + "</small>" : ""); }).join("<br>");
            var ts = s.enrolls.map(function (e) { var g = byId(B.groups, e.group_id); var c = g && byId(B.courses, g.course_id); return esc(g ? tName(g.teacher_id) : "\u2014") + (c ? ' <span class="chip">' + esc(c.name) + "</span>" : ""); }).join("<br>");
            return '<tr class="click" data-id="' + s.id + '"><td class="mut">' + ((SF.page - 1) * SF.per + i + 1) + "</td><td><b>" + esc(s.name) + "</b></td><td>" + esc(s.phone || "") + "</td><td>" + (gs || '<span class="mut">guruhsiz</span>') + '</td><td class="num">' + balHtml(s.balance) + "</td><td>" + ts + '</td><td><button class="btn sm m" data-id="' + s.id + '">\u22EF</button></td></tr>';
          }).join("") || '<tr><td colspan="7" class="empty">Talaba topilmadi</td></tr>') + "</tbody></table></div>";
        h += '<div class="pg"><span class="mut">' + rows.length + " ta \xB7 </span><select id=\\"per\\">" + [20, 50, 100].map(function (n) { return "<option" + (n === SF.per ? " selected" : "") + ">" + n + "</option>"; }).join("") + '</select><button class="btn sm" id="pp">\u2039</button><span>' + SF.page + " / " + pages + '</span><button class="btn sm" id="pn">\u203A</button></div></div>';
        el.innerHTML = h;
        var bind = function (id, k) { var x = $("#" + id); x.onchange = x.oninput = debounce(function () { SF[k] = x.value; SF.page = 1; draw(); var n = $("#" + id); if (n && x.tagName === "INPUT") { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }, x.tagName === "INPUT" ? 300 : 0); };
        bind("fq", "q"); bind("ft", "tel"); bind("fg", "group"); bind("fs", "status"); bind("fc", "course"); bind("fte", "teacher");
        $("#fclr").onclick = function () { SF = { q: "", tel: "", group: "", status: "", course: "", teacher: "", page: 1, per: SF.per }; draw(); };
        $("#per").onchange = function () { SF.per = Number(this.value); SF.page = 1; draw(); };
        $("#pp").onclick = function () { if (SF.page > 1) { SF.page--; draw(); } };
        $("#pn").onclick = function () { if (SF.page < pages) { SF.page++; draw(); } };
        $("#add").onclick = function () { studentForm(); };
        $("#xls").onclick = function () { csv("talabalar.csv", [["FISH", "Telefon", "Ota-ona", "Guruhlar", "Balans"]].concat(rows.map(function (s) { return [s.name, s.phone, s.parent_phone, s.enrolls.map(function (e) { return gName(e.group_id); }).join("; "), s.balance]; }))); };
        el.querySelectorAll("tr.click").forEach(function (tr) { tr.onclick = function (e) { if (e.target.closest(".m")) return; location.hash = "#talaba/" + tr.dataset.id; }; });
        el.querySelectorAll(".m").forEach(function (b) { b.onclick = function (e) { var s = byId(j.students, b.dataset.id); menu(e, [{ t: "To'lov qilish", f: function () { payForm(s.id, s.enrolls, reload); } }, { t: "Profilni ochish", f: function () { location.hash = "#talaba/" + s.id; } }, { t: "Tahrirlash", f: function () { api("/students/" + s.id).then(function (p) { studentForm(p.student); }); } }, { t: "Guruhga qo'shish", f: function () { enrollForm(s.id, reload); } }, { t: "Arxivlash", red: 1, f: function () { archiveStudent(s.id); } }]); }; });
      };
      draw();
    }).catch(function (e) { el.innerHTML = '<div class="empty">' + esc(e.message) + "</div>"; });
  };
  function csv(name, rows) {
    var t = "\uFEFF" + rows.map(function (r) { return r.map(function (c) { c = c == null ? "" : String(c); return /[";,\\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join(";"); }).join("\\n");
    var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([t], { type: "text/csv" })); a.download = name; a.click();
  }
  function studentForm(s) {
    s = s || {};
    var h = F("FISH", inp("name", s.name, "text", "FISH"), 1) + F("Telefon raqam", inp("phone", s.phone, "tel", "+998 __ ___ __ __"), 1) +
      '<div class="two">' + F("Tug'ilgan sana", inp("birth", s.birth, "date")) + F("Jinsi", radios("gender", ["Erkak", "Ayol"], s.gender)) + "</div>" +
      F("Ota-ona raqami", inp("parent_phone", s.parent_phone, "tel", "+998")) + F("Qo'shimcha raqam", inp("extra_phone", s.extra_phone, "tel", "+998")) +
      '<div class="two">' + F("Otasi", inp("father", s.father, "text", "FISH")) + F("Onasi", inp("mother", s.mother, "text", "FISH")) + "</div>" +
      F("Manzili", inp("address", s.address)) + F("Telegram", inp("telegram", s.telegram, "text", "Foydalanuvchi nomi")) + F("Izoh", '<textarea name="note" rows="2">' + esc(s.note || "") + "</textarea>");
    if (!s.id) h += '<div class="card pad" style="background:#fafbfd"><b>+ Guruhga qo\\'shish</b>' + F("Guruhni tanlang", sel("group_id", opts(B.groups, "", "Guruhsiz", function (g) { return g.name + " \xB7 " + tName(g.teacher_id); }))) + '<div class="two">' + F("Holat", sel("status", '<option value="sinov">Sinov darsiga</option><option value="aktiv">Darhol aktiv</option>')) + F("Sana", inp("date", B.today, "date")) + "</div></div>";
    drawer(s.id ? "Talabani tahrirlash" : "Yangi talaba qo'shish", h, function (d) {
      if (s.id) d.id = s.id;
      return post("/students", d, function (j) { toast("Saqlandi"); closeDw(); STCACHE = null; if (s.id) reload(); else location.hash = "#talaba/" + j.id; });
    });
  }
  function archiveStudent(id) {
    drawer("Talabani arxivlash", '<div class="warn">Talaba barcha guruhlardan chiqariladi va arxivga o\\'tadi.</div>' + F("Sabab", sel("reason", opts(reasons("chiqdi").map(function (r) { return r.name; }), "", "Sababni tanlang")), 1) + F("Sana", inp("date", B.today, "date")), function (d) {
      if (!d.reason) return toast("Sababni tanlang", true);
      return post("/students/" + id + "/delete", d, function () { toast("Arxivlandi"); closeDw(); STCACHE = null; location.hash = "#talabalar"; });
    }, "Arxivlash");
  }
  function enrollForm(sid, done) {
    drawer("Guruhga qo'shish", F("Guruhni tanlang", sel("group_id", opts(B.groups, "", "Tanlang", function (g) { return g.name + " \xB7 " + tName(g.teacher_id) + " \xB7 " + money(g.price); })), 1) + F("Holat", radios("status", ["sinov", "aktiv"], "sinov"), 0, "Aktiv: shu sanadan boshlab oylik hisoblanadi") + F("Sana", inp("date", B.today, "date"), 1), function (d) {
      d.student_id = sid;
      return post("/enroll", d, function () { toast("Guruhga qo'shildi"); closeDw(); STCACHE = null; done(); });
    });
  }
  function payForm(sid, enrolls, done, preset) {
    preset = preset || {};
    var gl = (enrolls || []).map(function (e) { return byId(B.groups, e.group_id); }).filter(Boolean);
    var h = '<div id="pinfo"></div>' + F("Guruhni tanlang", sel("group_id", opts(gl, preset.group_id || (gl[0] && gl[0].id), gl.length ? "" : "Guruhsiz")), 1) +
      F("Summa", inp("amount", preset.amount || (gl[0] ? gl[0].price : ""), "number", "so'm", 'min="0" step="1000"'), 1) +
      F("To'lov usuli", radios("method", METHODS, "Naqd pul"), 1) + '<div class="two">' + F("Qaysi oy uchun", sel("month", monthOpts(B.today.slice(0, 7), 6, 6)), 1) + F("Sana", inp("date", B.today, "date"), 1) + "</div>" + F("Izoh", '<textarea name="note" rows="2"></textarea>');
    drawer(preset.kind === "qaytarish" ? "To'lovni qaytarish" : "To'lov qilish", h, function (d) {
      d.student_id = sid; d.amount = Number(String(d.amount).replace(/\\s/g, "")); if (preset.kind) d.kind = preset.kind;
      return post("/payments", d, function () { toast(preset.kind === "qaytarish" ? "Qaytarildi" : "To'lov qabul qilindi: " + som(d.amount)); closeDw(); STCACHE = null; done && done(); });
    }, preset.kind === "qaytarish" ? "Qaytarish" : "Saqlash");
    api("/students/" + sid).then(function (p) { var pi = $("#pinfo"); if (pi) pi.innerHTML = '<div class="formula"><b>' + esc(p.student.name) + "</b><br>Joriy balans: " + balHtml(p.balance) + " so'm" + (p.balance < 0 ? " (qarz)" : "") + "</div>"; });
  }

  // ---------- talaba profili ----------
  var STAB = "guruhlar";
  routes.talaba = function (el, args) {
    var sid = Number(args[0]);
    api("/students/" + sid).then(function (p) {
      var s = p.student;
      var left = '<div class="card pad pc"><div style="display:flex;gap:12px;align-items:center;margin-bottom:12px"><div class="ava" style="width:48px;height:48px;font-size:17px">' + esc(initials(s.name)) + '</div><div><div class="nm">' + esc(s.name) + '</div><div class="mut">ID: ' + s.id + (s.active ? "" : ' \xB7 <span class="chip r">arxivda</span>') + '</div></div><span style="flex:1"></span><button class="btn sm" id="pm">\u22EF</button></div>' +
        '<div style="display:flex;align-items:baseline;gap:8px;margin-bottom:8px"><span class="bal ' + (p.balance < 0 ? "neg" : "pos") + '">' + money(p.balance) + '</span><span class="mut">balans (so\\'m)</span></div>' +
        '<div class="formula" style="font-size:12.5px">To\\'langan: <b>' + money(p.paid) + "</b> \u2212 Hisoblangan: <b>" + money(p.charged) + "</b> = <b>" + money(p.balance) + '</b><br><a id="whyb">Qanday hisoblandi? \u2192</a></div>' +
        '<div class="row"><span class="mut">Telefon</span><b>' + esc(s.phone || "\u2014") + '</b></div><div class="row"><span class="mut">Ota-ona</span><b>' + esc(s.parent_phone || "\u2014") + '</b></div><div class="row"><span class="mut">Tug\\'ilgan sana</span><b>' + dmy(s.birth) + '</b></div><div class="row"><span class="mut">Qo\\'shilgan sana</span><b>' + dmy(s.created_at) + "</b></div>" + (s.note ? '<div class="row"><span class="mut">Izoh</span><b>' + esc(s.note) + "</b></div>" : "") +
        '<div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap"><button class="btn acc" id="pay">\u{1F4B5} To\\'lov qilish</button><button class="btn" id="edit">\u270E Tahrirlash</button><button class="btn" id="enr">+ Guruhga qo\\'shish</button></div></div>' +
        '<div class="card pad" style="margin-top:12px"><h3>Eslatma</h3>' + (p.notes.map(function (n) { return '<div class="lst"><div class="li"><span>' + esc(n.text) + '</span><small class="mut">' + dmy(n.at) + "</small></div></div>"; }).join("") || '<div class="mut">Yo\\'q</div>') + '<div style="display:flex;gap:6px;margin-top:8px"><input id="nt" placeholder="Masalan: 15-gacha to\\'laydi" style="flex:1;padding:8px;border:1px solid #d9dfe7;border-radius:9px"><button class="btn sm" id="nadd">Qo\\'shish</button></div></div>';
      var T = [["guruhlar", "Guruhlar"], ["tolovlar", "To'lovlar"], ["hisob", "Hisob-kitob"], ["chegirma", "Chegirma"], ["davomat", "Davomat"], ["tarix", "Tarix"]];
      var right = '<div class="card pad"><div class="tabs">' + T.map(function (t) { return '<a data-t="' + t[0] + '" class="' + (STAB === t[0] ? "on" : "") + '">' + t[1] + "</a>"; }).join("") + '</div><div id="tb"></div></div>';
      el.innerHTML = '<div class="ph"><a href="#talabalar">\u2190 Talabalar</a></div><div class="prof"><div>' + left + "</div>" + right + "</div>";
      var tab = function () {
        var tb = $("#tb"), h = "";
        if (STAB === "guruhlar") {
          var live = p.enrolls.filter(function (e) { return e.status !== "chiqgan"; });
          h = live.map(function (e) {
            var g = e.group || {}, st = { aktiv: ["g", "Aktiv"], sinov: ["b", "Sinov darsida"], muzlatilgan: ["y", "Muzlatilgan"] }[e.status] || ["", e.status];
            return '<div class="gcard"><div class="t"><a href="#guruh/' + g.id + '">' + esc(g.name) + '</a><button class="btn sm em" data-e="' + e.id + '">\u22EF</button></div><div class="r"><span class="mut">O\\'qituvchi</span><span>' + esc(tName(g.teacher_id)) + '</span></div><div class="r"><span class="mut">Dars kunlari</span><span>' + daysTxt(g.days) + " \xB7 " + esc(g.start_time || "") + "\u2013" + esc(g.end_time || "") + '</span></div><div class="r"><span class="mut">Holati</span><span class="chip ' + st[0] + '">' + st[1] + '</span></div><div class="r"><span class="mut">Guruhga qo\\'shilgan</span><span>' + dmy(e.joined_at) + '</span></div><div class="r"><span class="mut">Faollashtirilgan</span><span>' + dmy(e.activated_at) + '</span></div><div class="r"><span class="mut">Narx</span><span>' + som(e.price || g.price) + (e.price ? " (shaxsiy)" : "") + "</span></div>" + (e.freezes.length ? '<div class="r"><span class="mut">Muzlatish</span><span>' + e.freezes.map(function (f) { return dmy(f.from_date) + "\u2013" + (f.to_date ? dmy(f.to_date) : "\u2026"); }).join(", ") + "</span></div>" : "") + "</div>";
          }).join("") || '<div class="empty">Talaba hech qaysi guruhda emas</div>';
          var old = p.enrolls.filter(function (e) { return e.status === "chiqgan"; });
          if (old.length) h += '<h3 style="margin-top:14px">Avvalgi guruhlar</h3>' + old.map(function (e) { return '<div class="gcard mut"><b>' + esc((e.group || {}).name) + "</b> \xB7 " + dmy(e.activated_at || e.joined_at) + " \u2014 " + dmy(e.left_at) + " \xB7 " + esc(e.left_reason || "") + "</div>"; }).join("");
        } else if (STAB === "tolovlar") {
          h = '<div class="tw"><table><thead><tr><th>Sana</th><th class="num">Summa</th><th>Guruh</th><th>Oy</th><th>Usul</th><th>Hodim</th><th></th></tr></thead><tbody>' + (p.payments.map(function (x) {
            return '<tr style="' + (x.deleted_at ? "opacity:.45;text-decoration:line-through" : "") + '"><td>' + dmy(x.date) + '</td><td class="num"><b>' + (x.kind === "qaytarish" ? "\u2212" : "") + money(x.amount) + "</b></td><td>" + esc(gName(x.group_id)) + "</td><td>" + monthName(x.month) + "</td><td>" + esc(x.method) + "</td><td>" + esc(x.by_name || "") + "</td><td>" + (x.deleted_at ? '<small title="' + esc(x.deleted_reason) + '">o\\'chirilgan</small>' : '<button class="btn sm pm" data-p="' + x.id + '">\u22EF</button>') + "</td></tr>";
          }).join("") || '<tr><td colspan="7" class="empty">To\\'lov yo\\'q</td></tr>') + "</tbody></table></div>";
        } else if (STAB === "hisob") {
          h = '<div class="formula">Har oy uchun: <b>narx \xD7 talaba aktiv bo\\'lgan darslar / oydagi darslar</b>. Muzlatish, bayram, chiqish va kech kelish avtomatik hisobga olinadi.</div><div class="tw"><table><thead><tr><th>Oy</th><th>Guruh</th><th>Hisob</th><th class="num">Summa</th></tr></thead><tbody>' + (p.charges.slice().reverse().map(function (c) { return "<tr><td>" + monthName(c.month) + "</td><td>" + esc(gName(c.group_id)) + '</td><td class="mut">' + esc(c.formula) + '</td><td class="num"><b>' + money(c.amount) + "</b></td></tr>"; }).join("") || '<tr><td colspan="4" class="empty">Hali hisoblanmagan (talaba aktivlashtirilmagan)</td></tr>') + '</tbody><tfoot><tr><td colspan="3"><b>Jami hisoblangan</b></td><td class="num"><b>' + money(p.charged) + "</b></td></tr></tfoot></table></div>";
        } else if (STAB === "chegirma") {
          h = '<div style="text-align:right;margin-bottom:10px"><button class="btn" id="dadd">+ Chegirma berish</button></div><div class="tw"><table><thead><tr><th>Guruh</th><th class="num">Miqdor</th><th>Dan</th><th>Gacha</th><th>Ulushga ta\\'sir</th><th>Izoh</th><th></th></tr></thead><tbody>' + (p.discounts.map(function (d) { return "<tr><td>" + esc(gName(d.group_id)) + '</td><td class="num">' + money(d.amount) + "</td><td>" + monthName(d.from_month) + "</td><td>" + (d.to_month ? monthName(d.to_month) : "davomiy") + "</td><td>" + (d.affects_teacher ? "Ha" : "Yo'q") + "</td><td>" + esc(d.note || "") + '</td><td>' + (B.me.role === "rahbar" ? '<button class="btn sm red dd" data-d="' + d.id + '">\u2715</button>' : "") + "</td></tr>"; }).join("") || '<tr><td colspan="7" class="empty">Chegirma yo\\'q</td></tr>') + "</tbody></table></div>";
        } else if (STAB === "davomat") {
          h = '<div class="tw"><table><thead><tr><th>Sana</th><th>Guruh</th><th>Holat</th><th>Sabab</th></tr></thead><tbody>' + (p.attendance.map(function (a) { return "<tr><td>" + dmy(a.date) + "</td><td>" + esc(gName(a.group_id)) + '</td><td><span class="chip ' + (a.status === "keldi" ? "g" : a.status === "kechikdi" ? "y" : "r") + '">' + a.status + "</span></td><td>" + esc(a.reason || "") + "</td></tr>"; }).join("") || '<tr><td colspan="4" class="empty">Davomat yo\\'q</td></tr>') + "</tbody></table></div>";
        } else {
          h = '<div class="tw"><table><tbody>' + (p.history.map(function (x) { return "<tr><td>" + esc(x.event) + '</td><td class="mut">' + esc(x.group_id ? gName(x.group_id) : "") + '</td><td class="mut">' + esc(x.by_name || "") + '</td><td class="mut num">' + String(x.at).slice(0, 16).replace("T", " ") + "</td></tr>"; }).join("") || '<tr><td class="empty">Tarix bo\\'sh</td></tr>') + "</tbody></table></div>";
        }
        tb.innerHTML = h;
        el.querySelectorAll(".tabs a").forEach(function (a) { a.onclick = function () { STAB = a.dataset.t; el.querySelectorAll(".tabs a").forEach(function (x) { x.classList.toggle("on", x === a); }); tab(); }; });
        tb.querySelectorAll(".em").forEach(function (b) { b.onclick = function (e) { var en = byId(p.enrolls, b.dataset.e); enrollMenu(e, en, s, reload); }; });
        tb.querySelectorAll(".pm").forEach(function (b) { b.onclick = function (e) { var x = byId(p.payments, b.dataset.p); payMenu(e, x, reload); }; });
        var da = $("#dadd"); if (da) da.onclick = function () { discountForm(p, reload); };
        tb.querySelectorAll(".dd").forEach(function (b) { b.onclick = function () { if (confirmBox("Chegirma o'chirilsinmi?")) post("/discounts/" + b.dataset.d + "/delete", {}, function () { toast("O'chirildi"); reload(); }); }; });
      };
      tab();
      $("#pay").onclick = function () { payForm(sid, p.enrolls.filter(function (e) { return e.status !== "chiqgan"; }), reload); };
      $("#edit").onclick = function () { studentForm(s); };
      $("#enr").onclick = function () { enrollForm(sid, reload); };
      $("#whyb").onclick = function () { STAB = "hisob"; tab(); el.querySelectorAll(".tabs a").forEach(function (x) { x.classList.toggle("on", x.dataset.t === "hisob"); }); };
      $("#nadd").onclick = function () { var v = $("#nt").value.trim(); if (v) post("/students/" + sid + "/note", { text: v }, function () { reload(); }); };
      $("#pm").onclick = function (e) { menu(e, [{ t: "To'lovni qaytarish", f: function () { payForm(sid, p.enrolls, reload, { kind: "qaytarish", amount: "" }); } }, s.active ? { t: "Arxivlash", red: 1, f: function () { archiveStudent(sid); } } : { t: "Arxivdan tiklash", f: function () { post("/students/" + sid + "/restore", {}, reload); } }]); };
    }).catch(function (e) { el.innerHTML = '<div class="empty">' + esc(e.message) + "</div>"; });
  };
  function enrollMenu(ev, e, s, done) {
    var it = [{ t: "To'lov qilish", f: function () { payForm(s.id || e.student_id, [e], done); } }];
    if (e.status === "sinov") it.push({ t: "Faollashtirish", f: function () { dateAct("Faollashtirish", "/enroll/" + e.id + "/activate", "Shu sanadan boshlab oylik hisoblanadi", done); } });
    if (e.status === "aktiv") it.push({ t: "Muzlatish", f: function () { freezeForm(e, done); } });
    if (e.status === "muzlatilgan") it.push({ t: "Muzlatishdan chiqarish", f: function () { dateAct("Muzlatishdan chiqarish", "/enroll/" + e.id + "/unfreeze", "Shu sanadan yana hisoblanadi", done); } });
    if (e.status !== "sinov") it.push({ t: "Sinov darsiga qaytarish", f: function () { if (confirmBox("Sinovga qaytarilsinmi? Faollashtirish sanasi o'chadi.")) post("/enroll/" + e.id + "/trial", {}, done); } });
    it.push({ t: "Boshqa guruhga o'tkazish", f: function () { transferForm(e, done); } });
    it.push({ t: "Chegirma berish", f: function () { discountForm({ enrolls: [e] }, done); } });
    it.push({ t: "Shaxsiy narx", f: function () { drawer("Shaxsiy narx", F("Oylik narx (bo'sh = guruh narxi)", inp("price", e.price || "", "number", "so'm")), function (d) { return post("/enroll/" + e.id + "/price", d, function () { closeDw(); done(); }); }); } });
    it.push({ t: "Sanalarni tahrirlash", f: function () { drawer("Sanalar", F("Faollashtirilgan sana", inp("activated_at", e.activated_at || "", "date")) + F("Chiqish sanasi", inp("left_at", e.left_at || "", "date")) + '<div class="warn">Sanalar o\\'zgarsa, balans avtomatik qayta hisoblanadi.</div>', function (d) { return post("/enroll/" + e.id + "/dates", d, function () { closeDw(); done(); }); }); } });
    it.push({ t: "Guruhdan chiqarish", red: 1, f: function () { leaveForm(e, done); } });
    menu(ev, it);
  }
  function dateAct(title, path, hint, done) { drawer(title, F("Sana", inp("date", B.today, "date"), 1, hint), function (d) { return post(path, d, function () { toast("Saqlandi"); closeDw(); done(); }); }); }
  function freezeForm(e, done) { drawer("Muzlatish", F("Sababi", sel("reason", opts(reasons("muzlatish").map(function (r) { return r.name; }), "", "Tanlang")), 1) + '<div class="two">' + F("Dan", inp("date", B.today, "date"), 1) + F("Gacha (ixtiyoriy)", inp("to_date", "", "date")) + "</div>" + '<div class="formula">Muzlatilgan kunlardagi darslar uchun pul yechilmaydi.</div>', function (d) { return post("/enroll/" + e.id + "/freeze", d, function () { toast("Muzlatildi"); closeDw(); done(); }); }); }
  function leaveForm(e, done) { drawer("Guruhdan chiqarish", F("Sababi", sel("reason", opts(reasons("chiqdi").map(function (r) { return r.name; }), "", "Sababni tanlang")), 1) + F("Chiqish sanasi", inp("date", B.today, "date"), 1, "Shu sanadan keyingi darslar uchun pul yechilmaydi"), function (d) { return post("/enroll/" + e.id + "/leave", d, function () { toast("Guruhdan chiqarildi"); closeDw(); done(); }); }, "Chiqarish"); }
  function transferForm(e, done) { drawer("Boshqa guruhga o'tkazish", F("Yangi guruh", sel("group_id", opts(B.groups.filter(function (g) { return g.id !== e.group_id; }), "", "Tanlang")), 1) + F("Sana", inp("date", B.today, "date"), 1) + '<div class="f"><label><input type="checkbox" name="keep" style="width:auto"> Eski guruhda ham saqlab qolish</label></div>', function (d) { return post("/enroll/" + e.id + "/transfer", d, function () { toast("O'tkazildi"); closeDw(); done(); }); }); }
  function discountForm(p, done) {
    var en = (p.enrolls || []).filter(function (e) { return e.status !== "chiqgan"; });
    drawer("Chegirma berish", F("Guruh", sel("enroll_id", opts(en, en[0] && en[0].id, "", function (e) { return gName(e.group_id); })), 1) + F("Miqdori (oyiga, so'm)", inp("amount", "", "number", "so'm"), 1) + '<div class="two">' + F("Boshlanish oyi", sel("from_month", monthOpts(B.today.slice(0, 7), 2, 12)), 1) + F("Tugash oyi", sel("to_month", '<option value="">Davomiy</option>' + monthOpts("", 0, 12))) + "</div>" + '<div class="f"><label><input type="checkbox" name="affects_teacher" style="width:auto"> Chegirma o\\'qituvchi ulushiga ta\\'sir qilsin</label></div>' + F("Izoh / sabab", inp("note")), function (d) { return post("/discounts", d, function () { toast("Chegirma qo'shildi"); closeDw(); done(); }); });
  }
  function payMenu(ev, x, done) {
    var it = [{ t: "Chek", f: function () { receipt(x); } }];
    if (B.me.role === "rahbar") it.push({ t: "Tahrirlash", f: function () { drawer("To'lovni tahrirlash", F("Summa", inp("amount", x.amount, "number"), 1) + F("Qaysi oy uchun", sel("month", monthOpts(x.month, 12, 6))) + F("Usul", radios("method", METHODS, x.method)) + F("Izoh", inp("note", x.note)), function (d) { return post("/payments/" + x.id + "/edit", d, function () { closeDw(); done(); }); }); } });
    it.push({ t: "O'chirish (arxivga)", red: 1, f: function () { drawer("To'lovni o'chirish", '<div class="warn">' + som(x.amount) + " \xB7 " + dmy(x.date) + "</div>" + F("Sabab", sel("reason", opts(reasons("tolov_ochirish").map(function (r) { return r.name; }), "", "Tanlang")), 1) + F("Izoh", inp("extra")), function (d) { if (!d.reason) return toast("Sababni tanlang", true); d.reason = d.reason + (d.extra ? ": " + d.extra : ""); return post("/payments/" + x.id + "/delete", d, function () { toast("O'chirildi"); closeDw(); done(); }); }, "O'chirish"); } });
    menu(ev, it);
  }
  function receipt(x) {
    var w = window.open("", "_blank", "width=380,height=560");
    if (!w) return toast("Chek oynasi ochilmadi", true);
    w.document.write('<html><body style="font-family:monospace;padding:16px;width:300px"><h3 style="text-align:center">ILMZOR o\\'quv markazi</h3><hr>Sana: ' + dmy(x.date) + "<br>Talaba: " + esc(x.student || "") + "<br>Guruh: " + esc(gName(x.group_id)) + "<br>Oy: " + monthName(x.month) + "<br>Usul: " + esc(x.method) + "<hr><b>Summa: " + som(x.amount) + '</b><hr><p style="text-align:center">Rahmat!</p><script>print()<\\/script></body></html>');
  }

  // ================= GURUHLAR =================
  var GF = { q: "", course: "", teacher: "", room: "", days: "" };
  routes.guruhlar = function (el) {
    api("/groups").then(function (j) {
      var draw = function () {
        var rows = j.groups.filter(function (g) {
          return (!GF.q || g.name.toLowerCase().indexOf(GF.q.toLowerCase()) >= 0) && (!GF.course || g.course_id == GF.course) && (!GF.teacher || g.teacher_id == GF.teacher) && (!GF.room || g.room_id == GF.room) && (!GF.days || (GF.days === "juft" ? isJuft(g.days) : GF.days === "toq" ? g.days === "1,3,5" : (GF.days === "tong" ? g.start_time < "12:00" : g.start_time >= "12:00")));
        });
        var staff = B.me.role !== "teacher";
        var h = '<div class="ph"><h1>' + (staff ? "Guruhlar" : "Guruhlarim") + '</h1><span class="cnt">' + j.groups.length + " ta guruh</span><span class=\\"sp\\"></span>" + (staff ? '<button class="btn" id="xls">\u2B73 Excel</button><button class="btn pri" id="add">+ Yangi guruh qo\\'shish</button>' : "") + "</div>";
        h += '<div class="card">' + (staff ? '<div class="filters"><input id="gq" placeholder="Guruh nomi" value="' + esc(GF.q) + '"><select id="gc">' + opts(B.courses, GF.course, "Kurs bo'yicha") + '</select><select id="gt">' + opts(B.teachers, GF.teacher, "O'qituvchi bo'yicha") + '</select><select id="gr">' + opts(B.rooms, GF.room, "Xona bo'yicha") + '</select><select id="gd">' + opts([{ id: "toq", name: "Toq kunlar" }, { id: "juft", name: "Juft kunlar" }, { id: "tong", name: "Tushlikkacha" }, { id: "kech", name: "Tushlikdan so'ng" }], GF.days, "Dars vaqti") + "</select></div>" : "") +
          '<div class="tw"><table><thead><tr><th>#</th><th>Guruh</th><th>O\\'quvchilar</th><th>Kurs / xona</th><th>Jadval</th><th>O\\'qituvchi</th><th class="num">Narx</th>' + (staff ? "<th></th>" : "") + "</tr></thead><tbody>" +
          (rows.map(function (g, i) {
            return '<tr class="click" data-id="' + g.id + '"><td class="mut">' + (i + 1) + "</td><td><b>" + esc(g.name) + "</b></td><td><b>" + (g.counts.aktiv || 0) + '</b><br><small class="mut">' + (g.counts.sinov || 0) + " sinovda" + (g.counts.muzlatilgan ? " \xB7 " + g.counts.muzlatilgan + " muzlatilgan" : "") + "</small></td><td>" + esc(g.course || "") + '<br><small class="mut">' + esc(g.room || "") + "</small></td><td>" + String(g.days || "").split(",").filter(Boolean).map(function (d) { return '<span class="chip">' + KUNF[d] + "</span>"; }).join("") + '<br><small class="mut">' + esc(g.start_time || "") + " \u2013 " + esc(g.end_time || "") + "</small></td><td>" + esc(g.teacher || "") + ' <span class="chip g">' + (g.teacher_salary_type === "foiz" ? g.teacher_salary_value + "%" : money(g.teacher_salary_value)) + '</span></td><td class="num">' + som(g.price) + "</td>" + (staff ? '<td><button class="btn sm m" data-id="' + g.id + '">\u22EF</button></td>' : "") + "</tr>";
          }).join("") || '<tr><td colspan="8" class="empty">Guruh yo\\'q</td></tr>') + "</tbody></table></div></div>";
        el.innerHTML = h;
        if (staff) {
          [["gq", "q"], ["gc", "course"], ["gt", "teacher"], ["gr", "room"], ["gd", "days"]].forEach(function (x) { var e = $("#" + x[0]); e.oninput = e.onchange = debounce(function () { GF[x[1]] = e.value; draw(); var n = $("#" + x[0]); if (e.tagName === "INPUT") { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }, e.tagName === "INPUT" ? 300 : 0); });
          $("#add").onclick = function () { groupForm(); };
          $("#xls").onclick = function () { csv("guruhlar.csv", [["Guruh", "Aktiv", "Sinov", "Kurs", "Xona", "Kunlar", "Vaqt", "O'qituvchi", "Narx"]].concat(rows.map(function (g) { return [g.name, g.counts.aktiv, g.counts.sinov, g.course, g.room, daysTxt(g.days), g.start_time + "-" + g.end_time, g.teacher, g.price]; }))); };
          el.querySelectorAll(".m").forEach(function (b) { b.onclick = function (e) { var g = byId(j.groups, b.dataset.id); menu(e, [{ t: "Tahrirlash", f: function () { groupForm(g); } }, B.me.role === "rahbar" ? { t: "O'chirish (arxivga)", red: 1, f: function () { drawer("Guruhni arxivlash", F("Sabab", inp("reason"), 1), function (d) { return post("/groups/" + g.id + "/delete", d, function () { toast("Arxivlandi"); closeDw(); refreshBoot().then(reload); }); }, "Arxivlash"); } } : null]); }; });
        }
        el.querySelectorAll("tr.click").forEach(function (tr) { tr.onclick = function (e) { if (e.target.closest(".m")) return; location.hash = "#guruh/" + tr.dataset.id; }; });
      };
      draw();
    }).catch(function (e) { el.innerHTML = '<div class="empty">' + esc(e.message) + "</div>"; });
  };
  function groupForm(g) {
    g = g || { teacher_salary_type: "foiz", teacher_salary_value: 50, start_date: B.today, mode: "offline" };
    var ds = String(g.days || "").split(",");
    var h = F("Guruh nomi", inp("name", g.name, "text", "Masalan: 203-MATEM JUFT |3-4-5-SINF|13-30| ABDURAXMON"), 1) +
      '<div class="two">' + F("Kurs", sel("course_id", opts(B.courses, g.course_id, "Kursni tanlang"), 'id="gcourse"'), 1) + F("Guruh narxi", inp("price", g.price, "number", "so'm", 'id="gprice"'), 1) + "</div>" +
      F("Dars kunlari", '<div class="days">' + [1, 2, 3, 4, 5, 6, 7].map(function (d) { return '<label><input type="checkbox" name="days" data-multi="1" value="' + d + '"' + (ds.indexOf(String(d)) >= 0 ? " checked" : "") + ">" + KUNF[d] + "</label>"; }).join("") + '</div><div style="margin-top:6px;display:flex;gap:6px"><button type="button" class="btn sm" id="dtoq">Toq kunlar</button><button type="button" class="btn sm" id="djuft">Juft kunlar</button></div>', 1) +
      '<div class="two">' + F("Boshlanish vaqti", inp("start_time", g.start_time, "time"), 1) + F("Tugash vaqti", inp("end_time", g.end_time, "time")) + "</div>" +
      '<div class="two">' + F("Xona", sel("room_id", opts(B.rooms, g.room_id, "Xonani tanlang")), 1) + F("Boshlanish sanasi", inp("start_date", g.start_date, "date"), 1) + "</div>" +
      F("O'qituvchi", sel("teacher_id", opts(B.teachers, g.teacher_id, "O'qituvchini tanlang")), 1) +
      '<div class="two">' + F("O'qituvchi maoshi", inp("teacher_salary_value", g.teacher_salary_value, "number"), 1) + F("Maosh turi", sel("teacher_salary_type", opts([{ id: "foiz", name: "Foiz (%)" }, { id: "summa", name: "Summa (oyiga)" }, { id: "soni", name: "O'quvchi soni bo'yicha" }], g.teacher_salary_type)), 1) + "</div>" +
      F("Tugash sanasi (ixtiyoriy)", inp("end_date", g.end_date, "date")) + F("Format", radios("mode", ["offline", "online"], g.mode || "offline")) + F("Telegram Chat ID", inp("chat_id", g.chat_id)) + F("Izoh", '<textarea name="note" rows="2">' + esc(g.note || "") + "</textarea>");
    drawer(g.id ? "Guruhni tahrirlash" : "Yangi guruh qo'shish", h, function (d) {
      d.days = (d.days || []).join(","); if (g.id) d.id = g.id;
      if (d.start_time && !d.end_time) { var p = d.start_time.split(":").map(Number), x = p[0] * 60 + p[1] + 90; d.end_time = String(Math.floor(x / 60)).padStart(2, "0") + ":" + String(x % 60).padStart(2, "0"); }
      return post("/groups", d, function () { toast("Saqlandi"); closeDw(); refreshBoot().then(reload); });
    });
    var setD = function (a) { document.querySelectorAll('#dwc input[name=days]').forEach(function (c) { c.checked = a.indexOf(Number(c.value)) >= 0; }); };
    $("#dtoq").onclick = function () { setD([1, 3, 5]); }; $("#djuft").onclick = function () { setD([2, 4, 6]); };
    $("#gcourse").onchange = function () { var c = byId(B.courses, this.value); if (c && !$("#gprice").value) $("#gprice").value = c.price; };
  }

  // ---------- guruh sahifasi ----------
  var GTAB = "davomat", GMONTH = null;
  routes.guruh = function (el, args) {
    var gid = Number(args[0]);
    var m = GMONTH || B.today.slice(0, 7);
    api("/groups/" + gid + "?month=" + m).then(function (d) {
      var g = d.group, staff = B.me.role !== "teacher";
      var live = d.students.filter(function (s) { return s.status !== "chiqgan" && (!s.left_at || s.left_at > B.today); });
      var color = function (s) { return s.balance != null && s.balance < 0 ? "#e04848" : s.status === "sinov" ? "#3c6fe0" : s.status === "muzlatilgan" ? "#e8a400" : "#0e223a"; };
      var left = '<div class="card pad pc"><div style="display:flex;justify-content:space-between;gap:8px"><div class="nm">' + esc(g.name) + "</div>" + (staff ? '<button class="btn sm" id="gm">\u22EF</button>' : "") + "</div>" +
        '<div class="row"><span class="mut">O\\'qituvchi</span><b>' + esc(g.teacher || "") + '</b></div><div class="row"><span class="mut">Narx</span><b>' + som(g.price) + '</b></div><div class="row"><span class="mut">Vaqt</span><b>' + esc(g.start_time || "") + " \u2013 " + esc(g.end_time || "") + '</b></div><div class="row"><span class="mut">Kurs</span><b>' + esc(g.course || "") + '</b></div><div class="row"><span class="mut">Xona</span><b>' + esc(g.room || "") + '</b></div><div class="row"><span class="mut">Boshlanish sanasi</span><b>' + dmy(g.start_date) + '</b></div><div class="row"><span class="mut">O\\'tilgan darslar</span><b>' + g.passed + '</b></div><div class="row"><span class="mut">Dars kunlari</span><b>' + String(g.days || "").split(",").filter(Boolean).map(function (x) { return KUNF[x]; }).join(", ") + "</b></div>" +
        '<div style="display:flex;gap:10px;flex-wrap:wrap;font-size:12px;margin:12px 0 6px"><span><i class="dot" style="background:#e04848"></i>Qarzdor</span><span><i class="dot" style="background:#3c6fe0"></i>Sinov darsida</span><span><i class="dot" style="background:#0e223a"></i>Faol</span><span><i class="dot" style="background:#e8a400"></i>Muzlatilgan</span></div>' +
        '<div class="lst">' + (live.map(function (s, i) { return '<div class="li"><span><i class="dot" style="background:' + color(s) + '"></i>' + (i + 1) + ". " + (staff ? '<a href="#talaba/' + s.student_id + '">' + esc(s.name) + "</a>" : esc(s.name)) + "</span><span>" + (staff && s.balance != null ? '<small class="' + (s.balance < 0 ? "neg" : "mut") + '">' + money(s.balance) + "</small> " : "") + (staff ? '<button class="btn sm sm2" data-e="' + s.id + '">\u22EE</button>' : "") + "</span></div>"; }).join("") || '<div class="mut">Talaba yo\\'q</div>') + "</div>" +
        (staff ? '<button class="btn" style="margin-top:10px;width:100%" id="gadd">+ Talaba qo\\'shish</button>' : "") + "</div>";
      var right = '<div class="card pad"><div class="tabs"><a data-t="davomat" class="' + (GTAB === "davomat" ? "on" : "") + '">Davomat</a>' + (staff ? '<a data-t="tolov" class="' + (GTAB === "tolov" ? "on" : "") + '">To\\'lovlar (oy)</a>' : "") + '</div><div style="display:flex;gap:8px;align-items:center;margin-bottom:10px;flex-wrap:wrap"><button class="btn sm" id="mp">\u2039</button><b>' + monthName(m) + '</b><button class="btn sm" id="mn">\u203A</button><span style="flex:1"></span><span class="mut" style="font-size:12px">\u2713 keldi \xB7 \u2717 kelmadi \xB7 \u23F1 kechikdi \u2014 katakni bosing</span></div><div id="gtb"></div></div>';
      el.innerHTML = '<div class="ph"><a href="#guruhlar">\u2190 Guruhlar</a></div><div class="prof"><div>' + left + "</div>" + right + "</div>";
      var attMap = {}; d.attendance.forEach(function (a) { attMap[a.student_id + "|" + a.date] = a; });
      var chg = {}; d.changes.forEach(function (c) { chg[c.date] = c.type; });
      var drawAtt = function () {
        var tb = $("#gtb");
        if (GTAB === "tolov") {
          tb.innerHTML = '<div class="mut">Yuklanmoqda\u2026</div>';
          api("/payments?month=" + m + "&group=" + gid).then(function (pj) { tb.innerHTML = '<div class="formula">' + monthName(m) + " uchun to'langan: <b>" + som(pj.total) + "</b> \xB7 " + pj.count + ' ta to\\'lov</div><div class="tw"><table><thead><tr><th>Sana</th><th>Talaba</th><th class="num">Summa</th><th>Usul</th></tr></thead><tbody>' + (pj.payments.map(function (x) { return "<tr><td>" + dmy(x.date) + "</td><td>" + esc(x.student) + '</td><td class="num">' + money(x.amount) + "</td><td>" + esc(x.method) + "</td></tr>"; }).join("") || '<tr><td colspan="4" class="empty">Bu oy uchun to\\'lov yo\\'q</td></tr>') + "</tbody></table></div>"; });
          return;
        }
        var dates = d.dates.slice();
        Object.keys(chg).forEach(function (x) { if (chg[x] === "cancel" && dates.indexOf(x) < 0) dates.push(x); });
        dates.sort();
        if (!dates.length) { tb.innerHTML = '<div class="empty">Bu oyda dars yo\\'q</div>'; return; }
        var h = '<div class="tw"><table class="att"><thead><tr><th style="text-align:left">Talabalar</th>' + dates.map(function (x) { var c = chg[x] === "cancel"; return '<th class="' + (c ? "cancel" : "") + '" title="' + (c ? "Dars qoldirilgan" : KUNF[new Date(x + "T00:00:00Z").getUTCDay() || 7]) + '">' + x.slice(8) + "<br>" + OY[Number(x.slice(5, 7)) - 1].slice(0, 3).toLowerCase() + (staff ? '<br><a class="lm" data-d="' + x + '" style="font-size:10px">\u22EF</a>' : "") + "</th>"; }).join("") + "</tr></thead><tbody>";
        h += live.map(function (s) {
          return '<tr><td class="nm"><i class="dot" style="background:' + color(s) + '"></i>' + esc(s.name) + "</td>" + dates.map(function (x) {
            var a = attMap[s.student_id + "|" + x], cancelled = chg[x] === "cancel";
            var notYet = (s.joined_at && x < s.joined_at) || x > B.today || cancelled;
            var cls = a ? (a.status === "keldi" ? "k" : a.status === "kelmadi" ? "x" : "l") : "";
            var sym = a ? (a.status === "keldi" ? "\u2713" : a.status === "kelmadi" ? "\u2717" : "\u23F1") : "";
            return '<td><span class="cell ' + cls + (notYet ? " na" : "") + '" data-s="' + s.student_id + '" data-d="' + x + '" title="' + esc(a && a.reason ? a.reason : "") + '">' + sym + "</span></td>";
          }).join("") + "</tr>";
        }).join("");
        h += "</tbody></table></div>";
        tb.innerHTML = h;
        tb.querySelectorAll(".cell:not(.na)").forEach(function (c) {
          c.onclick = function () {
            var key = c.dataset.s + "|" + c.dataset.d, a = attMap[key], next = !a ? "keldi" : a.status === "keldi" ? "kelmadi" : a.status === "kelmadi" ? "kechikdi" : "";
            var save = function (reason) {
              api("/groups/" + gid + "/attendance", { date: c.dataset.d, student_id: Number(c.dataset.s), status: next, reason: reason || null }).then(function () { if (next) attMap[key] = { status: next, reason: reason }; else delete attMap[key]; drawAtt(); }).catch(function (e) { toast(e.message, true); });
            };
            if (next === "kelmadi") {
              drawer("Kelmaganlik sababi", F("Sabab", sel("reason", opts(reasons("kelmadi").map(function (r) { return r.name; }), "", "Sababni tanlang"))) + '<div class="hint">Sababsiz qoldirsangiz ham bo\\'ladi.</div>', function (dd) { closeDw(); save(dd.reason); });
            } else save();
          };
        });
        tb.querySelectorAll(".lm").forEach(function (a) {
          a.onclick = function (e) {
            var x = a.dataset.d, c = chg[x];
            menu(e, [{ t: "Hammasi keldi deb belgilash", f: function () { if (x > B.today) return toast("Kelajakdagi dars", true); api("/groups/" + gid + "/attendance", { date: x, items: live.filter(function (s) { return !s.joined_at || x >= s.joined_at; }).map(function (s) { return { student_id: s.student_id, status: "keldi" }; }) }).then(function () { reload(); }); } },
              c === "cancel" ? { t: "Darsni qaytarish", f: function () { post("/groups/" + gid + "/lesson", { date: x, type: "reset" }, reload); } } : { t: "Darsni qoldirish (pul yechilmaydi)", red: 1, f: function () { if (confirmBox(dmy(x) + " darsi qoldirilsinmi? Bu dars oylik hisobidan chiqadi.")) post("/groups/" + gid + "/lesson", { date: x, type: "cancel" }, reload); } }]);
          };
        });
      };
      drawAtt();
      el.querySelectorAll(".tabs a").forEach(function (a) { a.onclick = function () { GTAB = a.dataset.t; el.querySelectorAll(".tabs a").forEach(function (x) { x.classList.toggle("on", x === a); }); drawAtt(); }; });
      $("#mp").onclick = function () { GMONTH = addM(m, -1); reload(); };
      $("#mn").onclick = function () { GMONTH = addM(m, 1); reload(); };
      if (staff) {
        $("#gadd").onclick = function () { addToGroup(g, reload); };
        $("#gm").onclick = function (e) {
          menu(e, [{ t: "Tahrirlash", f: function () { groupForm(g); } }, { t: "Qo'shimcha dars belgilash", f: function () { drawer("Qo'shimcha dars", F("Sana", inp("date", B.today, "date"), 1, "Bu dars ham oylik hisobiga kiradi"), function (dd) { return post("/groups/" + gid + "/lesson", { date: dd.date, type: "extra" }, function () { closeDw(); reload(); }); }); } }, { t: "Barcha sinovdagilarni faollashtirish", f: function () { var tr = live.filter(function (s) { return s.status === "sinov"; }); if (!tr.length) return toast("Sinovdagi talaba yo'q"); drawer("Faollashtirish", "<p>" + tr.length + " ta talaba faollashtiriladi.</p>" + F("Sana", inp("date", B.today, "date"), 1), function (dd) { return Promise.all(tr.map(function (s) { return api("/enroll/" + s.id + "/activate", dd); })).then(function () { closeDw(); reload(); }); }); } }]);
        };
        el.querySelectorAll(".sm2").forEach(function (b) { b.onclick = function (e) { var s = byId(d.students, b.dataset.e); enrollMenu(e, s, { id: s.student_id }, reload); }; });
      }
    }).catch(function (e) { el.innerHTML = '<div class="empty">' + esc(e.message) + "</div>"; });
  };
  function addToGroup(g, done) {
    var list = STCACHE;
    var go = function (list) {
      drawer("Guruhga talaba qo'shish", '<div class="f"><label>Talaba</label><input id="stq" placeholder="Ism yoki telefon"><div id="stl" class="lst" style="max-height:220px;overflow:auto;margin-top:6px"></div><input type="hidden" name="student_id" id="stid"></div>' + F("Holat", radios("status", ["sinov", "aktiv"], "sinov")) + F("Sana", inp("date", B.today, "date"), 1) + '<div class="hint">Ro\\'yxatda yo\\'q bo\\'lsa \u2014 avval Talabalar bo\\'limida yangi talaba qo\\'shing.</div>', function (d) {
        if (!d.student_id) return toast("Talabani tanlang", true);
        d.group_id = g.id; return post("/enroll", d, function () { toast("Qo'shildi"); closeDw(); STCACHE = null; done(); });
      });
      var q = $("#stq"), l = $("#stl");
      var f = function () { var v = q.value.toLowerCase(), dig = v.replace(/\\D/g, ""); l.innerHTML = list.filter(function (s) { return !v || s.name.toLowerCase().indexOf(v) >= 0 || (dig.length > 2 && String(s.phone).replace(/\\D/g, "").indexOf(dig) >= 0); }).slice(0, 30).map(function (s) { return '<div class="li" style="cursor:pointer" data-id="' + s.id + '"><span>' + esc(s.name) + '</span><small class="mut">' + esc(s.phone || "") + "</small></div>"; }).join(""); l.querySelectorAll(".li").forEach(function (x) { x.onclick = function () { $("#stid").value = x.dataset.id; q.value = x.textContent; l.innerHTML = ""; }; }); };
      q.oninput = f; f();
    };
    if (list) go(list); else api("/students").then(function (j) { STCACHE = j.students; go(STCACHE); });
  }

  // ================= O'QITUVCHILAR =================
  routes.oqituvchilar = function (el) {
    api("/teachers").then(function (j) {
      var h = '<div class="ph"><h1>O\\'qituvchilar ro\\'yxati</h1><span class="cnt">' + j.teachers.length + ' o\\'qituvchi</span><span class="sp"></span>' + (B.me.role === "rahbar" ? '<button class="btn pri" id="add">+ Yangi o\\'qituvchi qo\\'shish</button>' : "") + "</div>";
      h += '<div class="card"><div class="tw"><table><thead><tr><th>#</th><th>O\\'qituvchi</th><th>Telefon</th><th>Guruh</th><th class="num">O\\'quvchi</th><th>Ish haqi</th><th></th></tr></thead><tbody>' + j.teachers.map(function (t, i) { return '<tr class="click" data-id="' + t.id + '"><td class="mut">' + (i + 1) + '</td><td><div style="display:flex;align-items:center;gap:8px"><span class="ava" style="width:30px;height:30px;font-size:12px">' + esc(initials(t.name)) + "</span><b>" + esc(t.name) + "</b></div></td><td>" + esc(t.phone || "") + '</td><td><span class="chip">' + t.groups + ' ta guruh</span></td><td class="num">' + t.students + "</td><td>" + (t.salary_type === "foiz" ? t.salary_value + " [Foiz]" : money(t.salary_value) + " [" + t.salary_type + "]") + '</td><td>' + (B.me.role === "rahbar" ? '<button class="btn sm m" data-id="' + t.id + '">\u22EE</button>' : "") + "</td></tr>"; }).join("") + "</tbody></table></div></div>";
      el.innerHTML = h;
      var add = $("#add"); if (add) add.onclick = function () { teacherForm(); };
      el.querySelectorAll("tr.click").forEach(function (tr) { tr.onclick = function (e) { if (e.target.closest(".m")) return; location.hash = "#oqituvchi/" + tr.dataset.id; }; });
      el.querySelectorAll(".m").forEach(function (b) { b.onclick = function (e) { var t = byId(j.teachers, b.dataset.id); menu(e, [{ t: "Tahrirlash", f: function () { teacherForm(t); } }]); }; });
    }).catch(function (e) { el.innerHTML = '<div class="empty">' + esc(e.message) + "</div>"; });
  };
  function teacherForm(t) {
    t = t || { salary_type: "foiz", salary_value: 50 };
    drawer(t.id ? "O'qituvchini tahrirlash" : "Yangi o'qituvchi qo'shish", F("FISH", inp("name", t.name), 1) + F("Telefon raqam", inp("phone", t.phone, "tel", "+998"), 1, "O'qituvchi shu raqam bilan tizimga kiradi") + F(t.id ? "Yangi parol (o'zgartirish uchun)" : "Parol", inp("password", "", "text"), !t.id) + '<div class="two">' + F("Jinsi", radios("gender", ["Erkak", "Ayol"], t.gender)) + F("Tug'ilgan sana", inp("birth", t.birth, "date")) + "</div>" + '<div class="two">' + F("Ish haqi (standart)", inp("salary_value", t.salary_value, "number"), 1) + F("Maosh turi", sel("salary_type", opts([{ id: "foiz", name: "Foiz" }, { id: "summa", name: "Summa" }, { id: "soni", name: "O'quvchi soni" }], t.salary_type)), 1) + "</div>" + F("Telegram", inp("tg", t.tg)) + F("Izoh", inp("note", t.note)), function (d) {
      if (t.id) d.id = t.id; return post("/teachers", d, function () { toast("Saqlandi"); closeDw(); refreshBoot().then(reload); });
    });
  }
  var TMONTH = null;
  routes.oqituvchi = function (el, args) { teacherPage(el, Number(args[0])); };
  routes.mening = function (el) { teacherPage(el, B.me.teacher_id); };
  function teacherPage(el, tid) {
    var m = TMONTH || B.today.slice(0, 7);
    api("/teachers/" + tid + "?month=" + m).then(function (d) {
      var t = d.teacher, boss = B.me.role === "rahbar";
      var K = function (l, v, s) { return '<div class="kpi"><div class="l">' + l + '</div><div class="v">' + v + '</div><span class="d mut">' + (s || "") + "</span></div>"; };
      var h = '<div class="ph">' + (B.me.role !== "teacher" ? '<a href="#oqituvchilar">\u2190 O\\'qituvchilar</a>' : "") + '</div><div class="card pad" style="margin-bottom:12px;display:flex;gap:14px;align-items:center;flex-wrap:wrap"><span class="ava" style="width:52px;height:52px;font-size:18px">' + esc(initials(t.name)) + '</span><div><div style="font-size:19px;font-weight:800">' + esc(t.name) + '</div><div class="mut">' + esc(t.phone || "") + " \xB7 " + d.groups.length + ' ta guruh</div></div><span style="flex:1"></span><button class="btn sm" id="tp">\u2039</button><b>' + monthName(m) + '</b><button class="btn sm" id="tn">\u203A</button>' + (boss ? '<button class="btn acc" id="pay">\u{1F4B5} Ish haqi to\\'lash</button><button class="btn" id="bon">\xB1 Bonus / jarima</button>' : "") + "</div>";
      h += '<div class="kpis">' + K("O'quvchilar soni", d.students, d.groups.length + " ta guruh") + K("Davomat", d.attendance == null ? "\u2014" : d.attendance + "%", monthName(m)) + K("Hisoblangan ish haqi", money(d.salary.total), monthName(m)) + K("Bonus / jarima", money(d.bonusSum)) + K("To'lanishi kerak", money(d.payable)) + K("Shu oy uchun to'langan", money(d.paidThisMonth), d.payable - d.paidThisMonth > 0 ? "qoldiq: " + money(d.payable - d.paidThisMonth) : "") + "</div>";
      h += '<div class="card pad" style="margin-bottom:12px"><h3>Ish haqi hisobi \u2014 ' + monthName(m) + '</h3><div class="formula">Guruh to\\'lovlari \xABqaysi oy uchun\xBB to\\'langaniga qarab hisoblanadi.</div><div class="tw"><table><thead><tr><th>Guruh</th><th>Turi</th><th>Hisob</th><th class="num">Ish haqi</th></tr></thead><tbody>' + d.salary.rows.map(function (r) { return "<tr><td>" + esc(r.group) + "</td><td>" + r.type + '</td><td class="mut">' + esc(r.formula) + '</td><td class="num"><b>' + money(r.amount) + "</b></td></tr>"; }).join("") + '</tbody><tfoot><tr><td colspan="3"><b>Jami</b></td><td class="num"><b>' + money(d.salary.total) + "</b></td></tr></tfoot></table></div></div>";
      h += '<div class="grid2"><div class="card pad"><h3>Talabalar to\\'lovlari (' + monthName(m) + ')</h3><div class="tw"><table><thead><tr><th>Guruh</th><th>Talaba</th><th class="num">To\\'lov</th></tr></thead><tbody>' + (d.payments.map(function (p) { return "<tr><td>" + esc(gName(p.group_id)) + "</td><td>" + esc(p.student) + '</td><td class="num">' + money(p.amount) + "</td></tr>"; }).join("") || '<tr><td colspan="3" class="empty">Yo\\'q</td></tr>') + '</tbody></table></div></div><div class="card pad"><h3>To\\'langan ish haqi tarixi</h3><div class="tw"><table><thead><tr><th>Sana</th><th>Oy</th><th class="num">Summa</th><th>Izoh</th></tr></thead><tbody>' + (d.paidOut.map(function (p) { return "<tr><td>" + dmy(p.date) + "</td><td>" + monthName(p.month) + '</td><td class="num">' + money(p.amount) + "</td><td>" + esc(p.note || "") + "</td></tr>"; }).join("") || '<tr><td colspan="4" class="empty">Yo\\'q</td></tr>') + "</tbody></table></div></div></div>";
      el.innerHTML = h;
      $("#tp").onclick = function () { TMONTH = addM(m, -1); reload(); };
      $("#tn").onclick = function () { TMONTH = addM(m, 1); reload(); };
      if (boss) {
        $("#pay").onclick = function () { drawer("Ish haqi to'lash", '<div class="formula">' + esc(t.name) + " \xB7 " + monthName(m) + "<br>To'lanishi kerak: <b>" + som(d.payable - d.paidThisMonth) + "</b></div>" + F("Summa", inp("amount", Math.max(0, d.payable - d.paidThisMonth), "number"), 1) + F("Qaysi oy uchun", sel("month", monthOpts(m, 6, 1)), 1) + F("Usul", radios("method", METHODS, "Naqd pul"), 1) + F("Qayerdan", radios("source", ["kassa", "hisob"], "kassa")) + F("Sana", inp("date", B.today, "date")) + F("Izoh", inp("note", monthName(m) + " - oylik")), function (dd) { dd.person_type = "teacher"; dd.person_id = tid; return post("/salaries", dd, function () { toast("To'landi"); closeDw(); reload(); }); }); };
        $("#bon").onclick = function () { drawer("Bonus / jarima", F("Turi", radios("type", ["bonus", "jarima"], "bonus"), 1) + F("Summa", inp("amount", "", "number"), 1) + F("Sana", inp("date", B.today, "date")) + F("Izoh", inp("note")), function (dd) { dd.person_type = "teacher"; dd.person_id = tid; return post("/bonus", dd, function () { closeDw(); reload(); }); }); };
      }
    }).catch(function (e) { el.innerHTML = '<div class="empty">' + esc(e.message) + "</div>"; });
  }

  // ================= MOLIYA =================
  function rangeBar(st, onCh) { return '<input type="date" id="rf" value="' + st.from + '"><input type="date" id="rt" value="' + st.to + '">'; }
  function bindRange(st) { $("#rf").onchange = function () { st.from = this.value; reload(); }; $("#rt").onchange = function () { st.to = this.value; reload(); }; }
  var PF = null;
  routes.tolovlar = function (el) {
    PF = PF || { from: B.today.slice(0, 7) + "-01", to: B.today, method: "", teacher: "", month: "" };
    var qs = "/payments?" + (PF.month ? "month=" + PF.month : "from=" + PF.from + "&to=" + PF.to) + (PF.method ? "&method=" + encodeURIComponent(PF.method) : "") + (PF.teacher ? "&teacher=" + PF.teacher : "");
    api(qs).then(function (j) {
      var h = '<div class="ph"><h1>To\\'lovlar ro\\'yxati</h1><span class="sp"></span><button class="btn" id="xls">\u2B73 Excel</button></div><div class="card"><div class="filters">' + rangeBar(PF) + '<select id="pm">' + opts(METHODS, PF.method, "To'lov usuli") + '</select><select id="pt">' + opts(B.teachers, PF.teacher, "O'qituvchi bo'yicha") + '</select><select id="pmo"><option value="">Qaysi oy uchun</option>' + monthOpts(PF.month, 12, 2) + '</select></div><div class="pad" style="padding-bottom:0"><b>Jami: ' + som(j.total) + "</b> / " + j.count + " ta / " + j.students + ' o\\'quvchi</div>';
      h += '<div class="tw"><table><thead><tr><th>#</th><th>Sana</th><th>FISH</th><th class="num">Summa</th><th>Usul</th><th>Oy</th><th>Guruh</th><th>O\\'qituvchi</th><th>Hodim</th><th></th></tr></thead><tbody>' + (j.payments.map(function (p, i) { return "<tr><td class=\\"mut\\">" + (i + 1) + "</td><td>" + dmy(p.date) + '</td><td><a href="#talaba/' + p.student_id + '">' + esc(p.student) + '</a></td><td class="num"><b>' + (p.kind === "qaytarish" ? "\u2212" : "") + money(p.amount) + "</b></td><td>" + esc(p.method) + "</td><td>" + monthName(p.month) + "</td><td>" + esc(p.grp || "") + "</td><td>" + esc(p.teacher || "") + "</td><td>" + esc(p.by_name || "") + '</td><td><button class="btn sm pm" data-p="' + p.id + '">\u22EF</button></td></tr>'; }).join("") || '<tr><td colspan="10" class="empty">To\\'lov yo\\'q</td></tr>') + "</tbody></table></div></div>";
      el.innerHTML = h; bindRange(PF);
      $("#pm").onchange = function () { PF.method = this.value; reload(); }; $("#pt").onchange = function () { PF.teacher = this.value; reload(); }; $("#pmo").onchange = function () { PF.month = this.value; reload(); };
      $("#xls").onclick = function () { csv("tolovlar.csv", [["Sana", "FISH", "Summa", "Usul", "Oy", "Guruh", "O'qituvchi", "Hodim"]].concat(j.payments.map(function (p) { return [p.date, p.student, p.kind === "qaytarish" ? -p.amount : p.amount, p.method, p.month, p.grp, p.teacher, p.by_name]; }))); };
      el.querySelectorAll(".pm").forEach(function (b) { b.onclick = function (e) { payMenu(e, byId(j.payments, b.dataset.p), reload); }; });
    }).catch(function (e) { el.innerHTML = '<div class="empty">' + esc(e.message) + "</div>"; });
  };
  var XF = null;
  routes.xarajatlar = function (el) {
    XF = XF || { from: B.today.slice(0, 7) + "-01", to: B.today };
    api("/expenses?from=" + XF.from + "&to=" + XF.to).then(function (j) {
      var cats = {}; j.expenses.forEach(function (x) { cats[x.category] = (cats[x.category] || 0) + x.amount; });
      var h = '<div class="ph"><h1>Xarajatlar</h1><span class="sp"></span><button class="btn pri" id="add">+ Yangi xarajat qo\\'shish</button></div><div class="card"><div class="filters">' + rangeBar(XF) + '</div><div class="pad" style="padding-bottom:0"><b>Jami: ' + som(j.total) + "</b> \xB7 " + Object.keys(cats).map(function (k) { return '<span class="chip">' + esc(k) + ": " + money(cats[k]) + "</span>"; }).join("") + "</div>";
      h += '<div class="tw"><table><thead><tr><th>#</th><th>Sabab</th><th>Xarajat turi</th><th>Sana</th><th class="num">Summa</th><th>Hodim</th><th>Usul</th><th>Qayerdan</th><th></th></tr></thead><tbody>' + (j.expenses.map(function (x, i) { return '<tr><td class="mut">' + (i + 1) + "</td><td>" + esc(x.reason || "") + '</td><td><span class="chip">' + esc(x.category) + "</span></td><td>" + dmy(x.date) + '</td><td class="num"><b>' + money(x.amount) + "</b></td><td>" + esc(x.by_name || "") + "</td><td>" + esc(x.method) + "</td><td>" + esc(x.source) + "</td><td>" + (B.me.role === "rahbar" ? '<button class="btn sm red xd" data-id="' + x.id + '">\u2715</button>' : "") + "</td></tr>"; }).join("") || '<tr><td colspan="9" class="empty">Xarajat yo\\'q</td></tr>') + "</tbody></table></div></div>";
      el.innerHTML = h; bindRange(XF);
      $("#add").onclick = function () { drawer("Yangi xarajat", F("Xarajat turi", sel("category", opts(reasons("xarajat").map(function (r) { return r.name; }), "", "Tanlang")), 1) + F("Sabab / izoh", inp("reason", "", "text", "Masalan: marker uchun")) + F("Summa", inp("amount", "", "number"), 1) + F("Usul", radios("method", METHODS, "Naqd pul"), 1) + F("Qayerdan", radios("source", ["kassa", "hisob"], "kassa")) + F("Sana", inp("date", B.today, "date")) + '<div class="f"><label><input type="checkbox" name="fixed" style="width:auto"> O\\'zgarmas (har oy takrorlanadigan) xarajat</label></div>', function (d) { return post("/expenses", d, function () { toast("Qo'shildi"); closeDw(); reload(); }); }); };
      el.querySelectorAll(".xd").forEach(function (b) { b.onclick = function () { if (confirmBox("Xarajat o'chirilsinmi?")) post("/expenses/" + b.dataset.id + "/delete", {}, reload); }; });
    }).catch(function (e) { el.innerHTML = '<div class="empty">' + esc(e.message) + "</div>"; });
  };
  var WF = null;
  routes.ishhaqi = function (el) {
    WF = WF || { from: B.today.slice(0, 7) + "-01", to: B.today };
    api("/salaries?from=" + WF.from + "&to=" + WF.to).then(function (j) {
      var h = '<div class="ph"><h1>Ish haqi</h1><span class="sp"></span>' + (B.me.role === "rahbar" ? '<button class="btn pri" id="add">+ Ish haqi qo\\'shish</button>' : "") + '</div><div class="card"><div class="filters">' + rangeBar(WF) + '</div><div class="pad" style="padding-bottom:0"><b>Jami: ' + som(j.total) + "</b></div>";
      h += '<div class="tw"><table><thead><tr><th>#</th><th>Hodim</th><th>Sana</th><th>Oy</th><th class="num">Summa</th><th>Usul</th><th>Qayerdan</th><th>Yaratgan</th><th>Izoh</th><th></th></tr></thead><tbody>' + (j.salaries.map(function (x, i) { return '<tr><td class="mut">' + (i + 1) + "</td><td>" + esc(x.person || "") + "</td><td>" + dmy(x.date) + "</td><td>" + monthName(x.month) + '</td><td class="num"><b>' + money(x.amount) + "</b></td><td>" + esc(x.method) + "</td><td>" + esc(x.source) + "</td><td>" + esc(x.by_name || "") + "</td><td>" + esc(x.note || "") + "</td><td>" + (B.me.role === "rahbar" ? '<button class="btn sm red xd" data-id="' + x.id + '">\u2715</button>' : "") + "</td></tr>"; }).join("") || '<tr><td colspan="10" class="empty">Yo\\'q</td></tr>') + "</tbody></table></div></div>";
      el.innerHTML = h; bindRange(WF);
      var add = $("#add"); if (add) add.onclick = function () {
        var people = B.teachers.map(function (t) { return { id: "teacher:" + t.id, name: t.name + " (o'qituvchi)" }; }).concat(B.users.filter(function (u) { return u.role !== "teacher"; }).map(function (u) { return { id: "worker:" + u.id, name: u.name + " (" + roleName(u.role) + ")" }; }));
        drawer("Ish haqi qo'shish", F("Hodim", sel("who", opts(people, "", "Tanlang")), 1) + F("Summa", inp("amount", "", "number"), 1) + F("Qaysi oy uchun", sel("month", monthOpts(B.today.slice(0, 7), 6, 1)), 1) + F("Usul", radios("method", METHODS, "Naqd pul"), 1) + F("Qayerdan", radios("source", ["kassa", "hisob"], "kassa")) + F("Sana", inp("date", B.today, "date")) + F("Izoh", inp("note", "", "text", "avans / oylik")), function (d) { if (!d.who) return toast("Hodimni tanlang", true); var p = d.who.split(":"); d.person_type = p[0]; d.person_id = Number(p[1]); return post("/salaries", d, function () { toast("Qo'shildi"); closeDw(); reload(); }); });
      };
      el.querySelectorAll(".xd").forEach(function (b) { b.onclick = function () { if (confirmBox("O'chirilsinmi?")) post("/salaries/" + b.dataset.id + "/delete", {}, reload); }; });
    }).catch(function (e) { el.innerHTML = '<div class="empty">' + esc(e.message) + "</div>"; });
  };
  routes.qarzdorlar = function (el) {
    api("/debtors").then(function (j) {
      var h = '<div class="ph"><h1>Qarzdorlar ro\\'yxati</h1><span class="sp"></span><button class="btn" id="xls">\u2B73 Excel</button></div><div class="card"><div class="pad" style="padding-bottom:0"><b>Jami: <span class="neg">' + money(j.total) + "</span> so'm / " + j.debtors.length + " ta</b></div>";
      h += '<div class="tw"><table><thead><tr><th>#</th><th>FISH</th><th>Telefon</th><th>Guruh</th><th class="num">Balans</th><th>Izoh</th><th></th></tr></thead><tbody>' + (j.debtors.map(function (s, i) { return '<tr><td class="mut">' + (i + 1) + '</td><td><a href="#talaba/' + s.id + '">' + esc(s.name) + "</a></td><td>" + esc(s.phone || "") + (s.parent_phone ? '<br><small class="mut">ota-ona: ' + esc(s.parent_phone) + "</small>" : "") + "</td><td>" + s.enrolls.map(function (e) { return '<span class="chip">' + esc(gName(e.group_id)) + "</span>"; }).join("<br>") + '</td><td class="num neg">' + money(s.balance) + "</td><td>" + esc(s.note) + '</td><td><button class="btn sm acc pay" data-id="' + s.id + '">To\\'lov</button></td></tr>'; }).join("") || '<tr><td colspan="7" class="empty">Qarzdor yo\\'q \u{1F389}</td></tr>') + "</tbody></table></div></div>";
      el.innerHTML = h;
      $("#xls").onclick = function () { csv("qarzdorlar.csv", [["FISH", "Telefon", "Ota-ona", "Guruh", "Balans", "Izoh"]].concat(j.debtors.map(function (s) { return [s.name, s.phone, s.parent_phone, s.enrolls.map(function (e) { return gName(e.group_id); }).join("; "), s.balance, s.note]; }))); };
      el.querySelectorAll(".pay").forEach(function (b) { b.onclick = function () { var s = byId(j.debtors, b.dataset.id); payForm(s.id, s.enrolls, reload, { amount: -s.balance }); }; });
    }).catch(function (e) { el.innerHTML = '<div class="empty">' + esc(e.message) + "</div>"; });
  };
  routes.kassa = function (el) {
    api("/kassa").then(function (j) {
      var h = '<div class="ph"><h1>Kassa</h1><span class="sp"></span>' + (B.me.role === "rahbar" ? '<button class="btn pri" id="mv">\u21C4 Pul harakati</button>' : "") + '</div><div class="kpis">';
      METHODS.forEach(function (m) { var x = j.methods[m]; h += '<div class="kpi"><div class="l">' + m + '</div><div class="v">' + money(x.kassa) + '</div><span class="d mut">kassada \xB7 hisobda: ' + money(x.hisob) + "</span><span class=\\"d up\\">kirim: " + money(x.income) + '</span><span class="d dn">chiqim: ' + money(x.out) + "</span></div>"; });
      h += '</div><div class="card"><div class="pad"><h3>O\\'tkazmalar ro\\'yxati</h3></div><div class="tw"><table><thead><tr><th>Sana</th><th>Turi</th><th class="num">Summa</th><th>Usul</th><th>Izoh</th></tr></thead><tbody>' + (j.moves.map(function (x) { return "<tr><td>" + dmy(x.date) + "</td><td>" + ({ hisobga: "Kassadagi pulni hisobga o'tkazish", olish: "Pul olish", qoyish: "Pul qo'yish" }[x.type] || x.type) + '</td><td class="num">' + money(x.amount) + "</td><td>" + esc(x.method) + "</td><td>" + esc(x.note || "") + "</td></tr>"; }).join("") || '<tr><td colspan="5" class="empty">Yo\\'q</td></tr>') + "</tbody></table></div></div>";
      el.innerHTML = h;
      var mv = $("#mv"); if (mv) mv.onclick = function () { drawer("Pul harakati", F("Turi", sel("type", opts([{ id: "hisobga", name: "Kassadagi pulni hisobga o'tkazish" }, { id: "olish", name: "Pul olish" }, { id: "qoyish", name: "Pul qo'yish" }], "hisobga")), 1) + F("Summa", inp("amount", "", "number"), 1) + F("Usul", radios("method", METHODS, "Naqd pul")) + F("Sana", inp("date", B.today, "date")) + F("Sabab / izoh", inp("note")), function (d) { return post("/kassa", d, function () { closeDw(); reload(); }); }); };
    }).catch(function (e) { el.innerHTML = '<div class="empty">' + esc(e.message) + "</div>"; });
  };
  routes.bonus = function (el) {
    el.innerHTML = '<div class="ph"><h1>Bonus va jarima</h1></div><div class="card pad">Bonus yoki jarima o\\'qituvchi sahifasidagi \xAB\xB1 Bonus / jarima\xBB tugmasi orqali beriladi va o\\'sha oy oyligiga qo\\'shiladi.<div style="margin-top:12px">' + B.teachers.map(function (t) { return '<a class="chip" href="#oqituvchi/' + t.id + '">' + esc(t.name) + "</a>"; }).join(" ") + "</div></div>";
  };

  // ================= SOZLAMALAR =================
  function simpleList(el, title, path, cols, form) {
    api(path).then(function (j) {
      var h = '<div class="ph"><h1>' + title + '</h1><span class="sp"></span><button class="btn pri" id="add">+ Qo\\'shish</button></div><div class="card"><div class="tw"><table><thead><tr>' + cols.map(function (c) { return "<th>" + c[1] + "</th>"; }).join("") + "<th></th></tr></thead><tbody>" + (j.rows.map(function (r) { return "<tr>" + cols.map(function (c) { return "<td>" + (c[2] ? c[2](r) : esc(r[c[0]])) + "</td>"; }).join("") + '<td><button class="btn sm ed" data-id="' + r.id + '">\u270E</button> <button class="btn sm red del" data-id="' + r.id + '">\u2715</button></td></tr>'; }).join("") || '<tr><td colspan="9" class="empty">Bo\\'sh</td></tr>') + "</tbody></table></div></div>";
      el.innerHTML = h;
      var open = function (r) { drawer(title, form(r || {}), function (d) { if (r) d.id = r.id; return post(path, d, function () { closeDw(); refreshBoot().then(reload); }); }); };
      $("#add").onclick = function () { open(); };
      el.querySelectorAll(".ed").forEach(function (b) { b.onclick = function () { open(byId(j.rows, b.dataset.id)); }; });
      el.querySelectorAll(".del").forEach(function (b) { b.onclick = function () { if (confirmBox("O'chirilsinmi?")) post(path, { id: Number(b.dataset.id), delete: 1 }, function () { refreshBoot().then(reload); }); }; });
    }).catch(function (e) { el.innerHTML = '<div class="empty">' + esc(e.message) + "</div>"; });
  }
  routes.kurslar = function (el) { simpleList(el, "Kurslar", "/courses", [["name", "Nomi"], ["price", "Narx", function (r) { return som(r.price); }], ["lessons", "Darslar soni"]], function (r) { return F("Nomi", inp("name", r.name), 1) + F("Narx", inp("price", r.price, "number"), 1) + F("Oylik darslar soni (ma'lumot uchun)", inp("lessons", r.lessons, "number")) + F("Rang", inp("color", r.color || "#4ad496", "color")); }); };
  routes.xonalar = function (el) { simpleList(el, "Xonalar", "/rooms", [["name", "Nomi"], ["capacity", "Sig'imi"]], function (r) { return F("Nomi", inp("name", r.name, "text", "1-xona"), 1) + F("Sig'imi", inp("capacity", r.capacity, "number")); }); };
  routes.bayramlar = function (el) { simpleList(el, "Bayram kunlari", "/holidays", [["name", "Nomi"], ["date", "Sana", function (r) { return dmy(r.date); }], ["affects", "Balansga ta'sir", function (r) { return r.affects == 1 ? "Ha \u2014 dars hisobdan chiqadi" : "Yo'q"; }]], function (r) { return '<div class="formula">Balansga ta\\'sir qilsa, shu kun dars hisoblanmaydi va oylik shunga mos kamayadi.</div>' + F("Nomi", inp("name", r.name), 1) + F("Sana", inp("date", r.date, "date"), 1) + F("Balansga ta'sir qilsinmi", sel("affects", '<option value="1">Ha</option><option value="0"' + (r.affects == 0 ? " selected" : "") + ">Yo'q</option>")); }); };
  routes.sabablar = function (el) { simpleList(el, "Sabablar", "/reasons", [["kind", "Qayerda", function (r) { return { kelmadi: "O'quvchi kelmaganda", chiqdi: "Guruhdan chiqqanda", muzlatish: "Muzlatilganda", tolov_ochirish: "To'lov o'chirilganda", xarajat: "Xarajat turi" }[r.kind] || r.kind; }], ["name", "Sabab"], ["color", "Rang", function (r) { return r.color ? '<i class="dot" style="background:' + esc(r.color) + '"></i>' : ""; }]], function (r) { return F("Qayerda", sel("kind", opts([{ id: "kelmadi", name: "O'quvchi kelmaganda" }, { id: "chiqdi", name: "Guruhdan chiqqanda" }, { id: "muzlatish", name: "Muzlatilganda" }, { id: "tolov_ochirish", name: "To'lov o'chirilganda" }, { id: "xarajat", name: "Xarajat turi" }], r.kind)), 1) + F("Sabab", inp("name", r.name), 1) + F("Rang", inp("color", r.color || "#888888", "color")); }); };
  routes.xodimlar = function (el) {
    var rows = B.users;
    var h = '<div class="ph"><h1>Xodimlar va kirish</h1><span class="sp"></span><button class="btn pri" id="add">+ Xodim qo\\'shish</button></div><div class="formula">Xodimlar telefon raqami va parol bilan panelga kiradi. O\\'qituvchilarga kirish O\\'qituvchilar bo\\'limida beriladi.</div><div class="card"><div class="tw"><table><thead><tr><th>FISH</th><th>Telefon</th><th>Lavozim</th><th class="num">Oylik</th><th>Holat</th><th></th></tr></thead><tbody>' + rows.map(function (u) { return "<tr><td><b>" + esc(u.name) + "</b></td><td>" + esc(u.phone || "Telegram orqali") + "</td><td>" + roleName(u.role) + '</td><td class="num">' + money(u.salary) + "</td><td>" + (u.active ? '<span class="chip g">faol</span>' : '<span class="chip r">o\\'chirilgan</span>') + '</td><td><button class="btn sm ed" data-id="' + u.id + '">\u270E</button></td></tr>'; }).join("") + "</tbody></table></div></div>";
    el.innerHTML = h;
    var open = function (u) { u = u || { role: "qabul" }; drawer(u.id ? "Xodimni tahrirlash" : "Xodim qo'shish", F("FISH", inp("name", u.name), 1) + F("Telefon raqam", inp("phone", u.phone, "tel", "+998"), !u.id) + F(u.id ? "Yangi parol (o'zgartirish uchun)" : "Parol", inp("password", "", "text"), !u.id) + F("Lavozim", sel("role", opts([{ id: "rahbar", name: "Rahbar (hamma narsa)" }, { id: "admin", name: "Administrator" }, { id: "qabul", name: "Qabul xodimi" }], u.role)), 1) + F("Oylik (so'm)", inp("salary", u.salary, "number")) + (u.id ? F("Holat", sel("active", '<option value="1">Faol</option><option value="0"' + (u.active === 0 ? " selected" : "") + ">O'chirilgan</option>")) : ""), function (d) { if (u.id) { d.id = u.id; d.active = Number(d.active); } return post("/users", d, function () { closeDw(); refreshBoot().then(reload); }); }); };
    $("#add").onclick = function () { open(); };
    el.querySelectorAll(".ed").forEach(function (b) { b.onclick = function () { open(byId(rows, b.dataset.id)); }; });
  };

  // ================= HISOBOTLAR va ARXIV =================
  routes["h-chiqish"] = function (el) {
    api("/dashboard?range=month").then(function (d) {
      var r = d.students.leftReasons, ks = Object.keys(r);
      el.innerHTML = '<div class="ph"><h1>Guruhdan chiqish sabablari</h1><span class="cnt">' + dmy(d.from) + " \u2014 " + dmy(d.to) + '</span></div><div class="card pad lst">' + (ks.map(function (k) { return '<div class="li"><span>' + esc(k) + "</span><b>" + r[k] + "</b></div>"; }).join("") || '<div class="mut">Bu oy hech kim chiqmagan</div>') + "</div>";
    });
  };
  routes["h-davomat"] = function (el) {
    api("/dashboard?range=month").then(function (d) {
      el.innerHTML = '<div class="ph"><h1>Davomat hisoboti</h1><span class="cnt">' + dmy(d.from) + " \u2014 " + dmy(d.to) + '</span></div><div class="kpis"><div class="kpi"><div class="l">Umumiy davomat</div><div class="v">' + (d.attendance == null ? "\u2014" : d.attendance + "%") + '</div></div></div><div class="card pad lst"><h3>Dars qoldirish sabablari</h3>' + (d.absent.map(function (a) { return '<div class="li"><span>' + esc(a.reason || "Sabab ko'rsatilmagan") + "</span><b>" + a.c + "</b></div>"; }).join("") || '<div class="mut">Yo\\'q</div>') + "</div>";
    });
  };
  routes["h-tarix"] = function (el) {
    api("/history").then(function (j) { el.innerHTML = '<div class="ph"><h1>Amallar tarixi</h1><span class="cnt">oxirgi 300 ta</span></div><div class="card"><div class="tw"><table><thead><tr><th>Vaqt</th><th>Talaba</th><th>Amal</th><th>Guruh</th><th>Hodim</th></tr></thead><tbody>' + j.rows.map(function (x) { return '<tr><td class="mut">' + String(x.at).slice(0, 16).replace("T", " ") + '</td><td><a href="#talaba/' + x.student_id + '">' + esc(x.student || "") + "</a></td><td>" + esc(x.event) + "</td><td>" + esc(x.grp || "") + "</td><td>" + esc(x.by_name || "") + "</td></tr>"; }).join("") + "</tbody></table></div></div>"; }).catch(function (e) { el.innerHTML = '<div class="empty">' + esc(e.message) + "</div>"; });
  };
  routes["a-talabalar"] = function (el) {
    api("/archive/students").then(function (j) { el.innerHTML = '<div class="ph"><h1>Arxiv: Talabalar</h1><span class="cnt">' + j.rows.length + ' ta</span></div><div class="card"><div class="tw"><table><thead><tr><th>FISH</th><th>Telefon</th><th>Sabab</th></tr></thead><tbody>' + (j.rows.map(function (s) { return '<tr class="click" onclick="location.hash=\\'#talaba/' + s.id + '\\'"><td>' + esc(s.name) + "</td><td>" + esc(s.phone || "") + "</td><td>" + esc(s.deleted_reason || "") + "</td></tr>"; }).join("") || '<tr><td colspan="3" class="empty">Bo\\'sh</td></tr>') + "</tbody></table></div></div>"; });
  };
  routes["a-guruhlar"] = function (el) {
    api("/groups?archived=1").then(function (j) { el.innerHTML = '<div class="ph"><h1>Arxiv: Guruhlar</h1></div><div class="card"><div class="tw"><table><thead><tr><th>Guruh</th><th>O\\'qituvchi</th><th>Sabab</th></tr></thead><tbody>' + (j.groups.map(function (g) { return '<tr class="click" onclick="location.hash=\\'#guruh/' + g.id + '\\'"><td>' + esc(g.name) + "</td><td>" + esc(g.teacher || "") + "</td><td>" + esc(g.deleted_reason || "") + "</td></tr>"; }).join("") || '<tr><td colspan="3" class="empty">Bo\\'sh</td></tr>') + "</tbody></table></div></div>"; });
  };
  routes["a-tolovlar"] = function (el) {
    api("/payments?archived=1&from=2000-01-01&to=2100-01-01").then(function (j) { el.innerHTML = '<div class="ph"><h1>Arxivlangan to\\'lovlar</h1><span class="cnt">Jami: ' + som(j.total) + '</span></div><div class="card"><div class="tw"><table><thead><tr><th>Sana</th><th>FISH</th><th class="num">Summa</th><th>Usul</th><th>Guruh</th><th>O\\'chirilgan</th><th>Sabab</th></tr></thead><tbody>' + (j.payments.map(function (p) { return "<tr><td>" + dmy(p.date) + "</td><td>" + esc(p.student) + '</td><td class="num">' + money(p.amount) + "</td><td>" + esc(p.method) + "</td><td>" + esc(p.grp || "") + "</td><td>" + dmy(p.deleted_at) + "</td><td>" + esc(p.deleted_reason || "") + "</td></tr>"; }).join("") || '<tr><td colspan="7" class="empty">Bo\\'sh</td></tr>') + "</tbody></table></div></div>"; });
  };

  // ================= KIRISH =================
  function showLogin() {
    app.innerHTML = '<div id="login"><div class="card"><img src="/a/logo-dark.png" alt="ilmzor"><h2>Boshqaruv paneli</h2><form id="lf">' + F("Telefon raqam", inp("phone", "", "tel", "+998 __ ___ __ __")) + F("Parol", inp("password", "", "password", "Parol")) + '<button class="btn pri" style="width:100%;justify-content:center;padding:12px">KIRISH</button></form><p class="mut" style="margin-top:14px;font-size:12px;text-align:center">Rahbar @ilmzorlcbot\\'ga /panel yozib, havola orqali kiradi.</p></div></div>';
    $("#lf").onsubmit = function (e) { e.preventDefault(); var d = formData($("#lf")); fetch("/p/api/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(d), credentials: "same-origin" }).then(function (r) { return r.json(); }).then(function (j) { if (j.error) return toast(j.error, true); location.hash = ""; start(); }); };
  }
  function start() {
    var t = new URLSearchParams(location.search).get("t");
    var pre = t ? fetch("/p/api/token?t=" + encodeURIComponent(t), { credentials: "same-origin" }).then(function () { history.replaceState(null, "", "/panel" + location.hash); }) : Promise.resolve();
    pre.then(function () { return api("/me"); }).then(function (j) { B = j; layout(); route(); }).catch(function () {});
  }
  start();
})();
`;

// src/bot.js
var STAGES = [
  { k: "yangi", t: "\u{1F4E5} Yangi", i: 0 },
  { k: "boglanildi", t: "\u{1F4DE} Bog'lanildi", i: 1 },
  { k: "sinov_yozildi", t: "\u{1F4DD} Sinovga yozildi", i: 2 },
  { k: "sinov_keldi", t: "\u{1F393} Sinovga keldi", i: 3 },
  { k: "guruhga", t: "\u2705 Guruhga qo'yildi", i: 4 },
  { k: "chiqdi", t: "\u274C Chiqib ketdi", i: -1 }
];
var STAGE_IDX = Object.fromEntries(STAGES.map((s) => [s.k, s.i]));
var TZ_OFFSET_MS = 5 * 3600 * 1e3;
var schemaReady = false;
async function ensureSchema(db) {
  if (schemaReady) return;
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS crm_staff (tg_id INTEGER PRIMARY KEY, name TEXT, role TEXT, active INTEGER DEFAULT 1, created_at TEXT)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS crm_invites (code TEXT PRIMARY KEY, role TEXT, created_at TEXT, used_by INTEGER)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS crm_leads (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, phone TEXT, fan TEXT, sinf TEXT, source TEXT, note TEXT, stage TEXT DEFAULT 'yangi', reason TEXT, next_call TEXT, trial_at TEXT, group_name TEXT, staff_id INTEGER, max_stage INTEGER DEFAULT 0, created_at TEXT, updated_at TEXT)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS crm_events (id INTEGER PRIMARY KEY AUTOINCREMENT, lead_id INTEGER, from_stage TEXT, to_stage TEXT, staff_id INTEGER, at TEXT)`),
    db.prepare(`CREATE INDEX IF NOT EXISTS crm_leads_created ON crm_leads(created_at)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS crm_kv (k TEXT PRIMARY KEY, v TEXT)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS crm_chat (tg_id INTEGER PRIMARY KEY, step TEXT, data TEXT, updated_at TEXT)`)
  ]);
  try {
    await db.prepare(`ALTER TABLE crm_leads ADD COLUMN vaqt TEXT`).run();
  } catch (e) {
  }
  schemaReady = true;
}
var nowIso2 = () => (/* @__PURE__ */ new Date()).toISOString();
var json = (d, s = 200, h = {}) => new Response(JSON.stringify(d), { status: s, headers: { "content-type": "application/json; charset=utf-8", ...h } });
var html = (h) => new Response(h, { headers: { "content-type": "text/html; charset=utf-8" } });
async function tg(env, method, body) {
  const r = await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/${method}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body)
  });
  return r.json();
}
async function hmac(keyBytes, data) {
  const key = await crypto.subtle.importKey("raw", keyBytes, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(data)));
}
var hex2 = (b) => [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
async function webhookSecret(env) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("ilmzor-crm:" + env.BOT_TOKEN));
  return hex2(new Uint8Array(d)).slice(0, 40);
}
async function checkInitData(env, initData) {
  if (!initData) return null;
  const p = new URLSearchParams(initData);
  const hash = p.get("hash");
  if (!hash) return null;
  p.delete("hash");
  const dcs = [...p.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([k, v]) => `${k}=${v}`).join("\n");
  const secret = await hmac(new TextEncoder().encode("WebAppData"), env.BOT_TOKEN);
  const calc = hex2(await hmac(secret, dcs));
  if (calc !== hash) return null;
  const authDate = Number(p.get("auth_date") || 0);
  if (Date.now() / 1e3 - authDate > 7 * 24 * 3600) return null;
  try {
    return JSON.parse(p.get("user"));
  } catch {
    return null;
  }
}
async function getStaff(env, tgId) {
  return env.DB.prepare(`SELECT * FROM crm_staff WHERE tg_id=? AND active=1`).bind(tgId).first();
}
function periodRange(p) {
  const nowT = new Date(Date.now() + TZ_OFFSET_MS);
  const y = nowT.getUTCFullYear(), m = nowT.getUTCMonth(), d = nowT.getUTCDate();
  let start, prevStart, label;
  if (p === "bugun") {
    start = Date.UTC(y, m, d);
    prevStart = start - 864e5;
    label = "Bugun";
  } else if (p === "hafta") {
    const dow = (nowT.getUTCDay() + 6) % 7;
    start = Date.UTC(y, m, d - dow);
    prevStart = start - 7 * 864e5;
    label = "Shu hafta";
  } else if (p === "all") {
    start = Date.UTC(2e3, 0, 1);
    prevStart = null;
    label = "Hammasi";
  } else {
    start = Date.UTC(y, m, 1);
    prevStart = Date.UTC(y, m - 1, 1);
    const oylar = ["Yanvar", "Fevral", "Mart", "Aprel", "May", "Iyun", "Iyul", "Avgust", "Sentabr", "Oktabr", "Noyabr", "Dekabr"];
    label = oylar[m];
  }
  const toIso = (t) => new Date(t - TZ_OFFSET_MS).toISOString();
  return { from: toIso(start), prevFrom: prevStart === null ? null : toIso(prevStart), label };
}
async function computeStats(env, p) {
  const { from, prevFrom, label } = periodRange(p);
  const db = env.DB;
  const rows = (await db.prepare(`SELECT l.*, s.name AS staff_name FROM crm_leads l LEFT JOIN crm_staff s ON s.tg_id=l.staff_id WHERE l.created_at >= ?`).bind(from).all()).results;
  let prevTotal = null;
  if (prevFrom) {
    const r = await db.prepare(`SELECT COUNT(*) AS c FROM crm_leads WHERE created_at >= ? AND created_at < ?`).bind(prevFrom, from).first();
    prevTotal = r.c;
  }
  const total = rows.length;
  const reached = [0, 0, 0, 0, 0];
  let guruhga = 0, chiqdi = 0;
  const reasons = {}, sources = {}, fans = {}, staff = {};
  const bump = (o, k, won) => {
    k = k || "Belgilanmagan";
    o[k] = o[k] || { n: 0, won: 0 };
    o[k].n++;
    if (won) o[k].won++;
  };
  for (const l of rows) {
    for (let i = 0; i <= 4; i++) if ((l.max_stage || 0) >= i) reached[i]++;
    const won = l.stage === "guruhga";
    if (won) guruhga++;
    if (l.stage === "chiqdi") {
      chiqdi++;
      const r = l.reason || "Boshqa";
      reasons[r] = (reasons[r] || 0) + 1;
    }
    bump(sources, l.source, won);
    bump(fans, l.fan, won);
    bump(staff, l.staff_name, won);
  }
  const wait = (await db.prepare(`SELECT fan, vaqt, sinf FROM crm_leads WHERE stage NOT IN ('guruhga','chiqdi')`).all()).results;
  const waiting = {};
  for (const w of wait) {
    const k = (w.fan || "Fan belgilanmagan") + "|" + (w.vaqt || "Vaqt belgilanmagan");
    waiting[k] = waiting[k] || { n: 0, sinf: {} };
    waiting[k].n++;
    if (w.sinf) waiting[k].sinf[w.sinf] = (waiting[k].sinf[w.sinf] || 0) + 1;
  }
  return { label, total, prevTotal, reached, guruhga, chiqdi, jarayonda: total - guruhga - chiqdi, reasons, sources, fans, staff, waiting };
}
var SOURCE_LINKS = [
  { k: "instagram", t: "Instagram" },
  { k: "telegram", t: "Telegram" },
  { k: "banner", t: "Banner / flayer" },
  { k: "tavsiya", t: "Tavsiya" },
  { k: "bot", t: "Bot" }
];
var FANLAR = ["Matematika", "Ingliz tili", "Rus tili", "SAT", "Boshqa"];
var BOT_USERNAME = null;
async function botUsername(env) {
  if (!BOT_USERNAME) {
    const r = await tg(env, "getMe", {});
    BOT_USERNAME = r.result && r.result.username;
  }
  return BOT_USERNAME;
}
var digits = (s) => String(s || "").replace(/\D/g, "");
var phoneKey = (s) => digits(s).slice(-9);
function parseCsv(text) {
  const rows = [];
  let row = [], cur = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          cur += '"';
          i++;
        } else q = false;
      } else cur += c;
    } else if (c === '"') q = true;
    else if (c === "," || c === "	" && !text.includes(",")) {
      row.push(cur);
      cur = "";
    } else if (c === "\n") {
      row.push(cur);
      rows.push(row);
      row = [];
      cur = "";
    } else if (c !== "\r") cur += c;
  }
  if (cur !== "" || row.length) {
    row.push(cur);
    rows.push(row);
  }
  return rows.filter((r) => r.some((x) => String(x).trim() !== ""));
}
async function loadTable(b) {
  let text = b.csv || "";
  if (!text && b.url) {
    const m = String(b.url).match(/spreadsheets\/d\/([a-zA-Z0-9_-]+)/);
    if (!m) throw new Error("Bu Google Sheets havolasi emas");
    const g = String(b.url).match(/[#&?]gid=(\d+)/);
    const r = await fetch(`https://docs.google.com/spreadsheets/d/${m[1]}/export?format=csv${g ? "&gid=" + g[1] : ""}`, { redirect: "follow" });
    text = await r.text();
    if (!r.ok || /^\s*<(!doctype|html)/i.test(text)) throw new Error("Sheets ochiq emas. Sheets'da: Ulashish (Share) \u2192 \xABHavolaga ega har kim\xBB \u2192 Ko'ruvchi, keyin qayta urining.");
  }
  const rows = parseCsv(text);
  if (rows.length < 2) throw new Error("Jadvalda ma'lumot topilmadi");
  return { headers: rows[0].map((h) => String(h).trim()), rows: rows.slice(1) };
}
function guessStage(t) {
  t = String(t || "").toLowerCase().replace(/[‘’ʻʼ`]/g, "'");
  if (!t) return "yangi";
  if (/guruh|o'qiy|oqiy|to'la|tola|qabul qilindi/.test(t)) return "guruhga";
  if (/rad|chiq|ketdi|bekor|kerak emas|otkaz|отказ/.test(t)) return "chiqdi";
  if (/keldi|qatnash/.test(t)) return "sinov_keldi";
  if (/sinov|yozil|probn|пробн/.test(t)) return "sinov_yozildi";
  if (/bog'lan|boglan|qo'ng'iroq|qongiroq|gaplash|javob/.test(t)) return "boglanildi";
  return "yangi";
}
function parseDate(t) {
  t = String(t || "").trim();
  let m = t.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{2,4})/);
  if (m) {
    const y = m[3].length === 2 ? 2e3 + +m[3] : +m[3];
    const d = new Date(Date.UTC(y, +m[2] - 1, +m[1], 7));
    if (!isNaN(d)) return d.toISOString();
  }
  m = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) {
    const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], 7));
    if (!isNaN(d)) return d.toISOString();
  }
  return null;
}
async function chatState(env, id) {
  const r = await env.DB.prepare(`SELECT * FROM crm_chat WHERE tg_id=?`).bind(id).first();
  return r ? { step: r.step, data: JSON.parse(r.data || "{}") } : null;
}
async function setState(env, id, step, data) {
  if (!step) return env.DB.prepare(`DELETE FROM crm_chat WHERE tg_id=?`).bind(id).run();
  return env.DB.prepare(`INSERT OR REPLACE INTO crm_chat (tg_id, step, data, updated_at) VALUES (?,?,?,?)`).bind(id, step, JSON.stringify(data), nowIso2()).run();
}
function welcomeText() {
  return "Assalomu alaykum! \u{1F44B}\n\n<b>Ilmzor o'quv markazi</b> botiga xush kelibsiz.\n\nFarzandingizni <b>bepul sinov darsiga</b> yozdirish uchun pastdagi tugmani bosing \u2014 1 daqiqa vaqt oladi.";
}
async function sendWelcome(env, id, src, origin) {
  const kb = { inline_keyboard: [[{ text: "\u{1F4DD} Sinov darsiga yozilish", callback_data: "enroll:" + (src || "bot") }]] };
  const saved = await env.DB.prepare(`SELECT v FROM crm_kv WHERE k='welcome_photo'`).first();
  const photo = saved ? saved.v : origin ? origin + "/a/welcome.jpg?v=1" : null;
  if (photo) {
    const r = await tg(env, "sendPhoto", { chat_id: id, photo, caption: welcomeText(), parse_mode: "HTML", reply_markup: kb });
    if (r.ok) {
      if (!saved && r.result.photo) await env.DB.prepare(`INSERT OR REPLACE INTO crm_kv (k, v) VALUES ('welcome_photo', ?)`).bind(r.result.photo[r.result.photo.length - 1].file_id).run();
      return r;
    }
  }
  return tg(env, "sendMessage", { chat_id: id, parse_mode: "HTML", text: welcomeText(), reply_markup: kb });
}
async function enrollStep(env, id, step, data) {
  await setState(env, id, step, data);
  if (step === "name") return tg(env, "sendMessage", { chat_id: id, text: "1/5. O'quvchining ism-familiyasini yozing:", reply_markup: { remove_keyboard: true } });
  if (step === "phone") return tg(env, "sendMessage", { chat_id: id, text: "2/5. Bog'lanish uchun telefon raqamingiz. Pastdagi tugmani bosing yoki raqamni yozing:", reply_markup: { keyboard: [[{ text: "\u{1F4F1} Raqamni yuborish", request_contact: true }]], resize_keyboard: true, one_time_keyboard: true } });
  if (step === "fan") return tg(env, "sendMessage", { chat_id: id, text: "3/5. Qaysi fan?", reply_markup: { inline_keyboard: FANLAR.map((f) => [{ text: f, callback_data: "fan:" + f }]) } });
  if (step === "sinf") {
    const k = [];
    for (let r = 0; r < 3; r++) k.push([1, 2, 3, 4].map((c) => r * 4 + c).filter((n) => n <= 11).map((n) => ({ text: n + "-sinf", callback_data: "sinf:" + n })));
    k[2].push({ text: "Katta", callback_data: "sinf:Katta" });
    k.unshift([{ text: "Maktabgacha", callback_data: "sinf:0" }]);
    return tg(env, "sendMessage", { chat_id: id, text: "4/5. Nechanchi sinfda o'qiydi?", reply_markup: { inline_keyboard: k } });
  }
  if (step === "vaqt") return tg(env, "sendMessage", { chat_id: id, text: "5/5. Qaysi vaqt qulay?", reply_markup: { inline_keyboard: [[{ text: "\u{1F305} Ertalab", callback_data: "vaqt:Ertalab" }, { text: "\u{1F307} Tushdan keyin", callback_data: "vaqt:Tushdan keyin" }]] } });
}
async function finishEnroll(env, id, data, origin) {
  const db = env.DB;
  const pk = phoneKey(data.phone);
  const since = new Date(Date.now() - 30 * 864e5).toISOString();
  const open = (await db.prepare(`SELECT id, phone FROM crm_leads WHERE stage NOT IN ('guruhga','chiqdi') AND created_at >= ?`).bind(since).all()).results;
  await setState(env, id, null);
  if (pk && open.some((l) => phoneKey(l.phone) === pk)) {
    return tg(env, "sendMessage", { chat_id: id, text: "\u2705 Arizangiz avvalroq qabul qilingan. Administratorimiz tez orada siz bilan bog'lanadi.", reply_markup: { remove_keyboard: true } });
  }
  const t = nowIso2();
  const src = (SOURCE_LINKS.find((s) => s.k === data.source) || { t: "Bot" }).t;
  const sinf = data.sinf === "0" ? "Maktabgacha" : data.sinf;
  const note = "Bot orqali yozildi";
  const r = await db.prepare(`INSERT INTO crm_leads (name, phone, fan, sinf, vaqt, source, note, stage, max_stage, created_at, updated_at) VALUES (?,?,?,?,?,?,?,'yangi',0,?,?)`).bind(data.name, data.phone, data.fan, sinf, data.vaqt, src, note, t, t).run();
  await db.prepare(`INSERT INTO crm_events (lead_id, from_stage, to_stage, staff_id, at) VALUES (?, NULL, 'yangi', NULL, ?)`).bind(r.meta.last_row_id, t).run();
  await tg(env, "sendMessage", { chat_id: id, parse_mode: "HTML", text: "\u2705 <b>Rahmat! Arizangiz qabul qilindi.</b>\n\nAdministratorimiz tez orada siz bilan bog'lanib, sinov darsi vaqtini kelishib oladi.\n\n\u{1F4E2} Yangiliklar: t.me/ilmzorlc", reply_markup: { remove_keyboard: true } });
  const staff = (await db.prepare(`SELECT tg_id FROM crm_staff WHERE active=1`).all()).results;
  const txt = `\u{1F195} <b>Yangi lid</b> (${src})

\u{1F464} ${data.name}
\u{1F4F1} ${data.phone}
\u{1F4DA} ${data.fan} \xB7 ${sinf === "Maktabgacha" || sinf === "Katta" ? sinf : sinf + "-sinf"}
\u{1F552} ${data.vaqt}`;
  for (const s of staff) await tg(env, "sendMessage", { chat_id: s.tg_id, parse_mode: "HTML", text: txt, reply_markup: appButton(origin) });
}
async function handleCallback(env, cq, origin) {
  const id = cq.from.id;
  const [k, ...rest] = String(cq.data || "").split(":");
  const v = rest.join(":");
  await tg(env, "answerCallbackQuery", { callback_query_id: cq.id });
  const label = { enroll: "\u{1F4DD} Sinov darsiga yozilish", fan: "\u{1F4DA} " + v, sinf: "\u{1F393} " + (v === "0" ? "Maktabgacha" : v === "Katta" ? "Katta" : v + "-sinf"), vaqt: "\u{1F552} " + v }[k];
  if (label && cq.message) {
    if (cq.message.photo) await tg(env, "editMessageReplyMarkup", { chat_id: id, message_id: cq.message.message_id, reply_markup: { inline_keyboard: [] } });
    else await tg(env, "editMessageText", { chat_id: id, message_id: cq.message.message_id, text: (cq.message.text || "").split("\n")[0] + "\n\n\u2714\uFE0F " + label });
  }
  if (k === "enroll") return enrollStep(env, id, "name", { source: v || "bot" });
  const st = await chatState(env, id);
  if (!st) return sendWelcome(env, id, "bot", origin);
  if (k === "fan" && st.step === "fan") {
    st.data.fan = v;
    return enrollStep(env, id, "sinf", st.data);
  }
  if (k === "sinf" && st.step === "sinf") {
    st.data.sinf = v;
    return enrollStep(env, id, "vaqt", st.data);
  }
  if (k === "vaqt" && st.step === "vaqt") {
    st.data.vaqt = v;
    return finishEnroll(env, id, st.data, origin);
  }
}
async function handleEnrollMessage(env, msg, st) {
  const id = msg.from.id;
  const text = (msg.text || "").trim();
  if (st.step === "name") {
    if (text.length < 3 || text.startsWith("/")) return tg(env, "sendMessage", { chat_id: id, text: "Iltimos, ism-familiyani to'liq yozing:" });
    st.data.name = text.slice(0, 80);
    return enrollStep(env, id, "phone", st.data);
  }
  if (st.step === "phone") {
    const p = msg.contact ? msg.contact.phone_number : text;
    if (digits(p).length < 9) return tg(env, "sendMessage", { chat_id: id, text: "Raqam noto'g'ri. Masalan: 90 123 45 67 yoki tugmani bosing." });
    let d = digits(p);
    if (d.length === 9) d = "998" + d;
    st.data.phone = "+" + d;
    return enrollStep(env, id, "fan", st.data);
  }
  return tg(env, "sendMessage", { chat_id: id, text: "Iltimos, yuqoridagi tugmalardan birini tanlang \u{1F446}" });
}
function todayTashkent() {
  return new Date(Date.now() + TZ_OFFSET_MS).toISOString().slice(0, 10);
}
async function panelStaff(req, env) {
  const m = (req.headers.get("cookie") || "").match(/(?:^|; )ps=([^;]+)/);
  if (!m) return null;
  await panelSchema(env.DB);
  const u = await env.DB.prepare(`SELECT u.* FROM p_sessions s JOIN p_users u ON u.id=s.user_id WHERE s.token=? AND s.exp>? AND u.active=1`).bind(m[1], (/* @__PURE__ */ new Date()).toISOString()).first();
  if (!u || u.role === "teacher") return null;
  return { tg_id: u.tg_id || -u.id, name: u.name, role: u.role === "rahbar" ? "rahbar" : "qabul", active: 1 };
}
async function handleApi(req, env, url) {
  const user = await checkInitData(env, req.headers.get("x-init-data"));
  const pme = user ? null : await panelStaff(req, env);
  if (!user && !pme) return json({ error: "Telegram orqali oching" }, 401);
  const me = pme || await getStaff(env, user.id);
  if (!me) return json({ error: "Sizga ruxsat yo'q. Rahbardan taklif havolasini so'rang." }, 403);
  const isBoss = me.role === "rahbar";
  const path = url.pathname;
  const db = env.DB;
  if (path === "/api/me") {
    const bot = await botUsername(env);
    return json({ me, stages: STAGES, bot, links: SOURCE_LINKS.map((s) => ({ t: s.t, url: `https://t.me/${bot}?start=sinov_${s.k}` })) });
  }
  if (path === "/api/import/preview" && req.method === "POST") {
    if (!isBoss) return json({ error: "Faqat rahbar" }, 403);
    const t = await loadTable(await req.json());
    return json({ headers: t.headers, sample: t.rows.slice(0, 3), total: t.rows.length });
  }
  if (path === "/api/import/run" && req.method === "POST") {
    if (!isBoss) return json({ error: "Faqat rahbar" }, 403);
    const b = await req.json();
    const t = await loadTable(b);
    const mp = b.map || {};
    const col = (row, k) => mp[k] === void 0 || mp[k] === "" ? "" : String(row[+mp[k]] || "").trim();
    if (mp.name === void 0 || mp.name === "") return json({ error: "Ism ustunini tanlang" }, 400);
    const existing = new Set((await db.prepare(`SELECT phone FROM crm_leads`).all()).results.map((l) => phoneKey(l.phone)).filter(Boolean));
    let added = 0, skipped = 0;
    const stmts = [];
    for (const row of t.rows) {
      const name = col(row, "name");
      if (!name) {
        skipped++;
        continue;
      }
      const phone = col(row, "phone");
      const pk = phoneKey(phone);
      if (pk && existing.has(pk)) {
        skipped++;
        continue;
      }
      if (pk) existing.add(pk);
      const stage = mp.stage !== void 0 && mp.stage !== "" ? guessStage(col(row, "stage")) : "yangi";
      const created = parseDate(col(row, "created_at")) || nowIso2();
      const reason = stage === "chiqdi" ? col(row, "reason") || "Boshqa" : null;
      const vq = col(row, "vaqt").toLowerCase();
      const vaqt = !vq ? null : /ert|^0?[89]|^1[01]|tong/.test(vq) ? "Ertalab" : /tush|abed|kech|^1[2-9]/.test(vq) ? "Tushdan keyin" : null;
      stmts.push(db.prepare(`INSERT INTO crm_leads (name, phone, fan, sinf, vaqt, source, note, stage, reason, staff_id, max_stage, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,NULL,?,?,?)`).bind(name, phone, col(row, "fan"), col(row, "sinf"), vaqt, col(row, "source") || b.defaultSource || "Boshqa", col(row, "note"), stage, reason, Math.max(0, STAGE_IDX[stage]), created, created));
      added++;
    }
    for (let i = 0; i < stmts.length; i += 50) await db.batch(stmts.slice(i, i + 50));
    return json({ added, skipped });
  }
  if (path === "/api/leads" && req.method === "GET") {
    const since = new Date(Date.now() - 30 * 864e5).toISOString();
    const r = await db.prepare(`SELECT l.*, s.name AS staff_name FROM crm_leads l LEFT JOIN crm_staff s ON s.tg_id=l.staff_id WHERE l.stage NOT IN ('guruhga','chiqdi') OR l.updated_at >= ? ORDER BY l.updated_at DESC LIMIT 1000`).bind(since).all();
    return json({ leads: r.results });
  }
  if (path === "/api/leads" && req.method === "POST") {
    const b = await req.json();
    if (!b.name || !String(b.name).trim()) return json({ error: "Ism kiritilmagan" }, 400);
    const t = nowIso2();
    const r = await db.prepare(`INSERT INTO crm_leads (name, phone, fan, sinf, vaqt, source, note, stage, next_call, staff_id, max_stage, created_at, updated_at) VALUES (?,?,?,?,?,?,?, 'yangi', ?, ?, 0, ?, ?)`).bind(String(b.name).trim(), b.phone || "", b.fan || "", b.sinf || "", b.vaqt || null, b.source || "", b.note || "", b.next_call || null, me.tg_id, t, t).run();
    const id = r.meta.last_row_id;
    await db.prepare(`INSERT INTO crm_events (lead_id, from_stage, to_stage, staff_id, at) VALUES (?, NULL, 'yangi', ?, ?)`).bind(id, me.tg_id, t).run();
    return json({ ok: true, id });
  }
  const m = path.match(/^\/api\/leads\/(\d+)$/);
  if (m && req.method === "POST") {
    const id = Number(m[1]);
    const lead = await db.prepare(`SELECT * FROM crm_leads WHERE id=?`).bind(id).first();
    if (!lead) return json({ error: "Lid topilmadi" }, 404);
    const b = await req.json();
    if (b.delete) {
      if (!isBoss) return json({ error: "Faqat rahbar o'chira oladi" }, 403);
      await db.batch([db.prepare(`DELETE FROM crm_leads WHERE id=?`).bind(id), db.prepare(`DELETE FROM crm_events WHERE lead_id=?`).bind(id)]);
      return json({ ok: true });
    }
    const f = {};
    for (const k of ["name", "phone", "fan", "sinf", "vaqt", "source", "note", "reason", "next_call", "trial_at", "group_name"]) if (k in b) f[k] = b[k] === "" ? null : b[k];
    const t = nowIso2();
    const stmts = [];
    if (b.stage && b.stage !== lead.stage && b.stage in STAGE_IDX) {
      if (b.stage === "chiqdi" && !(f.reason || lead.reason)) return json({ error: "Chiqib ketish sababini tanlang" }, 400);
      f.stage = b.stage;
      f.max_stage = Math.max(lead.max_stage || 0, STAGE_IDX[b.stage]);
      if (b.stage !== "chiqdi") f.reason = null;
      f.staff_id = me.tg_id;
      stmts.push(db.prepare(`INSERT INTO crm_events (lead_id, from_stage, to_stage, staff_id, at) VALUES (?,?,?,?,?)`).bind(id, lead.stage, b.stage, me.tg_id, t));
    }
    f.updated_at = t;
    const keys = Object.keys(f);
    stmts.unshift(db.prepare(`UPDATE crm_leads SET ${keys.map((k) => k + "=?").join(",")} WHERE id=?`).bind(...keys.map((k) => f[k]), id));
    await db.batch(stmts);
    return json({ ok: true });
  }
  if (path === "/api/stats") {
    if (!isBoss) return json({ error: "Statistika faqat rahbar uchun" }, 403);
    return json(await computeStats(env, url.searchParams.get("p") || "oy"));
  }
  if (path === "/api/staff" && req.method === "GET") {
    if (!isBoss) return json({ error: "Faqat rahbar" }, 403);
    const r = await db.prepare(`SELECT * FROM crm_staff WHERE active=1 ORDER BY created_at`).all();
    return json({ staff: r.results });
  }
  if (path === "/api/invite" && req.method === "POST") {
    if (!isBoss) return json({ error: "Faqat rahbar" }, 403);
    const b = await req.json();
    const role = b.role === "rahbar" ? "rahbar" : "qabul";
    const code = hex2(crypto.getRandomValues(new Uint8Array(6)));
    await db.prepare(`INSERT INTO crm_invites (code, role, created_at) VALUES (?,?,?)`).bind(code, role, nowIso2()).run();
    return json({ link: `https://t.me/${await botUsername(env)}?start=xodim_${code}`, role });
  }
  const sm = path.match(/^\/api\/staff\/(\d+)\/remove$/);
  if (sm && req.method === "POST") {
    if (!isBoss) return json({ error: "Faqat rahbar" }, 403);
    if (Number(sm[1]) === me.tg_id) return json({ error: "O'zingizni o'chira olmaysiz" }, 400);
    await db.prepare(`UPDATE crm_staff SET active=0 WHERE tg_id=?`).bind(Number(sm[1])).run();
    await tg(env, "setChatMenuButton", { chat_id: Number(sm[1]), menu_button: { type: "commands" } });
    return json({ ok: true });
  }
  return json({ error: "Topilmadi" }, 404);
}
function appButton(origin) {
  return { inline_keyboard: [[{ text: "\u{1F4CB} Ilmzor CRM", web_app: { url: origin + "/panel" } }]] };
}
async function panelLink(env, tgId, origin) {
  await panelSchema(env.DB);
  const { userForTg: userForTg2 } = await Promise.resolve().then(() => (init_panel_api(), panel_api_exports));
  const u = await userForTg2(env.DB, { id: tgId });
  if (!u) return null;
  const tok = await newSession(env.DB, u.id, 0.01);
  return origin + "/panel?t=" + tok;
}
function fullName(u) {
  return [u.first_name, u.last_name].filter(Boolean).join(" ") || u.username || String(u.id);
}
async function dailyReportText(env) {
  const s = await computeStats(env, "bugun");
  const due = await env.DB.prepare(`SELECT COUNT(*) AS c FROM crm_leads WHERE next_call IS NOT NULL AND next_call <= ? AND stage NOT IN ('guruhga','chiqdi')`).bind(todayTashkent()).first();
  return `\u{1F4CA} <b>Bugungi hisobot</b>

\u{1F4E5} Yangi so'rovlar: <b>${s.total}</b>
\u2705 Guruhga qo'yildi: <b>${s.guruhga}</b>
\u274C Chiqib ketdi: <b>${s.chiqdi}</b>
\u23F3 Jarayonda: <b>${s.jarayonda}</b>
\u{1F4DE} Qayta qo'ng'iroq kutayotganlar: <b>${due.c}</b>`;
}
async function staffMenu(env, chatId, origin) {
  return tg(env, "setChatMenuButton", { chat_id: chatId, menu_button: { type: "web_app", text: "CRM", web_app: { url: origin + "/panel" } } });
}
async function rahbarCode(env) {
  return (await webhookSecret(env)).slice(0, 12);
}
async function handleUpdate(env, upd, origin) {
  if (upd.callback_query) {
    if (upd.callback_query.message && upd.callback_query.message.chat.type !== "private") return;
    return handleCallback(env, upd.callback_query, origin);
  }
  const msg = upd.message;
  if (!msg || !msg.from || msg.chat.type !== "private") return;
  const text = msg.text || "";
  const u = msg.from;
  const db = env.DB;
  let me = await getStaff(env, u.id);
  if (text.startsWith("/start")) {
    const arg = text.split(" ")[1] || "";
    const cnt = await db.prepare(`SELECT COUNT(*) AS c FROM crm_staff WHERE active=1`).first();
    if (!me && cnt.c === 0 && arg === "rahbar_" + await rahbarCode(env)) {
      await db.prepare(`INSERT OR REPLACE INTO crm_staff (tg_id, name, role, active, created_at) VALUES (?,?, 'rahbar', 1, ?)`).bind(u.id, fullName(u), nowIso2()).run();
      await staffMenu(env, u.id, origin);
      return tg(env, "sendMessage", { chat_id: u.id, parse_mode: "HTML", text: "\u{1F451} Siz <b>rahbar</b> sifatida ro'yxatdan o'tdingiz.\n\nXodimlarni CRM ichidagi \xAB\u2699\uFE0F Sozlamalar\xBB bo'limidan taklif qilasiz.", reply_markup: appButton(origin) });
    }
    if (!me && arg.startsWith("xodim_")) {
      const code = arg.slice(6);
      const inv = await db.prepare(`SELECT * FROM crm_invites WHERE code=? AND used_by IS NULL`).bind(code).first();
      if (!inv) return tg(env, "sendMessage", { chat_id: u.id, text: "Bu taklif havolasi eskirgan yoki ishlatilgan. Rahbardan yangisini so'rang." });
      await db.batch([
        db.prepare(`INSERT OR REPLACE INTO crm_staff (tg_id, name, role, active, created_at) VALUES (?,?,?,1,?)`).bind(u.id, fullName(u), inv.role, nowIso2()),
        db.prepare(`UPDATE crm_invites SET used_by=? WHERE code=?`).bind(u.id, code)
      ]);
      await staffMenu(env, u.id, origin);
      const boss = await db.prepare(`SELECT tg_id FROM crm_staff WHERE role='rahbar' AND active=1`).all();
      for (const b of boss.results) await tg(env, "sendMessage", { chat_id: b.tg_id, text: `\u{1F464} ${fullName(u)} CRM'ga qo'shildi (${inv.role === "rahbar" ? "rahbar" : "qabul xodimi"}).` });
      return tg(env, "sendMessage", { chat_id: u.id, text: "\u2705 Siz Ilmzor CRM'ga qo'shildingiz. Lidlar doskasini oching:", reply_markup: appButton(origin) });
    }
    if (!me || arg.startsWith("sinov")) {
      await setState(env, u.id, null);
      return sendWelcome(env, u.id, arg.startsWith("sinov_") ? arg.slice(6) : "bot", origin);
    }
    return tg(env, "sendMessage", { chat_id: u.id, text: `Assalomu alaykum, ${me.name}!`, reply_markup: appButton(origin) });
  }
  const st = await chatState(env, u.id);
  if (st) return handleEnrollMessage(env, msg, st);
  if (!me) return sendWelcome(env, u.id, "bot", origin);
  if (text.startsWith("/panel")) {
    const link = await panelLink(env, u.id, origin);
    if (!link) return tg(env, "sendMessage", { chat_id: u.id, text: "Panelga kirish huquqi topilmadi." });
    return tg(env, "sendMessage", { chat_id: u.id, parse_mode: "HTML", text: "\u{1F5A5} <b>Kompyuterda panelni ochish</b>\n\nHavola 15 daqiqa amal qiladi va bir marta ishlaydi. Boshqalarga bermang.", reply_markup: { inline_keyboard: [[{ text: "Panelni ochish", url: link }]] } });
  }
  if (text.startsWith("/hisobot") && me.role === "rahbar") {
    return tg(env, "sendMessage", { chat_id: u.id, parse_mode: "HTML", text: await dailyReportText(env), reply_markup: appButton(origin) });
  }
  return tg(env, "sendMessage", { chat_id: u.id, text: "Lidlar bilan ishlash uchun CRM'ni oching:", reply_markup: appButton(origin) });
}
async function scheduled(env) {
  await ensureSchema(env.DB);
  const hourT = new Date(Date.now() + TZ_OFFSET_MS).getUTCHours();
  const o = await env.DB.prepare(`SELECT v FROM crm_kv WHERE k='origin'`).first();
  const origin = o ? o.v : "";
  const staff = (await env.DB.prepare(`SELECT * FROM crm_staff WHERE active=1`).all()).results;
  if (hourT < 12) {
    const due = (await env.DB.prepare(`SELECT name, phone, next_call FROM crm_leads WHERE next_call IS NOT NULL AND next_call <= ? AND stage NOT IN ('guruhga','chiqdi') ORDER BY next_call LIMIT 30`).bind(todayTashkent()).all()).results;
    if (!due.length) return;
    const lines = due.map((l) => `\u2022 ${l.name}${l.phone ? " \u2014 " + l.phone : ""}${l.next_call < todayTashkent() ? " \u26A0\uFE0F kechikdi" : ""}`).join("\n");
    for (const s of staff) await tg(env, "sendMessage", { chat_id: s.tg_id, text: `\u23F0 Bugun qayta qo'ng'iroq qilinadigan lidlar: ${due.length} ta

${lines}`, reply_markup: origin ? appButton(origin) : void 0 });
  } else {
    const text = await dailyReportText(env);
    for (const s of staff.filter((x) => x.role === "rahbar")) await tg(env, "sendMessage", { chat_id: s.tg_id, parse_mode: "HTML", text, reply_markup: origin ? appButton(origin) : void 0 });
  }
}
var bot_default = {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    const origin = url.origin;
    if (!env.DB) return new Response("DB binding ulanmagan", { status: 500 });
    if (!env.BOT_TOKEN) return new Response("BOT_TOKEN qo'yilmagan", { status: 500 });
    await ensureSchema(env.DB);
    if (url.pathname === "/tg" && req.method === "POST") {
      if (req.headers.get("x-telegram-bot-api-secret-token") !== await webhookSecret(env)) return new Response("no", { status: 403 });
      const upd = await req.json();
      ctx.waitUntil(handleUpdate(env, upd, origin).catch((e) => console.error(e)));
      return new Response("ok");
    }
    if (url.pathname === "/setup") {
      await env.DB.prepare(`INSERT OR REPLACE INTO crm_kv (k, v) VALUES ('origin', ?)`).bind(origin).run();
      const w = await tg(env, "setWebhook", { url: origin + "/tg", secret_token: await webhookSecret(env), allowed_updates: ["message", "callback_query"], drop_pending_updates: true });
      const mb = await tg(env, "setChatMenuButton", { menu_button: { type: "commands" } });
      for (const st of (await env.DB.prepare(`SELECT tg_id FROM crm_staff WHERE active=1`).all()).results) await staffMenu(env, st.tg_id, origin);
      await tg(env, "setMyName", { name: "Ilmzor o'quv markazi" });
      await tg(env, "setMyShortDescription", { short_description: "Ilmzor o'quv markazi \u2014 matematika, ingliz tili, rus tili, SAT. Bepul sinov darsiga yozilish." });
      await tg(env, "setMyDescription", { description: "Ilmzor o'quv markazining rasmiy boti.\n\n\u{1F4DA} Matematika \xB7 Ingliz tili \xB7 Rus tili \xB7 SAT\n\u{1F381} Bepul sinov darsi\n\n\xABStart\xBB tugmasini bosing va farzandingizni 1 daqiqada sinov darsiga yozdiring.\n\n\u{1F4E2} Kanal: t.me/ilmzorlc" });
      await tg(env, "setMyCommands", { commands: [{ command: "start", description: "Boshlash" }, { command: "panel", description: "Kompyuterda panelni ochish (xodimlar)" }, { command: "hisobot", description: "Bugungi hisobot (rahbar)" }] });
      const bot = await tg(env, "getMe", {});
      const ok = w.ok && mb.ok;
      const cnt = await env.DB.prepare(`SELECT COUNT(*) AS c FROM crm_staff WHERE active=1`).first();
      const uname = bot.result ? bot.result.username : "?";
      const bossLink = `https://t.me/${uname}?start=rahbar_${await rahbarCode(env)}`;
      return html(`<meta name=viewport content="width=device-width,initial-scale=1"><body style="font-family:sans-serif;padding:24px;font-size:18px;line-height:1.5">${ok ? "\u2705 Ulandi!" : "\u274C Xato"}<br><br>Bot: @${uname}<br>Webhook: ${w.ok ? "OK" : w.description}<br>Menyu tugmasi: ${mb.ok ? "OK" : mb.description}<br><br>${ok && cnt.c === 0 ? `<b>Keyingi qadam:</b> rahbar sifatida kirish uchun shu havolani bosing:<br><a style="display:inline-block;margin-top:10px;background:#0e223a;color:#fff;padding:14px 18px;border-radius:12px;text-decoration:none;font-weight:700" href="${bossLink}">\u{1F451} Rahbar sifatida kirish</a><br><br><small>Bu havolani boshqalarga bermang.</small>` : ok ? "Rahbar allaqachon ro'yxatdan o'tgan. Botga kirib /start bosing." : ""}</body>`);
    }
    if (url.pathname === "/check") {
      const t = (await env.DB.prepare(`SELECT name FROM sqlite_master WHERE type='table' ORDER BY name`).all()).results.map((r) => r.name);
      const other = t.filter((n) => !n.startsWith("crm_") && !n.startsWith("_cf") && n !== "sqlite_sequence");
      return html(`<meta name=viewport content="width=device-width,initial-scale=1"><body style="font-family:sans-serif;padding:24px;font-size:18px"><b>Bazadagi jadvallar:</b><br><br>${t.map((n) => (n.startsWith("crm_") ? "\u{1F195} " : "\u{1F4C1} ") + n).join("<br>")}<br><br>${other.length ? "\u2705 Bazada eski tizim jadvallari bor \u2014 to'g'ri baza." : "\u26A0\uFE0F Bazada faqat CRM jadvallari bor \u2014 bu boshqa baza bo'lishi mumkin."}</body>`);
    }
    if (url.pathname === "/app") return html(APP_HTML);
    if (url.pathname === "/panel" || url.pathname === "/panel/") return html(panel_default.replace("/*APP*/", () => app_default));
    if (url.pathname === "/p/api/token") {
      await panelSchema(env.DB);
      const t = url.searchParams.get("t") || "";
      const s = await env.DB.prepare(`SELECT * FROM p_sessions WHERE token=? AND exp>?`).bind(t, (/* @__PURE__ */ new Date()).toISOString()).first();
      if (!s) return json({ error: "Havola eskirgan" }, 401);
      await env.DB.prepare(`DELETE FROM p_sessions WHERE token=?`).bind(t).run();
      const tok = await newSession(env.DB, s.user_id, 30);
      return json({ ok: true }, 200, { "set-cookie": `ps=${tok}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=2592000` });
    }
    if (url.pathname.startsWith("/p/api/")) {
      try {
        return await handlePanelApi(req, env, url, checkInitData);
      } catch (e) {
        return json({ error: String(e.message || e) }, /ruxsat/.test(e.message) ? 403 : 500);
      }
    }
    if (url.pathname.startsWith("/a/")) return serveAsset(url.pathname.slice(3));
    if (url.pathname.startsWith("/api/")) {
      try {
        return await handleApi(req, env, url);
      } catch (e) {
        return json({ error: String(e.message || e) }, 500);
      }
    }
    return html(`<body style="font-family:sans-serif;padding:24px">Ilmzor CRM ishlayapti \u2705</body>`);
  },
  async scheduled(event, env, ctx) {
    ctx.waitUntil(scheduled(env));
  }
};
var APP_HTML = `<!DOCTYPE html><html lang="uz"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1">
<title>Ilmzor CRM</title>
<link rel="icon" href="/a/mark.png">
<script src="https://telegram.org/js/telegram-web-app.js"></script>
<style>
@font-face{font-family:Satoshi;src:url(/a/s-400.woff2) format("woff2");font-weight:400;font-display:swap}
@font-face{font-family:Satoshi;src:url(/a/s-500.woff2) format("woff2");font-weight:500 600;font-display:swap}
@font-face{font-family:Satoshi;src:url(/a/s-700.woff2) format("woff2");font-weight:700 900;font-display:swap}
*{box-sizing:border-box;margin:0;padding:0;-webkit-tap-highlight-color:transparent}
input,select,textarea,button{font-family:inherit}
body{font-family:Satoshi,-apple-system,Segoe UI,Roboto,sans-serif;background:#eef2f6;color:#0e223a;font-size:15px}
header{background:#0e223a;color:#fff;padding:14px 16px 0;position:sticky;top:0;z-index:5}
.logo{font-size:22px;font-weight:800}.logo span{color:#4ad496}
.who{font-size:12px;color:#a9c1db;margin-top:2px}
.tabs{display:flex;gap:4px;margin-top:12px}
.tab{flex:1;text-align:center;padding:10px 4px;font-weight:700;font-size:14px;color:#a9c1db;border-bottom:3px solid transparent}
.tab.on{color:#fff;border-color:#4ad496}
main{padding:12px}
.board{display:flex;gap:10px;overflow-x:auto;padding-bottom:80px;scroll-snap-type:x mandatory}
.col{min-width:78vw;max-width:320px;background:#dfe6ee;border-radius:14px;padding:10px;scroll-snap-align:start}
.col h3{font-size:15px;font-weight:800;display:flex;justify-content:space-between;margin-bottom:8px}
.col h3 em{font-style:normal;background:#fff;border-radius:8px;padding:0 8px}
.card{background:#fff;border-radius:12px;padding:10px;margin-bottom:8px}
.card b{display:block;font-size:15px}
.card .m{color:#5b6b80;font-size:13px}
.t{display:inline-block;font-size:11px;font-weight:700;padding:2px 7px;border-radius:6px;margin:5px 4px 0 0;background:#eef2f6;color:#0e223a}
.t.al{background:#fff3cd;color:#8a6d00}.t.red{background:#fde2e2;color:#c03838}.t.gr{background:#e6f8ef;color:#1a9e63}
.fab{position:fixed;right:16px;bottom:20px;background:#4ad496;color:#0e223a;font-weight:800;border:none;border-radius:28px;padding:14px 20px;font-size:16px;box-shadow:0 4px 14px rgba(0,0,0,.2)}
.search{width:100%;padding:10px 12px;border-radius:10px;border:1px solid #cfd8e3;font-size:15px;margin-bottom:10px}
.sheet{position:fixed;inset:0;background:rgba(14,34,58,.5);display:none;z-index:10;align-items:flex-end}
.sheet.on{display:flex}
.box{background:#fff;width:100%;max-height:92vh;overflow:auto;border-radius:18px 18px 0 0;padding:16px}
.box h2{font-size:18px;margin-bottom:10px}
label{display:block;font-size:12px;font-weight:700;color:#5b6b80;margin:10px 0 4px}
input,select,textarea{width:100%;padding:10px;border:1px solid #cfd8e3;border-radius:10px;font-size:15px;font-family:inherit;background:#fff;color:#0e223a}
.stg{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:6px}
.stg button{padding:10px 6px;border-radius:10px;border:2px solid #dfe6ee;background:#fff;font-weight:700;font-size:13px;color:#0e223a}
.stg button.on{border-color:#4ad496;background:#e6f8ef}
.seg2{display:grid;grid-template-columns:1fr 1fr;gap:6px}
.seg2 button{padding:11px 6px;border-radius:10px;border:2px solid #dfe6ee;background:#fff;font-weight:700;font-size:14px;color:#0e223a}
.seg2 button.on{border-color:#4ad496;background:#e6f8ef}
.row2{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.btn{width:100%;padding:13px;border:none;border-radius:12px;font-weight:800;font-size:16px;margin-top:14px;background:#0e223a;color:#fff}
.btn.sec{background:#eef2f6;color:#0e223a}.btn.del{background:#fde2e2;color:#c03838}
.ptabs{display:flex;gap:6px;margin-bottom:12px;overflow-x:auto}
.ptab{padding:8px 14px;border-radius:10px;background:#fff;font-weight:700;color:#5b6b80;white-space:nowrap}
.ptab.on{background:#0e223a;color:#fff}
.kpis{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-bottom:12px}
.kpi{background:#fff;border-radius:14px;padding:12px}
.kpi .l{font-size:11px;color:#5b6b80;font-weight:700}
.kpi .v{font-size:28px;font-weight:800}
.kpi .d{font-size:11px;font-weight:700}
.kpi.main{background:#0e223a;color:#fff}.kpi.main .l{color:#a9c1db}.kpi.main .v{color:#4ad496}
.up{color:#1a9e63}.down{color:#d64545}
.cardw{background:#fff;border-radius:14px;padding:14px;margin-bottom:12px}
.cardw h4{font-size:15px;margin-bottom:10px}
.fr{display:flex;align-items:center;margin-bottom:8px;font-size:13px}
.fr .n{width:118px;font-weight:600}
.fr .bar{flex:1;height:26px;background:#eef2f6;border-radius:8px;overflow:hidden}
.fr .bar i{display:flex;align-items:center;justify-content:flex-end;height:100%;padding-right:8px;color:#fff;font-style:normal;font-weight:700;border-radius:8px;min-width:28px}
.fr .p{width:44px;text-align:right;font-weight:700;color:#5b6b80}
.li{display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid #eef2f6;font-size:14px}
.li:last-child{border:none}
.empty{color:#5b6b80;font-size:13px;padding:6px 0}
.err{padding:30px 16px;text-align:center;font-size:16px}
</style></head><body>
<header><div class="logo"><img src="/a/logo.png" alt="ilmzor" style="height:26px;vertical-align:-5px"> <span style="color:#a9c1db;font-weight:500;font-size:15px;margin-left:4px">CRM</span></div><div class="who" id="who"></div>
<div class="tabs" id="tabs"></div></header>
<main id="main"><div class="err">Yuklanmoqda\u2026</div></main>
<button class="fab" id="fab" style="display:none" onclick="openNew()">+ Yangi lid</button>
<div class="sheet" id="sheet" onclick="if(event.target===this)closeSheet()"><div class="box" id="box"></div></div>
<script>
var tgw = window.Telegram && window.Telegram.WebApp;
if (tgw) { tgw.ready(); tgw.expand(); }
var INIT = tgw ? tgw.initData : "";
var ME = null, STAGES = [], LEADS = [], LINKS = [], VIEW = "board", PERIOD = "oy", Q = "", IMP = null;
var FANLAR = ["Matematika","Ingliz tili","Rus tili","SAT","Boshqa"];
var MANBALAR = ["Instagram","Telegram","Tavsiya","Banner / flayer","O'zi keldi","Qo'ng'iroq","Bot","Boshqa"];
var SABABLAR = ["Qimmat","Vaqt to'g'ri kelmadi","Javob bermadi","Uzoq","Boshqa markazni tanladi","Boshqa"];

function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
function api(path, body){
  return fetch(path,{method:body?"POST":"GET",headers:{"x-init-data":INIT,"content-type":"application/json"},body:body?JSON.stringify(body):undefined})
    .then(function(r){return r.json().then(function(j){if(!r.ok)throw new Error(j.error||"Xato");return j;});});
}
function toast(m){ if(tgw&&tgw.showAlert) tgw.showAlert(m); else alert(m); }
function today(){var d=new Date(Date.now()+5*3600*1000);return d.toISOString().slice(0,10);}
function opts(list, cur){return '<option value="">\u2014</option>'+list.map(function(x){return '<option'+(x===cur?' selected':'')+'>'+esc(x)+'</option>';}).join("");}
function stageName(k){for(var i=0;i<STAGES.length;i++) if(STAGES[i].k===k) return STAGES[i].t; return k;}

function renderTabs(){
  var t=[["board","\u{1F4CB} Lidlar"]];
  if(ME.role==="rahbar"){t.push(["stats","\u{1F4CA} Statistika"]);t.push(["staff","\u2699\uFE0F Sozlamalar"]);}
  document.getElementById("tabs").innerHTML=t.map(function(x){return '<div class="tab'+(VIEW===x[0]?' on':'')+'" onclick="go(\\''+x[0]+'\\')">'+x[1]+'</div>';}).join("");
  document.getElementById("fab").style.display = VIEW==="board"?"block":"none";
}
function go(v){VIEW=v;renderTabs();load();}
function load(){
  if(VIEW==="board") return api("/api/leads").then(function(j){LEADS=j.leads;renderBoard();}).catch(showErr);
  if(VIEW==="stats") return api("/api/stats?p="+PERIOD).then(renderStats).catch(showErr);
  if(VIEW==="staff") return api("/api/staff").then(renderStaff).catch(showErr);
}
function showErr(e){document.getElementById("main").innerHTML='<div class="err">'+esc(e.message)+'</div>';}

function renderBoard(){
  var q=Q.toLowerCase(), t=today();
  var list=LEADS.filter(function(l){return !q||(l.name+" "+(l.phone||"")).toLowerCase().indexOf(q)>=0;});
  var h='<input class="search" placeholder="\u{1F50D} Ism yoki telefon" value="'+esc(Q)+'" oninput="Q=this.value;renderBoard();this.focus()">';
  h+='<div class="board">'+STAGES.map(function(s){
    var items=list.filter(function(l){return l.stage===s.k;});
    return '<div class="col"><h3>'+s.t+' <em>'+items.length+'</em></h3>'+(items.length?items.map(function(l){
      var tags='';
      if(l.vaqt) tags+='<span class="t gr">'+(l.vaqt==="Ertalab"?"\u{1F305} ":"\u{1F307} ")+esc(l.vaqt)+'</span>';
      if(l.source) tags+='<span class="t">'+esc(l.source)+'</span>';
      if(l.next_call && s.k!=="guruhga" && s.k!=="chiqdi") tags+='<span class="t '+(l.next_call<=t?'red':'al')+'">\u{1F4C5} '+esc(l.next_call)+(l.next_call<t?' kechikdi':l.next_call===t?' bugun':'')+'</span>';
      if(l.trial_at && s.k==="sinov_yozildi") tags+='<span class="t al">\u{1F5D3} '+esc(l.trial_at.replace("T"," "))+'</span>';
      if(l.group_name) tags+='<span class="t gr">\u2192 '+esc(l.group_name)+'</span>';
      if(l.reason) tags+='<span class="t red">'+esc(l.reason)+'</span>';
      return '<div class="card" onclick="openLead('+l.id+')"><b>'+esc(l.name)+'</b><span class="m">'+esc([l.sinf?l.sinf+"-sinf":"",l.fan].filter(Boolean).join(" \xB7 "))+(l.phone?' \xB7 '+esc(l.phone):'')+'</span><br>'+tags+'</div>';
    }).join(""):'<div class="empty">Bo\\'sh</div>')+'</div>';
  }).join("")+'</div>';
  document.getElementById("main").innerHTML=h;
}

function leadForm(l){
  return '<label>Ism familiya *</label><input id="f_name" value="'+esc(l.name)+'">'+
  '<label>Telefon</label><input id="f_phone" type="tel" value="'+esc(l.phone)+'" placeholder="+998">'+
  '<div class="row2"><div><label>Fan</label><select id="f_fan">'+opts(FANLAR,l.fan)+'</select></div>'+
  '<div><label>Sinf</label><input id="f_sinf" value="'+esc(l.sinf)+'" placeholder="masalan 4"></div></div>'+
  '<label>Qaysi payt qulay</label><div class="seg2" id="f_vaqt">'+["Ertalab","Tushdan keyin"].map(function(v){return '<button type="button" class="'+(l.vaqt===v?'on':'')+'" onclick="pickVaqt(this)">'+(v==="Ertalab"?"\u{1F305} ":"\u{1F307} ")+v+'</button>';}).join("")+'</div>'+
  '<label>Manba (qayerdan keldi)</label><select id="f_source">'+opts(MANBALAR,l.source)+'</select>'+
  '<label>Qayta qo\\'ng\\'iroq sanasi</label><input id="f_next" type="date" value="'+esc(l.next_call)+'">'+
  '<label>Izoh</label><textarea id="f_note" rows="2">'+esc(l.note)+'</textarea>';
}
function pickVaqt(btn){var on=btn.classList.contains("on");var bs=document.querySelectorAll("#f_vaqt button");for(var i=0;i<bs.length;i++)bs[i].classList.remove("on");if(!on)btn.classList.add("on");}
function readVaqt(){var b=document.querySelector("#f_vaqt button.on");return b?b.textContent.replace(/^\\S+\\s/,""):"";}
function readForm(){
  return {vaqt:readVaqt(),name:document.getElementById("f_name").value,phone:document.getElementById("f_phone").value,fan:document.getElementById("f_fan").value,
    sinf:document.getElementById("f_sinf").value,source:document.getElementById("f_source").value,next_call:document.getElementById("f_next").value,note:document.getElementById("f_note").value};
}
function openSheet(h){document.getElementById("box").innerHTML=h;document.getElementById("sheet").classList.add("on");}
function closeSheet(){document.getElementById("sheet").classList.remove("on");}
function openNew(){
  openSheet('<h2>\u2795 Yangi lid</h2>'+leadForm({})+'<button class="btn" onclick="saveNew()">Saqlash</button><button class="btn sec" onclick="closeSheet()">Bekor qilish</button>');
}
function saveNew(){
  var b=readForm(); if(!b.name.trim()) return toast("Ismni kiriting");
  api("/api/leads",b).then(function(){closeSheet();load();}).catch(function(e){toast(e.message);});
}
var CUR=null, NEWSTAGE=null;
function openLead(id){
  CUR=LEADS.filter(function(l){return l.id===id;})[0]; NEWSTAGE=CUR.stage;
  var h='<h2>'+esc(CUR.name)+'</h2>';
  if(CUR.phone) h+='<a href="tel:'+esc(CUR.phone)+'" class="btn" style="display:block;text-align:center;text-decoration:none;background:#4ad496;color:#0e223a;margin-top:0">\u{1F4DE} Qo\\'ng\\'iroq qilish</a>';
  h+='<label>Bosqich</label><div class="stg" id="stg"></div><div id="extra"></div>'+leadForm(CUR);
  h+='<button class="btn" onclick="saveLead()">Saqlash</button><button class="btn sec" onclick="closeSheet()">Yopish</button>';
  if(ME.role==="rahbar") h+='<button class="btn del" onclick="delLead()">\u{1F5D1} O\\'chirish</button>';
  openSheet(h); drawStages();
}
function drawStages(){
  document.getElementById("stg").innerHTML=STAGES.map(function(s){return '<button class="'+(NEWSTAGE===s.k?'on':'')+'" onclick="NEWSTAGE=\\''+s.k+'\\';drawStages()">'+s.t+'</button>';}).join("");
  var e='';
  if(NEWSTAGE==="sinov_yozildi") e='<label>Sinov darsi vaqti</label><input id="f_trial" type="datetime-local" value="'+esc(CUR.trial_at)+'">';
  if(NEWSTAGE==="guruhga") e='<label>Qaysi guruhga</label><input id="f_group" value="'+esc(CUR.group_name)+'" placeholder="masalan 3-A, Se/Pay/Sha">';
  if(NEWSTAGE==="chiqdi") e='<label>Chiqib ketish sababi *</label><select id="f_reason">'+opts(SABABLAR,CUR.reason)+'</select>';
  document.getElementById("extra").innerHTML=e;
}
function saveLead(){
  var b=readForm(); if(!b.name.trim()) return toast("Ismni kiriting");
  b.stage=NEWSTAGE;
  var tr=document.getElementById("f_trial"), gr=document.getElementById("f_group"), rs=document.getElementById("f_reason");
  if(tr) b.trial_at=tr.value; if(gr) b.group_name=gr.value;
  if(rs){ if(!rs.value) return toast("Chiqib ketish sababini tanlang"); b.reason=rs.value; }
  api("/api/leads/"+CUR.id,b).then(function(){closeSheet();load();}).catch(function(e){toast(e.message);});
}
function delLead(){
  var go2=function(){api("/api/leads/"+CUR.id,{delete:true}).then(function(){closeSheet();load();}).catch(function(e){toast(e.message);});};
  if(tgw&&tgw.showConfirm) tgw.showConfirm("Lid butunlay o'chirilsinmi?",function(ok){if(ok)go2();}); else if(confirm("O'chirilsinmi?")) go2();
}

function pct(a,b){return b?Math.round(a*100/b):0;}
function renderStats(s){
  var P=[["bugun","Bugun"],["hafta","Hafta"],["oy","Oy"],["all","Hammasi"]];
  var h='<div class="ptabs">'+P.map(function(p){return '<div class="ptab'+(PERIOD===p[0]?' on':'')+'" onclick="PERIOD=\\''+p[0]+'\\';load()">'+p[1]+'</div>';}).join("")+'</div>';
  var diff='';
  if(s.prevTotal!==null){var d=s.total-s.prevTotal; diff='<div class="d '+(d>=0?'up':'down')+'">'+(d>=0?'\u25B2 +':'\u25BC ')+d+' oldingiga</div>';}
  h+='<div class="kpis"><div class="kpi"><div class="l">\u{1F4E5} So\\'rovlar</div><div class="v">'+s.total+'</div>'+diff+'</div>'+
     '<div class="kpi main"><div class="l">\u2705 Guruhga</div><div class="v">'+s.guruhga+'</div><div class="d" style="color:#4ad496">'+pct(s.guruhga,s.total)+'% konversiya</div></div>'+
     '<div class="kpi"><div class="l">\u274C Chiqib ketdi</div><div class="v">'+s.chiqdi+'</div><div class="d down">'+pct(s.chiqdi,s.total)+'%</div></div></div>';
  var names=["\u{1F4E5} Yangi so\\'rov","\u{1F4DE} Bog\\'lanildi","\u{1F4DD} Sinovga yozildi","\u{1F393} Sinovga keldi","\u2705 Guruhga"];
  var cols=["#0e223a","#1f3d5f","#2f6a7a","#3aa082","#4ad496"];
  h+='<div class="cardw"><h4>Varonka \u2014 '+esc(s.label)+'</h4>'+s.reached.map(function(v,i){
    return '<div class="fr"><div class="n">'+names[i]+'</div><div class="bar"><i style="width:'+Math.max(pct(v,s.total),4)+'%;background:'+cols[i]+(i===4?';color:#0e223a':'')+'">'+v+'</i></div><div class="p">'+pct(v,s.total)+'%</div></div>';
  }).join("")+'<div class="fr" style="margin-top:10px"><div class="n">\u23F3 Jarayonda</div><div class="bar"><i style="width:'+Math.max(pct(s.jarayonda,s.total),4)+'%;background:#f0b429;color:#0e223a">'+s.jarayonda+'</i></div><div class="p">'+pct(s.jarayonda,s.total)+'%</div></div></div>';
  var rk=Object.keys(s.reasons).sort(function(a,b){return s.reasons[b]-s.reasons[a];});
  h+='<div class="cardw"><h4>Chiqib ketish sabablari</h4>'+(rk.length?rk.map(function(k){return '<div class="li"><span>'+esc(k)+'</span><b>'+s.reasons[k]+'</b></div>';}).join(""):'<div class="empty">Hozircha yo\\'q</div>')+'</div>';
  function tbl(title,o){var ks=Object.keys(o).sort(function(a,b){return o[b].n-o[a].n;});
    return '<div class="cardw"><h4>'+title+'</h4>'+(ks.length?ks.map(function(k){return '<div class="li"><span>'+esc(k)+'</span><span><b>'+o[k].n+'</b> \u2192 '+o[k].won+' <span class="up">('+pct(o[k].won,o[k].n)+'%)</span></span></div>';}).join(""):'<div class="empty">Hozircha yo\\'q</div>')+'</div>';}
  var wk=Object.keys(s.waiting||{}).sort(function(a,b){return s.waiting[b].n-s.waiting[a].n;});
  h+='<div class="cardw"><h4>\u{1F465} Guruhga qo\\'yilishini kutayotganlar</h4><div class="empty">Fan va qulay vaqt bo\\'yicha \u2014 yangi guruh ochishga yordam beradi</div>'+(wk.length?wk.map(function(k){var p=k.split("|"),w=s.waiting[k];var sn=Object.keys(w.sinf).sort(function(a,b){return (parseInt(a)||99)-(parseInt(b)||99);}).map(function(x){return esc(x)+(isNaN(parseInt(x))?"":"-sinf")+": "+w.sinf[x];}).join(", ");return '<div class="li"><span><b>'+esc(p[0])+'</b> \xB7 '+esc(p[1])+(sn?'<br><span style="color:#5b6b80;font-size:12px">'+sn+'</span>':'')+'</span><b>'+w.n+'</b></div>';}).join(""):'<div class="empty">Hozircha yo\\'q</div>')+'</div>';
  h+=tbl("Manbalar \u2192 o\\'quvchi",s.sources)+tbl("Fanlar bo\\'yicha",s.fans)+tbl("Xodimlar bo\\'yicha",s.staff);
  document.getElementById("main").innerHTML=h;
}

function renderStaff(j){
  var h='<div class="cardw"><h4>\u{1F465} Xodimlar</h4>'+j.staff.map(function(s){
    return '<div class="li"><span>'+esc(s.name)+' <span class="t">'+(s.role==="rahbar"?"rahbar":"qabul xodimi")+'</span></span>'+(s.tg_id===ME.tg_id?'':'<a style="color:#c03838" onclick="rmStaff('+s.tg_id+')">o\\'chirish</a>')+'</div>';
  }).join("")+'</div>';
  h+='<div class="cardw"><h4>\u2795 Xodim taklif qilish</h4><div class="empty">Havola bir martalik. Xodim uni bosib botga kirsa, CRM\\'ga qo\\'shiladi.</div>'+
     '<button class="btn" onclick="invite(\\'qabul\\')">Qabul xodimi uchun havola</button><button class="btn sec" onclick="invite(\\'rahbar\\')">Rahbar huquqi bilan havola</button><div id="inv"></div></div>';
  h+='<div class="cardw"><h4>\u{1F517} Ota-onalar uchun yozilish havolalari</h4><div class="empty">Har bir joyga o\\'z havolasini qo\\'ying \u2014 ota-ona botda sinov darsiga yozilsa, lid shu manba bilan o\\'zi tushadi va Statistikada qaysi reklama ishlagani ko\\'rinadi.</div>'+
     LINKS.map(function(l,i){return '<label>'+esc(l.t)+'</label><div class="row2" style="grid-template-columns:1fr auto"><input readonly id="lk'+i+'" value="'+esc(l.url)+'" onclick="this.select()"><button class="btn sec" style="margin:0;width:auto;padding:10px 14px" onclick="cp(\\'lk'+i+'\\')">Nusxa</button></div>';}).join("")+'</div>';
  h+='<div class="cardw"><h4>\u{1F4E5} Google Sheets\\'dan lidlarni ko\\'chirish</h4><div class="empty">Sheets\\'da: Ulashish (Share) \u2192 \xABHavolaga ega har kim\xBB \u2192 Ko\\'ruvchi. Keyin havolani shu yerga qo\\'ying. Bir xil telefon raqamli lidlar ikki marta tushmaydi.</div>'+
     '<label>Sheets havolasi</label><input id="imp_url" placeholder="https://docs.google.com/spreadsheets/d/...">'+
     '<button class="btn" onclick="impPreview()">Jadvalni ko\\'rish</button><div id="imp"></div></div>';
  document.getElementById("main").innerHTML=h;
}
function cp(id){var el=document.getElementById(id);el.select();var t=el.value;var ok=function(){toast("Nusxalandi");};if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t).then(ok,function(){document.execCommand("copy");ok();});else{document.execCommand("copy");ok();}}
var IMP_FIELDS=[["name","Ism familiya *",/ism|name|f\\.?i\\.?o|o.quvchi|farzand/i],["phone","Telefon",/tel|phone|raqam|nomer/i],["fan","Fan",/fan|kurs|yo.nalish|subject/i],["sinf","Sinf",/sinf|class|grade/i],["vaqt","Qulay vaqt",/vaqt|payt|smena|soat/i],["source","Manba",/manba|qayerdan|source|reklama/i],["stage","Holat / bosqich",/holat|bosqich|status|natija|etap/i],["reason","Chiqib ketish sababi",/sabab|reason|izoh.*rad/i],["created_at","Sana",/sana|date|vaqt|kun/i],["note","Izoh",/izoh|note|comment|eslatma/i]];
function impPreview(){
  var url=document.getElementById("imp_url").value.trim(); if(!url) return toast("Havolani qo\\'ying");
  document.getElementById("imp").innerHTML='<div class="empty">Yuklanmoqda\u2026</div>';
  api("/api/import/preview",{url:url}).then(function(j){
    IMP={url:url,headers:j.headers};
    var used={};
    var h='<div class="empty" style="margin-top:10px">Jadvalda <b>'+j.total+'</b> ta qator topildi. Har bir maydon qaysi ustunda turganini tekshiring:</div>';
    h+=IMP_FIELDS.map(function(f){
      var g=""; for(var i=0;i<j.headers.length;i++){ if(!used[i]&&f[2].test(j.headers[i])){g=String(i);used[i]=1;break;} }
      return '<label>'+f[1]+'</label><select id="map_'+f[0]+'"><option value="">\u2014 yo\\'q \u2014</option>'+j.headers.map(function(hd,i){return '<option value="'+i+'"'+(String(i)===g?' selected':'')+'>'+esc(hd||("Ustun "+(i+1)))+' \u2014 '+esc((j.sample[0]||[])[i]||"")+'</option>';}).join("")+'</select>';
    }).join("");
    h+='<button class="btn" onclick="impRun()">'+j.total+' ta lidni ko\\'chirish</button>';
    document.getElementById("imp").innerHTML=h;
  }).catch(function(e){document.getElementById("imp").innerHTML='<div class="empty" style="color:#c03838">'+esc(e.message)+'</div>';});
}
function impRun(){
  var map={}; IMP_FIELDS.forEach(function(f){map[f[0]]=document.getElementById("map_"+f[0]).value;});
  if(map.name==="") return toast("Ism ustunini tanlang");
  document.getElementById("imp").innerHTML='<div class="empty">Ko\\'chirilmoqda\u2026</div>';
  api("/api/import/run",{url:IMP.url,map:map}).then(function(j){
    document.getElementById("imp").innerHTML='<div class="cardw" style="background:#e6f8ef;margin-top:10px">\u2705 Ko\\'chirildi: <b>'+j.added+'</b> ta lid<br>Tashlab ketildi (bo\\'sh yoki takror): '+j.skipped+'</div>';
  }).catch(function(e){document.getElementById("imp").innerHTML='<div class="empty" style="color:#c03838">'+esc(e.message)+'</div>';});
}
function invite(role){
  api("/api/invite",{role:role}).then(function(j){
    document.getElementById("inv").innerHTML='<label>Havola</label><input readonly value="'+esc(j.link)+'" onclick="this.select()"><button class="btn" onclick="shareLink(\\''+esc(j.link)+'\\')">\u{1F4E4} Telegramda yuborish</button>';
  }).catch(function(e){toast(e.message);});
}
function shareLink(l){var u="https://t.me/share/url?url="+encodeURIComponent(l)+"&text="+encodeURIComponent("Ilmzor CRM'ga kirish havolasi");if(tgw&&tgw.openTelegramLink)tgw.openTelegramLink(u);else window.open(u);}
function rmStaff(id){
  var go2=function(){api("/api/staff/"+id+"/remove",{}).then(load).catch(function(e){toast(e.message);});};
  if(tgw&&tgw.showConfirm) tgw.showConfirm("Xodim CRM'dan chiqarilsinmi?",function(ok){if(ok)go2();}); else go2();
}

if(!INIT && !/panel=1/.test(location.search)){showErr({message:"CRM'ni @ilmzorlcbot ichidagi tugma orqali oching."});}
else api("/api/me").then(function(j){ME=j.me;STAGES=j.stages;LINKS=j.links||[];document.getElementById("who").textContent=ME.name+" \xB7 "+(ME.role==="rahbar"?"rahbar":"qabul xodimi");renderTabs();load();}).catch(showErr);
</script></body></html>`;
var ASSETS = {
  "ptn.png": ["image/png", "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"],
  "mark-g.png": ["image/png", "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"],
  "logo-dark.png": ["image/png", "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"],
  "logo.png": ["image/png", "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"],
  "mark.png": ["image/png", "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"],
  "welcome.jpg": ["image/jpeg", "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"],
  "s-400.woff2": ["font/woff2", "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"],
  "s-500.woff2": ["font/woff2", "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"],
  "s-700.woff2": ["font/woff2", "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"]
};
function serveAsset(name) {
  const a = ASSETS[name];
  if (!a) return new Response("not found", { status: 404 });
  const bin = Uint8Array.from(atob(a[1]), (c) => c.charCodeAt(0));
  return new Response(bin, { headers: { "content-type": a[0], "cache-control": "public, max-age=604800" } });
}
export {
  bot_default as default
};
