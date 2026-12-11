// Darszor — maktab o'qituvchilari uchun yordamchi.
// Cloudflare Worker: Telegram bot (@darszorbot) + Mini App (/app) + API.
// Bog'lanishlar: DBDO (Durable Object, SQLite) yoki DB (D1), AI (Workers AI), BOT_TOKEN (secret).
// Ixtiyoriy: GEMINI_API_KEY (secret) — bo'lsa, ishlanma Gemini orqali yoziladi.

const APP_HTML = "<!doctype html>\n<html lang=\"uz\">\n<head>\n<meta charset=\"utf-8\">\n<meta name=\"viewport\" content=\"width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no\">\n<title>Darszor</title>\n<script src=\"https://telegram.org/js/telegram-web-app.js\"></script>\n<link rel=\"preconnect\" href=\"https://fonts.googleapis.com\">\n<link href=\"https://fonts.googleapis.com/css2?family=Manrope:wght@500;700;800&display=swap\" rel=\"stylesheet\">\n<style>\n*{box-sizing:border-box}\nhtml,body{margin:0;background:#F4F6F8;color:#0F172A;font-family:Manrope,system-ui,sans-serif;-webkit-tap-highlight-color:transparent}\nbutton,input,select,textarea{font-family:inherit}\n.wrap{max-width:560px;margin:0 auto;padding:16px 16px 110px;display:flex;flex-direction:column;gap:14px}\nh1{margin:0;font-size:22px;font-weight:800;line-height:1.25}\nh2{margin:0;font-size:17px;font-weight:800}\n.muted{color:#475569;font-size:14px}\n.card{background:#fff;border-radius:16px;padding:14px;display:flex;flex-direction:column;gap:10px}\n.hero{background:#2F5BEA;color:#fff;border-radius:18px;padding:18px;display:flex;flex-direction:column;gap:10px}\n.hero .muted{color:#E8EEFF}\n.grid2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}\n.tile{background:#fff;border:none;border-radius:16px;padding:14px;text-align:left;display:flex;flex-direction:column;gap:10px;color:#0F172A;font-size:15px;font-weight:800;cursor:pointer;position:relative}\n.tile .ic{width:40px;height:40px;border-radius:12px;background:#E8EEFF;display:flex;align-items:center;justify-content:center}\n.tile .soon{position:absolute;top:12px;right:12px;font-size:11px;font-weight:800;color:#9A3412;background:#FFEDD5;padding:3px 7px;border-radius:6px}\n.tile[disabled]{opacity:.75}\n.label{font-size:14px;font-weight:700;color:#475569}\n.chips{display:flex;flex-wrap:wrap;gap:8px}\n.chip{min-height:42px;min-width:46px;padding:0 14px;border-radius:999px;border:1.5px solid #CBD5E1;background:#fff;color:#0F172A;font-size:15px;font-weight:700;cursor:pointer}\n.chip.on{border:2px solid #2F5BEA;background:#E8EEFF;color:#1E40C8;font-weight:800}\n.inp{width:100%;min-height:46px;border-radius:12px;border:1.5px solid #CBD5E1;padding:10px 12px;font-size:16px;font-weight:600;color:#0F172A;background:#fff}\n.inp:focus{outline:none;border-color:#2F5BEA}\ntextarea.inp{min-height:80px;resize:vertical}\n.check{display:flex;justify-content:space-between;align-items:center;min-height:46px;font-size:15px;font-weight:700}\n.check+.check{border-top:1px solid #E2E8F0}\n.check input{width:22px;height:22px;accent-color:#2F5BEA}\n.seg{display:grid;background:#F4F6F8;border-radius:12px;padding:4px;gap:4px}\n.seg button{min-height:40px;border:none;border-radius:9px;background:transparent;font-size:14px;font-weight:700;color:#475569;cursor:pointer}\n.seg button.on{background:#fff;color:#0F172A;font-weight:800;box-shadow:0 1px 3px rgba(15,23,42,.12)}\n.bar{position:fixed;left:0;right:0;bottom:0;background:#fff;border-top:1px solid #E2E8F0;padding:12px 16px calc(16px + env(safe-area-inset-bottom))}\n.bar .in{max-width:560px;margin:0 auto;display:flex;gap:10px}\n.btn{flex:1;min-height:52px;border:none;border-radius:12px;background:#2F5BEA;color:#fff;font-size:16px;font-weight:800;cursor:pointer}\n.btn.sec{background:#fff;color:#0F172A;border:1.5px solid #CBD5E1}\n.btn[disabled]{opacity:.55}\n.row{display:flex;align-items:center;gap:12px;background:#fff;border-radius:14px;padding:12px 14px;border:none;width:100%;text-align:left;color:#0F172A;cursor:pointer}\n.row b{font-size:15px}\n.tag{font-size:12px;font-weight:800;padding:5px 8px;border-radius:7px}\n.ok{color:#15803D;background:#DCFCE7}\n.err{background:#FEE2E2;color:#991B1B;border-radius:12px;padding:12px;font-size:14px;font-weight:700}\n.sec-h{font-size:13px;font-weight:800;color:#1E40C8;letter-spacing:.3px;text-transform:uppercase}\n.p{margin:0;font-size:15px;line-height:1.55;color:#334155}\n.step{display:flex;flex-direction:column;gap:4px;padding:10px 0;border-top:1px solid #E2E8F0}\n.step:first-child{border-top:none}\n.spin{width:56px;height:56px;border-radius:50%;border:5px solid #E8EEFF;border-top-color:#2F5BEA;animation:r 1s linear infinite;margin:40px auto 10px}\n@keyframes r{to{transform:rotate(360deg)}}\n.center{text-align:center}\n.prog{height:8px;background:#E8EEFF;border-radius:4px;overflow:hidden}.prog>div{height:8px;background:#2F5BEA}\n.hero .prog{background:rgba(255,255,255,.25)}.hero .prog>div{background:#fff}\n.toast{position:fixed;left:50%;bottom:96px;transform:translateX(-50%);background:#0F172A;color:#fff;padding:12px 16px;border-radius:12px;font-size:14px;font-weight:700;z-index:9;max-width:90%;text-align:center}\n</style>\n</head>\n<body>\n<div id=\"app\" class=\"wrap\"><div class=\"spin\"></div></div>\n<div id=\"bar\" class=\"bar\" style=\"display:none\"><div class=\"in\" id=\"barIn\"></div></div>\n<script>\n(function(){\nvar tg = window.Telegram && window.Telegram.WebApp;\nif (tg) { try { tg.ready(); tg.expand(); tg.setHeaderColor && tg.setHeaderColor('#FFFFFF'); tg.setBackgroundColor && tg.setBackgroundColor('#F4F6F8'); } catch(e){} }\nvar INIT = tg ? tg.initData : '';\n\n// ---- yangi alifbo (interfeys doim yangi alifboda)\nvar AP = \"['ʻ‘’`ʼ]\";\nfunction convPart(s){ return s\n  .replace(new RegExp('O'+AP,'g'),'Ö').replace(new RegExp('o'+AP,'g'),'ö')\n  .replace(new RegExp('G'+AP,'g'),'Ğ').replace(new RegExp('g'+AP,'g'),'ğ')\n  .replace(/SH/g,'Ş').replace(/Sh/g,'Ş').replace(/sh/g,'ş')\n  .replace(/CH/g,'Ç').replace(/Ch/g,'Ç').replace(/ch/g,'ç'); }\nfunction T(s){ if(!s) return s; return String(s).split(/(@[A-Za-z0-9_]+|https?:\\/\\/\\S+)/).map(function(x,i){return i%2?x:convPart(x);}).join(''); }\nfunction esc(s){ return String(s==null?'':s).replace(/[&<>\"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;',\"'\":'&#39;'}[c];}); }\nfunction E(s){ return esc(T(s)); }          // interfeys matni\nfunction D(s){ return esc(S.docAlpha==='new'?T(s):s); } // hujjat matni (tanlangan alifboda)\n\nvar SUBJECTS = [\"Matematika\",\"Algebra\",\"Geometriya\",\"Boshlang'ich ta'lim\",\"Ona tili\",\"Adabiyot\",\"O'qish savodxonligi\",\"Ingliz tili\",\"Rus tili\",\"Fizika\",\"Kimyo\",\"Biologiya\",\"Tarix\",\"Geografiya\",\"Informatika\",\"Tarbiya\",\"Texnologiya\",\"Tasviriy san'at\",\"Musiqa\",\"Jismoniy tarbiya\"];\nvar TYPES = [\"Yangi mavzu\",\"Mustahkamlash\",\"Takrorlash\",\"Nazorat darsi\"];\nvar OPTS = [\"Guruhda ishlash\",\"Interfaol o'yin\",\"Mustaqil ish varag'i\",\"Muammoli vaziyat\",\"Hayotiy misollar\"];\n\nvar S = { view:'loading', me:null, used:0, limit:5, usedT:0, limitT:5, total:0, items:[], plan:null, test:null, err:'', docAlpha:'old',\n  tform:{ grade:'', subject:'', topic:'', count:15, difficulty:'Aralash', variants:2, note:'' },\n  prof:{ name:'', subject:'', grades:[], school:'', alphabet:'old' },\n  form:{ grade:'', subject:'', topic:'', lesson_type:'Yangi mavzu', minutes:45, options:[\"Guruhda ishlash\"], note:'' } };\n\nvar ICON = {\n  doc:'<svg width=\"22\" height=\"22\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#2F5BEA\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z\"/><path d=\"M14 2v6h6M8 13h8M8 17h5\"/></svg>',\n  cal:'<svg width=\"22\" height=\"22\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#2F5BEA\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"3\" y=\"4\" width=\"18\" height=\"18\" rx=\"2\"/><path d=\"M16 2v4M8 2v4M3 10h18\"/></svg>',\n  test:'<svg width=\"22\" height=\"22\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#2F5BEA\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M9 11l3 3 8-8\"/><path d=\"M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9\"/></svg>',\n  slides:'<svg width=\"22\" height=\"22\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#2F5BEA\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"2\" y=\"3\" width=\"20\" height=\"14\" rx=\"2\"/><path d=\"M8 21h8M12 17v4\"/></svg>',\n  cap:'<svg width=\"22\" height=\"22\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#2F5BEA\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M22 10 12 5 2 10l10 5 10-5z\"/><path d=\"M6 12v5c3 2 9 2 12 0v-5\"/></svg>',\n  list:'<svg width=\"22\" height=\"22\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#2F5BEA\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01\"/></svg>'\n};\n\nfunction api(path, body){\n  return fetch('/api/'+path, { method:'POST', headers:{ 'content-type':'application/json', 'x-init-data': INIT }, body: JSON.stringify(body||{}) })\n    .then(function(r){ return r.json().then(function(j){ if(!r.ok){ if(j.need_sub){ S.view='sub'; setTimeout(render,0); } throw new Error(j.error||'Xatolik'); } return j; }); });\n}\nfunction toast(t){ var d=document.createElement('div'); d.className='toast'; d.textContent=T(t); document.body.appendChild(d); setTimeout(function(){d.remove();},2600); }\nfunction haptic(){ try{ tg && tg.HapticFeedback && tg.HapticFeedback.impactOccurred('light'); }catch(e){} }\n\nfunction go(v){ S.view=v; S.err=''; render(); window.scrollTo(0,0); }\nfunction setBar(btns){\n  var bar=document.getElementById('bar'), inn=document.getElementById('barIn');\n  if(!btns||!btns.length){ bar.style.display='none'; inn.innerHTML=''; return; }\n  bar.style.display='block';\n  inn.innerHTML = btns.map(function(b,i){ return '<button class=\"btn'+(b.sec?' sec':'')+'\" data-bar=\"'+i+'\"'+(b.disabled?' disabled':'')+'>'+E(b.t)+'</button>'; }).join('');\n  btns.forEach(function(b,i){ inn.querySelector('[data-bar=\"'+i+'\"]').onclick=function(){ haptic(); b.fn(); }; });\n}\nfunction back(){\n  if (S.view==='form'||S.view==='tform'||S.view==='list'||S.view==='profile'&&S.me&&S.me.ready) go('home');\n  else if (S.view==='result'||S.view==='tresult') go(S.fromList?'list':'home');\n}\nif (tg && tg.BackButton) tg.BackButton.onClick(back);\n\nfunction render(){\n  var app=document.getElementById('app'), h='';\n  if (tg && tg.BackButton){ if(['form','list','result','profile','tform','tresult'].indexOf(S.view)>=0 && !(S.view==='profile'&&!(S.me&&S.me.ready))) tg.BackButton.show(); else tg.BackButton.hide(); }\n  var v=S.view;\n  if (v==='loading'){ app.innerHTML='<div class=\"spin\"></div>'; setBar(); return; }\n  if (v==='noauth'){\n    app.innerHTML='<div class=\"card center\" style=\"margin-top:40px\"><h1>'+E('Darszor')+'</h1><p class=\"p\">'+E(\"Ilovani Telegram'dagi @darszorbot orqali oching.\")+'</p><a class=\"btn\" style=\"display:flex;align-items:center;justify-content:center;text-decoration:none\" href=\"https://t.me/darszorbot\">'+E(\"Botga o'tish\")+'</a></div>';\n    setBar(); return;\n  }\n  if (v==='sub') return renderSub(app);\n  if (v==='profile') return renderProfile(app);\n  if (v==='home') return renderHome(app);\n  if (v==='form') return renderForm(app);\n  if (v==='wait') return renderWait(app);\n  if (v==='result') return renderResult(app);\n  if (v==='tform') return renderTForm(app);\n  if (v==='tresult') return renderTResult(app);\n  if (v==='list') return renderList(app);\n}\n\n// ---------- majburiy obuna\nfunction renderSub(app){\n  var h='<div class=\"card center\" style=\"margin-top:24px;gap:14px;padding:22px\"><svg width=\"72\" height=\"72\" viewBox=\"0 0 64 64\" style=\"margin:0 auto\"><path d=\"M12 8 H31 A24 24 0 0 1 31 56 H12 Z\" fill=\"#2F5BEA\"/><path d=\"M20 32 L28 40 L43 23\" fill=\"none\" stroke=\"#fff\" stroke-width=\"5.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>';\n  h+='<h1>'+E(\"Kanalimizga obuna bo'ling\")+'</h1><p class=\"p\">'+E(\"Darszor'dan foydalanish uchun @darszor_uz kanaliga obuna bo'ling. Kanalda yangi imkoniyatlar, tayyor materiallar va ustozlar uchun foydali maslahatlar.\")+'</p>';\n  if (S.err) h+='<div class=\"err\">'+E(S.err)+'</div>';\n  h+='</div>';\n  app.innerHTML=h;\n  setBar([{ t:\"Obuna bo'ldim\", sec:true, fn:checkSubNow }, { t:\"Obuna bo'lish\", fn:function(){ var u=S.channel||'https://t.me/darszor_uz'; if(tg&&tg.openTelegramLink) tg.openTelegramLink(u); else location.href=u; } }]);\n}\nfunction checkSubNow(){\n  setBar([{t:'Tekshirilmoqda...', fn:function(){}, disabled:true}]);\n  api('me').then(function(me){ if(me.subscribed===false){ S.view='sub'; S.err=\"Hali obuna bo'lmagansiz. Kanalga obuna bo'lib, qayta tekshiring.\"; render(); } else { toast('Rahmat! ✅'); go(me.user.ready?'home':'profile'); } })\n    .catch(function(e){ S.err=e.message; render(); });\n}\n\n// ---------- profil (birinchi kirish)\nfunction renderProfile(app){\n  var p=S.prof, first=!(S.me&&S.me.ready), h='';\n  h+='<div><h1>'+E(first?'Xush kelibsiz, ustoz!':'Profil sozlamalari')+'</h1><div class=\"muted\">'+E(first?\"Bir marta to'ldirasiz — keyin hammasi shu bo'yicha ishlaydi.\":\"Ma'lumotlaringizni o'zgartiring.\")+'</div></div>';\n  if (S.err) h+='<div class=\"err\">'+E(S.err)+'</div>';\n  h+='<div class=\"card\"><label class=\"label\" for=\"pn\">'+E('Ismingiz')+'</label><input class=\"inp\" id=\"pn\" value=\"'+esc(p.name)+'\" placeholder=\"'+E('Masalan: Dilnoza Karimova')+'\">';\n  h+='<label class=\"label\" for=\"ps\">'+E('Asosiy faningiz')+'</label><select class=\"inp\" id=\"ps\"><option value=\"\">'+E('Tanlang')+'</option>'+SUBJECTS.map(function(s){return '<option value=\"'+esc(s)+'\"'+(p.subject===s?' selected':'')+'>'+E(s)+'</option>';}).join('')+'</select>';\n  h+='<label class=\"label\" for=\"psc\">'+E('Maktabingiz (ixtiyoriy)')+'</label><input class=\"inp\" id=\"psc\" value=\"'+esc(p.school)+'\" placeholder=\"'+E('Masalan: 12-maktab, Baliqchi')+'\"></div>';\n  h+='<div class=\"card\"><div class=\"label\">'+E('Qaysi sinflarda dars berasiz?')+'</div><div class=\"chips\">';\n  for (var g=1; g<=11; g++) h+='<button class=\"chip'+(p.grades.indexOf(String(g))>=0?' on':'')+'\" data-g=\"'+g+'\">'+g+'</button>';\n  h+='</div></div>';\n  h+='<div class=\"card\"><div class=\"label\">'+E('Hujjatlar qaysi alifboda tayyorlansin?')+'</div><div class=\"seg\" style=\"grid-template-columns:repeat(2,minmax(0,1fr))\"><button data-a=\"old\" class=\"'+(p.alphabet!=='new'?'on':'')+'\">'+esc(\"Amaldagi (o', sh)\")+'</button><button data-a=\"new\" class=\"'+(p.alphabet==='new'?'on':'')+'\">Yangi (ö, ş)</button></div><div class=\"muted\">'+E(\"Yangi alifbo 2027-yil 22-aprelda kuchga kiradi. Har bir hujjatda alohida tanlash ham mumkin.\")+'</div></div>';\n  app.innerHTML=h;\n  app.querySelectorAll('[data-g]').forEach(function(b){ b.onclick=function(){ readProf(); var g=b.getAttribute('data-g'), i=p.grades.indexOf(g); if(i>=0)p.grades.splice(i,1); else p.grades.push(g); p.grades.sort(function(a,b){return a-b;}); renderProfile(app); }; });\n  app.querySelectorAll('[data-a]').forEach(function(b){ b.onclick=function(){ readProf(); p.alphabet=b.getAttribute('data-a'); renderProfile(app); }; });\n  setBar([{ t: first?'Davom etish':'Saqlash', fn: saveProfile }]);\n}\nfunction readProf(){ var p=S.prof; var n=document.getElementById('pn'); if(!n) return; p.name=n.value.trim(); p.subject=document.getElementById('ps').value; p.school=document.getElementById('psc').value.trim(); }\nfunction saveProfile(){\n  readProf(); var p=S.prof;\n  if (p.name.length<2){ S.err='Ismingizni yozing.'; return render(); }\n  if (!p.subject){ S.err='Asosiy faningizni tanlang.'; return render(); }\n  if (!p.grades.length){ S.err='Kamida bitta sinfni belgilang.'; return render(); }\n  setBar([{t:'Saqlanmoqda...', fn:function(){}, disabled:true}]);\n  api('profile', p).then(function(j){ S.me=j.user; S.form.subject=j.user.subject; S.tform.subject=j.user.subject; S.docAlpha=j.user.alphabet; toast('Saqlandi'); go('home'); })\n    .catch(function(e){ S.err=e.message; render(); });\n}\n\n// ---------- bosh sahifa\nfunction renderHome(app){\n  var u=S.me, leftT=Math.max(0,S.limitT-S.usedT), leftP=Math.max(0,S.limit-S.used), h='';\n  var hr=new Date().getHours(), hi = hr<12 ? 'Xayrli tong' : (hr<18 ? 'Xayrli kun' : 'Xayrli kech');\n  h+='<div class=\"hero\"><span class=\"muted\">'+E(hi)+',</span><h1>'+E((u.name||u.first_name||'Ustoz')+' ustoz')+'</h1>';\n  h+='<div class=\"muted\">'+E(u.subject)+(u.grades.length?' · '+esc(u.grades.join(', '))+E('-sinflar'):'')+'</div>';\n  h+='<div style=\"display:flex;justify-content:space-between;font-size:13px;font-weight:700\"><span>'+E('Bugungi bepul: test ')+leftT+'/'+S.limitT+E(' · reja ')+leftP+'/'+S.limit+'</span></div></div>';\n  h+='<div class=\"grid2\">';\n  h+='<button class=\"tile\" data-go=\"tform\"><span class=\"ic\">'+ICON.test+'</span>'+E('Test tuzish')+'</button>';\n  h+='<button class=\"tile\" data-go=\"form\"><span class=\"ic\">'+ICON.doc+'</span>'+E('Dars rejasi')+'</button>';\n  h+='<button class=\"tile\" data-soon=\"1\"><span class=\"soon\">'+E('Tez orada')+'</span><span class=\"ic\">'+ICON.slides+'</span>'+E('Prezentatsiya')+'</button>';\n  h+='<button class=\"tile\" data-soon=\"1\"><span class=\"soon\">'+E('Tez orada')+'</span><span class=\"ic\">'+ICON.cap+'</span>'+E('Attestatsiyaga tayyorlov')+'</button>';\n  h+='</div>';\n  if (S.items.length){\n    h+='<div style=\"display:flex;justify-content:space-between;align-items:center\"><h2>'+E(\"So'nggi fayllarim\")+'</h2>'+(S.items.length>4?'<button class=\"chip\" data-go=\"list\" style=\"min-height:34px\">'+E('Hammasi')+'</button>':'')+'</div>';\n    S.items.slice(0,4).forEach(function(p){ h+=itemRow(p); });\n  } else {\n    h+='<div class=\"card\"><h2>'+E('Birinchi testingizni tuzing')+'</h2><p class=\"p\">'+E(\"Sinf va mavzuni tanlang — bir necha variantli test, javoblar kaliti va ustoz nusxasi bilan 1 daqiqada tayyor bo'ladi. Word faylini to'g'ridan-to'g'ri chop etishingiz mumkin.\")+'</p></div>';\n  }\n  h+='<button class=\"row\" data-go=\"profile\" style=\"justify-content:space-between\"><b>'+E('Profil va sozlamalar')+'</b><span class=\"muted\">›</span></button>';\n  h+='<div class=\"muted center\">'+E('Savol va takliflar: ')+'<a href=\"https://t.me/nosirbek_teacher\" style=\"color:#2F5BEA\">@nosirbek_teacher</a></div>';\n  app.innerHTML=h;\n  bindGo(app);\n  app.querySelectorAll('[data-soon]').forEach(function(b){ b.onclick=function(){ toast(\"Bu bo'lim tez orada qo'shiladi\"); }; });\n  setBar([{ t:'Yangi test tuzish', fn:function(){ go('tform'); } }]);\n}\nfunction itemRow(p){\n  var d = new Date(p.created_at); var ds = d.getDate()+'.'+String(d.getMonth()+1).padStart(2,'0');\n  var isT = p.kind==='test';\n  return '<button class=\"row\" data-item=\"'+p.kind+':'+p.id+'\"><span style=\"width:40px;height:40px;border-radius:12px;background:'+(isT?'#E8EEFF':'#F1F5F9')+';display:flex;align-items:center;justify-content:center;flex-shrink:0\">'+(isT?ICON.test:ICON.doc)+'</span><span style=\"flex:1;min-width:0\"><b style=\"display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap\">'+esc(p.topic)+'</b><span class=\"muted\">'+(isT?E('Test · ')+p.count+E(' ta savol · '):E('Dars rejasi · '))+esc(p.grade)+E('-sinf · ')+ds+'</span></span></button>';\n}\nfunction bindGo(root){\n  root.querySelectorAll('[data-go]').forEach(function(b){ b.onclick=function(){ haptic(); go(b.getAttribute('data-go')); }; });\n  root.querySelectorAll('[data-item]').forEach(function(b){ b.onclick=function(){ var x=b.getAttribute('data-item').split(':'); if(x[0]==='test') openTest(Number(x[1]), S.view==='list'); else openPlan(Number(x[1]), S.view==='list'); }; });\n}\n\n// ---------- forma\nfunction renderForm(app){\n  var f=S.form, u=S.me, h='';\n  if (!f.subject) f.subject=u.subject;\n  var grades = u.grades.length ? u.grades : ['1','2','3','4','5','6','7','8','9','10','11'];\n  if (!f.grade || grades.indexOf(f.grade)<0) f.grade=grades[0];\n  h+='<div><h1>'+E('Yangi dars rejasi')+'</h1><div class=\"muted\">'+E(\"Ma'lumotlar profilingizdan to'ldirildi\")+'</div></div>';\n  if (S.err) h+='<div class=\"err\">'+E(S.err)+'</div>';\n  h+='<div class=\"card\"><div class=\"label\">'+E('Sinf')+'</div><div class=\"chips\">'+grades.map(function(g){return '<button class=\"chip'+(f.grade===g?' on':'')+'\" data-fg=\"'+g+'\">'+g+'</button>';}).join('')+'</div></div>';\n  h+='<div class=\"card\"><label class=\"label\" for=\"fs\">'+E('Fan')+'</label><select class=\"inp\" id=\"fs\">'+SUBJECTS.map(function(s){return '<option value=\"'+esc(s)+'\"'+(f.subject===s?' selected':'')+'>'+E(s)+'</option>';}).join('')+'</select>';\n  h+='<label class=\"label\" for=\"ft\">'+E('Dars mavzusi')+'</label><input class=\"inp\" id=\"ft\" value=\"'+esc(f.topic)+'\" placeholder=\"'+E('Masalan: Kasrlarni taqqoslash')+'\"></div>';\n  h+='<div class=\"card\"><div class=\"label\">'+E('Dars turi')+'</div><div class=\"chips\">'+TYPES.map(function(t){return '<button class=\"chip'+(f.lesson_type===t?' on':'')+'\" data-ft=\"'+esc(t)+'\">'+E(t)+'</button>';}).join('')+'</div>';\n  h+='<div class=\"label\">'+E('Davomiyligi')+'</div><div class=\"seg\" style=\"grid-template-columns:repeat(2,minmax(0,1fr))\"><button data-fm=\"45\" class=\"'+(f.minutes===45?'on':'')+'\">'+E('45 daqiqa')+'</button><button data-fm=\"80\" class=\"'+(f.minutes===80?'on':'')+'\">'+E('80 daqiqa (juft dars)')+'</button></div></div>';\n  h+='<div class=\"card\" style=\"gap:0\">'+OPTS.map(function(o,i){return '<label class=\"check\">'+E(o)+'<input type=\"checkbox\" data-fo=\"'+esc(o)+'\"'+(f.options.indexOf(o)>=0?' checked':'')+'></label>';}).join('')+'</div>';\n  h+='<div class=\"card\"><label class=\"label\" for=\"fn\">'+E(\"Qo'shimcha izoh (ixtiyoriy)\")+'</label><textarea class=\"inp\" id=\"fn\" placeholder=\"'+E(\"Masalan: sinf o'zlashtirishi past, ko'proq misol bo'lsin\")+'\">'+esc(f.note)+'</textarea></div>';\n  app.innerHTML=h;\n  app.querySelectorAll('[data-fg]').forEach(function(b){ b.onclick=function(){ readForm(); f.grade=b.getAttribute('data-fg'); renderForm(app); }; });\n  app.querySelectorAll('[data-ft]').forEach(function(b){ b.onclick=function(){ readForm(); f.lesson_type=b.getAttribute('data-ft'); renderForm(app); }; });\n  app.querySelectorAll('[data-fm]').forEach(function(b){ b.onclick=function(){ readForm(); f.minutes=Number(b.getAttribute('data-fm')); renderForm(app); }; });\n  var left=Math.max(0,S.limit-S.used);\n  setBar([{ t: left>0 ? 'Dars rejasini tuzish' : 'Bugungi limit tugadi', disabled: left<=0, fn: submitForm }]);\n}\nfunction readForm(){\n  var f=S.form, t=document.getElementById('ft'); if(!t) return;\n  f.topic=t.value.trim(); f.subject=document.getElementById('fs').value; f.note=document.getElementById('fn').value.trim();\n  f.options=[].slice.call(document.querySelectorAll('[data-fo]')).filter(function(c){return c.checked;}).map(function(c){return c.getAttribute('data-fo');});\n}\nfunction submitForm(){\n  readForm(); var f=S.form;\n  if (f.topic.length<3){ S.err='Dars mavzusini yozing.'; return render(); }\n  S.waitKind='plan'; go('wait');\n  api('generate', f).then(function(j){ S.used++; S.total++; S.plan=j.plan; S.fromList=false; S.docAlpha=S.me.alphabet||'old'; f.topic=''; f.note='';\n      S.items.unshift({kind:'plan', id:j.plan.id, topic:j.plan.topic, grade:j.plan.grade, subject:j.plan.subject, created_at:j.plan.created_at});\n      try{ tg && tg.HapticFeedback && tg.HapticFeedback.notificationOccurred('success'); }catch(e){}\n      go('result'); })\n    .catch(function(e){ S.view='form'; S.err=e.message; render(); });\n}\n\n// ---------- kutish\nvar waitTimer=null;\nfunction renderWait(app){\n  var msgs = S.waitKind==='test' ? [\"Mavzu tahlil qilinmoqda...\",\"Savollar tuzilmoqda...\",\"Javob variantlari tekshirilmoqda...\",\"Variantlar aralashtirilmoqda...\",\"Javoblar kaliti tayyorlanmoqda...\"] : [\"Mavzu tahlil qilinmoqda...\",\"Dars maqsadlari yozilmoqda...\",\"Dars bosqichlari tuzilmoqda...\",\"Savol va topshiriqlar tanlanmoqda...\",\"Dars rejasi tayyorlanmoqda...\"], i=0;\n  app.innerHTML='<div class=\"spin\"></div><h1 class=\"center\">'+E(S.waitKind==='test'?'Test tayyorlanmoqda':'Dars rejasi tayyorlanmoqda')+'</h1><p class=\"p center\" id=\"wm\">'+E(msgs[0])+'</p><p class=\"muted center\">'+E(S.waitKind==='test'?'Odatda 30–60 soniya davom etadi':'Odatda 20–40 soniya davom etadi')+'</p>';\n  setBar();\n  clearInterval(waitTimer);\n  waitTimer=setInterval(function(){ if(S.view!=='wait'){clearInterval(waitTimer);return;} i=(i+1)%msgs.length; var w=document.getElementById('wm'); if(w) w.textContent=T(msgs[i]); }, 4000);\n}\n\n// ---------- natija\nfunction renderResult(app){\n  var r=S.plan, c=r.content, h='';\n  h+='<div style=\"display:flex;align-items:center;gap:12px\"><span style=\"width:44px;height:44px;border-radius:50%;background:#DCFCE7;display:flex;align-items:center;justify-content:center;flex-shrink:0\"><svg width=\"22\" height=\"22\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#15803D\" stroke-width=\"3\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M5 12l5 5L20 7\"/></svg></span><div><h1>'+E('Dars rejasi tayyor')+'</h1><div class=\"muted\">'+esc(r.grade)+E('-sinf · ')+E(r.subject)+' · '+r.minutes+E(' daqiqa')+'</div></div></div>';\n  h+='<div class=\"card\"><div class=\"label\">'+E('Hujjat alifbosi')+'</div><div class=\"seg\" style=\"grid-template-columns:repeat(2,minmax(0,1fr))\"><button data-da=\"old\" class=\"'+(S.docAlpha!=='new'?'on':'')+'\">'+esc(\"Amaldagi (o', sh)\")+'</button><button data-da=\"new\" class=\"'+(S.docAlpha==='new'?'on':'')+'\">Yangi (ö, ş)</button></div></div>';\n  h+='<div class=\"card\"><h2>'+D(c.mavzu)+'</h2>';\n  var m=c.maqsadlar||{};\n  h+='<div class=\"sec-h\">'+E('Dars maqsadlari')+'</div>';\n  if(m.talimiy) h+='<p class=\"p\"><b>'+D(\"Ta'limiy:\")+'</b> '+D(m.talimiy)+'</p>';\n  if(m.tarbiyaviy) h+='<p class=\"p\"><b>'+D('Tarbiyaviy:')+'</b> '+D(m.tarbiyaviy)+'</p>';\n  if(m.rivojlantiruvchi) h+='<p class=\"p\"><b>'+D('Rivojlantiruvchi:')+'</b> '+D(m.rivojlantiruvchi)+'</p>';\n  if(c.kutilayotgan_natija) h+='<div class=\"sec-h\">'+E('Kutilayotgan natija')+'</div><p class=\"p\">'+D(c.kutilayotgan_natija)+'</p>';\n  if((c.metodlar||[]).length) h+='<div class=\"sec-h\">'+E('Metodlar')+'</div><p class=\"p\">'+D(c.metodlar.join(', '))+'</p>';\n  if((c.jihozlar||[]).length) h+='<div class=\"sec-h\">'+E('Jihozlar')+'</div><p class=\"p\">'+D(c.jihozlar.join(', '))+'</p>';\n  h+='</div>';\n  if((c.bosqichlar||[]).length){\n    h+='<div class=\"card\"><div class=\"sec-h\">'+E('Darsning borishi')+'</div>';\n    c.bosqichlar.forEach(function(s){ h+='<div class=\"step\"><div style=\"display:flex;justify-content:space-between;gap:10px\"><b>'+D(s.nomi)+'</b><b style=\"color:#1E40C8;white-space:nowrap\">'+s.vaqt+E(' daq')+'</b></div>'+(s.oqituvchi?'<p class=\"p\"><b>'+E(\"O'qituvchi:\")+'</b> '+D(s.oqituvchi)+'</p>':'')+(s.oquvchi?'<p class=\"p\"><b>'+E(\"O'quvchi:\")+'</b> '+D(s.oquvchi)+'</p>':'')+'</div>'; });\n    h+='</div>';\n  }\n  if((c.mustahkamlash||[]).length){ h+='<div class=\"card\"><div class=\"sec-h\">'+E('Mustahkamlash')+'</div>'; c.mustahkamlash.forEach(function(t,i){ h+='<p class=\"p\">'+(i+1)+'. '+D(t)+'</p>'; }); h+='</div>'; }\n  if(c.uyga_vazifa||c.baholash){ h+='<div class=\"card\">'; if(c.uyga_vazifa) h+='<div class=\"sec-h\">'+E('Uyga vazifa')+'</div><p class=\"p\">'+D(c.uyga_vazifa)+'</p>'; if(c.baholash) h+='<div class=\"sec-h\">'+E('Baholash')+'</div><p class=\"p\">'+D(c.baholash)+'</p>'; h+='</div>'; }\n  h+='<button class=\"row\" id=\"delBtn\" style=\"justify-content:center;color:#991B1B;font-weight:800\">'+E(\"Dars rejasini o'chirish\")+'</button>';\n  app.innerHTML=h;\n  app.querySelectorAll('[data-da]').forEach(function(b){ b.onclick=function(){ S.docAlpha=b.getAttribute('data-da'); var y=window.scrollY; renderResult(app); window.scrollTo(0,y); }; });\n  document.getElementById('delBtn').onclick=function(){\n    var doDel=function(ok){ if(!ok) return; api('delete',{id:r.id}).then(function(){ S.items=S.items.filter(function(p){return !(p.kind==='plan'&&p.id===r.id);}); S.total=Math.max(0,S.total-1); toast(\"O'chirildi\"); go(S.fromList?'list':'home'); }); };\n    if (tg && tg.showConfirm) tg.showConfirm(T(\"Dars rejasi o'chirilsinmi?\"), doDel); else doDel(confirm(T(\"Dars rejasi o'chirilsinmi?\")));\n  };\n  setBar([{ t:'Word faylni olish', fn:sendDoc }]);\n}\nfunction sendDoc(){\n  var r=S.plan;\n  setBar([{t:'Yuborilmoqda...', fn:function(){}, disabled:true}]);\n  api('send',{id:r.id, alphabet:S.docAlpha}).then(function(){\n    toast(\"Word fayl chatga yuborildi ✅\");\n    setBar([{ t:'Chatga o\\'tish', sec:true, fn:function(){ tg ? tg.close() : null; } }, { t:'Yana yuborish', fn:sendDoc }]);\n  }).catch(function(e){ toast(e.message); setBar([{ t:'Word faylni olish', fn:sendDoc }]); });\n}\nfunction openPlan(id, fromList){\n  go('loading');\n  api('plan',{id:id}).then(function(j){ S.plan=j.plan; S.fromList=fromList; S.docAlpha=S.me.alphabet||'old'; go('result'); })\n    .catch(function(e){ toast(e.message); go(fromList?'list':'home'); });\n}\n\n// ---------- ro'yxat\nfunction renderList(app){\n  var h='<div><h1>'+E('Mening fayllarim')+'</h1><div class=\"muted\">'+S.items.length+E(' ta fayl')+'</div></div>';\n  if (!S.items.length) h+='<div class=\"card\"><p class=\"p\">'+E(\"Hali fayl yo'q.\")+'</p></div>';\n  S.items.forEach(function(p){ h+=itemRow(p); });\n  app.innerHTML=h; bindGo(app);\n  setBar([{ t:'Yangi test tuzish', fn:function(){ go('tform'); } }]);\n}\n\n// ---------- test: forma\nfunction renderTForm(app){\n  var f=S.tform, u=S.me, h='';\n  if (!f.subject) f.subject=u.subject;\n  var grades = u.grades.length ? u.grades : ['1','2','3','4','5','6','7','8','9','10','11'];\n  if (!f.grade || grades.indexOf(f.grade)<0) f.grade=grades[0];\n  h+='<div><h1>'+E('Yangi test')+'</h1><div class=\"muted\">'+E(\"Variantlar, javoblar kaliti va ustoz nusxasi bilan\")+'</div></div>';\n  if (S.err) h+='<div class=\"err\">'+E(S.err)+'</div>';\n  h+='<div class=\"card\"><div class=\"label\">'+E('Sinf')+'</div><div class=\"chips\">'+grades.map(function(g){return '<button class=\"chip'+(f.grade===g?' on':'')+'\" data-tg=\"'+g+'\">'+g+'</button>';}).join('')+'</div></div>';\n  h+='<div class=\"card\"><label class=\"label\" for=\"ts\">'+E('Fan')+'</label><select class=\"inp\" id=\"ts\">'+SUBJECTS.map(function(s){return '<option value=\"'+esc(s)+'\"'+(f.subject===s?' selected':'')+'>'+E(s)+'</option>';}).join('')+'</select>';\n  h+='<label class=\"label\" for=\"tt\">'+E('Mavzu (bir yoki bir nechta)')+'</label><input class=\"inp\" id=\"tt\" value=\"'+esc(f.topic)+'\" placeholder=\"'+E(\"Masalan: Kasrlarni qo'shish va ayirish\")+'\"></div>';\n  function seg(key, opts, labels){ return '<div class=\"seg\" style=\"grid-template-columns:repeat('+opts.length+',minmax(0,1fr))\">'+opts.map(function(o,i){return '<button data-tk=\"'+key+'\" data-tv=\"'+esc(o)+'\" class=\"'+(String(f[key])===String(o)?'on':'')+'\">'+E(labels?labels[i]:String(o))+'</button>';}).join('')+'</div>'; }\n  h+='<div class=\"card\"><div class=\"label\">'+E('Savollar soni')+'</div>'+seg('count',[10,15,20,30]);\n  h+='<div class=\"label\">'+E('Qiyinlik')+'</div>'+seg('difficulty',['Oson',\"O'rta\",'Qiyin','Aralash']);\n  h+='<div class=\"label\">'+E('Variantlar soni')+'</div>'+seg('variants',[1,2,4],['1 variant','2 variant','4 variant'])+'<div class=\"muted\">'+E(\"Har bir variantda savollar va javoblar o'rni almashadi — ko'chirishning oldi olinadi.\")+'</div></div>';\n  h+='<div class=\"card\"><label class=\"label\" for=\"tn\">'+E(\"Qo'shimcha izoh (ixtiyoriy)\")+'</label><textarea class=\"inp\" id=\"tn\" placeholder=\"'+E(\"Masalan: faqat matnli masalalar bo'lsin\")+'\">'+esc(f.note)+'</textarea></div>';\n  app.innerHTML=h;\n  app.querySelectorAll('[data-tg]').forEach(function(b){ b.onclick=function(){ readTForm(); f.grade=b.getAttribute('data-tg'); renderTForm(app); }; });\n  app.querySelectorAll('[data-tk]').forEach(function(b){ b.onclick=function(){ readTForm(); var k=b.getAttribute('data-tk'), v=b.getAttribute('data-tv'); f[k]=(k==='difficulty')?v:Number(v); renderTForm(app); }; });\n  var left=Math.max(0,S.limitT-S.usedT);\n  setBar([{ t: left>0 ? 'Testni tuzish' : 'Bugungi limit tugadi', disabled: left<=0, fn: submitTForm }]);\n}\nfunction readTForm(){ var f=S.tform, t=document.getElementById('tt'); if(!t) return; f.topic=t.value.trim(); f.subject=document.getElementById('ts').value; f.note=document.getElementById('tn').value.trim(); }\nfunction submitTForm(){\n  readTForm(); var f=S.tform;\n  if (f.topic.length<3){ S.err='Mavzuni yozing.'; return render(); }\n  S.waitKind='test'; go('wait');\n  api('gen-test', f).then(function(j){ S.usedT++; S.test=j.test; S.fromList=false; S.docAlpha=S.me.alphabet||'old'; f.topic=''; f.note='';\n      S.items.unshift({kind:'test', id:j.test.id, topic:j.test.topic, grade:j.test.grade, subject:j.test.subject, count:j.test.count, created_at:j.test.created_at});\n      try{ tg && tg.HapticFeedback && tg.HapticFeedback.notificationOccurred('success'); }catch(e){}\n      go('tresult'); })\n    .catch(function(e){ S.view='tform'; S.err=e.message; render(); });\n}\n\n// ---------- test: natija\nfunction renderTResult(app){\n  var r=S.test, h='', L='ABCD';\n  h+='<div style=\"display:flex;align-items:center;gap:12px\"><span style=\"width:44px;height:44px;border-radius:50%;background:#DCFCE7;display:flex;align-items:center;justify-content:center;flex-shrink:0\"><svg width=\"22\" height=\"22\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#15803D\" stroke-width=\"3\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M5 12l5 5L20 7\"/></svg></span><div><h1>'+E('Test tayyor')+'</h1><div class=\"muted\">'+esc(r.grade)+E('-sinf · ')+E(r.subject)+' · '+r.count+E(' ta savol · ')+r.variants+E(' variant')+'</div></div></div>';\n  h+='<div class=\"card\"><div class=\"label\">'+E('Hujjat alifbosi')+'</div><div class=\"seg\" style=\"grid-template-columns:repeat(2,minmax(0,1fr))\"><button data-da=\"old\" class=\"'+(S.docAlpha!=='new'?'on':'')+'\">'+esc(\"Amaldagi (o', sh)\")+'</button><button data-da=\"new\" class=\"'+(S.docAlpha==='new'?'on':'')+'\">Yangi (ö, ş)</button></div><div class=\"muted\">'+E(\"Word faylda: har bir variant alohida sahifada, javoblar kaliti jadvali va to'g'ri javoblari qizil bilan belgilangan ustoz nusxasi.\")+'</div></div>';\n  h+='<div class=\"card\"><h2>'+D(r.topic)+'</h2>';\n  r.content.forEach(function(q,i){\n    h+='<div class=\"step\"><b>'+(i+1)+'. '+D(q.savol)+'</b>';\n    q.variantlar.forEach(function(o,k){ var ok=k===q.togri; h+='<div style=\"padding:6px 10px;border-radius:8px;font-size:15px;'+(ok?'background:#DCFCE7;color:#14532D;font-weight:700':'color:#334155')+'\">'+L[k]+') '+D(o)+'</div>'; });\n    if (q.izoh) h+='<div class=\"muted\" style=\"font-size:13px\">'+E('Izoh: ')+D(q.izoh)+'</div>';\n    h+='</div>';\n  });\n  h+='</div>';\n  h+='<div class=\"muted center\">'+E(\"AI xato qilishi mumkin — chop etishdan oldin savollarni ko'zdan kechiring.\")+'</div>';\n  h+='<button class=\"row\" id=\"delT\" style=\"justify-content:center;color:#991B1B;font-weight:800\">'+E(\"Testni o'chirish\")+'</button>';\n  app.innerHTML=h;\n  app.querySelectorAll('[data-da]').forEach(function(b){ b.onclick=function(){ S.docAlpha=b.getAttribute('data-da'); var y=window.scrollY; renderTResult(app); window.scrollTo(0,y); }; });\n  document.getElementById('delT').onclick=function(){\n    var doDel=function(ok){ if(!ok) return; api('delete-test',{id:r.id}).then(function(){ S.items=S.items.filter(function(p){return !(p.kind==='test'&&p.id===r.id);}); toast(\"O'chirildi\"); go(S.fromList?'list':'home'); }); };\n    if (tg && tg.showConfirm) tg.showConfirm(T(\"Test o'chirilsinmi?\"), doDel); else doDel(confirm(T(\"Test o'chirilsinmi?\")));\n  };\n  setBar([{ t:'Word faylni olish', fn:sendTest }]);\n}\nfunction sendTest(){\n  var r=S.test;\n  setBar([{t:'Yuborilmoqda...', fn:function(){}, disabled:true}]);\n  api('send-test',{id:r.id, alphabet:S.docAlpha}).then(function(){\n    toast(\"Word fayl chatga yuborildi ✅\");\n    setBar([{ t:'Chatga o\\'tish', sec:true, fn:function(){ tg ? tg.close() : null; } }, { t:'Yana yuborish', fn:sendTest }]);\n  }).catch(function(e){ toast(e.message); setBar([{ t:'Word faylni olish', fn:sendTest }]); });\n}\nfunction openTest(id, fromList){\n  go('loading');\n  api('test',{id:id}).then(function(j){ S.test=j.test; S.fromList=fromList; S.docAlpha=S.me.alphabet||'old'; go('tresult'); })\n    .catch(function(e){ toast(e.message); go(fromList?'list':'home'); });\n}\n\n// ---------- ishga tushirish\nfunction start(){\n  if (!INIT){ S.view='noauth'; return render(); }\n  Promise.all([api('me'), api('items')]).then(function(r){\n    var me=r[0]; S.me=me.user; S.used=me.used; S.limit=me.limit; S.usedT=me.usedTests||0; S.limitT=me.limitTests||5; S.total=me.total; S.items=r[1].items||[];\n    S.prof={ name:me.user.name||[me.user.first_name].join(''), subject:me.user.subject, grades:(me.user.grades||[]).slice(), school:me.user.school, alphabet:me.user.alphabet };\n    S.form.subject=me.user.subject; S.tform.subject=me.user.subject; S.docAlpha=me.user.alphabet||'old';\n    S.channel=me.channel;\n    if (me.subscribed===false) return go('sub');\n    go(me.user.ready ? 'home' : 'profile');\n  }).catch(function(e){\n    document.getElementById('app').innerHTML='<div class=\"err\" style=\"margin-top:30px\">'+E(e.message||'Xatolik')+'</div><button class=\"btn\" onclick=\"location.reload()\">'+E('Qayta urinish')+'</button>';\n  });\n}\nstart();\n})();\n</script>\n</body>\n</html>\n";
const VERSION = "1.0.0";
const FREE_PER_DAY = 5;            // bepul: kuniga nechta dars rejasi
const FREE_TESTS_PER_DAY = 5;      // bepul: kuniga nechta test
const AI_MODELS = ["@cf/openai/gpt-oss-120b", "@cf/meta/llama-3.3-70b-instruct-fp8-fast"]; // birinchisi asosiy, ikkinchisi zaxira
const ADMINS = [];                 // admin Telegram ID lari (keyin qo'shiladi)
let schemaReady = false;
const CHANNEL = "@darszor_uz";          // majburiy obuna kanali
const CHANNEL_URL = "https://t.me/darszor_uz";

