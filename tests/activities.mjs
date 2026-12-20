import assert from 'node:assert/strict'
import {runtime,seed,migrate,client,key,legacy} from './local.mjs'
const {db,url,stop}=await runtime()
const req=client(url),all=async sql=>(await db.prepare(sql).all()).results
const guest=n=>'rsvp_guest='+String(n).repeat(32)
const ok=r=>assert.equal(r.status,303,r.body.slice(-300))
const conflict=r=>assert.equal(r.status,409,r.location)
const name={nickname:'One',first_name:'Test',status:'yes'}
try{
 await seed(db);await migrate(db)
 const admin=(await req('/admin/auth','',{key})).cookie
 const old='/e/'+legacy
 assert(!((await req(old)).body.includes('class="activities"')))
 ok(await req(old,guest(2),{status:'no'}))
 assert.equal((await all('SELECT first_response_at FROM rsvp_reply_meta'))[0].first_response_at,null)
 const createEvent=()=>req('/admin/new',admin,{title:'Synthetic',starts:'2030-01-01T01:05',venue:'Lab'})
 const back=(await createEvent()).location.split('?')[0],event=back.split('/').pop(),path='/e/'+event
 const act=back+'/activity',change=(config,action,fields={})=>req(act,admin,{config,action,...fields})
 const create=(config,title,rule='independent')=>change(config,'create',{title,rule})
 const defs=()=>all(`SELECT * FROM rsvp_activities WHERE event_id='${event}' ORDER BY rowid`)
 const post=(g,fields)=>req(path,guest(g),fields)
 const snapshot=()=>Promise.all(['replies','rsvp_reply_meta','rsvp_activity_responses','rsvp_activity_config','rsvp_activities','rsvp_write_guard'].map(t=>all(`SELECT * FROM ${t} ORDER BY rowid`)))
 assert.equal((await req(act,guest(3),{action:'create'})).status,403)
 ok(await post(4,name))
 ok(await create(0,'Gift'))
 ok(await create(1,'Workshop','onsite'))
 const [gift,site]=await defs(),g='a-'+gift.id,s='a-'+site.id
 assert.match((await req(back,admin)).body,/Unanswered · 1/)
 const original=await snapshot()
 const form={...name,config:2,rev:1,[g]:'yes',[s]:'yes'}
 for(const fields of [name,{...form,config:1},{...form,'a-unknown':''},{...name,config:2,rev:1,[g]:''},{...form,[g]:'bad'},{...form,status:'no'}])conflict(await post(4,fields))
 const dup=new FormData()
 for(const [k,v] of Object.entries(form))dup.append(k,v)
 dup.append(g,'no');conflict(await post(4,dup))
 conflict(await req('/admin/event/'+legacy+'/activity',admin,{config:0,action:'archive',activity:site.id}))
 conflict(await change(2,'rename',{activity:site.id,title:'X',rule:'independent',confirm:'yes'}))
 conflict(await change(2,'rename',{activity:site.id,title:'X'}))
 assert.deepEqual(await snapshot(),original)
 console.log('old form, rules, visibility, missing/duplicate and stale config PASS')
 ok(await post(4,form))
 ok(await post(5,{...name,nickname:'Two',config:2,rev:0,status:'maybe',[g]:'yes'}))
 ok(await post(6,{...name,nickname:'Three',config:2,rev:0,status:'no',[g]:''}))
 const recap=async()=> (await req(back,admin)).body
 const groups=async()=>Array.from((await recap()).matchAll(/<summary>[^<]+ · (\d+)<\/summary>/g),m=>+m[1])
 assert.deepEqual(await groups(),[2,0,0,1,0,1,0,0,0,2])
 assert.match(await recap(),/Expected meals: 1/)
 assert.match(await recap(),/data-copy="One \(Test\)&#10;Two \(Test\)"/)
 const html=(await req(path,guest(6))).body
 assert(!html.includes('value="yes" selected')&&!html.includes('4'.repeat(32))&&!html.includes('Expected meals'))
 assert((await req(path,guest(4))).body.includes('value="yes" selected'))
 const baseline=await snapshot()
 for(const status of ['maybe','no'])conflict(await post(4,{config:2,rev:2,status,[g]:'yes'}))
 await db.prepare(`CREATE TRIGGER test_fault BEFORE UPDATE ON rsvp_activity_responses WHEN NEW.activity_id='${site.id}'
 BEGIN INSERT INTO rsvp_write_guard VALUES ('fault',0); END`).run()
 conflict(await post(4,{...form,rev:2,[g]:'no',[s]:'maybe'}))
 assert.deepEqual(await snapshot(),baseline)
 await db.prepare('DROP TRIGGER test_fault').run()
 console.log('mixed partitions, privacy, no silent clearing, forced mid-save rollback PASS')
 const leave={config:2,rev:2,status:'no',[g]:'yes',clear:'yes'}
 assert.deepEqual((await Promise.all([post(4,leave),post(4,leave)])).map(r=>r.status).sort(),[303,409])
 assert.deepEqual(await groups(),[2,0,0,1,0,0,0,0,0,3])
 assert.match(await recap(),/Expected meals: 0/)
 ok(await post(4,{...form,rev:3,[s]:''}))
 assert.deepEqual(await groups(),[2,0,0,1,0,0,0,0,1,2])
 ok(await post(4,{...form,rev:4}))
 ok(await change(2,'archive',{activity:site.id}))
 conflict(await post(4,{...form,config:3,rev:5}))
 ok(await post(4,{config:3,rev:5,status:'maybe',[g]:'no'}))
 assert.match(await recap(),/Archived · historical answers/)
 conflict(await change(3,'restore',{activity:site.id}))
 ok(await post(4,{config:3,rev:6,status:'yes',[g]:'maybe'}))
 ok(await change(3,'restore',{activity:site.id}))
 assert.deepEqual(await groups(),[1,1,0,1,0,1,0,0,0,2])
 ok(await change(4,'rename',{activity:gift.id,title:'New gift',confirm:'yes'}))
 ok(await create(5,'Third'));ok(await create(6,'Fourth'))
 assert.deepEqual((await Promise.all([create(7,'Fifth'),create(7,'Sixth')])).map(r=>r.status).sort(),[303,409])
 conflict(await create(8,'Overflow'))
 assert.equal((await defs()).length,5)
 const full={...form,config:8,rev:7}
 for(const a of (await defs()).slice(2))full['a-'+a.id]='yes'
 ok(await post(4,full));conflict(await post(4,full))
 for(const action of ['toggle','archive']){
  ok(await req(back+'/'+action,admin,{}));conflict(await post(4,{...full,rev:8}));ok(await req(back+'/'+action,admin,{}))
 }
 await db.prepare("UPDATE events SET deadline=strftime('%Y-%m-%dT%H:%M','now','+7 hours') WHERE id=?").bind(event).run()
 conflict(await post(4,{...full,rev:8}))
 ok(await req(back+'/remove',admin,{guest:'4'.repeat(32)}))
 for(const t of ['replies','rsvp_reply_meta','rsvp_activity_responses']){
  assert.equal((await all(`SELECT * FROM ${t} WHERE guest='${'4'.repeat(32)}'`)).length,0)
  assert.equal((await all(`SELECT * FROM ${t} WHERE guest='${'5'.repeat(32)}'`)).length,1)
 }
 assert.deepEqual(await all('SELECT * FROM rsvp_write_guard'),[])
 console.log('concurrent saves, eligibility, archive/restore, cap, closure, deadline, cascade PASS')
 const other='/admin/event/'+legacy+'/activity'
 ok(await req(other,admin,{action:'create',config:0,title:'Other event',rule:'onsite'}))
 const foreign=(await all(`SELECT id FROM rsvp_activities WHERE event_id='${legacy}'`))[0].id
 const localField='a-'+foreign
 const draft={nickname:'Other',first_name:'Test',status:'yes',config:1,rev:0,[localField]:'yes'}
 conflict(await req(old,guest(7),{...draft,[g]:'yes'}))
 assert(!(await req(old,guest(7))).body.includes(gift.id))
 const competing=await Promise.all([req(old,guest(7),draft),req(old,guest(8),{...draft,nickname:' ＯＴＨＥＲ '})])
 assert.equal(competing.filter(r=>r.location?.includes('duplicate')).length,1)
 const winner=competing.findIndex(r=>r.location?.includes('saved=1'))
 assert(winner>=0)
 const who=guest(7+winner)
 ok(await req(old,who,{config:1,rev:1,status:'maybe',clear:'yes'}))
 ok(await req(old,who,{config:1,rev:2,status:'no'}))
 ok(await req(old,who,{config:1,rev:3,status:'maybe'}))
 ok(await req(old,who,{config:1,rev:4,status:'yes',[localField]:''}))
 assert.match((await req(old,who)).body,/Other event · ยังไม่ได้ตอบ/)
 const oldAdmin='/admin/event/'+legacy
 ok(await req(oldAdmin+'/toggle',admin,{}))
 conflict(await req(old,who,{config:1,rev:5,status:'yes',[localField]:''}))
 ok(await req(oldAdmin+'/toggle',admin,{}))
 await db.prepare("UPDATE events SET deadline=strftime('%Y-%m-%dT%H:%M','now','+7 hours','+2 minutes') WHERE id=?").bind(legacy).run()
 ok(await req(old,who,{config:1,rev:5,status:'yes',[localField]:'maybe'}))
 assert.equal((await all(`SELECT count(*) n FROM rsvp_activity_responses WHERE event_id='${legacy}'`))[0].n,1)
 console.log('cross-event ID, competing normalized names, Maybe clearing, reopen and before deadline PASS')
}finally{await stop()}
