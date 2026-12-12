#!/usr/bin/env python3
"""ilmzor-darslar-bot: darslar/edit/ dagi modullarni yuklash. Bindinglar, sirlar va assets saqlanadi."""
import json, os, sys, glob, uuid, urllib.request
ACC="b0602a7617294e15c7db49efb3a23597"; NAME="ilmzor-darslar-bot"; TOK=os.environ["CF_API_TOKEN"]
BASE=f"https://api.cloudflare.com/client/v4/accounts/{ACC}/workers/scripts/{NAME}"
def req(url,method="GET",data=None,ct=None):
    r=urllib.request.Request(url,method=method,data=data); r.add_header("Authorization","Bearer "+TOK)
    if ct: r.add_header("Content-Type",ct)
    try:
        with urllib.request.urlopen(r,timeout=180) as res: return res.read()
    except urllib.error.HTTPError as e: return e.read()
s=json.loads(req(BASE+"/settings"))["result"]
meta={"main_module":"worker.js","compatibility_date":s.get("compatibility_date"),"compatibility_flags":s.get("compatibility_flags") or [],
 "keep_assets":True,"keep_bindings":["d1","service","secret_text","plain_text","kv_namespace","r2_bucket","json","secret_key","analytics_engine","queue","durable_object_namespace","ai","browser","assets","version_metadata","workflow"]}
for k in ("observability","placement","limits","tail_consumers","logpush"):
    if s.get(k): meta[k]=s[k]
parts=[("metadata","blob","application/json",json.dumps(meta).encode())]
for f in sorted(glob.glob("darslar/edit/*")):
    bn=os.path.basename(f)
    ct="application/javascript+module" if bn.endswith(".js") else "text/plain"
    parts.append((bn,bn,ct,open(f,"rb").read()))
b="----dz"+uuid.uuid4().hex; body=b""
for n,fn,ct,d in parts:
    body+=f"--{b}\r\nContent-Disposition: form-data; name=\"{n}\"; filename=\"{fn}\"\r\nContent-Type: {ct}\r\n\r\n".encode()+d+b"\r\n"
body+=f"--{b}--\r\n".encode()
j=json.loads(req(BASE,"PUT",body,"multipart/form-data; boundary="+b))
print(json.dumps({k:j.get(k) for k in ("success","errors")},ensure_ascii=False))
if not j.get("success"): sys.exit(1)
