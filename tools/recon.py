#!/usr/bin/env python3
"""Vaqtinchalik razvedka: worker kodlarini oladi, D1 maʼlumotini SHIFRLAB chiqaradi (repo ochiq — ochiq matn chiqmaydi)."""
import json, os, sys, base64, urllib.request
from cryptography.hazmat.primitives import serialization, hashes
from cryptography.hazmat.primitives.asymmetric import padding
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
ACC = "b0602a7617294e15c7db49efb3a23597"; TOK = os.environ["CF_API_TOKEN"]
API = f"https://api.cloudflare.com/client/v4/accounts/{ACC}"
def req(path, method="GET", body=None):
    r = urllib.request.Request(API + path, method=method, data=json.dumps(body).encode() if body is not None else None)
    r.add_header("Authorization", "Bearer " + TOK); r.add_header("Content-Type", "application/json")
    try:
        with urllib.request.urlopen(r, timeout=120) as res: return json.loads(res.read())
    except urllib.error.HTTPError as e: return {"success": False, "status": e.code, "body": e.read().decode()[:300]}
out = {}
sc = req("/workers/scripts"); out["scripts"] = [s["id"] for s in sc.get("result") or []] if sc.get("success") else sc
dbs = req("/d1/database?per_page=50"); out["dbs"] = [(d["name"], d["uuid"]) for d in dbs.get("result") or []] if dbs.get("success") else dbs
Q = json.load(open(sys.argv[1]))
for name, uuid_ in (out["dbs"] if isinstance(out["dbs"], list) else []):
    for sql in Q.get(name, []):
        r = req(f"/d1/database/{uuid_}/query", "POST", {"sql": sql})
        out[name + " :: " + sql[:60]] = [x.get("results") for x in r.get("result") or []] if r.get("success") else r
pub = serialization.load_der_public_key(base64.b64decode(open("tools/recon_pub.b64").read()))
k = AESGCM.generate_key(256); iv = os.urandom(12)
d = AESGCM(k).encrypt(iv, json.dumps(out, ensure_ascii=False).encode(), None)
ek = pub.encrypt(k, padding.OAEP(mgf=padding.MGF1(hashes.SHA256()), algorithm=hashes.SHA256(), label=None))
open("recon.enc", "w").write(json.dumps({"k": base64.b64encode(ek).decode(), "iv": base64.b64encode(iv).decode(), "d": base64.b64encode(d).decode()}))
print("shifrlangan:", len(d), "bayt")
