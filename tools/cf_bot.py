#!/usr/bin/env python3
"""Ilmzor test boti: Cloudflare'dan jonli kodni olish (pull) va yuklash (push).
CF_API_TOKEN muhit o'zgaruvchisidan olinadi. Bindinglar (DB, BAHO, sirlar) va cron o'zgarmaydi."""
import json, os, sys, email, urllib.request, uuid

ACC = os.environ.get("CF_ACCOUNT_ID", "b0602a7617294e15c7db49efb3a23597")
NAME = os.environ.get("CF_SCRIPT", "ilmzor-test-bot")
TOK = os.environ["CF_API_TOKEN"]
BASE = f"https://api.cloudflare.com/client/v4/accounts/{ACC}/workers/scripts/{NAME}"

def req(url, method="GET", data=None, ctype=None):
    r = urllib.request.Request(url, method=method, data=data)
    r.add_header("Authorization", "Bearer " + TOK)
    if ctype: r.add_header("Content-Type", ctype)
    with urllib.request.urlopen(r, timeout=120) as res:
        return res.read(), res.headers.get("Content-Type", "")

def pull(outdir):
    os.makedirs(outdir, exist_ok=True)
    body, ct = req(BASE + "/content/v2")
    names = []
    if ct.startswith("multipart/"):
        msg = email.message_from_bytes(b"Content-Type: " + ct.encode() + b"\r\n\r\n" + body)
        for part in msg.walk():
            if part.is_multipart(): continue
            fn = part.get_param("name", header="content-disposition") or part.get_filename()
            if not fn: continue
            open(os.path.join(outdir, os.path.basename(fn)), "wb").write(part.get_payload(decode=True)); names.append(fn)
    else:
        open(os.path.join(outdir, "worker.js"), "wb").write(body); names.append("worker.js")
    st, _ = req(BASE + "/settings")
    s = json.loads(st)["result"]
    for b in s.get("bindings", []):
        b.pop("text", None)  # sir qiymatlari API orqali kelmaydi, baribir tozalaymiz
    json.dump(s, open(os.path.join(outdir, "settings.json"), "w"), indent=1, ensure_ascii=False)
    try:
        sc, _ = req(BASE + "/schedules"); json.dump(json.loads(sc)["result"], open(os.path.join(outdir, "schedules.json"), "w"), indent=1)
    except Exception as e: print("schedules:", e)
    print("olindi:", names)

def push(main_file, compat=None, extra=()):
    s = json.loads(req(BASE + "/settings")[0])["result"]
    meta = {"main_module": "worker.js", "compatibility_date": compat or s.get("compatibility_date") or "2026-11-07",
            "compatibility_flags": s.get("compatibility_flags") or [],
            "keep_bindings": ["d1", "service", "secret_text", "plain_text", "kv_namespace", "r2_bucket", "json", "secret_key", "analytics_engine", "queue", "durable_object_namespace", "ai", "browser", "assets", "version_metadata", "workflow"]}
    if s.get("observability"): meta["observability"] = s["observability"]
    bnd = "----ilmzor" + uuid.uuid4().hex
    code = open(main_file, "rb").read()
    parts = [("metadata", "blob", "application/json", json.dumps(meta).encode()),
             ("worker.js", "worker.js", "application/javascript+module", code)]
    for f in extra:  # qo'shimcha modullar (masalan baho: card.mjs, fonts.mjs, resvg.mjs, resvg.wasm)
        bn = os.path.basename(f); ct = "application/wasm" if bn.endswith(".wasm") else "application/javascript+module"
        parts.append((bn, bn, ct, open(f, "rb").read()))
    body = b""
    for name, fn, ct, data in parts:
        body += f"--{bnd}\r\nContent-Disposition: form-data; name=\"{name}\"; filename=\"{fn}\"\r\nContent-Type: {ct}\r\n\r\n".encode() + data + b"\r\n"
    body += f"--{bnd}--\r\n".encode()
    out, _ = req(BASE, "PUT", body, "multipart/form-data; boundary=" + bnd)
    j = json.loads(out)
    if not j.get("success"): print(json.dumps(j, indent=1)); sys.exit(1)
    print("yuklandi:", j["result"].get("id"), j["result"].get("modified_on"))

if __name__ == "__main__":
    if sys.argv[1] == "pull": pull(sys.argv[2])
    else: push(sys.argv[2], extra=sys.argv[3:])