// ---------------------------------------------------------------- yordamchi
const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8" } });
const enc = new TextEncoder();

async function sha256hex(s) {
  const d = await crypto.subtle.digest("SHA-256", enc.encode(s));
  return [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, "0")).join("");
}
async function hmac(keyBytes, msg) {
  const k = await crypto.subtle.importKey("raw", keyBytes, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", k, typeof msg === "string" ? enc.encode(msg) : msg));
}
const hex = b => [...b].map(x => x.toString(16).padStart(2, "0")).join("");

// Toshkent vaqti bo'yicha bugungi sana (YYYY-MM-DD)
function todayTashkent() {
  return new Date(Date.now() + 5 * 3600 * 1000).toISOString().slice(0, 10);
}

// ---------------------------------------------------------------- alifbo
// Amaldagi lotin -> yangi alifbo (2026-yil 21-oktabr qonuni): Oʻ->Ö, Gʻ->Ğ, Sh->Ş, Ch->Ç.
const APOS = "['ʻ‘’`ʼ]";
function convPart(s) {
  return s
    .replace(new RegExp("O" + APOS, "g"), "Ö").replace(new RegExp("o" + APOS, "g"), "ö")
    .replace(new RegExp("G" + APOS, "g"), "Ğ").replace(new RegExp("g" + APOS, "g"), "ğ")
    .replace(/SH/g, "Ş").replace(/Sh/g, "Ş").replace(/sh/g, "ş")
    .replace(/CH/g, "Ç").replace(/Ch/g, "Ç").replace(/ch/g, "ç");
}
// @username va havolalar o'zgarmaydi
export function toNewAlphabet(s) {
  if (!s) return s;
  return String(s).split(/(@[A-Za-z0-9_]+|https?:\/\/\S+)/).map((x, i) => (i % 2 ? x : convPart(x))).join("");
}
function mapDeep(v, f) {
  if (typeof v === "string") return f(v);
  if (Array.isArray(v)) return v.map(x => mapDeep(x, f));
  if (v && typeof v === "object") { const o = {}; for (const k in v) o[k] = mapDeep(v[k], f); return o; }
  return v;
}

// ---------------------------------------------------------------- Telegram
async function tg(env, method, body) {
  const r = await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/${method}`, {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body || {}),
  });
  return r.json();
}
async function webhookSecret(env) { return (await sha256hex("darszor:" + env.BOT_TOKEN)).slice(0, 48); }

// Kanalga obunani tekshirish. Bot kanalda admin bo'lmasa — bloklamaymiz (ok:false).
async function checkSub(env, uid) {
  try {
    const r = await tg(env, "getChatMember", { chat_id: CHANNEL, user_id: uid });
    if (!r.ok) { console.log("obuna tekshiruvi:", r.description); return { ok: false, sub: true }; }
    const st = r.result.status;
    const sub = st === "creator" || st === "administrator" || st === "member" || (st === "restricted" && r.result.is_member);
    return { ok: true, sub };
  } catch (e) { return { ok: false, sub: true }; }
}
function subKeyboard() {
  return { inline_keyboard: [
    [{ text: toNewAlphabet("📢 Kanalga obuna bo'lish"), url: CHANNEL_URL }],
    [{ text: toNewAlphabet("✅ Obuna bo'ldim — tekshirish"), callback_data: "chk" }],
  ] };
}
const SUB_TEXT = "Darszor'dan foydalanish uchun avval rasmiy kanalimizga obuna bo'ling 👇\n\nKanalda: yangi imkoniyatlar, tayyor materiallar va ustozlar uchun foydali maslahatlar.";

// Mini App initData imzosini tekshirish
async function verifyInitData(env, initData) {
  if (!initData || !env.BOT_TOKEN) return null;
  const p = new URLSearchParams(initData);
  const hash = p.get("hash"); if (!hash) return null;
  p.delete("hash");
  const dcs = [...p.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([k, v]) => `${k}=${v}`).join("\n");
  const secret = await hmac(enc.encode("WebAppData"), env.BOT_TOKEN);
  const calc = hex(await hmac(secret, dcs));
  if (calc !== hash) return null;
  const authDate = Number(p.get("auth_date") || 0);
  if (Date.now() / 1000 - authDate > 7 * 24 * 3600) return null;
  try { return JSON.parse(p.get("user") || "null"); } catch { return null; }
}


// ---------------------------------------------------------------- baza: Durable Object (SQLite)
// D1 ga o'xshash kichik adapter: env.DB.prepare(sql).bind(...).run()/first()/all()
export class DarszorDB {
  constructor(state) { this.sql = state.storage.sql; }
  async fetch(request) {
    const { sql, args, mode } = await request.json();
    try {
      const cur = this.sql.exec(sql, ...(args || []));
      if (mode === "run") {
        cur.toArray();
        const id = this.sql.exec("SELECT last_insert_rowid() AS id").toArray()[0];
        return Response.json({ ok: true, last_row_id: id ? id.id : null });
      }
      const rows = cur.toArray();
      return Response.json({ ok: true, rows });
    } catch (e) {
      return Response.json({ ok: false, error: String(e.message || e) }, { status: 500 });
    }
  }
}
function makeDB(ns) {
  const stub = ns.get(ns.idFromName("main"));
  const q = async (sql, args, mode) => {
    // ?1, ?2 ... raqamli joylarni oddiy ? ga aylantiramiz
    const idx = [...sql.matchAll(/\?(\d+)/g)].map(m => Number(m[1]) - 1);
    const a = idx.length ? idx.map(i => args[i]) : args;
    const r = await stub.fetch("https://db/q", { method: "POST", body: JSON.stringify({ sql: sql.replace(/\?(\d+)/g, "?"), args: a.map(x => (x === undefined ? null : x)), mode }) });
    const j = await r.json();
    if (!j.ok) throw new Error("DB: " + j.error);
    return j;
  };
  return { prepare(sql) { let args = []; const st = {
    bind(...a) { args = a; return st; },
    async run() { const j = await q(sql, args, "run"); return { meta: { last_row_id: j.last_row_id } }; },
    async first() { const j = await q(sql, args, "rows"); return j.rows[0] || null; },
    async all() { const j = await q(sql, args, "rows"); return { results: j.rows }; },
  }; return st; } };
}
// ---------------------------------------------------------------- baza
const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY, first_name TEXT, username TEXT, name TEXT, subject TEXT, grades TEXT, school TEXT, alphabet TEXT DEFAULT 'old', created_at TEXT, last_seen TEXT)`,
  `CREATE TABLE IF NOT EXISTS plans (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER, grade TEXT, subject TEXT, topic TEXT, lesson_type TEXT, minutes INTEGER, content TEXT, model TEXT, created_at TEXT, day TEXT)`,
  `CREATE INDEX IF NOT EXISTS plans_user ON plans(user_id, id)`,
  `CREATE INDEX IF NOT EXISTS plans_day ON plans(user_id, day)`,
  `CREATE TABLE IF NOT EXISTS tests (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER, grade TEXT, subject TEXT, topic TEXT, difficulty TEXT, count INTEGER, variants INTEGER, content TEXT, model TEXT, created_at TEXT, day TEXT)`,
  `CREATE INDEX IF NOT EXISTS tests_user ON tests(user_id, id)`,
];
async function ensureSchema(env) {
  for (const s of SCHEMA) await env.DB.prepare(s).run();
}
async function upsertUser(env, u) {
  const now = new Date().toISOString();
  await env.DB.prepare(
    `INSERT INTO users (id, first_name, username, created_at, last_seen) VALUES (?1, ?2, ?3, ?4, ?4)
     ON CONFLICT(id) DO UPDATE SET first_name = ?2, username = ?3, last_seen = ?4`
  ).bind(u.id, u.first_name || "", u.username || "", now).run();
  return env.DB.prepare("SELECT * FROM users WHERE id = ?").bind(u.id).first();
}
function publicUser(row) {
  let grades = [];
  try { grades = JSON.parse(row.grades || "[]"); } catch {}
  return { id: row.id, first_name: row.first_name, name: row.name || "", subject: row.subject || "",
    grades, school: row.school || "", alphabet: row.alphabet || "old", ready: !!(row.name && row.subject) };
}
async function usedToday(env, uid) {
  const r = await env.DB.prepare("SELECT COUNT(*) n FROM plans WHERE user_id = ? AND day = ?").bind(uid, todayTashkent()).first();
  return r ? r.n : 0;
}

// ---------------------------------------------------------------- AI: dars ishlanma
function buildPrompt(q) {
  const opts = (q.options || []).length ? q.options.join(", ") : "yo'q";
  return `Sen O'zbekiston umumta'lim maktabi uchun tajribali metodistsan. Quyidagi ma'lumotlar asosida o'qituvchi darsga kirishi uchun to'liq DARS ISHLANMASI tuz.

Fan: ${q.subject}
Sinf: ${q.grade}
Mavzu: ${q.topic}
Dars turi: ${q.lesson_type}
Davomiyligi: ${q.minutes} daqiqa
Qo'shilishi kerak bo'lgan usullar: ${opts}
O'qituvchining qo'shimcha izohi: ${q.note || "yo'q"}

QOIDALAR:
- Faqat o'zbek tilida, amaldagi lotin alifbosida (o', g', sh, ch) yoz. Ingliz yoki rus so'zlarini aralashtirma.
- Mazmun shu sinf yoshiga va O'zbekiston maktab dasturiga mos bo'lsin. Aniq, amaliy, darsda ishlatsa bo'ladigan bo'lsin.
- Bosqichlar vaqtlari yig'indisi aniq ${q.minutes} daqiqa bo'lsin.
- 5-7 ta bosqich bo'lsin. HAR BIR bosqichda "oqituvchi" va "oquvchi" maydonlari to'liq gaplar bilan to'ldirilsin (2-3 gap: aynan nima qilinadi, qanday misol yoki savol beriladi). Bo'sh qoldirma.
- "jihozlar" faqat darsda haqiqatan kerak bo'ladigan narsalar (doska, darslik, tarqatma, kartochkalar, proyektor va h.k.).
- "mustahkamlash" ichida 5-6 ta aniq savol yoki topshiriq yoz (masala bo'lsa, sonlari bilan), oson -> qiyin tartibida.
- "uyga_vazifa" aniq bo'lsin (nechta va qanday topshiriq).
- Javobni FAQAT quyidagi JSON ko'rinishida qaytar, boshqa hech narsa yozma:
{
 "mavzu": "...",
 "maqsadlar": {"talimiy": "...", "tarbiyaviy": "...", "rivojlantiruvchi": "..."},
 "kutilayotgan_natija": "...",
 "metodlar": ["...", "..."],
 "jihozlar": ["...", "..."],
 "bosqichlar": [{"nomi": "...", "vaqt": 5, "oqituvchi": "o'qituvchi faoliyati", "oquvchi": "o'quvchi faoliyati"}],
 "mustahkamlash": ["...", "..."],
 "uyga_vazifa": "...",
 "baholash": "..."
}`;
}

function extractJson(text) {
  if (text && typeof text === "object") return text;
  const s = String(text || "");
  const a = s.indexOf("{"), b = s.lastIndexOf("}");
  if (a < 0 || b <= a) throw new Error("AI javobida JSON topilmadi");
  return JSON.parse(s.slice(a, b + 1));
}

function normalizePlan(p, q) {
  const str = v => (v == null ? "" : String(v)).trim();
  const arr = v => (Array.isArray(v) ? v : v ? [v] : []).map(str).filter(Boolean);
  const m = p.maqsadlar || {};
  let steps = (Array.isArray(p.bosqichlar) ? p.bosqichlar : []).map(s => ({
    nomi: str(s.nomi), vaqt: Math.max(1, Math.round(Number(s.vaqt) || 0)), oqituvchi: str(s.oqituvchi), oquvchi: str(s.oquvchi),
  })).filter(s => s.nomi);
  // vaqtlar yig'indisini dars davomiyligiga moslash
  const total = steps.reduce((a, s) => a + s.vaqt, 0);
  if (steps.length && total !== q.minutes) {
    let k = q.minutes / (total || 1), acc = 0;
    steps.forEach((s, i) => { s.vaqt = i === steps.length - 1 ? q.minutes - acc : Math.max(1, Math.round(s.vaqt * k)); acc += s.vaqt; });
  }
  return {
    mavzu: str(p.mavzu) || q.topic,
    maqsadlar: { talimiy: str(m.talimiy || m["ta'limiy"]), tarbiyaviy: str(m.tarbiyaviy), rivojlantiruvchi: str(m.rivojlantiruvchi) },
    kutilayotgan_natija: str(p.kutilayotgan_natija),
    metodlar: arr(p.metodlar), jihozlar: arr(p.jihozlar), bosqichlar: steps,
    mustahkamlash: arr(p.mustahkamlash).map(t => t.replace(/^\s*\d+\s*[).:-]\s*/, "")), uyga_vazifa: str(p.uyga_vazifa), baholash: str(p.baholash),
  };
}

