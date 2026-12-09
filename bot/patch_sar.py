# Prezident saralash (test-1..10): PDF oʻrniga savolma-savol mock koʻrinish, 60 daqiqa
import json,re
p='bot/ilmzor-test-bot-worker.js'
s=open(p).read()
bank=open('/home/claude/sar/bank.json').read()
# 1) savollar banki (javoblarsiz)
if 'const SAR_BANK' not in s:
    s=s.replace('const TB_HTML = ','// Prezident maktabi saralash (1-bosqich) 10 varianti — savollar qayta yozilgan, rasmlar qoʻlda chizilgan; javoblar faqat DB kalitida\nconst SAR_BANK = '+bank+';\nconst sarQs = (tt) => { const m = /Prezident maktabiga 1-bosqich \\(test-(\\d+)\\)/.exec(tt.title || \'\'); return m && tt.n === 30 ? SAR_BANK[m[1]] || null : null; };\nconst TB_HTML = ',1)
# 2) t_open: savollar, PDF yoʻq
old="  const files = [];\n  for (const f of JSON.parse(tt.files || '[]')) files.push({type: f.type, url: await furl(env, f)});\n  return TA({code, title: tt.title, n: tt.n,"
new="  const qs = sarQs(tt);\n  const files = [];\n  if (!qs) for (const f of JSON.parse(tt.files || '[]')) files.push({type: f.type, url: await furl(env, f)});\n  return TA({code, title: tt.title, n: tt.n, qs,"
assert old in s; s=s.replace(old,new)
# 3) bir martalik: 10 ta saralash testi — 60 daqiqa
old="  } catch (e) { console.log('v3_saralash', e && e.message); }"
new=old+"""
  try {
    if (!(await env.DB.prepare("SELECT 1 FROM bot_kv WHERE k = 'v3_sar60'").first())) {
      await env.DB.prepare("UPDATE tests SET tlimit = 60, retake = 1 WHERE n = 30 AND title LIKE 'Prezident maktabiga 1-bosqich (test-%)'").run();
      await env.DB.prepare("INSERT OR REPLACE INTO bot_kv (k, v) VALUES ('v3_sar60', ?)").bind(String(Date.now())).run();
    }
  } catch (e) { console.log('v3_sar60', e && e.message); }"""
