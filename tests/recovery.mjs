import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {runtime,client,legacy,seed,migrate,folder,key} from './local.mjs'
const original=['events','event_themes','images','replies']
const tables=[...original,'rsvp_reply_meta','rsvp_activity_config','rsvp_activities','rsvp_activity_responses','rsvp_write_guard']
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
 await migrate(a.db);await migrate(a.db)
 assert.deepEqual(await snapshot(a.db,original),before)
 console.log('V1.0 1 event/1 theme/1 image/2 replies unchanged SHA256',digest(before))
 const user=(await first('/admin/auth','',{key})).cookie
 const fields={nickname:'New',first_name:'Fixture',status:'yes',rev:0,config:5}
 for(let i=0;i<5;i++){
  const r=await first(back+'/activity',user,{config:i,action:'create',rule:i?'independent':'onsite',title:'Lab '+i})
  assert.equal(r.status,303)
 }
 const items=(await snapshot(a.db)).rsvp_activities
 for(const item of items)fields['a-'+item.id]='yes'
 const write=await first(path,guest,fields)
 assert.match(write.location,/saved/)
 const results=[write,await first(path,guest),await first(back,user),await first('/admin',user)]
 const counts=results.map(r=>Number(r.queries))
 assert(counts.every(n=>n>0&&n<=25))
 console.log('5 activity save/guest/recap/hub:',counts,'cold init adds 6')
 const saved=await snapshot(a.db)
 assert.equal(saved.rsvp_activity_responses.length,5)
 assert.equal(saved.rsvp_reply_meta.length,1)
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
 assert.match((await second(path,guest)).body,/Lab 0 · Joining/)
 const bad=await second(path,guest,{...fields,rev:1,status:'maybe'})
 assert.equal(bad.status,409)
 assert.deepEqual(await snapshot(b.db),saved)
 const next=await second(path,guest,{...fields,rev:1,['a-'+items[1].id]:'maybe'})
 assert.match(next.location,/saved/)
 const after=await snapshot(b.db)
 assert.equal(after.rsvp_reply_meta[0].revision,2)
 assert.equal(after.rsvp_reply_meta[0].first_response_at,saved.rsvp_reply_meta[0].first_response_at)
 assert.deepEqual(after.rsvp_activity_responses.map(r=>r.status),['yes','maybe','yes','yes','yes'])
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