function aiText(r) {
  if (r == null) return "";
  if (typeof r === "string") return r;
  if (typeof r.response === "string") return r.response;
  if (r.response && typeof r.response === "object") return r.response;
  if (typeof r.output_text === "string") return r.output_text;
  if (r.choices && r.choices[0] && r.choices[0].message) return r.choices[0].message.content || "";
  if (Array.isArray(r.output)) {
    const parts = [];
    for (const o of r.output) if (o && o.type === "message" && Array.isArray(o.content)) for (const c of o.content) if (c && typeof c.text === "string") parts.push(c.text);
    return parts.join("");
  }
  return "";
}
async function runModel(env, model, prompt, maxTokens) {
  const sys = "Sen faqat to'g'ri JSON qaytaradigan o'zbek tilidagi tajribali metodistsan.";
  if (model.includes("gpt-oss")) {
    return aiText(await env.AI.run(model, { instructions: sys, input: prompt, reasoning: { effort: "low" } }));
  }
  return aiText(await env.AI.run(model, { messages: [{ role: "system", content: sys }, { role: "user", content: prompt }], max_tokens: maxTokens || 3500, temperature: 0.4 }));
}
function planQuality(p) {
  const st = p.bosqichlar || [];
  const filled = st.filter(s => s.oqituvchi && s.oquvchi).length;
  return st.length >= 3 && filled >= Math.ceil(st.length * 0.7) && (p.mustahkamlash || []).length >= 3;
}