assert old in s and 'v3_sar60' not in s; s=s.replace(old,new)
# 4) vaqtinchalik /diag4 ni olib tashlash
s=re.sub(r"    if \(request.method === 'GET' && url.pathname === '/diag4'\).*\n","",s)
# 5) mini ilova
i=s.index('const TB_HTML = '); j=s.index('\n',i); line=s[i+16:j]; semi=line.endswith(';')
h=json.loads(line[:-1] if semi else line)
css=""".mqh{display:flex;justify-content:space-between;align-items:center;font-weight:800;color:var(--ink2);margin-bottom:8px}
.mqh b{color:var(--navy);font-size:17px}
.mq .qt{font-size:16px;line-height:1.5;font-weight:600;color:var(--navy)}
.mq .qf{font-size:18px;font-weight:800;text-align:center;margin:10px 0;color:var(--navy)}
.mq .fig{text-align:center;margin:12px 0;background:#fff;border-radius:12px}
.mq .fig svg{width:100%;max-width:440px;height:auto}
.mo{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px}
.mo.c1{grid-template-columns:1fr}
.mo button{display:flex;align-items:center;gap:10px;text-align:left;padding:10px 12px;border:1.5px solid var(--line);border-radius:12px;background:#fff;font-weight:700;font-size:15px;color:var(--navy);min-height:50px}
.mo button i{font-style:normal;width:30px;height:30px;border-radius:50%;background:#eef3f9;display:flex;align-items:center;justify-content:center;flex:none;font-weight:900}
.mo button.on{border-color:var(--navy);background:#eef3f9}
.mo button.on i{background:var(--navy);color:#fff}
.mo button svg{width:96px;height:auto;pointer-events:none}
.mo button *{pointer-events:none}
.pn{display:flex;gap:8px;margin-top:14px}
.pn .btn{flex:1}
.qnav{display:grid;grid-template-columns:repeat(6,1fr);gap:6px}
.qnav button{height:38px;border-radius:9px;border:1.5px solid var(--line);background:#fff;font-weight:800;color:var(--ink2)}
.qnav button.a{background:#e3f6ec;border-color:var(--ok);color:var(--ok)}
.qnav button.cur{border-color:var(--navy);box-shadow:inset 0 0 0 2px var(--navy);color:var(--navy)}
"""
assert '.tmr{' in h; h=h.replace('.tmr{',css+'.tmr{',1)
old="  if(T.files.length)h+='<div class=\"card files\">"
new="  if(T.qs&&T.qs.length)return h+mockQ(T);\n"+old
assert old in h; h=h.replace(old,new,1)
js=r"""
// ---- mock koʻrinish: savolma-savol (Prezident saralash testlari)
var LT=['A','B','C','D','E'];
function moBtn(T,i,k,o){var l=LT[k].toLowerCase(),img=o.indexOf('IMG:')===0;return '<button class="'+(T.ans[i]===l?'on':'')+'" data-mo="'+i+':'+l+'"><i>'+LT[k]+'</i>'+(img?o.slice(4):'<span>'+esc(o)+'</span>')+'</button>';}
function mockQ(T){var n=T.n,i=Math.max(0,Math.min(n-1,T.cur||0)),q=T.qs[i]||{t:'',o:[]};T.cur=i;
  var long=q.col||q.o.some(function(o){return o.indexOf('IMG:')!==0&&o.length>16;});
  var h='<div class="card mq" id="mq"><div class="mqh"><span>Savol <b>'+(i+1)+'</b> / '+n+'</span><span>✅ '+answered(T)+' ta belgilandi</span></div>'+
    '<div class="qt">'+esc(q.t)+'</div>'+(q.f?'<div class="qf">'+esc(q.f)+'</div>':'')+(q.fig?'<div class="fig">'+q.fig+'</div>':'')+
    '<div class="mo'+(long?' c1':'')+'">'+q.o.map(function(o,k){return moBtn(T,i,k,o);}).join('')+'</div>'+
    '<div class="pn"><button class="btn soft" data-qn="'+(i-1)+'"'+(i?'':' disabled')+'>← Oldingi</button>'+(i<n-1?'<button class="btn" data-qn="'+(i+1)+'">Keyingi →</button>':'<button class="btn aq" id="tsub2">✅ Yakunlash</button>')+'</div></div>';
  h+='<div class="card"><h3>🧭 Savollar</h3><div class="qnav">';
  for(var k=0;k<n;k++)h+='<button class="'+(T.ans[k]?'a':'')+(k===i?' cur':'')+'" data-qn="'+k+'">'+(k+1)+'</button>';
  h+='</div><p class="muted" style="margin-bottom:0">Yashil — javob belgilangan savollar. Javoblar avtomatik saqlanadi.</p></div>';
  setTimeout(function(){bar('<button class="btn aq" id="tsub">✅ Yuborish · '+answered(T)+' / '+n+'</button>');},0);
  return h;}
"""
old="function answered(T){"
assert old in h; h=h.replace(old,js+old,1)
old="  if(d.ans){"
new=("  if(d.mo){var p2=d.mo.split(':'),T4=S.d.T,qi=+p2[0];T4.ans[qi]=T4.ans[qi]===p2[1]?'':p2[1];hap();saveDraft();var y4=window.scrollY;render();window.scrollTo(0,y4);"
     "if(T4.ans[qi]&&qi<T4.n-1){clearTimeout(T4._adv);}return;}\n"
     "  if(d.qn!==undefined&&S.d.T&&S.d.T.qs){var T5=S.d.T;T5.cur=Math.max(0,Math.min(T5.n-1,+d.qn));hap();render();var mq=$('mq');if(mq)window.scrollTo(0,Math.max(0,mq.getBoundingClientRect().top+window.scrollY-120));return;}\n"
     "  if(t.id==='tsub2'){t=$('tsub')||t;}\n"+old)
assert old in h; h=h.replace(old,new,1)
old="  if(t.id==='tsub'){"
assert old in h; h=h.replace(old,"  if(t.id==='tsub'||t.id==='tsub2'){",1)
s=s[:i]+'const TB_HTML = '+json.dumps(h,ensure_ascii=False)+(';' if semi else '')+s[j:]
open(p,'w').write(s)
print('ok',len(s))
