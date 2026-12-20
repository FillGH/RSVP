import {THEMES,themeKey,themeOptions,heroArt,MOTION_CSS,UI_SCRIPT,calendar} from './living.js';
import {choices,personal,eligibility,guestState,configSQL,answerWrites,manage,organizer} from './activities.js';
const HEADERS={'Cache-Control':'no-store','Referrer-Policy':'same-origin','X-Robots-Tag':'noindex, nofollow','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src 'self' blob: data:; connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'"};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const id=()=>crypto.randomUUID().replace(/-/g,'');
const statuses=[['yes','✓','Going','เข้าร่วม'],['maybe','?','Maybe','ขอคิดก่อน'],['no','×','Not going','ไม่เข้าร่วม']];
const cookie=(r,k)=>(r.headers.get('Cookie')||'').split(';').map(s=>s.trim()).find(s=>s.startsWith(k+'='))?.slice(k.length+1)||'';
const setCookie=(k,v,age)=>k+'='+v+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age='+age;
const html=(s,status=200,extra={})=>new Response(s,{status,headers:{...HEADERS,'Content-Type':'text/html; charset=utf-8',...extra}});
const redirect=(url,extra={})=>new Response(null,{status:303,headers:{...HEADERS,Location:url,...extra}});
const hash=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),x=>x.toString(16).padStart(2,'0')).join('');
const validId=s=>/^[a-f0-9]{32}$/.test(s);
const clean=(s,max)=>String(s??'').trim().normalize('NFKC').replace(/\s+/g,' ').slice(0,max);
const nameKey=(a,b)=>a.toLocaleLowerCase('en-US')+'\u0000'+b.toLocaleLowerCase('en-US');
const thaiDate=s=>s?new Intl.DateTimeFormat('en-GB',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Bangkok'}).format(new Date(s+'+07:00')):'';
const closed=e=>!!e.closed||!!(e.deadline&&Date.now()>=Date.parse(e.deadline+'+07:00'));
let ready=false;
async function init(db){
 if(ready)return;
 await db.batch([
 db.prepare("CREATE TABLE IF NOT EXISTS events (id TEXT PRIMARY KEY,title TEXT NOT NULL,starts TEXT NOT NULL,venue TEXT NOT NULL,details TEXT NOT NULL,deadline TEXT NOT NULL DEFAULT '',closed INTEGER NOT NULL DEFAULT 0,archived INTEGER NOT NULL DEFAULT 0,created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)"),
 db.prepare("CREATE TABLE IF NOT EXISTS replies (event_id TEXT NOT NULL,guest TEXT NOT NULL,nickname TEXT NOT NULL,first_name TEXT NOT NULL,name_key TEXT NOT NULL,status TEXT NOT NULL CHECK(status IN ('yes','maybe','no')),updated TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,PRIMARY KEY(event_id,guest),UNIQUE(event_id,name_key),FOREIGN KEY(event_id) REFERENCES events(id))"),
 db.prepare("CREATE TABLE IF NOT EXISTS images (id TEXT PRIMARY KEY,event_id TEXT NOT NULL,mime TEXT NOT NULL,data BLOB NOT NULL,FOREIGN KEY(event_id) REFERENCES events(id))"),
 db.prepare("CREATE INDEX IF NOT EXISTS images_event ON images(event_id)"),
 db.prepare("CREATE TABLE IF NOT EXISTS event_themes (event_id TEXT PRIMARY KEY,theme TEXT NOT NULL,FOREIGN KEY(event_id) REFERENCES events(id))")
 ]);
 await db.prepare(`SELECT m.revision,first_response_at,ok,c.revision,a.rule,r.activity_id,q.locked,o.label,x.option_id
  FROM rsvp_reply_meta m,rsvp_write_guard,rsvp_activity_config c,rsvp_activities a,rsvp_activity_responses r,
  rsvp_custom_questions q,rsvp_activity_options o,rsvp_choice_answers x LIMIT 0`).all();
 ready=true;
}
async function guarded(db,condition,args,commands){
 const token=id();
 await db.batch([
  db.prepare(`INSERT INTO rsvp_write_guard(token,ok) SELECT ?,CASE WHEN ${condition} THEN 1 ELSE 0 END`).bind(token,...args),
  ...commands,db.prepare('DELETE FROM rsvp_write_guard WHERE token=?').bind(token)
 ]);
}
const mineSQL=`SELECT nickname,first_name,status,COALESCE(revision,0) AS rev
 FROM replies LEFT JOIN rsvp_reply_meta USING(event_id,guest) WHERE event_id=? AND guest=?`;
const CSS=':root{--ink:#203d35;--sage:#73998a;--paper:#f7f5ef;--line:#dce4db;--muted:#626c66;--yes:#267344;--maybe:#996414;--no:#a13d40}*{box-sizing:border-box}body{margin:0;background:var(--paper);color:var(--ink);font:16px/1.55 system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}main{width:min(100% - 32px,720px);margin:0 auto;padding:24px 0 56px}.wide{width:min(100% - 32px,1140px)}header{display:flex;align-items:center;justify-content:space-between;margin-bottom:24px;gap:12px}.brand{font-size:25px;letter-spacing:-1.5px;font-weight:850;text-decoration:none;color:var(--ink)}.tag{font-size:11px;letter-spacing:1.7px;text-transform:uppercase;color:var(--muted)}h1{font-size:clamp(29px,6vw,46px);line-height:1.15;letter-spacing:-1.4px;margin:10px 0 12px;overflow-wrap:anywhere}h2{font-size:21px;margin:0 0 15px;line-height:1.3}h3{font-size:17px;margin:0 0 9px}p{margin:8px 0 16px;overflow-wrap:anywhere}.muted,small{color:var(--muted)}.panel{background:#fff;border:1px solid var(--line);border-radius:20px;padding:22px;margin:16px 0;box-shadow:0 4px 18px #203d3507}.hero{background:var(--ink);color:white;padding:28px;border-radius:24px;overflow:hidden}.hero .muted,.hero .tag{color:#d1ddd1}.details{white-space:pre-wrap;overflow-wrap:anywhere}.stats{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:16px 0}.stat{padding:13px 6px;background:#f5f6f2;border-radius:13px;text-align:center;font-size:12px}.stat b{display:block;font-size:29px;line-height:1.15;font-variant-numeric:tabular-nums}.yes{color:var(--yes)}.maybe{color:var(--maybe)}.no{color:var(--no)}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:16px}.grid .panel{margin:0}.names{display:grid;gap:8px;list-style:none;margin:0;padding:0}.names li{padding:9px 0;border-top:1px solid var(--line);overflow-wrap:anywhere}.group{margin:20px 0}.row{display:flex;gap:9px;align-items:center;flex-wrap:wrap}.between{justify-content:space-between}label{display:block;font-size:14px;font-weight:650;margin:14px 0 5px}input:not([type=radio]),textarea,select{display:block;width:100%;border:1px solid #bac8be;border-radius:12px;padding:12px;font:inherit;color:var(--ink);background:#fff;min-width:0}textarea{resize:vertical}button,.btn{border:0;border-radius:12px;background:var(--ink);color:white;font:inherit;font-weight:650;padding:12px 17px;min-height:44px;cursor:pointer;text-align:center;text-decoration:none;display:inline-flex;justify-content:center;align-items:center;gap:6px}.secondary{background:#e6ede7;color:var(--ink)}.danger{background:#f9e7e7;color:var(--no)}.full{width:100%;margin-top:14px}.choices{display:grid;gap:9px;margin:12px 0}.choices label{margin:0;display:flex;align-items:center;gap:12px;border:1px solid var(--line);border-radius:13px;padding:13px;cursor:pointer}.choices label:has(input:checked){border:2px solid var(--sage);background:#f0f5f0;padding:12px}.choices input{accent-color:var(--ink);width:19px;height:19px}.choices strong{display:block}.notice{padding:12px 15px;background:#edf4e9;border:1px solid #c5d9c2;border-radius:12px;margin:14px 0}.error{background:#fbecec;color:#8d3333}.images{display:grid;gap:12px}.images img{width:100%;max-height:640px;object-fit:contain;background:#f2f4ef;border-radius:14px;display:block}a{color:inherit}footer{text-align:center;font-size:12px;color:var(--muted);margin-top:30px}.linkbox{font-size:13px!important}.split{display:grid;grid-template-columns:1fr 1fr;gap:12px}.pill{font-size:12px;font-weight:650;background:#e6ede7;border-radius:20px;padding:5px 10px}.cardtitle{overflow-wrap:anywhere}button:focus-visible,a:focus-visible,input:focus-visible,textarea:focus-visible{outline:3px solid #c49a62;outline-offset:2px}@media(max-width:480px){.split{grid-template-columns:1fr}.panel{padding:17px}.hero{padding:23px}.wide{width:min(100% - 24px,1140px)}}';
function layout(title,body,wide=false,script=''){
 return '<!doctype html><html lang="th"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>'+esc(title)+' · RSVP</title><style>'+CSS+MOTION_CSS+'</style></head><body><main class="'+(wide?'wide':'')+'"><header><a class="brand" href="/">rsvp<span style="color:#73998a">.</span></a><div class="row"><span class="tag">Good times, together.</span><button type="button" id="motion-toggle" class="motion-toggle" aria-pressed="false">Ⅱ Motion</button></div></header>'+body+'<footer>RSVP · Living Invitation · V1.1</footer></main><script>'+script+';'+UI_SCRIPT+'</script></body></html>';
}
const errorPage=(message,back='/',code=400)=>html(layout('Oops','<section class="panel"><h1>Something went wrong</h1><p>'+esc(message)+'</p><a class="btn secondary" href="'+esc(back)+'">Go back</a></section>'),code);
const stats=rows=>statuses.map(([k,icon,label])=>'<div class="stat '+k+'"><b data-count="'+Number(rows[k]||0)+'">'+Number(rows[k]||0)+'</b>'+icon+' '+label+'</div>').join('');
const recapText=(e,rows)=>e.title+'\n'+statuses.map(([k,icon,label])=>icon+' '+label+': '+rows.filter(r=>r.status===k).length).join('\n')+'\nTotal responses: '+rows.length;
const copyNames=(rows,k)=>rows.filter(r=>r.status===k).map(r=>r.nickname+' ('+r.first_name+')').join('\n');
const copyButton=(label,value)=>'<button type="button" class="secondary" data-copy="'+esc(value).replace(/\n/g,'&#10;')+'">'+label+'</button>';
const shareButton=link=>'<button type="button" class="secondary" data-share="'+esc(link)+'">Share</button>';
const counts=rows=>Object.fromEntries(statuses.map(([k])=>[k,rows.filter(r=>r.status===k).length]));
const statusLabel=e=>e.archived?'Archived':closed(e)?'Closed':'Open';
const list=(rows,admin=false,event='')=>statuses.map(([k,icon,label,th])=>'<section class="group"><h3 class="'+k+'">'+icon+' '+label+' · '+rows.filter(r=>r.status===k).length+'</h3><ul class="names">'+(rows.filter(r=>r.status===k).map((r,i)=>'<li class="row between" style="--delay:'+Math.min(i*25,175)+'ms" data-alpha="'+r.alpha+'" data-order="'+i+'" data-guest-name data-nick="'+esc(r.nickname.toLocaleLowerCase('en-US'))+'" data-first="'+esc(r.first_name.toLocaleLowerCase('en-US'))+'"><span>'+esc(r.nickname)+' ('+esc(r.first_name)+')'+(!admin&&!r.first_response_at?'<br><small>Legacy · response order unknown</small>':'')+'</span>'+(admin?'<form method="post" action="/admin/event/'+event+'/remove" onsubmit="return confirm(\'Remove this response?\')"><input type="hidden" name="guest" value="'+esc(r.guest)+'"><button class="danger" type="submit">Remove</button></form>':'')+'</li>').join('')||'<li class="muted">— ยังไม่มีผู้ตอบ</li>')+'</ul></section>').join('');
const images=imgs=>imgs.length?'<div class="images">'+imgs.map(i=>'<a href="/image/'+i.id+'" target="_blank" rel="noopener"><img loading="lazy" alt="Event invitation" src="/image/'+i.id+'"></a>').join('')+'</div>':'';
const copyScript='document.querySelectorAll("[data-copy]").forEach(b=>b.addEventListener("click",async()=>{const v=b.dataset.copy;try{await navigator.clipboard.writeText(v);b.textContent="Copied ✓";}catch{window.prompt("Copy event link",v);}}));';
const compressScript='document.querySelectorAll("form[data-images]").forEach(f=>f.addEventListener("submit",async e=>{if(f.dataset.ready)return;const i=f.querySelector("input[type=file]");if(!i||!i.files.length)return;e.preventDefault();const button=f.querySelector("button[type=submit]");button.disabled=true;button.textContent="Preparing images…";try{if(i.files.length>3)throw Error("Choose up to 3 images");const dt=new DataTransfer();for(const file of i.files){if(!["image/jpeg","image/png","image/webp"].includes(file.type))throw Error("Choose JPG, PNG or WebP");if(file.size<=600000){dt.items.add(file);continue;}const bitmap=await createImageBitmap(file);const canvas=document.createElement("canvas");const scale=Math.min(1,1600/Math.max(bitmap.width,bitmap.height));canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));const ctx=canvas.getContext("2d");ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();let blob=await new Promise(r=>canvas.toBlob(r,"image/jpeg",.82));if(blob&&blob.size>600000)blob=await new Promise(r=>canvas.toBlob(r,"image/jpeg",.60));if(!blob||blob.size>600000)throw Error("Image too large; resize it first");dt.items.add(new File([blob],"invitation.jpg",{type:"image/jpeg"}));}i.files=dt.files;f.dataset.ready="1";setTimeout(()=>f.requestSubmit(),0);}catch(err){alert(err.message);button.disabled=false;button.textContent="Save event";}}));';
function editor(e={},action,remaining=3){
 const field=(name,label,type='text',required=false)=>'<label for="'+name+'">'+label+'</label><input id="'+name+'" name="'+name+'" type="'+type+'" value="'+esc(e[name]||'')+'" '+(required?'required':'')+' '+(type==='text'?'maxlength="'+(name==='title'?120:200)+'"':'')+'>';
 return '<form data-images method="post" enctype="multipart/form-data" action="'+action+'">'+field('title','Event name / ชื่องาน','text',true)+'<div class="split"><div>'+field('starts','Date & time (Thailand)','datetime-local',true)+'</div><div>'+field('deadline','RSVP deadline (optional)','datetime-local')+'</div></div>'+field('venue','Location / สถานที่','text',true)+themeOptions(e.theme)+'<label for="details">Details / รายละเอียด</label><textarea id="details" name="details" maxlength="4000" rows="5">'+esc(e.details||'')+'</textarea>'+(remaining>0?'<label for="photos">Invitation images (up to '+remaining+' more)</label><input id="photos" type="file" name="photos" accept="image/jpeg,image/png,image/webp" multiple><small>JPG, PNG, WebP · large images are compressed automatically where supported.</small>':'<p class="muted">3 images attached. Remove one to add another.</p>')+'<button class="full" type="submit">Save event</button></form>';
}
async function eventRows(db,event){
 const rows=(await db.prepare(`SELECT nickname,first_name,status,first_response_at
 FROM replies LEFT JOIN rsvp_reply_meta USING(event_id,guest) WHERE event_id=?`).bind(event).all()).results;
 const collator=new Intl.Collator('en',{sensitivity:'base'});
 rows.sort((a,b)=>collator.compare(a.nickname,b.nickname)||collator.compare(a.first_name,b.first_name)
  ||a.nickname.localeCompare(b.nickname,'en')||a.first_name.localeCompare(b.first_name,'en'));
 rows.forEach((r,i)=>r.alpha=i);
 rows.sort((a,b)=>(a.first_response_at||'').localeCompare(b.first_response_at||''));
 return rows;
}
async function eventImages(db,event){return (await db.prepare('SELECT id FROM images WHERE event_id=? ORDER BY rowid').bind(event).all()).results;}
async function saveEvent(db,r,existing=null){
 if(Number(r.headers.get('Content-Length')||0)>2100000)throw new Error('Images too large');
 const f=await r.formData(), title=clean(f.get('title'),120), starts=String(f.get('starts')||''), venue=clean(f.get('venue'),200), details=String(f.get('details')||'').trim().slice(0,4000), deadline=String(f.get('deadline')||'');
 const dateOK=s=>/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(s)&&Number.isFinite(Date.parse(s+'+07:00'));
 if(!title||!venue||!dateOK(starts)||(deadline&&(!dateOK(deadline)||deadline>starts)))throw new Error('Enter a title, venue and valid date. Deadline must not be after event.');
 const event=existing?.id||id(), prior=existing?(await eventImages(db,event)).length:0;
 const files=f.getAll('photos').filter(x=>typeof x!=='string'&&x.size>0);
 if(files.length+prior>3)throw new Error('Maximum 3 images per event');
 const commands=[existing?db.prepare('UPDATE events SET title=?,starts=?,venue=?,details=?,deadline=? WHERE id=?').bind(title,starts,venue,details,deadline,event):db.prepare('INSERT INTO events(id,title,starts,venue,details,deadline) VALUES(?,?,?,?,?,?)').bind(event,title,starts,venue,details,deadline)];
 commands.push(db.prepare('INSERT INTO event_themes(event_id,theme) VALUES(?,?) ON CONFLICT(event_id) DO UPDATE SET theme=excluded.theme').bind(event,themeKey(String(f.get('theme')||''))));
 for(const file of files){
 if(file.size>600000||!['image/jpeg','image/png','image/webp'].includes(file.type))throw new Error('Image must be JPG, PNG or WebP and <= 600 KB after compression');
 const bytes=await file.arrayBuffer(), v=new Uint8Array(bytes);
 const ok=file.type==='image/jpeg'?v[0]===255&&v[1]===216&&v[2]===255:file.type==='image/png'?v[0]===137&&v[1]===80&&v[2]===78&&v[3]===71:file.type==='image/webp'?String.fromCharCode(...v.slice(0,4))==='RIFF'&&String.fromCharCode(...v.slice(8,12))==='WEBP':false;
 if(!ok)throw new Error('Invalid image format');
 commands.push(db.prepare('INSERT INTO images(id,event_id,mime,data) VALUES(?,?,?,?)').bind(id(),event,file.type,bytes));
 }
 await db.batch(commands);
 return redirect('/admin/event/'+event+'?saved=1');
}
async function handle(r,env){
 const u=new URL(r.url), p=u.pathname, method=r.method, db=env.DB;
 if(method!=='GET'&&method!=='POST')return new Response('Method not allowed',{status:405});
 if(method==='POST'&&r.headers.get('Origin')!==u.origin)return errorPage('Invalid request origin','/',403);
 if(p==='/health')return new Response('RSVP 1.1',{headers:HEADERS});
 if(p==='/'&&method==='GET')return html(layout('Welcome','<div class="hero"><div class="tag">You’re invited</div><h1>Good times,<br>together.</h1><p>Open the invitation link shared by your organizer.<br>กรุณาเปิดลิงก์เชิญของงานที่ได้รับ</p></div><p class="muted"><a href="/admin">Organizer Hub</a></p>'));
 const isAdmin=!!(env.ADMIN_KEY&&env.ADMIN_KEY.length>=32&&cookie(r,'rsvp_admin')===await hash('rsvp-admin:'+env.ADMIN_KEY));
 if(p==='/admin/auth'&&method==='POST'){
 const f=await r.formData();
 if(!env.ADMIN_KEY||env.ADMIN_KEY.length<32||String(f.get('key'))!==env.ADMIN_KEY)return errorPage('Invalid organizer link or ADMIN_KEY not configured.','/admin',403);
 return redirect('/admin',{'Set-Cookie':setCookie('rsvp_admin',await hash('rsvp-admin:'+env.ADMIN_KEY),2592000)});
 }
 if(p==='/admin/logout'&&method==='POST')return redirect('/',{'Set-Cookie':setCookie('rsvp_admin','',0)});
 if(p.startsWith('/admin')&&!isAdmin){
 if(p==='/admin'&&method==='GET')return html(layout('Organizer','<section class="panel"><h1>Organizer Hub</h1><p>Open your private organizer link. This area is not for event guests.</p><p id="state" class="muted">Awaiting organizer link.</p><form id="auth" action="/admin/auth" method="post"><input type="hidden" name="key" id="key"></form></section>',false,'const k=location.hash.slice(1);if(k){history.replaceState(null,"","/admin");document.getElementById("key").value=k;document.getElementById("state").textContent="Opening organizer hub…";document.getElementById("auth").submit();}'));
 return errorPage('Organizer access required.','/admin',403);
 }
 if(!db)return errorPage('Database is not configured.','/',503);
 await init(db);
 if(p==='/admin'&&method==='GET'){
 const rows=(await db.prepare("SELECT e.*,COALESCE(t.theme,'general') AS theme,COALESCE(SUM(CASE WHEN r.status='yes' THEN 1 ELSE 0 END),0) AS yes,COALESCE(SUM(CASE WHEN r.status='maybe' THEN 1 ELSE 0 END),0) AS maybe,COALESCE(SUM(CASE WHEN r.status='no' THEN 1 ELSE 0 END),0) AS no FROM events e LEFT JOIN event_themes t ON t.event_id=e.id LEFT JOIN replies r ON r.event_id=e.id GROUP BY e.id ORDER BY e.archived,e.starts").all()).results;
 const render=es=>es.map(e=>'<article class="panel"><div class="row between"><span class="pill">'+statusLabel(e)+'</span><small>'+esc(thaiDate(e.starts))+'</small></div><h2 class="cardtitle" style="margin-top:12px">'+THEMES[themeKey(e.theme)].icon+' '+esc(e.title)+'</h2><p class="muted">'+esc(e.venue)+'</p><div class="stats">'+stats(e)+'</div><p class="muted">Total responses: '+(Number(e.yes)+Number(e.maybe)+Number(e.no))+'</p><div class="row"><a class="btn" href="/admin/event/'+e.id+'">Manage / Recap</a><button class="secondary" data-copy="'+esc(u.origin+'/e/'+e.id)+'">Copy link</button>'+copyButton('Copy recap',e.title+'\nGoing: '+e.yes+'\nMaybe: '+e.maybe+'\nNot going: '+e.no+'\nTotal responses: '+(Number(e.yes)+Number(e.maybe)+Number(e.no)))+'</div></article>').join('');
 return html(layout('Organizer Hub','<div class="row between"><div><div class="tag">Organizer workspace</div><h1>Gatherings</h1></div><a class="btn" href="/admin/new">+ New event</a></div><p class="muted">Create invitations, share links and track responses. <a href="/admin">Refresh</a></p><div class="grid">'+(render(rows.filter(e=>!e.archived))||'<section class="panel"><h2>No events yet</h2><p>Create your first gathering.</p></section>')+'</div>'+(rows.some(e=>e.archived)?'<h2 style="margin-top:30px">Archived events</h2><div class="grid">'+render(rows.filter(e=>e.archived))+'</div>':'')+'<form style="margin-top:25px" action="/admin/logout" method="post"><button class="secondary">Sign out this device</button></form>',true,copyScript));
 }
 if(p==='/admin/new'){
 if(method==='GET')return html(layout('New event','<a href="/admin">← Organizer Hub</a><section class="panel"><h1>New event</h1>'+editor({},'/admin/new')+'</section>',false,compressScript));
 try{return await saveEvent(db,r);}catch(e){return errorPage(e.message,'/admin/new');}
 }
 const m=p.match(/^\/admin\/event\/([a-f0-9]{32})(?:\/(edit|toggle|archive|remove|image-remove|activity))?$/);
 if(m){
 const event=m[1], act=m[2], e=await db.prepare("SELECT e.*,COALESCE(t.theme,'general') AS theme FROM events e LEFT JOIN event_themes t ON t.event_id=e.id WHERE e.id=?").bind(event).first();
 if(!e)return errorPage('Event not found.','/admin',404);
 const back='/admin/event/'+event;
 if(method==='POST'){
 if(act==='edit'){try{return await saveEvent(db,r,e);}catch(err){return errorPage(err.message,back);}}
 if(act==='activity'){
  if(Number(r.headers.get('Content-Length'))>32768)return errorPage('Form too large.',back,413);
  return await manage(db,event,await r.formData(),id,guarded)?redirect(back+'#activities'):
   errorPage('Refresh activities and review your changes. Use 2–12 different options. Answered questions are locked. Limit: five active. On-site restore requires all past participants to be Going.',back+'#activities',409);
 }
 if(act==='toggle')await db.prepare('UPDATE events SET closed=1-closed WHERE id=?').bind(event).run();
 else if(act==='archive')await db.prepare('UPDATE events SET archived=1-archived WHERE id=?').bind(event).run();
 else if(act==='remove'){const f=await r.formData();await db.prepare('DELETE FROM replies WHERE event_id=? AND guest=?').bind(event,String(f.get('guest'))).run();}
 else if(act==='image-remove'){const f=await r.formData();await db.prepare('DELETE FROM images WHERE event_id=? AND id=?').bind(event,String(f.get('image'))).run();}
 else return errorPage('Invalid action.',back);
 return redirect(back);
 }
 if(act)return errorPage('Invalid action.',back,405);
 const imgs=await eventImages(db,event), link=u.origin+'/e/'+event;
 const roster=db.prepare(`SELECT guest,nickname,first_name,status FROM replies WHERE event_id=?
  ORDER BY nickname COLLATE NOCASE,first_name COLLATE NOCASE`).bind(event);
 const {rows,activities}=await organizer(db,event,roster,esc,copyButton);
 rows.forEach((row,i)=>row.alpha=i);
 return html(layout('Event recap','<a href="/admin">← Organizer Hub</a><div class="row between"><h1>'+esc(e.title)+'</h1><span class="pill">'+statusLabel(e)+'</span></div><p class="muted">'+esc(thaiDate(e.starts))+' · '+esc(e.venue)+'</p>'+(u.searchParams.has('saved')?'<div class="notice">✓ Event saved</div>':'')+'<div class="panel"><h2>Share invitation</h2><input class="linkbox" readonly value="'+esc(link)+'"><div class="row" style="margin-top:12px"><button data-copy="'+esc(link)+'">Copy link</button>'+shareButton(link)+'<a class="btn secondary" target="_blank" rel="noopener" href="/e/'+event+'">Open guest page</a></div></div><div class="grid"><section class="panel"><div class="row between"><h2>Recap · '+rows.length+' responses</h2><a href="'+back+'">Refresh</a></div><div class="stats">'+stats(counts(rows))+'</div><div class="row">'+copyButton('Copy recap',recapText(e,rows))+statuses.map(([k,icon,label])=>copyButton('Copy '+label,copyNames(rows,k))).join('')+'</div>'+list(rows,true,event)+'</section><section class="panel"><h2>Edit event</h2>'+editor(e,back+'/edit',3-imgs.length)+imgs.map(i=>'<div style="margin-top:12px"><img style="width:100%;border-radius:12px" src="/image/'+i.id+'" alt="Invitation"><form method="post" action="'+back+'/image-remove" onsubmit="return confirm(\'Remove this image?\')"><input type="hidden" name="image" value="'+i.id+'"><button class="danger">Remove image</button></form></div>').join('')+'</section></div>'+activities+'<div class="panel"><h2>Event controls</h2><div class="row"><form action="'+back+'/toggle" method="post"><button class="secondary">'+(e.closed?'Reopen RSVP':'Close RSVP')+'</button></form><form action="'+back+'/archive" method="post" onsubmit="return confirm(\'Change archive status?\')"><button class="secondary">'+(e.archived?'Restore event':'Archive event')+'</button></form></div><small>Archived events cannot receive new responses. An expired deadline must be edited to reopen.</small></div>',true,copyScript+compressScript));
 }
 const im=p.match(/^\/image\/([a-f0-9]{32})$/);
 if(im&&method==='GET'){
 const a=await db.prepare('SELECT mime,data FROM images WHERE id=?').bind(im[1]).first();
 if(!a)return new Response('Not found',{status:404,headers:HEADERS});
 return new Response(new Uint8Array(a.data),{headers:{...HEADERS,'Content-Type':a.mime}});
 }
 const ev=p.match(/^\/e\/([a-f0-9]{32})(\/calendar\.ics)?$/);
 if(ev){
 const event=ev[1], e=await db.prepare("SELECT e.*,COALESCE(t.theme,'general') AS theme FROM events e LEFT JOIN event_themes t ON t.event_id=e.id WHERE e.id=?").bind(event).first();
 if(!e)return errorPage('Invitation not found.','/',404);
 if(ev[2]){if(method!=='GET')return errorPage('Method not allowed.','/e/'+event,405);return new Response(calendar(e),{headers:{...HEADERS,'Content-Type':'text/calendar; charset=utf-8','Content-Disposition':'attachment; filename="invitation.ics"'}});}
 let guest=cookie(r,'rsvp_guest');const fresh=!validId(guest);if(fresh)guest=id();
 const extra=fresh?{'Set-Cookie':setCookie('rsvp_guest',guest,31536000)}:{};
 if(method==='POST'){
 if(fresh)return redirect('/e/'+event+'?error=cookies',extra);
 if(e.archived||closed(e))return errorPage('RSVP is closed.','/e/'+event,409);
 if(Number(r.headers.get('Content-Length'))>16384)return errorPage('Form too large.','/e/'+event,413);
 const f=await r.formData(), {config,mine:old,items}=await guestState(db,event,guest,mineSQL);
 const a=old?.nickname??clean(f.get('nickname'),40),b=old?.first_name??clean(f.get('first_name'),60), status=String(f.get('status'));
 if(!a||!b||!statuses.some(s=>s[0]===status)||!/^[\p{L}\p{M} .'-]+$/u.test(a)||!/^[\p{L}\p{M} .'-]+$/u.test(b))return redirect('/e/'+event+'?error=invalid');
 const rev=old?.rev??0;
 const back='/e/'+event;
 const writes=answerWrites(db,event,guest,status,f,items,config);
 if(!writes)return errorPage('ยังไม่ได้บันทึก กรุณาเปิดหน้างานอีกครั้ง ตรวจคำตอบกิจกรรม และติ๊กยืนยันหากมีคำตอบที่จะถูกล้าง',back,409);
 if(f.getAll('status').length!==1||f.getAll('rev').length>1||(f.get('rev')??'0')!==String(rev))
  return errorPage('Response changed. Refresh and review.',back,409);
 const condition=`EXISTS(SELECT 1 FROM events WHERE id=? AND closed=0 AND archived=0
   AND (deadline='' OR deadline>strftime('%Y-%m-%dT%H:%M','now','+7 hours')))
   AND EXISTS(SELECT 1 FROM replies WHERE event_id=? AND guest=?)=?
   AND COALESCE((SELECT revision FROM rsvp_reply_meta WHERE event_id=? AND guest=?),0)=?
   AND ${configSQL}=?`;
 const args=[event,event,guest,Number(!!old),event,guest,rev,event,config];
 const commands=[
  db.prepare(`INSERT INTO replies(event_id,guest,nickname,first_name,name_key,status) VALUES(?,?,?,?,?,?)
   ON CONFLICT(event_id,guest) DO UPDATE SET status=excluded.status,updated=CURRENT_TIMESTAMP`)
   .bind(event,guest,a,b,nameKey(a,b),status),
  db.prepare(`INSERT INTO rsvp_reply_meta(event_id,guest,first_response_at,revision)
   VALUES(?,?,CASE WHEN ? THEN NULL ELSE strftime('%Y-%m-%dT%H:%M:%fZ','now') END,1)
   ON CONFLICT(event_id,guest) DO UPDATE SET revision=revision+1`).bind(event,guest,Number(!!old))
 ];
 try{
 await guarded(db,condition,args,[...commands,...writes]);
 }catch(err){
 if(String(err).includes('UNIQUE'))return redirect(back+'?error=duplicate');
 if(String(err).includes('CHECK'))return errorPage('RSVP closed or changed. Refresh and review.',back,409);
 throw err;
 }
 return redirect('/e/'+event+'?saved=1'+(!old&&status==='yes'?'&celebrate=1':''));
 }
 const rows=await eventRows(db,event), imgs=await eventImages(db,event);
 const {config,mine,items}=await guestState(db,event,guest,mineSQL);
 const error={cookies:'Please enable cookies and try again.',invalid:'กรุณากรอกชื่อเล่น ชื่อจริง และเลือกคำตอบ (letters only).',duplicate:'ชื่อนี้มีคำตอบแล้วจากอุปกรณ์อื่น กรุณาใช้อุปกรณ์เดิมหรือติดต่อผู้จัดงาน',closed:'RSVP is closed.'}[u.searchParams.get('error')];
 const t=THEMES[themeKey(e.theme)], link=u.origin+'/e/'+event, isClosed=e.archived||closed(e);
 const form='<form id="rsvp-form" method="post" '+(mine?'hidden':'')+' action="/e/'+event+'"><input type="hidden" name="config" value="'+config+'"><input type="hidden" name="rev" value="'+(mine?.rev??0)+'"><div class="split"><div><label for="nickname">Nickname / ชื่อเล่น</label><input id="nickname" name="nickname" maxlength="40" required placeholder="ex.Phil" value="'+esc(mine?.nickname)+'" autocomplete="nickname" '+(mine?'readonly':'')+'></div><div><label for="first_name">First name / ชื่อจริง</label><input id="first_name" name="first_name" maxlength="60" required placeholder="ex.Apichart" value="'+esc(mine?.first_name)+'" autocomplete="given-name" '+(mine?'readonly':'')+'></div></div><small>English preferred · ไม่ต้องใส่นามสกุล</small><div id="duplicate-warning" class="notice error duplicate" role="alert" hidden>Already responded · ชื่อนี้อยู่ในรายชื่อแล้ว กรุณาใช้เบราว์เซอร์เดิมหรือติดต่อผู้จัดงาน</div><div class="choices">'+statuses.map(([k,icon,label,th])=>'<label><input type="radio" name="status" value="'+k+'" required '+(mine?.status===k?'checked':'')+'><span><strong class="'+k+'">'+icon+' '+label+'</strong><small>'+th+'</small></span></label>').join('')+'</div>'
  +choices(items,esc,t)
  +'<p><small>ชื่อเล่น ชื่อจริง และสถานะเข้าร่วมจะแสดงแก่ทุกคนที่มีลิงก์งานนี้ '+(items.length?'คำตอบกิจกรรมเห็นได้เฉพาะคุณและผู้จัดงาน ':'')+'คุณแก้คำตอบได้จากเบราว์เซอร์เดิม</small></p><button class="full" type="submit" data-label="'+(mine?'Update my RSVP':'Confirm my RSVP')+'">'+(mine?'Update my RSVP':'Confirm my RSVP')+'</button></form>';
 const confetti=mine?.status==='yes'&&u.searchParams.get('celebrate')==='1'?'<div class="confetti" aria-hidden="true">'+Array.from({length:16},(_,i)=>'<i style="--x:'+(i*6.1)+'%;--c:'+['#73998a','#c49a62','#d1ddd1'][i%3]+';--d:'+(i%4*.07)+'s"></i>').join('')+'</div>':'';
 const confirmed=mine?'<div class="confirmation '+mine.status+'">'+confetti+'<span class="mark" aria-hidden="true">'+(mine.status==='yes'?'✓':mine.status==='maybe'?'◷':'♡')+'</span><strong>'+({yes:"You're going!",maybe:"You're considering",no:"Response received"}[mine.status])+'</strong><p>'+esc(mine.nickname)+' ('+esc(mine.first_name)+')</p>'+personal(items,mine,esc)+(!isClosed?'<button id="change-response" type="button" class="secondary">Change my response</button>':'')+'</div>':'';
 const content='<section class="hero" style="--theme:'+t.color+';--accent:'+t.accent+'">'+heroArt(e.theme)+'<div class="tag">You’re invited · '+esc(statusLabel(e))+'</div><h1>'+esc(e.title)+'</h1><p>📅 '+esc(thaiDate(e.starts))+'<br>📍 '+esc(e.venue)+'</p>'+(e.deadline?'<small class="muted">RSVP by '+esc(thaiDate(e.deadline))+'</small>':'')+'</section><div class="stats">'+stats(counts(rows))+'</div><div class="row actions"><a class="btn secondary" href="/e/'+event+'/calendar.ics">＋ Calendar</a>'+shareButton(link)+'</div><nav class="tabs" aria-label="Invitation views"><button type="button" data-tab="event" aria-selected="true">Event & RSVP</button><button type="button" data-tab="guests" aria-selected="false">Guest list · '+rows.length+'</button></nav><div data-tab-panel="event"><section class="panel"><h2>Event details</h2><p class="details">'+esc(e.details||'See you there!')+'</p>'+images(imgs)+'</section><section class="panel"><noscript><style>#rsvp-form[hidden]{display:block!important}#change-response{display:none}</style></noscript><h2>Your RSVP</h2>'+(error?'<div class="notice error" role="alert">'+esc(error)+'</div>':'')+confirmed+(isClosed?'<p class="muted">ปิดรับคำตอบแล้ว · RSVP closed.</p>':form)+'</section></div><section class="panel guest-list" data-tab-panel="guests"><div class="row between"><h2>Who’s coming?</h2><a href="/e/'+event+'#guests">Refresh</a></div><p class="muted">'+rows.length+' total responses</p><label for="guest-sort">Sort by</label><select id="guest-sort"><option value="order">Response order</option><option value="alpha">Nickname A–Z</option></select><label for="guest-search">Find a guest</label><input id="guest-search" type="search" placeholder="Search nickname or first name" autocomplete="off"><p id="search-empty" class="search-empty" hidden>No matching names</p>'+list(rows)+'</section>';
 const setup=items.length&&!isClosed?`;${eligibility}(document.querySelector("#rsvp-form"));`:'';
 return html(layout(e.title,content,false,copyScript+setup),200,extra);
 }
 return errorPage('Page not found.','/',404);
}
export default {async fetch(request,env){try{return await handle(request,env);}catch(e){console.error('RSVP request error',String(e?.message||e));return errorPage('Unable to complete the request. Please retry or contact the organizer.','/',500);}}};
