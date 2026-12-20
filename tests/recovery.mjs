import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {runtime,client,legacy,seed,migrate,folder,key} from './local.mjs'
const original=['events','event_themes','images','replies']
const prior=[...original,'rsvp_reply_meta','rsvp_activity_config','rsvp_activities','rsvp_activity_responses','rsvp_write_guard']
const tables=[...prior,'rsvp_custom_questions','rsvp_activity_options','rsvp_choice_answers']
const digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex')
// Synthetic, quiescent snapshots only. Preserve embedded NULs and binary images.
async function snapshot(db,names=tables){
 const data={}
 for(const name of names){
  const binary=name==='images'
  const rows=(await db.prepare(`SELECT * FROM ${name} ORDER BY rowid`).all()).results
  data[name]=rows.map(row=>binary?{...row,data:Array.from(row.data)}:row)
 }
 return data
}
const a=await runtime(0,true),b=await runtime()
const path='/e/'+legacy,back='/admin/event/'+legacy,guest='rsvp_guest='+'4'.repeat(32)
const first=client(a.url),second=client(b.url)
try{
 await seed(a.db)
 const before=await snapshot(a.db,original)
 assert.equal(before.replies[0].name_key,'z\0fixture')
 for(const name of ['0001_order','0002_activities']){
  const statements=readFileSync('migrations/'+name+'.sql','utf8').split(';').filter(s=>s.trim())
  await a.db.batch(statements.map(s=>a.db.prepare(s)))
 }
 const previous='f'.repeat(32),oldActivity='e'.repeat(32)
 await a.db.batch([
  a.db.prepare("INSERT INTO rsvp_activities VALUES(?,?,'Old','independent',1,'2026-01-01T00:00:00Z')").bind(legacy,oldActivity),
  a.db.prepare("INSERT INTO rsvp_activity_responses VALUES(?,?,?,'yes','2026-01-01T00:00:00Z')").bind(legacy,oldActivity,'2'.repeat(32))
 ])
 const priorRows=await snapshot(a.db,prior)
 await migrate(a.db);await migrate(a.db)
 assert.deepEqual(await snapshot(a.db,prior),priorRows)
 assert.deepEqual(await snapshot(a.db,original),before)
 console.log('V1.0 1 event/1 theme/1 image/2 replies unchanged SHA256',digest(before))
 const user=(await first('/admin/auth','',{key})).cookie
 const fields={nickname:'New',first_name:'Fixture',status:'yes',rev:0,config:5}
 for(let i=0;i<5;i++){
  const r=await first(back+'/activity',user,{config:i,action:'create',rule:i?'independent':'onsite',title:'Lab '+i})
  assert.equal(r.status,303)
 }
 const items=(await snapshot(a.db)).rsvp_activities.filter(a=>!a.archived)
 for(const item of items)fields['a-'+item.id]='yes'
 const write=await first(path,guest,fields)
 assert.match(write.location,/saved/)
 const results=[write,await first(path,guest),await first(back,user),await first('/admin',user)]
 const counts=results.map(r=>Number(r.queries))
 assert(counts.every(n=>n>0&&n<=25))
 console.log('5 activity save/guest/recap/hub:',counts,'existing schema cold init adds 1')
 await a.db.prepare("INSERT INTO events(id,title,starts,venue,details) VALUES(?,'Custom','2030-01-01T01:05','Test','')").bind(previous).run()
 for(let i=0;i<5;i++){
  const data=new FormData()
  for(const [k,v] of Object.entries({action:'create',format:'custom',config:i,rule:'independent',title:'Custom '+i}))data.set(k,v)
  for(let j=0;j<12;j++)data.append('option','Answer '+j)
  assert.equal((await first('/admin/event/'+previous+'/activity',user,data)).status,303)
 }
 const custom={nickname:'New',first_name:'Fixture',status:'no',config:5,rev:0}
 for(const o of (await snapshot(a.db)).rsvp_activity_options)if(o.position===0)custom['a-'+o.activity_id]=o.id
 const result=await first('/e/'+previous,guest,custom)
 assert.match(result.location,/saved/)
 assert(Number(result.queries)>0&&Number(result.queries)+1<=25)
 console.log('5 custom x 12 options, save statements:',result.queries)
 const saved=await snapshot(a.db)
 assert.equal(saved.rsvp_activity_responses.length,6)
 assert.equal(saved.rsvp_reply_meta.length,2)
 assert.equal(saved.rsvp_choice_answers.length,5)
 assert(saved.rsvp_custom_questions.every(q=>q.locked===1))
 await migrate(a.db)
 assert.deepEqual(await snapshot(a.db),saved)
 const indexes=await a.db.prepare('EXPLAIN QUERY PLAN SELECT * FROM rsvp_activity_responses WHERE event_id=? AND guest=?').bind(legacy,'4'.repeat(32)).all()
 assert.match(indexes.results[0].detail,/rsvp_by_guest/)
 const ddl=(await a.db.prepare("SELECT sql FROM sqlite_master WHERE type IN ('table','index') AND sql IS NOT NULL ORDER BY rowid").all()).results
  .map(r=>r.sql).filter(sql=>/^CREATE (TABLE|INDEX) (events|replies|images|event_themes|rsvp_)/.test(sql))
 const file=join(folder(),'snapshot.json')
 writeFileSync(file,JSON.stringify({ddl,data:saved}))
 const bundle=JSON.parse(readFileSync(file))
 assert.equal(digest(bundle),digest({ddl,data:saved}))
 await a.stop()
 await b.db.batch(bundle.ddl.map(s=>b.db.prepare(s)))
 for(const t of tables){
  const cmds=bundle.data[t].map(row=>{
   if(t==='images')row.data=Uint8Array.from(row.data)
   return b.db.prepare(`INSERT INTO ${t} VALUES(${Object.keys(row).map(()=>'?').join(',')})`).bind(...Object.values(row))
  })
  if(cmds.length)await b.db.batch(cmds)
 }
 assert.deepEqual(await snapshot(b.db),saved)
 assert.deepEqual((await b.db.prepare('PRAGMA foreign_key_check').all()).results,[])
 assert.equal((await second(back,user)).status,200)
 assert.match((await second(path,guest)).body,/Lab 0 · ร่วมกิจกรรม/)
 assert.match((await second('/e/'+previous,guest)).body,/Custom 0 · Answer 0/)
 const bad=await second(path,guest,{...fields,rev:1,status:'maybe'})
 assert.equal(bad.status,409)
 assert.deepEqual(await snapshot(b.db),saved)
 const next=await second(path,guest,{...fields,rev:1,['a-'+items[1].id]:'maybe'})
 assert.match(next.location,/saved/)
 const after=await snapshot(b.db)
 assert.equal(after.rsvp_reply_meta[0].revision,2)
 assert.equal(after.rsvp_reply_meta[0].first_response_at,saved.rsvp_reply_meta[0].first_response_at)
 assert.deepEqual(after.rsvp_activity_responses.filter(a=>a.activity_id!==oldActivity).map(r=>r.status),['yes','maybe','yes','yes','yes'])
 console.log('repeat, export/import, FK, compatible restart, rejected/valid updates PASS SHA256',digest(saved))
}finally{await Promise.all([a.stop(),b.stop()])}
const collision=await runtime()
try{
 await seed(collision.db)
 await collision.db.prepare('CREATE TABLE rsvp_activities(id TEXT)').run()
 await assert.rejects(migrate(collision.db),/incompatible/)
 assert.equal((await collision.db.prepare("SELECT count(*) n FROM sqlite_master WHERE name GLOB 'rsvp_*'").first()).n,1)
 console.log('incompatible schema blocked before writes PASS')
}finally{await collision.stop()}