async function generatePlan(env, q, onlyModel) {
  const prompt = buildPrompt(q);
  let raw, model;
  if (!onlyModel && env.GEMINI_API_KEY) {
    model = "gemini";
    const r = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=" + env.GEMINI_API_KEY, {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.5, responseMimeType: "application/json" } }),
    });
    const j = await r.json();
    raw = j?.candidates?.[0]?.content?.parts?.map(x => x.text).join("") || "";
    let parsed;
    try { parsed = extractJson(raw); } catch (e) { throw new Error("AI javobini o'qib bo'lmadi. Qayta urinib ko'ring."); }
    return { plan: normalizePlan(parsed, q), model };
  }
  // Workers AI: modellarni navbat bilan sinab ko'ramiz, sifatsiz javob bo'lsa keyingisiga o'tamiz
  let best = null, lastErr = null;
  for (const m of (onlyModel ? [onlyModel] : AI_MODELS)) {
    try {
      raw = await runModel(env, m, prompt);
      const plan = normalizePlan(extractJson(raw), q);
      if (planQuality(plan)) return { plan, model: m };
      if (!best) best = { plan, model: m };
    } catch (e) { lastErr = e; console.log("AI", m, String(e.message || e)); }
  }
  if (best) return best;
  throw new Error("AI javobini o'qib bo'lmadi. Qayta urinib ko'ring.");
}

