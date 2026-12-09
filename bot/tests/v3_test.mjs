import {DatabaseSync} from 'node:sqlite';
import crypto from 'node:crypto';
const db = new DatabaseSync(':memory:');
class Stmt { constructor(sql){this.sql=sql;this.args=[];} bind(...a){this.args=a.map(x=>x===undefined?null:(typeof x==='boolean'?(x?1:0):x));return this;}
  first(){const r=db.prepare(this.sql).get(...this.args);return Promise.resolve(r?{...r}:null);} all(){return Promise.resolve({results:db.prepare(this.sql).all(...this.args).map(r=>({...r}))});}
  run(){const r=db.prepare(this.sql).run(...this.args);return Promise.resolve({meta:{changes:r.changes,last_row_id:Number(r.lastInsertRowid)}});} }
const D1={prepare:(s)=>new Stmt(s), batch:async(a)=>{const o=[];for(const s of a)o.push(await s.run());return o;}, exec:async(s)=>db.exec(s)};
const TG=[]; let fid=0;
globalThis.fetch=async(url,opt)=>{const m=String(url).split('/').pop();const body=opt&&opt.body&&typeof opt.body==='string'?JSON.parse(opt.body):{};TG.push({m,body});
  const res=m==='getChatMember'?{ok:true,result:{status:'member'}}:m==='getMe'?{ok:true,result:{id:1,username:'ilmzor_test_bot'}}:{ok:true,result:{message_id:++fid,document:{file_id:'DOC'+fid},photo:[{file_id:'P'+fid}]}};
  return new Response(JSON.stringify(res));};
const W=(await import('./worker.mjs'));
const env={DB:D1,BOT_TOKEN:'123:ABC',WEBHOOK_SECRET:'ws',BAHO:{fetch:async()=>new Response('{}')}};
// sxema: SCHEMA dagi jadvallar
for (const q of W.SCHEMA.split(';').map(s=>s.trim()).filter(Boolean)) { try{db.exec(q);}catch(e){} }
async function initData(user){const p=new URLSearchParams({auth_date:String(Math.floor(Date.now()/1000)),user:JSON.stringify(user)});
  const dcs=[...p.entries()].sort().map(([k,v])=>k+'='+v).join('\n');const sec=crypto.createHmac('sha256','WebAppData').update('123:ABC').digest();
  p.set('hash',crypto.createHmac('sha256',sec).update(dcs).digest('hex'));return p.toString();}
async function api(user,op,body){const r=await W.default.fetch(new Request('https://x/app/api/'+op,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({...body,initData:await initData(user)})}),env);return {s:r.status,j:await r.json()};}
async function apiForm(user,op,fields,files){const fd=new FormData();fd.append('initData',await initData(user));for(const[k,v]of Object.entries(fields))fd.append(k,String(v));for(const f of files)fd.append('files',f);
  const r=await W.default.fetch(new Request('https://x/app/api/'+op,{method:'POST',body:fd}),env);return {s:r.status,j:await r.json()};}
