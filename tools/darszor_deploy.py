#!/usr/bin/env python3
"""Darszor: Cloudflare'ga yuklash (D1 baza, AI, worker, workers.dev, bot webhook).
CF_API_TOKEN — GitHub siri. DARSZOR_BOT_TOKEN — ixtiyoriy (bo'lsa, worker siriga yoziladi)."""
import json, os, sys, time, uuid, urllib.request, urllib.error

ACC = os.environ.get("CF_ACCOUNT_ID", "b0602a7617294e15c7db49efb3a23597")
TOK = os.environ["CF_API_TOKEN"]
NAME = "darszor"
DBNAME = "darszor-db"
API = f"https://api.cloudflare.com/client/v4/accounts/{ACC}"
status = {"vaqt": time.strftime("%Y-%m-%d %H:%M:%S UTC", time.gmtime()), "qadamlar": []}

def log(k, v):
    status["qadamlar"].append({k: v}); print(k, ":", v)

def req(url, method="GET", data=None, ctype="application/json", auth=True):
    r = urllib.request.Request(url, method=method, data=data)
    r.add_header("User-Agent", "Mozilla/5.0 (darszor-deploy)")
    if auth: r.add_header("Authorization", "Bearer " + TOK)
    if ctype and data is not None: r.add_header("Content-Type", ctype)
    try:
        with urllib.request.urlopen(r, timeout=120) as res:
            return res.status, res.read()
    except urllib.error.HTTPError as e:
        return e.code, e.read()

def cf(path, method="GET", body=None):
    code, out = req(API + path, method, json.dumps(body).encode() if body is not None else None)
    try: j = json.loads(out)
    except Exception: j = {"raw": out[:300].decode(errors="replace")}
    return code, j

def save_and_exit(rc=0):
    p = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "darszor", "deploy-status.json")
    json.dump(status, open(p, "w"), indent=1, ensure_ascii=False)
    sys.exit(rc)

# 1-2) Baza: Durable Object (SQLite) — worker bilan birga yaratiladi, alohida ruxsat kerak emas

# 3) worker yuklash
code_js = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "darszor", "dist", "worker.js"), "rb").read()
def upload(with_migration):
    meta = {"main_module": "worker.js", "compatibility_date": "2026-11-01",
            "bindings": [{"type": "durable_object_namespace", "name": "DBDO", "class_name": "DarszorDB"},
                         {"type": "ai", "name": "AI"}],
            "keep_bindings": ["secret_text"], "observability": {"enabled": True}}
    if with_migration:
        meta["migrations"] = {"new_tag": "v1", "new_sqlite_classes": ["DarszorDB"]}
    bnd = "----darszor" + uuid.uuid4().hex
    body = b""
    for name, fn, ct, data in [("metadata", "blob", "application/json", json.dumps(meta).encode()),
                               ("worker.js", "worker.js", "application/javascript+module", code_js)]:
        body += f"--{bnd}\r\nContent-Disposition: form-data; name=\"{name}\"; filename=\"{fn}\"\r\nContent-Type: {ct}\r\n\r\n".encode() + data + b"\r\n"
    body += f"--{bnd}--\r\n".encode()
    code, out = req(f"{API}/workers/scripts/{NAME}", "PUT", body, "multipart/form-data; boundary=" + bnd)
    return json.loads(out)

code, j = cf(f"/workers/scripts/{NAME}/settings")
first = not j.get("success")          # worker hali yo'q -> birinchi migratsiya kerak
j = upload(first)
if not j.get("success") and not first:
    log("qayta_urinish", j.get("errors")); j = upload(True)
if not j.get("success") and first:
    log("qayta_urinish", j.get("errors")); j = upload(False)
if not j.get("success"): log("worker_xato", j.get("errors")); save_and_exit(1)
log("worker", f"yuklandi {j['result'].get('modified_on')}")

# 4) bot tokeni (ixtiyoriy)
bt = os.environ.get("DARSZOR_BOT_TOKEN", "").strip()
if bt:
    code, j = cf(f"/workers/scripts/{NAME}/secrets", "PUT", {"name": "BOT_TOKEN", "text": bt, "type": "secret_text"})
    log("bot_token", "yozildi" if j.get("success") else j.get("errors"))
gk = os.environ.get("DARSZOR_GEMINI_KEY", "").strip()
if gk:
    code, j = cf(f"/workers/scripts/{NAME}/secrets", "PUT", {"name": "GEMINI_API_KEY", "text": gk, "type": "secret_text"})
    log("gemini", "yozildi" if j.get("success") else j.get("errors"))

# 5) workers.dev manzili
code, j = cf(f"/workers/scripts/{NAME}/subdomain", "POST", {"enabled": True, "previews_enabled": False})
log("workers_dev", "yoqildi" if j.get("success") else j.get("errors"))
code, j = cf("/workers/subdomain")
sub = (j.get("result") or {}).get("subdomain", "nomonovnosirbek15")
base = f"https://{NAME}.{sub}.workers.dev"
status["manzil"] = base

# 6) tekshiruv
health = None
for i in range(8):
    time.sleep(5)
    code, out = req(base + "/health", auth=False)
    if code == 200:
        health = json.loads(out); break
log("health", health or f"javob yo'q ({code})")
status["health"] = health
if health and health.get("bot"):
    code, out = req(base + "/setup", auth=False)
    try:
        s = json.loads(out); r = s.get("res", {})
        status["setup"] = {"webhook": r.get("webhook", {}).get("ok"), "menu": r.get("menu", {}).get("ok"),
                           "bot": (r.get("me", {}).get("result") or {}).get("username"),
                           "tavsif": r.get("description", {}).get("ok"), "qisqa_tavsif": r.get("short", {}).get("ok"),
                           "kanal_admin": (r.get("channel") or {}).get("admin"), "kanal": (r.get("channel") or {}).get("detail")}
    except Exception: status["setup"] = {"xato": out[:200].decode(errors="replace")}
    log("setup", status["setup"])
else:
    log("setup", "BOT_TOKEN hali qo'shilmagan")
# AI sinovi (vaqtinchalik kalit bilan)
import secrets as _sec
key = _sec.token_hex(16)
code, j = cf(f"/workers/scripts/{NAME}/secrets", "PUT", {"name": "SELFTEST_KEY", "text": key, "type": "secret_text"})
if j.get("success"):
    time.sleep(5)
    r = urllib.request.Request(base + "/selftest", headers={"x-selftest": key, "User-Agent": "Mozilla/5.0 (darszor-deploy)"})
    try:
        with urllib.request.urlopen(r, timeout=240) as res: st = json.loads(res.read())
    except Exception as e: st = {"ok": False, "error": str(e)}
    status["selftest"] = st
    tt = (st.get("models") or {}).get("test") or {}
    log("selftest", {"ok": st.get("ok"), "test": {"ms": tt.get("ms"), "model": tt.get("model"), "savollar": tt.get("n"), "docx": tt.get("docx"), "xato": tt.get("error")}, "error": st.get("error")})
    cf(f"/workers/scripts/{NAME}/secrets/SELFTEST_KEY", "DELETE")
code, out = req(base + "/app", auth=False)
log("app", f"{code} {len(out)} bayt")
save_and_exit(0)
