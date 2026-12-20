// Exercise the actual Wrangler dry-run output on isolated D1, including all Text modules.
import {execFileSync} from 'node:child_process'
import {readFileSync,readdirSync} from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {folder,runLocal,runtime,seed,client,legacy,key} from './local.mjs'

const out=folder()
execFileSync(process.execPath,['node_modules/wrangler/bin/wrangler.js','deploy','--dry-run','--outdir',out],
 {stdio:'inherit',env:{...process.env,WRANGLER_SEND_METRICS:'false',WRANGLER_HIDE_BANNER:'true'}})
const files=['worker.js',...readdirSync(out).filter(n=>n.endsWith('.sql')).sort()]
assert.equal(files.length,5)
const modules=files.map(path=>({path,type:path.endsWith('.sql')?'Text':'ESModule',contents:readFileSync(join(out,path),'utf8')}))
console.log('Bundle SHA256 (ordered names and contents):',createHash('sha256').update(JSON.stringify(modules)).digest('hex'))

const base=execFileSync('git',['show','ea7e5d17f4a569473837b3ee16cea606ee50f067:src/worker.js'],{encoding:'utf8'})
const oldDDL=[...base.matchAll(/db.prepare\("(CREATE [^"]+)"\)/g)].map(m=>m[1])
assert.equal(oldDDL.length,5)
assert.deepEqual(readFileSync('migrations/0000_baseline.sql','utf8').split(';').map(s=>s.trim()).filter(Boolean),oldDDL)
const schema=async db=>(await db.prepare(`SELECT name,type,sql FROM sqlite_master WHERE
 (name IN ('events','replies','images','images_event','event_themes') OR name GLOB 'rsvp_*') ORDER BY name`).all()).results
const snapshot=db=>Promise.all(['events','replies','images','event_themes'].map(async t=>
 (await db.prepare('SELECT * FROM '+t+' ORDER BY rowid').all()).results))
const path='/e/'+legacy
const store=folder()
let expected
const old=await runLocal(modules,store)
try{
 await old.db.batch(oldDDL.map(s=>old.db.prepare(s)))
 await seed(old.db)
 const original=await snapshot(old.db)
 const request=client(old.url)
 assert.equal((await request('/health')).status,200)
 assert.equal((await schema(old.db)).length,5)
 const pages=await Promise.all(Array.from({length:5},()=>request(path)))
 assert(pages.every(p=>p.status===200&&p.body.includes('Z (Fixture)')&&p.body.includes('A (Fixture)')))
 expected=await schema(old.db)
 assert.equal(expected.filter(r=>r.type==='table').length,12)
 assert.equal(expected.filter(r=>r.type==='index').length,4)
 assert.deepEqual(await snapshot(old.db),original)
 assert.deepEqual((await old.db.prepare('PRAGMA foreign_key_check').all()).results,[])
 console.log('V1.0 schema, simultaneous cold start, unchanged IDs, replies and image PASS')
}finally{await old.stop()}

const again=await runtime(0,true,store)
try{
 const req=client(again.url)
 const cold=await req(path),warm=await req(path)
 assert.equal(cold.status,200)
 assert.equal(warm.status,200)
 assert.equal(Number(cold.queries)-Number(warm.queries),1)
 assert.deepEqual(await schema(again.db),expected)
 console.log('Restart: only one catalog read, no DDL PASS')
}finally{await again.stop()}

const fresh=await runLocal(modules,folder())
try{
 const req=client(fresh.url)
 const admin=(await req('/admin/auth','',{key})).cookie
 const created=await req('/admin/new',admin,{title:'Fresh',starts:'2030-01-01T01:05',venue:'Lab'})
 assert.equal(created.status,303)
 assert.deepEqual(await schema(fresh.db),expected)
 const event=created.location.split('?')[0].split('/').pop()
 const guestPath='/e/'+event
 const cookie=(await req(guestPath)).cookie
 assert.match((await req(guestPath,cookie,{nickname:'Demo',first_name:'Test',status:'yes',config:0,rev:0})).location,/saved/)
 assert.match((await req(guestPath,cookie)).body,/Demo \(Test\)/)
 console.log('Empty DB: first event, guest write and readback PASS')
}finally{await fresh.stop()}

const collision=await runLocal(modules,folder())
try{
 const {db,url}=collision,req=client(url)
 await db.prepare('CREATE TABLE rsvp_activities(id TEXT)').run()
 const before=await schema(db)
 assert.equal((await req(path)).status,500)
 assert.deepEqual(await schema(db),before)
 // Only the disposable conflicting synthetic fixture is moved out of the reserved namespace.
 await db.prepare('ALTER TABLE rsvp_activities RENAME TO test_fixture').run()
 assert.equal((await req(path)).status,404)
 assert.deepEqual(await schema(db),expected)
 console.log('Conflicting table: expected HTTP 500, no partial writes, retry PASS')
}finally{await collision.stop()}
const measured=await runtime(0,true)
try{
 await seed(measured.db)
 const req=client(measured.url)
 const cold=await req(path),warm=await req(path)
 assert.equal(cold.status,200)
 assert.equal(Number(cold.queries)-Number(warm.queries),13)
 assert(Number(cold.queries)<=25)
 console.log('V1.0 first guest view / warm D1 statements:',cold.queries,warm.queries)
}finally{await measured.stop()}