const ok=(c,m)=>{if(!c){console.log('❌',m);process.exitCode=1;}else console.log('✅',m);};
const T={id:10,first_name:'Ustoz'}, S1={id:21,first_name:'Ali'}, S2={id:22,first_name:'Vali'}, P1={id:31,first_name:'Ona'};
await api(T,'set_name',{name:'Ustoz Bir'}); db.prepare("UPDATE users SET role='teacher' WHERE id=10").run();
for (const s of [S1,S2]) await api(s,'set_name',{name:s.first_name+' Valiyev'});
// unit
ok(JSON.stringify(W.parseKey('ab[12]c[3/4|0.75]e'))==='{"key":"ab_c_e","w":{"2":["12"],"4":["3/4","0.75"]}}','parseKey harfli');
ok(W.parseKey('1a 2[x+1] 3b').key==='a_b' && W.parseKey('1a 2[x+1] 3b').w[1][0]==='x+1','parseKey raqamli');
ok(W.parseKey('abcd').key==='abcd' && W.parseKey('1a 3b')===null,'parseKey eski format va boʻsh joy');
ok(W.wOk(['0.75'],'3/4') && W.wOk(['12'],' 12 ') && W.wOk(['2,5'],'2.5') && !W.wOk(['12'],'13'),'yozma javob solishtirish');
ok(JSON.stringify(W.parseTopics('1-2: Harflar; 3-6: Sonlar',6))==='["Harflar","Harflar","Sonlar","Sonlar","Sonlar","Sonlar"]','mavzular');
// ustoz test yaratadi
let r=await apiForm(T,'tt_new',{key:'ab[12]c[3/4|0.75]e',title:'Sinov',tlimit:30,retake:1,opts:4,topics:'1-2: Harflar; 3-6: Sonlar'},[new File([new Uint8Array(10)],'t.pdf',{type:'application/pdf'})]);
ok(r.s===200&&r.j.n===6,'tt_new '+JSON.stringify(r.j)); const code=r.j.code;
r=await api(S1,'t_open',{code}); ok(r.s===200&&r.j.kinds==='ccwcwc'&&r.j.opts===5&&r.j.endsAt>Date.now(),'t_open: turlar, A–E, taymer');
ok(!JSON.stringify(r.j).includes('0.75')&&!JSON.stringify(r.j).includes('ab_c_e'),'kalit oʻquvchiga ketmaydi');
await api(S1,'t_draft',{code,c:'ab----',w:{2:'12'}}); r=await api(S1,'t_open',{code}); ok(r.j.draft.c==='ab----'&&r.j.draft.w['2']==='12','qoralama saqlandi');
r=await api(S1,'t_submit',{code,answers:'ab-c-e',w:{2:'12',4:'0,75'}}); ok(r.s===200&&r.j.ok===6&&!r.j.practice,'topshirish 6/6 '+JSON.stringify(r.j));
r=await api(S1,'t_open',{code}); ok(r.j.done&&r.j.canRetake,'qayta: done + canRetake');
r=await api(S1,'t_open',{code,practice:1}); ok(r.j.practice===true&&r.j.n===6,'mashq ochildi');
r=await api(S1,'t_submit',{code,answers:'bb-c-a',w:{2:'1',4:'3/4'}}); ok(r.j.practice&&r.j.ok===3&&r.j.tries===1,'mashq natijasi '+JSON.stringify(r.j));
ok(db.prepare('SELECT correct FROM results WHERE user_id=21').get().correct===6,'reyting natijasi oʻzgarmadi');
r=await api(S1,'t_mine',{}); ok(r.j.results[0].tries===1&&r.j.results[0].best===50&&r.j.topics.length===2,'natijalarim: mashq va mavzular '+JSON.stringify(r.j.topics));
r=await api(T,'tt_get',{code}); ok(r.j.keyText==='AB[12]C[3/4|0.75]E'&&r.j.topicStats.length===2&&r.j.retake&&r.j.tlimit===30,'tt_get v3');
r=await api(T,'tt_set',{code,key:'ab[13]c[3/4|0.75]e'}); ok(db.prepare('SELECT correct FROM results WHERE user_id=21').get().correct===5,'kalit oʻzgardi — qayta hisoblandi');
r=await api(T,'tt_set',{code,title:'Sinov 2',tlimit:45}); ok(r.j.title==='Sinov 2'&&r.j.tlimit===45,'nomi va vaqti oʻzgardi');
// ota-ona
r=await api(S2,'p_link',{}); ok(/start=ota_[A-Z0-9]{8}$/.test(r.j.url),'ota-ona havolasi'); const pc=r.j.url.split('ota_')[1];
TG.length=0; await W.handle({message:{message_id:5,from:P1,chat:{id:31,type:'private'},text:'/start ota_'+pc}},env);
ok(TG.some(x=>x.m==='sendMessage'&&x.body.chat_id===31&&/Ulandingiz/.test(x.body.text)),'ota-ona ulandi');
r=await api(S2,'p_get',{}); ok(r.j.parents.length===1,'ota-onalar roʻyxati');
// taymer tugashi
await api(S2,'t_open',{code}); await api(S2,'t_draft',{code,c:'ab-c-a',w:{2:'13'}});
db.prepare('UPDATE tstart SET started=? WHERE user_id=22').run(Date.now()-50*60e3);
TG.length=0; await W.finishExpired(env);
const rr=db.prepare('SELECT correct,secs FROM results WHERE user_id=22').get(); ok(rr&&rr.correct===4,'vaqt tugadi — avtomatik topshirildi '+JSON.stringify(rr));
ok(TG.some(x=>x.body.chat_id===31&&/test topshirdi/.test(x.body.text)),'ota-onaga natija bordi');
ok(TG.some(x=>x.body.chat_id===22&&/vaqt tugadi/.test(x.body.text)),'oʻquvchiga xabar');
r=await api(S2,'t_submit',{code,answers:'abcccc'}); ok(r.s===400||r.j.practice,'vaqt tugagach qayta topshirish: '+JSON.stringify(r.j));
// eski test (faqat harf) — eski tartib ishlaydi
r=await apiForm(T,'tt_new',{key:'abcd',title:'Eski'},[new File([new Uint8Array(5)],'a.jpg',{type:'image/jpeg'})]); const c2=r.j.code;
r=await api(S2,'t_open',{code:c2}); ok(r.j.kinds==='cccc'&&r.j.opts===4&&!r.j.endsAt,'oddiy test');
r=await api(S2,'t_submit',{code:c2,answers:'abca'}); ok(r.j.ok===3,'oddiy test 3/4');
r=await api(S2,'t_submit',{code:c2,answers:'abcd'}); ok(r.s===400,'oddiy testni ikkinchi marta topshirib boʻlmaydi');
// reveal
db.prepare("UPDATE tests SET open=0 WHERE code=?").run(code);
r=await api(S1,'t_reveal',{code}); ok(r.s===200&&r.j.key==='ab_c_e'&&r.j.w['2'][0]==='13'&&r.j.me.wans['2']==='12'&&r.j.me.topics,'javoblar ochildi '+JSON.stringify(r.j).slice(0,200));
// chatda yozma test -> ilova tugmasi
db.prepare("UPDATE tests SET open=1 WHERE code=?").run(code);
TG.length=0; await W.handle({message:{message_id:7,from:{id:23,first_name:'Gul'},chat:{id:23,type:'private'},text:'Gul Karimova'}},env);
await W.handle({message:{message_id:9,from:{id:23,first_name:'Gul'},chat:{id:23,type:'private'},text:'⏭ Keyinroq'}},env);
TG.length=0; await W.handle({message:{message_id:8,from:{id:23,first_name:'Gul'},chat:{id:23,type:'private'},text:code}},env);
ok(TG.some(x=>x.body.reply_markup&&JSON.stringify(x.body.reply_markup).includes('#t='+code)),'chatda: ilovada ochish tugmasi');
console.log(JSON.stringify(TG.map(x=>[x.m,x.body.text&&x.body.text.slice(0,80),x.body.reply_markup])).slice(0,800));
// saralash testlari migratsiyasi
db.exec("DELETE FROM bot_kv WHERE k='v3_saralash'");
db.prepare("UPDATE users SET role='ceo' WHERE id=10").run();
db.prepare("INSERT INTO tests (code,title,teacher_id,files,answer_key,n,open,created) VALUES ('SR01','Saralash 1',10,'[]',?,30,1,?)").run('a'.repeat(30), Date.parse('2026-11-20'));
db.prepare("INSERT INTO tests (code,title,teacher_id,files,answer_key,n,open,created) VALUES ('SR02','Boshqa',10,'[]',?,20,1,?)").run('a'.repeat(20), Date.parse('2026-11-20'));
const W2=await import('./worker.mjs?2'); await W2.finishExpired(env);
const sr=db.prepare("SELECT code,tlimit,retake FROM tests WHERE code IN ('SR01','SR02') ORDER BY code").all();
ok(sr[0].tlimit===50&&sr[0].retake===1&&sr[1].tlimit===null,'saralash testlari: 50 daqiqa + mashq '+JSON.stringify(sr));
// Prezident saralash: savolma-savol (PDF yoʻq), 60 daqiqa
db.prepare("INSERT INTO tests (code,title,teacher_id,files,answer_key,n,open,created,tlimit,retake) VALUES ('PM09','Prezident maktabiga 1-bosqich (test-9)',10,?,?,30,1,?,50,1)").run(JSON.stringify([{type:'document',file_id:'X'}]),'b'.repeat(30),Date.parse('2026-11-14'));
db.exec("DELETE FROM bot_kv WHERE k='v3_sar60'");
const W3=await import('./worker.mjs?3'); await W3.finishExpired(env);
r=await api(S2,'t_open',{code:'PM09'});
ok(r.j.qs&&r.j.qs.length===30&&r.j.files.length===0&&r.j.tlimit===60&&r.j.endsAt-Date.now()>59*60e3,'saralash: 30 savol, PDF yoʻq, 60 daqiqa');
ok(!JSON.stringify(r.j.qs).includes('"a":'),'savollarda javob yoʻq');
r=await api(S2,'t_submit',{code:'PM09',answers:'b'.repeat(30),w:{}}); ok(r.j.ok===30||r.j.correct===30||r.j.pct===100,'saralash: tekshiruv ishlaydi '+JSON.stringify(r.j).slice(0,80));