// ---------------------------------------------------------------- AI: test
function buildTestPrompt(q) {
  return `Sen O'zbekiston umumta'lim maktabi uchun tajribali test tuzuvchisan. Quyidagi mavzu bo'yicha ${q.count} ta test savoli tuz.

Fan: ${q.subject}
Sinf: ${q.grade}
Mavzu: ${q.topic}
Qiyinlik: ${q.difficulty}
O'qituvchining izohi: ${q.note || "yo'q"}

QOIDALAR:
- Faqat o'zbek tilida, amaldagi lotin alifbosida (o', g', sh, ch) yoz.
- Har bir savolda aniq 4 ta javob varianti, faqat BITTASI to'g'ri. Variantlar bir-biridan aniq farq qilsin, "barchasi to'g'ri" kabi variantlar bo'lmasin.
- Savollar shu sinf dasturiga mos, aniq va bir ma'noli bo'lsin. Masala bo'lsa, sonlar bilan, javobini o'zing tekshirib chiq.
- "Aralash" qiyinlikda: taxminan 40% oson, 40% o'rta, 20% qiyin; osondan qiyinga tartiblangan.
- O'lchov birliklari: santimetr "cm" (hech qachon "sm"), yuza cm², m² ko'rinishida.
- To'g'ri javoblar A, B, C, D orasida taxminan teng taqsimlansin.
- Javobni FAQAT quyidagi JSON ko'rinishida qaytar:
{"savollar": [{"savol": "...", "variantlar": ["...", "...", "...", "..."], "togri": "A", "izoh": "qisqa yechim yoki tushuntirish"}]}`;
}
const LETTERS = ["A", "B", "C", "D"];
function normalizeTest(p, q) {
  const list = Array.isArray(p.savollar) ? p.savollar : Array.isArray(p) ? p : [];
  const out = [];
  for (const it of list) {
    const savol = String(it.savol || it.question || "").trim().replace(/^\s*\d+\s*[).:-]\s*/, "");
    let vars = (Array.isArray(it.variantlar) ? it.variantlar : []).map(v => String(v).trim().replace(/^[A-Da-d]\s*[).:-]\s*/, ""));
    let t = String(it.togri || "").trim().toUpperCase().replace(/[^A-D]/g, "").slice(0, 1);
    if (!savol || vars.length !== 4 || !t || new Set(vars.map(v => v.toLowerCase())).size !== 4) continue;
    out.push({ savol, variantlar: vars, togri: LETTERS.indexOf(t), izoh: String(it.izoh || "").trim() });
  }
  return out.slice(0, q.count);
}
async function generateTest(env, q) {
  const prompt = buildTestPrompt(q);
  let best = null;
  for (const m of AI_MODELS) {
    try {
      const raw = await runModel(env, m, prompt, 6000);
      const qs = normalizeTest(extractJson(raw), q);
      if (qs.length >= Math.ceil(q.count * 0.8)) return { questions: qs, model: m };
      if (!best || qs.length > best.questions.length) best = { questions: qs, model: m };
    } catch (e) { console.log("AI test", m, String(e.message || e)); }
  }
  if (best && best.questions.length >= 3) return best;
  throw new Error("Test tuzib bo'lmadi. Qayta urinib ko'ring.");
}
// Variantlar: savollar va javoblar tartibini aralashtirish (har doim bir xil natija — seed bilan)
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function shuffle(arr, r) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
export function makeVariants(questions, n, seed) {
  const vs = [];
  for (let v = 0; v < n; v++) {
    if (v === 0) { vs.push(questions.map(x => ({ ...x }))); continue; }
    const r = rng(seed * 31 + v * 7919);
    vs.push(shuffle(questions, r).map(x => {
      const order = shuffle([0, 1, 2, 3], r);
      return { ...x, variantlar: order.map(i => x.variantlar[i]), togri: order.indexOf(x.togri) };
    }));
  }
  return vs;
}

