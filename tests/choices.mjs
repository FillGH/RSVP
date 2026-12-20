import assert from 'node:assert/strict'
import {runtime,seed,migrate,client,key,legacy} from './local.mjs'
import {chrome} from './chrome.mjs'
const {db,url,stop}=await runtime(),req=client(url)
const names=['มาร่วมแลกของขวัญและทานอาหารด้วยกัน','ส่งของขวัญไปร่วมอย่างเดียว','ร่วมทานอาหาร แต่ไม่ได้แลกของขวัญ','ยังไม่ตัดสินใจ']
const question='ต้องการร่วมแลกของขวัญและทานอาหารร่วมกันไหม?'
const query=async(sql,...args)=>(await db.prepare(sql).bind(...args).all()).results
const form=(fields,options=[])=>{
 const data=new FormData()
 for(const [k,v] of Object.entries(fields))data.set(k,v)
 for(const text of options)data.append('option',text)
 return data
}
const cookie=n=>'rsvp_guest='+String(n).repeat(32)
const ok=r=>assert.equal(r.status,303,r.location)
const blocked=r=>assert.equal(r.status,409,r.location)
const create={action:'create',title:question,format:'custom',rule:'independent',config:0}
let c
try{
 await seed(db);await migrate(db)
 const admin=(await req('/admin/auth','',{key})).cookie
 const back=(await req('/admin/new',admin,{title:'Party',starts:'2030-01-01T01:05',venue:'Lab',theme:'gift'})).location.split('?')[0]
 const event=back.split('/').pop(),path='/e/'+event,act=back+'/activity'
 const manage=(fields,options)=>req(act,admin,form(fields,options))
 const choices=()=>query('SELECT * FROM rsvp_activity_options WHERE event_id=? ORDER BY position',event)
 const post=(n,fields)=>req(path,cookie(n),fields)
 for(const bad of [['x'],['x',' Ｘ '],['a','  '],['a','x'.repeat(161)],Array.from({length:13},(_,i)=>String(i))])blocked(await manage(create,bad))
 assert.equal((await req(act,'',form(create,names))).status,403)
 c=await chrome()
 const {js,go,size,submit}=c
 await size(1366);await go(url+'/admin')
 await submit(`document.querySelector('#key').value='${key}';document.querySelector('#auth').submit()`)
 await go(url+back)
 await js(`var f=document.querySelector('.activity-builder form'),fmt=f.elements.format;
  fmt.value='custom';fmt.dispatchEvent(new Event('change'));
  f.elements.title.value=${JSON.stringify(question)};
  for(let i=0;i<3;i++) f.querySelector('[data-add]').click();
  f.querySelector('[data-remove]').click()`)
 assert.equal(await js(`f.elements.option.length`),4)
 await submit(`Array.from(f.elements.option).forEach((el,i)=>{el.value=${JSON.stringify(names)}[i];el.dispatchEvent(new Event('input',{bubbles:true}))});f.requestSubmit()`)
 const before=await choices()
 assert.deepEqual(before.map(o=>o.label),names)
 const id=before[0].activity_id,g='a-'+id
 const edit={action:'edit-options',activity:id,title:question,config:1}
 ok(await manage(edit,names))
 const options=await choices()
 const one={status:'yes',rev:0,config:2,nickname:'Beta',first_name:'Fixture'}
 for(const bad of [one,{...one,[g]:before[0].id},{...one,[g]:'yes'},{...one,config:1,[g]:options[0].id}])blocked(await post(5,bad))
 const repeated=form({...one,[g]:options[0].id})
 repeated.append(g,options[1].id);blocked(await post(5,repeated))
 const other='/admin/event/'+legacy+'/activity'
 ok(await req(other,admin,form(create,['Else','Where'])))
 const foreign=(await query('SELECT id FROM rsvp_activity_options WHERE event_id=?',legacy))[0]
 blocked(await post(5,{...one,[g]:foreign.id}))
 assert.equal((await query('SELECT * FROM replies WHERE event_id=?',event)).length,0)
 await go(url+path)
 for(const w of [320,360,390,430]){
  await size(w)
  assert.equal(await js(`document.documentElement.scrollWidth-document.documentElement.clientWidth`),0)
 }
 await js(`nickname.value='Alpha';first_name.value='Fixture';document.querySelector('[name=status][value=no]').click();document.querySelectorAll('.answer-card')[1].click()`)
 assert.equal(await js(`document.querySelector('.answer-card:has(:checked)').innerText`),names[1])
 await submit(`document.querySelector('#rsvp-form').requestSubmit()`)
 assert((await js(`document.querySelector('.confirmation').innerText`)).includes(names[1]))
 const recap=async()=> (await req(back,admin)).body
 assert.match(await recap(),/Expected meals: 0/)
 blocked(await manage({...edit,config:2},['X','Y']))
 blocked(await manage({action:'rename',config:2,activity:id,title:'Other',confirm:'yes'}))
 ok(await post(5,{...one,[g]:options[3].id}))
 ok(await post(6,{...one,nickname:'Gamma',status:'maybe',[g]:''}))
 const summary=await recap()
 assert.match(summary,/Expected meals: 1/)
 assert.match(summary,/data-copy="Alpha \(Fixture\)"/)
 assert.deepEqual(Array.from(summary.matchAll(/<summary>[^<]+ · (\d+)<\/summary>/g),m=>Number(m[1])),[0,1,0,1,1,0])
 assert(!(await req(path,cookie(7))).body.includes('class="answer-card"><input type="radio" name="'+g+'" value="'+options[1].id+'" checked'))
 await submit(`document.querySelector('#change-response').click();document.querySelector('.skip input').click();document.querySelector('#rsvp-form').requestSubmit()`)
 assert.match(await js(`document.querySelector('.confirmation').innerText`),/ยังไม่ได้ตอบ/)
 assert.deepEqual(c.errors,[])
 console.log('custom builder, validation, Thai cards, stale values, meal and private partitions PASS')
 ok(await manage({...create,config:2,rule:'onsite',title:'Workshop'},['Morning','Evening']))
 const slot=(await choices()).find(o=>o.label==='Morning'),s='a-'+slot.activity_id
 const both={status:'yes',rev:1,config:3,[g]:options[0].id,[s]:slot.id}
 await db.prepare(`CREATE TRIGGER choice_fault BEFORE UPDATE ON rsvp_custom_questions WHEN NEW.activity_id='${slot.activity_id}'
 BEGIN INSERT INTO rsvp_write_guard VALUES ('fault',0); END`).run()
 const snapshot=async()=>Promise.all(['replies','rsvp_reply_meta','rsvp_custom_questions','rsvp_choice_answers','rsvp_write_guard'].map(t=>query('SELECT * FROM '+t+' ORDER BY rowid')))
 const stored=await snapshot()
 blocked(await post(5,both))
 assert.deepEqual(await snapshot(),stored)
 await db.prepare('DROP TRIGGER choice_fault').run()
 ok(await post(5,both))
 const leave={status:'maybe',rev:2,config:3,[g]:options[0].id}
 blocked(await post(5,leave));ok(await post(5,{...leave,clear:'yes'}))
 assert.deepEqual(await query('SELECT option_id FROM rsvp_choice_answers WHERE guest=?','5'.repeat(32)),[{option_id:options[0].id}])
 ok(await post(5,{...both,rev:3,[s]:''}))
 assert.match((await req(path,cookie(5))).body,/Workshop · ยังไม่ได้ตอบ/)
 ok(await post(5,{...both,rev:4}))
 ok(await manage({action:'archive',activity:slot.activity_id,config:3}))
 ok(await post(5,{...leave,config:4,rev:5}))
 blocked(await manage({action:'restore',activity:slot.activity_id,config:4}))
 assert.match(await recap(),/Morning · 1/)
 ok(await post(5,{...leave,status:'yes',config:4,rev:6}))
 ok(await manage({action:'restore',activity:slot.activity_id,config:4}))
 ok(await req(back+'/remove',admin,{guest:'5'.repeat(32)}))
 assert.deepEqual(await query('SELECT * FROM rsvp_choice_answers WHERE guest=?','5'.repeat(32)),[])
 blocked(await manage({...edit,config:5},['X','Y']))
 const [race]=await query('SELECT * FROM rsvp_activity_options WHERE event_id=?',legacy)
 const concurrent=await Promise.all([
  req(other,admin,form({...edit,activity:race.activity_id},['Changed','Else'])),
  req('/e/'+legacy,cookie(7),{...one,config:1,['a-'+race.activity_id]:race.id})
 ])
 assert.deepEqual(concurrent.map(r=>r.status).sort(),[303,409])
 assert.deepEqual(await query('PRAGMA foreign_key_check'),[])
 console.log('atomic fault, onsite clear, archive, restore, removal, durable lock and edit race PASS')
}finally{c?.close();await stop()}
