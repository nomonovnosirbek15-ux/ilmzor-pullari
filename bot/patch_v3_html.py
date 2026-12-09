"""Mini ilova (TB_HTML) uchun v3 o'zgarishlari. apply(html) -> html"""

def apply(html):
    s = html

    def rep(a, b, cnt=1):
        nonlocal s
        n = s.count(a)
        assert n == cnt, (n, a[:120])
        s = s.replace(a, b)

    def cut(start, end):
        """start..end (end kiritilmaydi) oralig'ini qaytaradi"""
        i = s.index(start); j = s.index(end, i)
        assert s.count(start) == 1
        return s[i:j]

    # ---- CSS
    rep("a{color:var(--navy2)}\n</style>", """a{color:var(--navy2)}
.q input.w{flex:1;height:40px;border-radius:10px;padding:6px 10px;font-weight:800}
.q input.w.on{border-color:var(--navy);background:#eef3f9}
.tmr{position:sticky;top:58px;z-index:4;background:var(--navy);color:#fff;border-radius:12px;padding:9px 14px;font-weight:800;display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;box-shadow:0 4px 14px rgba(14,34,58,.2)}
.tmr b{font-size:20px;font-variant-numeric:tabular-nums;letter-spacing:1px}
.tmr.low{background:var(--bad)}
.tb{display:flex;align-items:center;gap:8px;margin:7px 0}
.tb .tn{width:42%;font-weight:700;font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tb .bx{flex:1;height:9px;background:#e9eef5;border-radius:5px;overflow:hidden}
.tb .bx i{display:block;height:100%;border-radius:5px}
.tb b{width:44px;text-align:right}
.li .rt{flex:none}
</style>""")

    # ---- test topshirish oynasi (butunlay yangi)
    old_test = cut("VIEWS.test=function(){", "\n// ---------- natijalarim")
    new_test = r"""VIEWS.test=function(){var T=S.d.T;
  if(!T)return '<div class="card"><h2>✍️ Test topshirish</h2><p class="muted">Ustozingiz bergan <b>4 belgili test kodini</b> yozing.</p><input id="tcode" maxlength="4" placeholder="A7K3" style="text-transform:uppercase;font-size:24px;text-align:center;letter-spacing:6px;font-weight:900" autocomplete="off"><div class="err" id="er"></div><br><button class="btn" id="topen">Testni ochish</button></div>';
  if(T.result){var R=T.result;var h0='<div class="card" style="text-align:center"><div style="font-size:44px">'+(R.pct>=90?'🏆':R.pct>=70?'👏':R.pct>=50?'🙂':'📚')+'</div><h2>'+(R.practice?'🔁 Mashq natijasi':'Natijangiz')+'</h2><div class="big" style="color:'+pcol(R.pct)+'">'+R.pct+'%</div><p><b>'+R.ok+' / '+R.n+'</b> · '+esc(R.title)+(R.secs?' · ⏱ '+fsec(R.secs):'')+'</p>'+(R.wrong.length?'<p class="muted">❌ Xato savollar: '+R.wrong.join(', ')+'</p>':'<p>✅ Hammasi toʻgʻri! Barakalla!</p>')+
    (R.practice?'<p class="muted">Bu '+R.tries+'-mashq urinishi — reytingga kirmaydi.</p>':'<p class="muted">Test yopilgach toʻgʻri javoblar va reytingni «📊 Natijalarim»da koʻrasiz.</p>')+
    (R.retake?'<button class="btn aq" id="tretry">🔁 Yana ishlash (mashq)</button><br><br>':'')+'<button class="btn soft" id="tnew">Boshqa test</button></div>';
    if(R.topics&&R.topics.length)h0+='<div class="card"><h3>📈 Mavzular boʻyicha</h3>'+tbars(R.topics)+'</div>';return h0;}
  if(T.done)return '<div class="card" style="text-align:center"><h2>'+esc(T.title)+'</h2><p>Siz bu testni topshirgansiz:</p><div class="big" style="color:'+pcol(T.done.pct)+'">'+T.done.pct+'%</div><p><b>'+T.done.ok+' / '+T.done.n+'</b></p>'+(T.tries?'<p class="muted">🔁 Mashq urinishlari: '+T.tries+'</p>':'')+
    (T.canRetake?'<button class="btn aq" id="tretry">🔁 Qayta ishlash (mashq)</button><p class="muted">Mashq natijasi reytingga kirmaydi.</p>':'')+
    (T.canReveal?'<button class="btn" data-rev="'+T.code+'">📋 Javoblar va reyting</button>':'<p class="muted">Test yopilgach toʻgʻri javoblar va reyting koʻrinadi.</p>')+'<br><br><button class="btn soft" id="tnew">Boshqa test</button></div>';
  var n=T.n,A=T.ans,Wa=T.wans,K=T.kinds||'',L=T.opts==5?['A','B','C','D','E']:['A','B','C','D'];
  var h=(T.endsAt?'<div class="tmr" id="tmr"><span>⏱ Qolgan vaqt</span><b id="tmrv">'+mmss(T.endsAt-sNow())+'</b></div>':'')+'<div class="card"><h2>'+esc(T.title)+'</h2>'+(T.practice?'<span class="tag y">🔁 Mashq — reytingga kirmaydi</span> ':'')+'<div class="muted">'+n+' ta savol'+(T.tlimit?' · ⏱ '+T.tlimit+' daqiqa':'')+(T.deadline?' · ⏰ muddat: <b>'+fdt(T.deadline)+'</b>':'')+'</div></div>';
  if(T.files.length)h+='<div class="card files"><h3>📄 Test</h3>'+T.files.map(function(f,i){return f.type==='photo'?'<img src="'+f.url+'" alt="">':'<button class="btn soft" style="margin-bottom:8px" data-open="'+esc(f.url)+'">📄 PDF faylni ochish ('+(i+1)+')</button>';}).join('')+'</div>';
  h+='<div class="card"><h3>✍️ Javob varagʻi</h3><p class="muted" style="margin-top:0">Javoblar avtomatik saqlanib boradi'+(K.indexOf('w')>=0?'. ✍️ Yozma savollarga javobni oʻzingiz yozing':'')+'.</p>';
  for(var i=0;i<n;i++){h+='<div class="q"><span class="n">'+(i+1)+'.</span>';
    if(K[i]==='w')h+='<input class="w'+(Wa[i]?' on':'')+'" data-w="'+i+'" value="'+esc(Wa[i]||'')+'" placeholder="Javobni yozing" autocomplete="off" autocapitalize="off">';
    else h+=L.map(function(l){return '<button class="'+(A[i]===l.toLowerCase()?'on':'')+'" data-ans="'+i+':'+l.toLowerCase()+'">'+l+'</button>';}).join('');
    h+='</div>';}
  h+='</div>';
  setTimeout(function(){bar('<button class="btn aq" id="tsub">✅ Yuborish · '+answered(T)+' / '+n+'</button>');},0);
  return h;};
VIEWS.test.after=function(){tick();};
function answered(T){var c=0;for(var i=0;i<T.n;i++){if((T.kinds||'')[i]==='w'?String(T.wans[i]||'').trim():T.ans[i])c++;}return c;}
function updBar(){var b=$('tsub'),T=S.d.T;if(b&&T)b.textContent='✅ Yuborish · '+answered(T)+' / '+T.n;}
function sNow(){var T=S.d.T;return Date.now()+(T&&T.off||0);}
function mmss(ms){var s=Math.max(0,Math.ceil(ms/1000)),m=Math.floor(s/60);return (m>=60?Math.floor(m/60)+':'+String(m%60).padStart(2,'0'):m)+':'+String(s%60).padStart(2,'0');}
function fsec(s){s=Math.round(s||0);var m=Math.floor(s/60);return m?m+' daq '+(s%60)+' s':s+' s';}
var TMR=null;
function tick(){clearInterval(TMR);var T=S.d.T;if(!T||!T.endsAt||T.result||T.done)return;
  var f=function(){var T3=S.d.T;if(!T3||T3.result||!T3.endsAt||S.view!=='test'){clearInterval(TMR);return;}var left=T3.endsAt-sNow(),el=$('tmrv'),bx=$('tmr');
    if(el)el.textContent=mmss(left);if(bx)bx.className='tmr'+(left<=60000?' low':'');
    if(left<=0&&!T3._sub){clearInterval(TMR);hap('err');toast('⏰ Vaqt tugadi — javoblar topshirilmoqda');doSubmit(true);}};
  f();TMR=setInterval(f,1000);}
function choiceStr(T){var s='';for(var i=0;i<T.n;i++)s+=T.ans[i]||'-';return s;}
function saveDraft(){var T=S.d.T;if(!T||T.result||T.done)return;
  try{localStorage.setItem('ilz_d_'+T.code,JSON.stringify({c:choiceStr(T),w:T.wans,at:Date.now()}));}catch(e){}
  clearTimeout(T._ds);T._ds=setTimeout(function(){api('t_draft',{code:T.code,c:choiceStr(T),w:T.wans}).catch(function(){});},1200);}
function prepT(j){j.off=(j.now||Date.now())-Date.now();var d=j.draft||{c:'',w:{}};
  if(!d.c.replace(/-/g,'')&&!Object.keys(d.w||{}).length){try{var l=JSON.parse(localStorage.getItem('ilz_d_'+j.code)||'null');if(l&&!j.done)d=l;}catch(e){}}
  j.ans=new Array(j.n||0).fill('').map(function(_,i){var c=(d.c||'')[i];return c&&c!=='-'?c:'';});j.wans=d.w||{};return j;}
function openTest(code,btn,practice){api('t_open',{code:code,practice:practice?1:0}).then(function(j){S.d.T=prepT(j);hap();window.scrollTo(0,0);render();}).catch(function(e){if(btn)btn.disabled=false;var er=$('er');if(er)er.textContent=e.message;else say(e.message);hap('err');});}
function doSubmit(auto){var T=S.d.T;if(!T||T._sub)return;T._sub=true;var b=$('tsub');if(b)b.disabled=true;clearTimeout(T._ds);
  api('t_submit',{code:T.code,answers:choiceStr(T),w:T.wans,auto:auto?1:0}).then(function(j){clearInterval(TMR);try{localStorage.removeItem('ilz_d_'+T.code);}catch(e){}T.result=j;hap('ok');S.d.mine=null;go('test',false);window.scrollTo(0,0);})
  .catch(function(e){T._sub=false;if(b)b.disabled=false;say(e.message);});}
function tbars(list){return list.slice(0,10).map(function(x){return '<div class="tb"><span class="tn">'+esc(x.t)+'</span><span class="bx"><i style="width:'+Math.max(3,x.pct)+'%;background:'+pcol(x.pct)+'"></i></span><b style="color:'+pcol(x.pct)+'">'+x.pct+'%</b></div>';}).join('');}
"""
    s = s.replace(old_test, new_test)

    # ---- Natijalarim: mavzular va mashq
    old_mine = cut("VIEWS.mine=function(){", "VIEWS.reveal=function(){")
    new_mine = r"""VIEWS.mine=function(){var j=load('mine','t_mine');if(!j)return L();if(j.error)return errBox(j);
  if(!j.results.length)return '<div class="card empty">Hali test topshirmagansiz.<br><br><button class="btn" data-go="test">✍️ Test topshirish</button></div>';
  var avg=Math.round(j.results.reduce(function(s,r){return s+r.pct;},0)/j.results.length);
  var h='<div class="card"><h2>📊 Natijalarim</h2><div class="muted">Oʻrtacha: <b>'+avg+'%</b> · '+j.results.length+' ta test</div><div class="prog"><i style="width:'+avg+'%"></i></div></div>';
  if(j.topics&&j.topics.length)h+='<div class="card"><h3>📈 Mavzular boʻyicha</h3><p class="muted" style="margin-top:0">Eng qiyin mavzular tepada — shularni takrorlang.</p>'+tbars(j.topics)+'</div>';
  return h+'<div class="card">'+j.results.map(function(r){return '<div class="li"><span class="pc" style="background:'+pcol(r.pct)+'">'+r.pct+'%</span><span class="tx"><b>'+esc(r.title)+'</b><small>'+r.code+' · '+r.ok+'/'+r.n+' · '+fdt(r.at)+(r.secs?' · ⏱ '+fsec(r.secs):'')+(r.tries?' · 🔁 '+r.tries+' mashq'+(r.best!=null?' (eng yaxshi '+r.best+'%)':''):'')+'</small></span>'+
    (r.reveal?'<button class="chip rt" data-rev="'+r.code+'">📋</button>':'')+(r.retake?'<button class="chip rt" data-retry="'+r.code+'">🔁</button>':'')+'</div>';}).join('')+'</div>';};
"""
    s = s.replace(old_mine, new_mine)

    # ---- Javoblar: yozma javoblar va mavzular
    rep("j.key.split('').map(function(k,i){var a=j.me?j.me.answers[i]:null;var ok=!j.me||a===k;return '<span style=\"'+(ok?'':'background:#fdeaea;color:var(--bad)')+'\">'+(i+1)+'. '+k.toUpperCase()+(ok||!a||a==='-'?'':' <s>'+a.toUpperCase()+'</s>')+'</span>';})",
        "j.key.split('').map(function(k,i){var a=j.me?j.me.answers[i]:null;var ok=!j.me||a===k;var kw=k==='_'?esc(((j.w||{})[i]||['?'])[0]):k.toUpperCase();var aw=k==='_'?esc(((j.me&&j.me.wans)||{})[i]||''):String(a||'').toUpperCase();return '<span style=\"'+(ok?'':'background:#fdeaea;color:var(--bad)')+'\">'+(i+1)+'. '+kw+(ok||!a||a==='-'||!aw?'':' <s>'+aw+'</s>')+'</span>';})")
    rep("  h+='<div class=\"card\"><h3>🏆 Reyting</h3>'",
        "  if(j.me&&j.me.topics&&j.me.topics.length)h+='<div class=\"card\"><h3>📈 Mavzular boʻyicha</h3>'+tbars(j.me.topics)+'</div>';\n  h+='<div class=\"card\"><h3>🏆 Reyting</h3>'")

    # ---- Profil: ota-onani ulash
    rep("'<div class=\"card\"><div class=\"muted\">Rol: <b>'+esc(m.roleName)+'</b></div></div>';};",
        "parCard()+'<div class=\"card\"><div class=\"muted\">Rol: <b>'+esc(m.roleName)+'</b></div></div>';};\n"
        "function parCard(){var P=load('par','p_get');return '<div class=\"card\"><h3>👨‍👩‍👧 Ota-onani ulash</h3><p class=\"muted\" style=\"margin-top:0\">Ulangan ota-ona har bir test natijangizni Telegram’da darhol oladi.</p>'+"
        "(P&&P.parents&&P.parents.length?P.parents.map(function(p){return '<div class=\"li\"><span style=\"font-size:20px\">👤</span><span class=\"tx\"><b>'+esc(p.name)+'</b><small>'+fdt(p.at)+' dan beri</small></span><button class=\"chip rt\" data-punl=\"'+p.id+'\">✖</button></div>';}).join(''):'')+"
        "'<button class=\"btn aq\" id=\"plink\" style=\"margin-top:8px\">🔗 Havolani ota-onaga yuborish</button></div>';}")

    # ---- Yangi test: kalit yordami, vaqt, mashq, variantlar, mavzular
    old_new = cut("VIEWS.tt_new=function(){", "function keyLen(s){")
    new_new = r"""VIEWS.tt_new=function(){var F=S.d.tf;var ch=function(k,v,t){return '<button class="chip'+((F[k]||0)===v?' on':'')+'" data-tfo="'+k+'" data-v="'+v+'">'+t+'</button>';};return '<div class="card"><h2>➕ Yangi test</h2>'+
  '<label>1. Test fayllari (rasm yoki PDF)</label><input type="file" id="tfiles" multiple accept="image/*,application/pdf"><div class="muted" id="tfn">'+(F.files.length?F.files.length+' ta fayl tanlandi':'Bir nechta rasm tanlasa boʻladi')+'</div>'+
  '<label>2. Javoblar kaliti</label><textarea id="tkey" placeholder="abcdabcd… yoki 1a 2b 3c …">'+esc(F.key)+'</textarea><div class="muted" id="tkn">'+(keyLen(F.key)?keyLen(F.key)+' ta savol':'')+'</div><div class="muted">✍️ Yozma javobli savol — javob kvadrat qavsda: <b>ab[12]c</b> yoki <b>3[3/4|0.75]</b> (bir nechta toʻgʻri variant <b>|</b> bilan).</div>'+
  '<label>3. Test nomi</label><input id="ttitle" placeholder="Masalan: 5-sinf, kasrlar" value="'+esc(F.title)+'">'+
  '<label>4. Vaqt chegarasi</label><div class="chips">'+TLS.map(function(x){return ch('tl',x[0],x[1]);}).join('')+'</div>'+
  '<label>5. Necha marta ishlasa boʻladi?</label><div class="chips">'+ch('rt',0,'Faqat 1 marta')+ch('rt',1,'🔁 Mashq uchun qayta-qayta')+'</div><div class="muted">Birinchi urinish reytingga kiradi, keyingilari — mashq.</div>'+
  '<label>6. Javob variantlari</label><div class="chips">'+ch('op',0,'A–D')+ch('op',5,'A–E')+'</div>'+
  '<label>7. Mavzular (ixtiyoriy)</label><textarea id="ttop" style="min-height:60px" placeholder="1-5: Kasrlar; 6-10: Tenglamalar">'+esc(F.tp||'')+'</textarea><div class="muted">Oʻquvchi va siz qaysi mavzu qiyin ekanini koʻrasiz.</div>'+
  '<div class="err" id="er"></div><button class="btn aq" id="tcreate">✅ Testni yaratish</button></div>';};
var TLS=[[0,'♾ Cheksiz'],[15,'15 daq'],[30,'30 daq'],[45,'45 daq'],[50,'50 daq'],[60,'1 soat'],[90,'1,5 soat'],[120,'2 soat'],[180,'3 soat']];
"""
    s = s.replace(old_new, new_new)
    old_kl = cut("function keyLen(s){", "\nVIEWS.tt_view=function(){")
    s = s.replace(old_kl, r"""function keyLen(s){s=String(s||'').toLowerCase().replace(/[абвгдсц]/g,function(c){return{'а':'a','б':'b','в':'c','г':'d','д':'e','с':'c','ц':'c'}[c];});var b=s.replace(/\[[^\]]*\]/g,'[]');if(/\d/.test(b)){var m,re=/(\d+)\s*[-.):=]?\s*(\[[^\]]*\]|[a-e])/g,mx=0;while((m=re.exec(s)))mx=Math.max(mx,+m[1]);return mx;}return (b.match(/\[\]|[a-e]/g)||[]).length;}""")

    # ---- Test sozlamalari (ustoz)
    rep("value=\"'+j.key.toUpperCase()+'\"", "value=\"'+esc(j.keyText||j.key.toUpperCase())+'\"")
    rep("  h+='<div class=\"card\"><h3>⚙️ Sozlash</h3>",
        r"""  h+='<div class="card"><h3>⏱ Topshirish tartibi</h3><div class="muted">Vaqt: <b>'+(j.tlimit?j.tlimit+' daqiqa':'cheksiz')+'</b> · '+(j.retake?'🔁 qayta-qayta (mashq)':'faqat 1 marta')+' · variantlar: <b>'+(j.opts==5?'A–E':'A–D')+'</b>'+(j.practice&&j.practice.n?' · mashq: <b>'+j.practice.n+'</b> urinish ('+j.practice.users+' kishi)':'')+'</div>'+
    '<label>Vaqt chegarasi</label><div class="chips">'+TLS.map(function(x){return '<button class="chip'+((j.tlimit||0)===x[0]?' on':'')+'" data-tset="tlimit" data-v="'+x[0]+'">'+x[1]+'</button>';}).join('')+'</div>'+
    '<label>Necha marta ishlasa boʻladi?</label><div class="chips"><button class="chip'+(j.retake?'':' on')+'" data-tset="retake" data-v="0">Faqat 1 marta</button><button class="chip'+(j.retake?' on':'')+'" data-tset="retake" data-v="1">🔁 Mashq uchun qayta-qayta</button></div>'+
    '<label>Javob variantlari</label><div class="chips"><button class="chip'+(j.opts==5?'':' on')+'" data-tset="opts" data-v="4">A–D</button><button class="chip'+(j.opts==5?' on':'')+'" data-tset="opts" data-v="5">A–E</button></div>'+
    '<label>Mavzular</label><textarea id="etop" style="min-height:60px" placeholder="1-5: Kasrlar; 6-10: Tenglamalar">'+esc(j.topicsText||'')+'</textarea><button class="chip" data-tset="topics" style="margin-top:6px">💾 Mavzularni saqlash</button></div>';
  if(j.topicStats&&j.topicStats.length)h+='<div class="card"><h3>📈 Guruh — mavzular boʻyicha</h3>'+tbars(j.topicStats)+'</div>';
  h+='<div class="card"><h3>⚙️ Sozlash</h3>""")
    rep("<div class=\"muted\">Kalit oʻzgarsa, natijalar qayta hisoblanadi.",
        "<div class=\"muted\">✍️ Yozma javob kvadrat qavsda: <b>[12]</b>. Kalit oʻzgarsa, natijalar qayta hisoblanadi.")

    # ---- hodisalar
    rep("  if(t.id==='topen'){var c=$('tcode').value.trim();t.disabled=true;api('t_open',{code:c}).then(function(j){j.ans=new Array(j.n||0).fill('');S.d.T=j;hap();render();}).catch(function(e){t.disabled=false;$('er').textContent=e.message;hap('err');});return;}",
        "  if(t.id==='topen'){var c=$('tcode').value.trim();t.disabled=true;openTest(c,t);return;}\n"
        "  if(t.id==='tretry'){var Tq=S.d.T;t.disabled=true;openTest(Tq.code,t,true);return;}\n"
        "  if(d.retry){S.d.T=null;go('test');openTest(d.retry,null,true);return;}\n"
        "  if(t.id==='plink'){t.disabled=true;api('p_link').then(function(j){S.d.par=j;render();var tx='Ilmzor: test natijalarimni shu havola orqali kuzating 👇';try{W.openTelegramLink('https://t.me/share/url?url='+encodeURIComponent(j.url)+'&text='+encodeURIComponent(tx));}catch(_){copy(j.url);}}).catch(function(e){t.disabled=false;say(e.message);});return;}\n"
        "  if(d.punl){ask('Ota-ona uzilsinmi? Endi natijalar unga bormaydi.',function(){api('p_unlink',{pid:+d.punl}).then(function(j){S.d.par=j;render();});});return;}\n"
        "  if(d.tfo){S.d.tf[d.tfo]=+d.v;var y0=window.scrollY;render();window.scrollTo(0,y0);return;}")
    rep("T.ans[+p[0]]=T.ans[+p[0]]===p[1]?'':p[1];hap();",
        "T.ans[+p[0]]=T.ans[+p[0]]===p[1]?'':p[1];hap();saveDraft();")
    old_sub = cut("  if(t.id==='tsub'){", "\n  if(t.id==='tnew')")
    s = s.replace(old_sub, "  if(t.id==='tsub'){var T2=S.d.T,left=T2.n-answered(T2);ask((left?'⚠️ '+left+' ta savol javobsiz qoldi. ':'')+'Javoblarni yuborasizmi?'+(T2.practice?'':' Natija bir marta hisoblanadi.'),function(){doSubmit(false);});return;}")
    rep("  if(t.id==='tnew'){S.d.T=null;render();return;}", "  if(t.id==='tnew'){clearInterval(TMR);S.d.T=null;render();return;}")
    rep("TF.key=$('tkey').value;TF.title=$('ttitle').value;", "TF.key=$('tkey').value;TF.title=$('ttitle').value;TF.tp=$('ttop').value;")
    rep("upl('tt_new',{key:TF.key,title:TF.title}", "upl('tt_new',{key:TF.key,title:TF.title,tlimit:TF.tl||0,retake:TF.rt?1:0,opts:TF.op===5?5:4,topics:TF.tp||''}")
    rep("else if(d.tset==='hours')body.hours=+d.v;else body[d.tset]=d.v==='1';",
        "else if(d.tset==='hours')body.hours=+d.v;else if(d.tset==='tlimit')body.tlimit=+d.v;else if(d.tset==='retake')body.retake=d.v==='1';else if(d.tset==='opts'){body.opts=1;body.opts5=d.v==='5';}else if(d.tset==='topics')body.topics=$('etop').value;else body[d.tset]=d.v==='1';")
    rep("  if(t.id==='ttitle'){S.d.tf.title=t.value;return;}",
        "  if(t.id==='ttitle'){S.d.tf.title=t.value;return;}\n  if(t.id==='ttop'){S.d.tf.tp=t.value;return;}\n  if(d.w!=null&&S.d.T&&S.d.T.wans){S.d.T.wans[d.w]=t.value;t.className='w'+(t.value.trim()?' on':'');saveDraft();updBar();return;}")
    # ilova test havolasi bilan ochilsa: #t=KOD
    rep("  var h=location.hash.slice(1);if(h&&VIEWS[h]){",
        "  var h=location.hash.slice(1);if(/^t=[A-Za-z0-9]{4}$/.test(h)){S.stack=['home'];S.view='test';S.d.T=null;render();openTest(h.slice(2).toUpperCase());return;}if(h&&VIEWS[h]){")
    return s