// ---------------------------------------------------------------- Word (.docx)
const CRC_T = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(b) { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC_T[(c ^ b[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
export function zipStore(files) { // files: [{name, data: Uint8Array}]
  const chunks = [], central = []; let offset = 0;
  const u16 = v => [v & 255, (v >>> 8) & 255], u32 = v => [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255];
  for (const f of files) {
    const name = enc.encode(f.name), crc = crc32(f.data), size = f.data.length;
    const local = new Uint8Array([0x50, 0x4b, 3, 4, ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(crc), ...u32(size), ...u32(size), ...u16(name.length), ...u16(0)]);
    chunks.push(local, name, f.data);
    central.push(new Uint8Array([0x50, 0x4b, 1, 2, ...u16(20), ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(crc), ...u32(size), ...u32(size), ...u16(name.length), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(offset)]), name);
    offset += local.length + name.length + size;
  }
  const cdSize = central.reduce((a, c) => a + c.length, 0);
  const end = new Uint8Array([0x50, 0x4b, 5, 6, ...u16(0), ...u16(0), ...u16(files.length), ...u16(files.length), ...u32(cdSize), ...u32(offset), ...u16(0)]);
  const all = [...chunks, ...central, end], total = all.reduce((a, c) => a + c.length, 0);
  const out = new Uint8Array(total); let p = 0; for (const c of all) { out.set(c, p); p += c.length; }
  return out;
}
const xe = s => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
function textRun(text, o) {
  const pr = `<w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>${o.b ? "<w:b/>" : ""}${o.color ? `<w:color w:val="${o.color}"/>` : ""}<w:sz w:val="${o.sz || 28}"/><w:szCs w:val="${o.sz || 28}"/></w:rPr>`;
  return `<w:r>${pr}<w:t xml:space="preserve">${xe(text)}</w:t></w:r>`;
}
// Kasrlar Word formulasi (OMML) bo'lib chiqadi: 3/5 -> surat ustida, maxraj pastda; 2 1/3 -> aralash son
function mathRun(t, o) {
  const pr = `<w:rPr><w:rFonts w:ascii="Cambria Math" w:hAnsi="Cambria Math"/>${o.b ? "<w:b/>" : ""}${o.color ? `<w:color w:val="${o.color}"/>` : ""}<w:sz w:val="${o.sz || 28}"/><w:szCs w:val="${o.sz || 28}"/></w:rPr>`;
  return `<m:r>${pr}<m:t>${xe(t)}</m:t></m:r>`;
}
function fracMath(whole, num, den, o) {
  return `<m:oMath>${whole ? mathRun(whole, o) : ""}<m:f><m:fPr><m:ctrlPr>${'<w:rPr><w:rFonts w:ascii="Cambria Math" w:hAnsi="Cambria Math"/></w:rPr>'}</m:ctrlPr></m:fPr><m:num>${mathRun(num, o)}</m:num><m:den>${mathRun(den, o)}</m:den></m:f></m:oMath>`;
}
const FRAC_RE = /(\d+)\s+(\d+)\s*\/\s*(\d+)(?![\d\/])|(\d+)\s*\/\s*(\d+)(?![\d\/])/g;
function run(text, o = {}) {
  const s = String(text == null ? "" : text);
  let out = "", last = 0, m;
  FRAC_RE.lastIndex = 0;
  while ((m = FRAC_RE.exec(s))) {
    // sanalar (11/12/2026) va oldidan / kelgan holatlar kasr emas
    if (m.index > 0 && /[\/\d]/.test(s[m.index - 1])) continue;
    if (m[1] !== undefined && Number(m[2]) >= Number(m[3])) { // "2 5/3" aralash son emas: faqat kasrni olamiz
      const pos = m.index + m[0].indexOf(m[2]);
      if (pos > last) out += textRun(s.slice(last, pos), o);
      out += fracMath("", m[2], m[3], o); last = m.index + m[0].length; continue;
    }
    if (m.index > last) out += textRun(s.slice(last, m.index), o);
    out += m[1] !== undefined ? fracMath(m[1], m[2], m[3], o) : fracMath("", m[4], m[5], o);
    last = m.index + m[0].length;
  }
  if (last < s.length || !out) out += textRun(s.slice(last), o);
  return out;
}
function para(runs, o = {}) {
  const ppr = `<w:pPr><w:spacing w:before="${o.before || 0}" w:after="${o.after ?? 80}" w:line="276" w:lineRule="auto"/>${o.center ? '<w:jc w:val="center"/>' : o.both ? '<w:jc w:val="both"/>' : ""}${o.ind ? `<w:ind w:left="${o.ind}" w:hanging="280"/>` : ""}</w:pPr>`;
  return `<w:p>${ppr}${Array.isArray(runs) ? runs.join("") : runs}</w:p>`;
}
function cell(content, w, o = {}) {
  return `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/>${o.fill ? `<w:shd w:val="clear" w:color="auto" w:fill="${o.fill}"/>` : ""}</w:tcPr>${content}</w:tc>`;
}
function table(rows, widths) {
  const border = '<w:tblBorders>' + ["top", "left", "bottom", "right", "insideH", "insideV"].map(s => `<w:${s} w:val="single" w:sz="4" w:space="0" w:color="94A3B8"/>`).join("") + "</w:tblBorders>";
  return `<w:tbl><w:tblPr><w:tblW w:w="${widths.reduce((a, b) => a + b, 0)}" w:type="dxa"/>${border}<w:tblCellMar><w:left w:w="80" w:type="dxa"/><w:right w:w="80" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${widths.map(w => `<w:gridCol w:w="${w}"/>`).join("")}</w:tblGrid>${rows.join("")}</w:tbl>`;
}
export function planToDocx(rec, plan, alphabet) {
  const L = alphabet === "new" ? toNewAlphabet : (s => s);
  const P = alphabet === "new" ? mapDeep(plan, toNewAlphabet) : plan;
  const b = [];
  const h = t => b.push(para(run(L(t), { b: true, color: "1E40C8" }), { before: 200, after: 80 }));
  const p = t => t && b.push(para(run(t), { both: true }));
  const li = (t, i) => b.push(para(run(`${i}. ${t}`), { ind: 360 }));
  b.push(para(run(L("DARS ISHLANMASI"), { b: true, sz: 32 }), { center: true, after: 160 }));
  const info = [["Fan", rec.subject], ["Sinf", rec.grade], ["Mavzu", P.mavzu], ["Dars turi", rec.lesson_type], ["Davomiyligi", `${rec.minutes} ${L("daqiqa")}`], ["Sana", "____________"]];
  b.push(table(info.map(([k, v]) => `<w:tr>${cell(para(run(L(k), { b: true })), 2600, { fill: "E8EEFF" })}${cell(para(run(L(v))), 6700)}</w:tr>`), [2600, 6700]));
  h("Dars maqsadlari");
  if (P.maqsadlar.talimiy) b.push(para([run(L("Ta'limiy: "), { b: true }), run(P.maqsadlar.talimiy)], { both: true }));
  if (P.maqsadlar.tarbiyaviy) b.push(para([run(L("Tarbiyaviy: "), { b: true }), run(P.maqsadlar.tarbiyaviy)], { both: true }));
  if (P.maqsadlar.rivojlantiruvchi) b.push(para([run(L("Rivojlantiruvchi: "), { b: true }), run(P.maqsadlar.rivojlantiruvchi)], { both: true }));
  if (P.kutilayotgan_natija) { h("Kutilayotgan natija"); p(P.kutilayotgan_natija); }
  if (P.metodlar.length) { h("Dars metodlari"); p(P.metodlar.join(", ")); }
  if (P.jihozlar.length) { h("Dars jihozlari"); p(P.jihozlar.join(", ")); }
  if (P.bosqichlar.length) {
    h("Darsning borishi");
    const W = [2300, 900, 3050, 3050];
    const head = `<w:tr>${["Bosqich", "Vaqt", "O'qituvchi faoliyati", "O'quvchi faoliyati"].map((t, i) => cell(para(run(L(t), { b: true, sz: 24 }), { center: true }), W[i], { fill: "E8EEFF" })).join("")}</w:tr>`;
    const rows = P.bosqichlar.map(s => `<w:tr>${cell(para(run(s.nomi, { b: true, sz: 24 })), W[0])}${cell(para(run(`${s.vaqt} ${L("daq")}`, { sz: 24 }), { center: true }), W[1])}${cell(para(run(s.oqituvchi, { sz: 24 })), W[2])}${cell(para(run(s.oquvchi, { sz: 24 })), W[3])}</w:tr>`);
    b.push(table([head, ...rows], W));
  }
  if (P.mustahkamlash.length) { h("Mustahkamlash uchun savol va topshiriqlar"); P.mustahkamlash.forEach((t, i) => li(t, i + 1)); }
  if (P.uyga_vazifa) { h("Uyga vazifa"); p(P.uyga_vazifa); }
  if (P.baholash) { h("Baholash"); p(P.baholash); }
  b.push(para(run(L("Darszor yordamida tayyorlandi · @darszorbot"), { sz: 18, color: "64748B" }), { before: 240, center: true }));
  const doc = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math"><w:body>${b.join("")}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="850" w:bottom="1134" w:left="1418" w:header="709" w:footer="709" w:gutter="0"/></w:sectPr></w:body></w:document>`;
  const ct = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>`;
  const rels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`;
  return zipStore([
    { name: "[Content_Types].xml", data: enc.encode(ct) },
    { name: "_rels/.rels", data: enc.encode(rels) },
    { name: "word/document.xml", data: enc.encode(doc) },
  ]);
}
export function testToDocx(rec, alphabet) {
  const L = alphabet === "new" ? toNewAlphabet : (s => s);
  const qs = alphabet === "new" ? mapDeep(rec.content, toNewAlphabet) : rec.content;
  const vs = makeVariants(qs, rec.variants || 1, rec.id || 1);
  const b = [];
  const pageBreak = '<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
  vs.forEach((v, vi) => {
    if (vi) b.push(pageBreak);
    b.push(para(run(`${rec.subject} · ${rec.grade}-${L("sinf")}`, { sz: 22, color: "475569" }), { center: true, after: 40 }));
    b.push(para(run(L(rec.topic), { b: true, sz: 30 }), { center: true, after: 60 }));
    if (vs.length > 1) b.push(para(run(`${vi + 1}-${L("variant")}`, { b: true, color: "1E40C8" }), { center: true, after: 80 }));
    b.push(para(run(L("Ism-familiya: ______________________   Sana: ___________   Ball: ______"), { sz: 24 }), { after: 200 }));
    v.forEach((q, i) => {
      b.push(para(run(`${i + 1}. ${q.savol}`, { b: true }), { before: 120, after: 40 }));
      q.variantlar.forEach((o, k) => b.push(para(run(`${LETTERS[k]}) ${o}`), { ind: 640, after: 20 })));
    });
  });
  // Javoblar kaliti
  b.push(pageBreak);
  b.push(para(run(L("JAVOBLAR KALITI"), { b: true, sz: 30 }), { center: true, after: 160 }));
  const W0 = 900, Wv = Math.floor(8400 / vs.length);
  const head = `<w:tr>${cell(para(run("№", { b: true }), { center: true }), W0, { fill: "E8EEFF" })}${vs.map((_, vi) => cell(para(run(`${vi + 1}-${L("variant")}`, { b: true, sz: 24 }), { center: true }), Wv, { fill: "E8EEFF" })).join("")}</w:tr>`;
  const rows = qs.map((_, i) => `<w:tr>${cell(para(run(String(i + 1)), { center: true }), W0)}${vs.map(v => cell(para(run(LETTERS[v[i].togri], { b: true }), { center: true }), Wv)).join("")}</w:tr>`);
  b.push(table([head, ...rows], [W0, ...vs.map(() => Wv)]));
  // Ustoz nusxasi: 1-variant, to'g'ri javob qizil
  b.push(pageBreak);
  b.push(para(run(L("USTOZ NUSXASI (1-variant, to'g'ri javoblar qizil)"), { b: true, sz: 26 }), { center: true, after: 160 }));
  vs[0].forEach((q, i) => {
    b.push(para(run(`${i + 1}. ${q.savol}`, { b: true }), { before: 120, after: 40 }));
    q.variantlar.forEach((o, k) => b.push(para(run(`${LETTERS[k]}) ${o}`, k === q.togri ? { color: "DC2626" } : {}), { ind: 640, after: 20 })));
    if (q.izoh) b.push(para(run(`${L("Izoh")}: ${q.izoh}`, { sz: 22, color: "64748B" }), { ind: 640, after: 40 }));
  });
  b.push(para(run(L("Darszor yordamida tayyorlandi · @darszorbot"), { sz: 18, color: "64748B" }), { before: 240, center: true }));
  return wrapDocx(b.join(""));
}
function wrapDocx(body) {
  const doc = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math"><w:body>${body}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="850" w:bottom="1134" w:left="1418" w:header="709" w:footer="709" w:gutter="0"/></w:sectPr></w:body></w:document>`;
  const ct = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>`;
  const rels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`;
  return zipStore([{ name: "[Content_Types].xml", data: enc.encode(ct) }, { name: "_rels/.rels", data: enc.encode(rels) }, { name: "word/document.xml", data: enc.encode(doc) }]);
}
function testFileName(rec) {
  const safe = s => String(s || "").replace(/['ʻ‘’`ʼ]/g, "").replace(/[^A-Za-z0-9ÖöĞğŞşÇç -]/g, "").trim().replace(/\s+/g, "-").slice(0, 40);
  return `Darszor-test-${safe(rec.grade)}-sinf-${safe(rec.topic) || rec.id}.docx`;
}
function fileName(rec) {
  const safe = s => String(s || "").replace(/['ʻ‘’`ʼ]/g, "").replace(/[^A-Za-z0-9ÖöĞğŞşÇç -]/g, "").trim().replace(/\s+/g, "-").slice(0, 40);
  return `Darszor-ishlanma-${safe(rec.grade)}-sinf-${safe(rec.topic) || rec.id}.docx`;
}

// ---------------------------------------------------------------- API
async function readUser(env, request) {
  const tu = await verifyInitData(env, request.headers.get("x-init-data") || "");
  if (!tu) return null;
  return upsertUser(env, tu);
}

async function api(env, request, path, origin) {
  const row = await readUser(env, request);
  if (!row) return json({ error: "Kirish tasdiqlanmadi. Ilovani bot orqali oching." }, 401);
  const body = request.method === "POST" ? await request.json().catch(() => ({})) : {};
  const uid = row.id;

  if (path === "me") {
    const used = await usedToday(env, uid);
    const total = (await env.DB.prepare("SELECT COUNT(*) n FROM plans WHERE user_id = ?").bind(uid).first()).n;
    const sub = await checkSub(env, uid);
    const usedT = (await env.DB.prepare("SELECT COUNT(*) n FROM tests WHERE user_id = ? AND day = ?").bind(uid, todayTashkent()).first()).n;
    const totalT = (await env.DB.prepare("SELECT COUNT(*) n FROM tests WHERE user_id = ?").bind(uid).first()).n;
    return json({ user: publicUser(row), used, limit: FREE_PER_DAY, total: total + totalT, usedTests: usedT, limitTests: FREE_TESTS_PER_DAY, subscribed: sub.sub, channel: CHANNEL_URL });
  }
  if (path === "profile") {
    const grades = Array.isArray(body.grades) ? body.grades.map(String).slice(0, 20) : [];
    await env.DB.prepare("UPDATE users SET name = ?, subject = ?, grades = ?, school = ?, alphabet = ? WHERE id = ?")
      .bind(String(body.name || "").slice(0, 80), String(body.subject || "").slice(0, 60), JSON.stringify(grades),
        String(body.school || "").slice(0, 120), body.alphabet === "new" ? "new" : "old", uid).run();
    const fresh = await env.DB.prepare("SELECT * FROM users WHERE id = ?").bind(uid).first();
    return json({ user: publicUser(fresh) });
  }
  if (path === "generate" || path === "send" || path === "dl-link") {
    const sub = await checkSub(env, uid);
    if (!sub.sub) return json({ error: "Avval kanalimizga obuna bo'ling.", need_sub: true }, 403);
  }
  if (path === "generate") {
    const used = await usedToday(env, uid);
    if (used >= FREE_PER_DAY && !ADMINS.includes(uid)) return json({ error: `Bugungi bepul limit tugadi (${FREE_PER_DAY} ta). Ertaga yana yarata olasiz.` }, 429);
    const q = {
      subject: String(body.subject || row.subject || "").slice(0, 60),
      grade: String(body.grade || "").slice(0, 10),
      topic: String(body.topic || "").trim().slice(0, 200),
      lesson_type: String(body.lesson_type || "Yangi mavzu").slice(0, 40),
      minutes: [45, 80, 90].includes(Number(body.minutes)) ? Number(body.minutes) : 45,
      options: (Array.isArray(body.options) ? body.options : []).map(String).slice(0, 6),
      note: String(body.note || "").slice(0, 400),
    };
    if (!q.subject || !q.grade || q.topic.length < 3) return json({ error: "Fan, sinf va mavzuni to'ldiring." }, 400);
    let out;
    try { out = await generatePlan(env, q); }
    catch (e) { return json({ error: e.message || "Xatolik. Qayta urinib ko'ring." }, 502); }
    const now = new Date().toISOString();
    const r = await env.DB.prepare("INSERT INTO plans (user_id, grade, subject, topic, lesson_type, minutes, content, model, created_at, day) VALUES (?,?,?,?,?,?,?,?,?,?)")
      .bind(uid, q.grade, q.subject, q.topic, q.lesson_type, q.minutes, JSON.stringify(out.plan), out.model, now, todayTashkent()).run();
    return json({ plan: await loadPlan(env, uid, r.meta.last_row_id) });
  }
  if (path === "gen-test") {
    const usedT = (await env.DB.prepare("SELECT COUNT(*) n FROM tests WHERE user_id = ? AND day = ?").bind(uid, todayTashkent()).first()).n;
    if (usedT >= FREE_TESTS_PER_DAY && !ADMINS.includes(uid)) return json({ error: `Bugungi bepul test limiti tugadi (${FREE_TESTS_PER_DAY} ta). Ertaga yana tuza olasiz.` }, 429);
    const q = {
      subject: String(body.subject || row.subject || "").slice(0, 60),
      grade: String(body.grade || "").slice(0, 10),
      topic: String(body.topic || "").trim().slice(0, 200),
      difficulty: ["Oson", "O'rta", "Qiyin", "Aralash"].includes(body.difficulty) ? body.difficulty : "Aralash",
      count: [10, 15, 20, 25, 30].includes(Number(body.count)) ? Number(body.count) : 15,
      variants: [1, 2, 4].includes(Number(body.variants)) ? Number(body.variants) : 2,
      note: String(body.note || "").slice(0, 300),
    };
    if (!q.subject || !q.grade || q.topic.length < 3) return json({ error: "Fan, sinf va mavzuni to'ldiring." }, 400);
    let out;
    try { out = await generateTest(env, q); }
    catch (e) { return json({ error: e.message || "Xatolik. Qayta urinib ko'ring." }, 502); }
    const r = await env.DB.prepare("INSERT INTO tests (user_id, grade, subject, topic, difficulty, count, variants, content, model, created_at, day) VALUES (?,?,?,?,?,?,?,?,?,?,?)")
      .bind(uid, q.grade, q.subject, q.topic, q.difficulty, out.questions.length, q.variants, JSON.stringify(out.questions), out.model, new Date().toISOString(), todayTashkent()).run();
    return json({ test: await loadTest(env, uid, r.meta.last_row_id) });
  }
  if (path === "test") {
    const t = await loadTest(env, uid, Number(body.id));
    return t ? json({ test: t }) : json({ error: "Topilmadi" }, 404);
  }
  if (path === "delete-test") {
    await env.DB.prepare("DELETE FROM tests WHERE id = ? AND user_id = ?").bind(Number(body.id), uid).run();
    return json({ ok: true });
  }
  if (path === "send-test") {
    const sub = await checkSub(env, uid);
    if (!sub.sub) return json({ error: "Avval kanalimizga obuna bo'ling.", need_sub: true }, 403);
    const rec = await loadTest(env, uid, Number(body.id));
    if (!rec) return json({ error: "Topilmadi" }, 404);
    const alphabet = body.alphabet === "new" || body.alphabet === "old" ? body.alphabet : (row.alphabet || "old");
    const fd = new FormData();
    fd.append("chat_id", String(uid));
    fd.append("caption", toNewAlphabet(`✅ Test: ${rec.grade}-sinf · ${rec.subject}
${rec.topic}
${rec.count} ta savol · ${rec.variants} variant · javoblar kaliti bilan

Darszor · @darszorbot`));
    fd.append("document", new Blob([testToDocx(rec, alphabet)], { type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" }), testFileName(rec));
    const j = await (await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/sendDocument`, { method: "POST", body: fd })).json();
    if (!j.ok) return json({ error: "Faylni yuborib bo'lmadi. Avval botga /start bosing." }, 502);
    return json({ ok: true });
  }
  if (path === "items") {
    const a = await env.DB.prepare("SELECT id, grade, subject, topic, created_at, 'plan' AS kind, NULL AS count FROM plans WHERE user_id = ? ORDER BY id DESC LIMIT 50").bind(uid).all();
    const b = await env.DB.prepare("SELECT id, grade, subject, topic, created_at, 'test' AS kind, count FROM tests WHERE user_id = ? ORDER BY id DESC LIMIT 50").bind(uid).all();
    const items = [...(a.results || []), ...(b.results || [])].sort((x, y) => String(y.created_at).localeCompare(String(x.created_at)));
    return json({ items });
  }
  if (path === "plans") {
    const rs = await env.DB.prepare("SELECT id, grade, subject, topic, lesson_type, minutes, created_at FROM plans WHERE user_id = ? ORDER BY id DESC LIMIT 50").bind(uid).all();
    return json({ plans: rs.results || [] });
  }
  if (path === "plan") {
    const p = await loadPlan(env, uid, Number(body.id));
    return p ? json({ plan: p }) : json({ error: "Topilmadi" }, 404);
  }
  if (path === "delete") {
    await env.DB.prepare("DELETE FROM plans WHERE id = ? AND user_id = ?").bind(Number(body.id), uid).run();
    return json({ ok: true });
  }
  if (path === "send") {
    const rec = await loadPlan(env, uid, Number(body.id));
    if (!rec) return json({ error: "Topilmadi" }, 404);
    const alphabet = body.alphabet === "new" || body.alphabet === "old" ? body.alphabet : (row.alphabet || "old");
    const bytes = planToDocx(rec, rec.content, alphabet);
    const fd = new FormData();
    fd.append("chat_id", String(uid));
    fd.append("caption", toNewAlphabet(`✅ ${rec.grade}-sinf · ${rec.subject}\n${rec.topic}\n\nDarszor · @darszorbot`));
    fd.append("document", new Blob([bytes], { type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" }), fileName(rec));
    const r = await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/sendDocument`, { method: "POST", body: fd });
    const j = await r.json();
    if (!j.ok) return json({ error: "Faylni yuborib bo'lmadi. Avval botga /start bosing." }, 502);
    return json({ ok: true });
  }
  if (path === "dl-link") {
    const rec = await loadPlan(env, uid, Number(body.id));
    if (!rec) return json({ error: "Topilmadi" }, 404);
    const alphabet = body.alphabet === "new" ? "new" : body.alphabet === "old" ? "old" : (row.alphabet || "old");
    const exp = Math.floor(Date.now() / 1000) + 600;
    const sig = hex(await hmac(enc.encode(env.BOT_TOKEN), `${rec.id}:${uid}:${alphabet}:${exp}`)).slice(0, 32);
    return json({ url: `${origin}/dl/${rec.id}?u=${uid}&a=${alphabet}&e=${exp}&s=${sig}`, file_name: fileName(rec) });
  }
  return json({ error: "Noma'lum so'rov" }, 404);
}

async function loadTest(env, uid, id) {
  const r = await env.DB.prepare("SELECT * FROM tests WHERE id = ? AND user_id = ?").bind(id, uid).first();
  if (!r) return null;
  return { ...r, content: JSON.parse(r.content) };
}
async function loadPlan(env, uid, id) {
  const r = await env.DB.prepare("SELECT * FROM plans WHERE id = ? AND user_id = ?").bind(id, uid).first();
  if (!r) return null;
  return { ...r, content: JSON.parse(r.content) };
}

async function download(env, url, id) {
  const u = Number(url.searchParams.get("u")), a = url.searchParams.get("a"), e = Number(url.searchParams.get("e")), s = url.searchParams.get("s");
  if (!u || !e || e < Date.now() / 1000) return new Response("Havola eskirgan", { status: 410 });
  const sig = hex(await hmac(enc.encode(env.BOT_TOKEN), `${id}:${u}:${a}:${e}`)).slice(0, 32);
  if (sig !== s) return new Response("Ruxsat yo'q", { status: 403 });
  const rec = await loadPlan(env, u, id);
  if (!rec) return new Response("Topilmadi", { status: 404 });
  const bytes = planToDocx(rec, rec.content, a === "new" ? "new" : "old");
  return new Response(bytes, { headers: {
    "content-type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "content-disposition": `attachment; filename="${fileName(rec)}"`,
  } });
}

// ---------------------------------------------------------------- bot
const WELCOME = `Assalomu alaykum, ustoz! 👋

Darszor — darsga kerak bo'lgan hamma narsa bir necha daqiqada.

✅ Test va nazorat ishlari — variantlar va javoblar kaliti bilan
📝 Dars rejasi — darsga tez tayyorlanish uchun
📊 Prezentatsiya — tez orada
🎓 Attestatsiyaga tayyorlov — tez orada

Boshlash uchun pastdagi tugmani bosing.`;
async function onUpdate(env, upd, origin) {
  const appKb = { inline_keyboard: [[{ text: toNewAlphabet("📱 Darszor'ni ochish"), web_app: { url: origin + "/app" } }]] };
  const cq = upd.callback_query;
  if (cq && cq.data === "chk") {
    const sub = await checkSub(env, cq.from.id);
    if (!sub.sub) { await tg(env, "answerCallbackQuery", { callback_query_id: cq.id, show_alert: true, text: toNewAlphabet("Hali obuna bo'lmagansiz. Avval kanalga obuna bo'ling.") }); return; }
    await tg(env, "answerCallbackQuery", { callback_query_id: cq.id, text: toNewAlphabet("Rahmat! ✅") });
    if (cq.message) await tg(env, "editMessageText", { chat_id: cq.message.chat.id, message_id: cq.message.message_id, text: toNewAlphabet(WELCOME), reply_markup: appKb });
    return;
  }
  const m = upd.message;
  if (!m || !m.from) return;
  await upsertUser(env, m.from);
  const text = (m.text || "").trim();
  const appBtn = { reply_markup: appKb };
  const sub = await checkSub(env, m.from.id);
  if (!sub.sub) { await tg(env, "sendMessage", { chat_id: m.chat.id, text: toNewAlphabet(SUB_TEXT), reply_markup: subKeyboard() }); return; }
  if (text.startsWith("/start")) {
    await tg(env, "sendMessage", { chat_id: m.chat.id, ...appBtn, text: toNewAlphabet(WELCOME) });
    return;
  }
  if (text === "/help") {
    await tg(env, "sendMessage", { chat_id: m.chat.id, ...appBtn, text: toNewAlphabet("Savol va takliflar uchun: @nosirbek_teacher\nIlovani ochish uchun pastdagi tugmani bosing.") });
    return;
  }
  await tg(env, "sendMessage", { chat_id: m.chat.id, ...appBtn, text: toNewAlphabet("Test yoki dars rejasi tayyorlash uchun ilovani oching 👇") });
}

async function setup(env, origin) {
  if (!env.BOT_TOKEN) return json({ ok: false, error: "BOT_TOKEN qo'shilmagan" }, 400);
  const res = {};
  res.webhook = await tg(env, "setWebhook", { url: origin + "/tg", secret_token: await webhookSecret(env), allowed_updates: ["message", "callback_query"], drop_pending_updates: false });
  res.description = await tg(env, "setMyDescription", { description: toNewAlphabet(BOT_DESCRIPTION) });
  res.short = await tg(env, "setMyShortDescription", { short_description: toNewAlphabet(BOT_SHORT) });
  res.menu = await tg(env, "setChatMenuButton", { menu_button: { type: "web_app", text: "Darszor", web_app: { url: origin + "/app" } } });
  res.commands = await tg(env, "setMyCommands", { commands: [{ command: "start", description: toNewAlphabet("Ilovani ochish") }, { command: "help", description: toNewAlphabet("Yordam") }] });
  res.me = await tg(env, "getMe", {});
  const adm = res.me.ok ? await tg(env, "getChatMember", { chat_id: CHANNEL, user_id: res.me.result.id }) : null;
  res.channel = { admin: !!(adm && adm.ok && (adm.result.status === "administrator" || adm.result.status === "creator")), detail: adm && (adm.ok ? adm.result.status : adm.description) };
  return json({ ok: true, origin, res });
}

const BOT_DESCRIPTION = `Assalomu alaykum, ustoz! 👋

Darszor — darsga kerak bo'lgan hamma narsa bir necha daqiqada.

✅ Test va nazorat ishlari — variantlar, javoblar kaliti bilan
📝 Dars rejasi — darsga tez tayyorlanish uchun
📄 Hammasi Word formatda, chop etishga tayyor
📊 Prezentatsiya va 🎓 attestatsiyaga tayyorlov — tez orada`;
const BOT_SHORT = "Ustozlar uchun: test, nazorat ishi va dars rejasi — bir necha daqiqada. Kanal: @darszor_uz";

const LANDING = `<!doctype html><html lang="uz"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Darszor</title><style>body{margin:0;font-family:system-ui,sans-serif;background:#E8EEFF;color:#0F172A;display:flex;min-height:100vh;align-items:center;justify-content:center;text-align:center}a{display:inline-block;margin-top:20px;background:#2F5BEA;color:#fff;padding:14px 22px;border-radius:12px;text-decoration:none;font-weight:700}</style></head><body><div><svg width="72" height="72" viewBox="0 0 64 64"><path d="M12 8 H31 A24 24 0 0 1 31 56 H12 Z" fill="#2F5BEA"/><path d="M20 32 L28 40 L43 23" fill="none" stroke="#fff" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/></svg><h1>Darszor</h1><p>Darsga kerak bölgan hamma narsa — bir neça daqiqada. Sayt tez orada.</p><a href="https://t.me/darszorbot">Telegram'da oçiş</a></div></body></html>`;

// ---------------------------------------------------------------- kirish nuqtasi
export default {
  async fetch(request, env0) {
    const env = env0.DB ? env0 : { ...env0, DB: env0.DBDO ? makeDB(env0.DBDO) : undefined };
    const url = new URL(request.url);
    const origin = url.origin;
    const path = url.pathname;
    try {
      if (!schemaReady && env.DB) { try { await ensureSchema(env); schemaReady = true; } catch (e) { console.log("schema:", e); } }
      if (path === "/health") {
        let db = false; try { await ensureSchema(env); db = true; } catch (e) { db = String(e.message || e); }
        return json({ ok: true, version: VERSION, bot: !!env.BOT_TOKEN, db, ai: !!env.AI, gemini: !!env.GEMINI_API_KEY });
      }
      if (path === "/setup") return setup(env, origin);
      if (path === "/selftest" && env.SELFTEST_KEY && request.headers.get("x-selftest") === env.SELFTEST_KEY) {
        const t0 = Date.now();
        const q = { subject: "Matematika", grade: "5", topic: "Kasrlarni taqqoslash", lesson_type: "Yangi mavzu", minutes: 45, options: ["Guruhda ishlash"], note: "" };
        try {
          const res = {};
          const tq = { subject: "Matematika", grade: "5", topic: "Kasrlarni taqqoslash", difficulty: "Aralash", count: 10, variants: 2, note: "" };
          const t1 = Date.now();
          try { const out = await generateTest(env, tq); res.test = { ms: Date.now() - t1, model: out.model, n: out.questions.length, docx: testToDocx({ ...tq, id: 1, content: out.questions }, "old").length, questions: out.questions }; }
          catch (e) { res.test = { ms: Date.now() - t1, error: String(e.message || e) }; }
          return json({ ok: true, ms: Date.now() - t0, models: res });
        } catch (e) { return json({ ok: false, ms: Date.now() - t0, error: String(e.message || e) }); }
      }
      if (path === "/app" || path === "/app/") {
        return new Response(APP_HTML, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
      }
      if (path === "/tg" && request.method === "POST") {
        if (request.headers.get("x-telegram-bot-api-secret-token") !== await webhookSecret(env)) return new Response("no", { status: 403 });
        const upd = await request.json();
        try { await onUpdate(env, upd, origin); } catch (e) { console.log("update xato:", e.stack || e); }
        return new Response("ok");
      }
      if (path.startsWith("/api/") && request.method === "POST") return api(env, request, path.slice(5), origin);
      const dl = path.match(/^\/dl\/(\d+)$/);
      if (dl) return download(env, url, Number(dl[1]));
      if (path === "/") return new Response(LANDING, { headers: { "content-type": "text/html; charset=utf-8" } });
      return new Response("Topilmadi", { status: 404 });
    } catch (e) {
      console.log("xato:", e.stack || e);
      return json({ error: "Serverda xatolik" }, 500);
    }
  },
};
