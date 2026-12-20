import {Miniflare,convertV4MiniflareOptions} from 'miniflare'
import {buildSync} from 'esbuild'
import {mkdtempSync,readFileSync,readdirSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
export const key='synthetic-local-organizer-0123456789'
export const legacy='1'.repeat(32)
export const folder=()=>mkdtempSync(join(tmpdir(),'opencode','rsvp-'))
export async function runtime(port=0,measure=false,persistence=folder()){
 const entry=measure?'tests/meter.js':'src/worker.js'
 const bundle=buildSync({entryPoints:[entry],write:false,format:'esm',bundle:true,keepNames:true,target:'es2022',loader:{'.sql':'text'}})
 const modules=[{type:'ESModule',path:entry,contents:bundle.outputFiles[0].text}]
 return runLocal(modules,persistence,port)
}
export async function runLocal(modules,persistence,port=0){
 const options=convertV4MiniflareOptions({
  host:'127.0.0.1',port,modules,
  compatibilityDate:'2026-12-16',bindings:{ADMIN_KEY:key},
  d1Databases:{DB:'synthetic-only'}
 })
 // Miniflare 5's v4 adapter ignores d1Persist; set the native v5 path explicitly.
 const mf=new Miniflare({...options,resourcePersistencePath:persistence})
 const db=await mf.getD1Database('DB')
 const url=(await mf.ready).origin
 assert.equal(new URL(url).hostname,'127.0.0.1')
 return {db,url,stop:()=>mf.dispose()}
}
export async function seed(db){
 const ddl=readFileSync('migrations/0000_baseline.sql','utf8').split(';').filter(s=>s.trim())
 assert.equal(ddl.length,5)
 await db.batch(ddl.map(s=>db.prepare(s)))
 await db.batch([
  db.prepare("INSERT INTO events(id,title,starts,venue,details) VALUES(?,'Legacy','2030-01-01T01:05','Lab','Synthetic')").bind(legacy),
  db.prepare("INSERT INTO event_themes VALUES(?,'general')").bind(legacy),
  db.prepare("INSERT INTO images VALUES(?,?,'image/png',?)").bind('9'.repeat(32),legacy,Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=','base64')),
  ...['Z','A'].map((n,i)=>db.prepare("INSERT INTO replies(event_id,guest,nickname,first_name,name_key,status) VALUES(?,?,?,?,?,'yes')")
   .bind(legacy,String(i+2).repeat(32),n,'Fixture',n.toLowerCase()+'\0fixture'))
 ])
}
export async function migrate(db){
 const sql=readdirSync('migrations').filter(n=>n.endsWith('.sql')).sort()
  .flatMap(n=>readFileSync('migrations/'+n,'utf8').split(';')).map(s=>s.trim()).filter(Boolean)
 const objects=(await db.prepare("SELECT name,sql FROM sqlite_master WHERE name GLOB 'rsvp_*'").all()).results
 const normalize=s=>s.replace(' IF NOT EXISTS','').replace(/\s+/g,' ').trim()
 for(const row of objects){
  assert(sql.some(s=>normalize(s)===normalize(row.sql)),`incompatible ${row.name}`)
  if(row.sql.startsWith('CREATE TABLE'))assert((await db.prepare(`PRAGMA table_info(${row.name})`).all()).results.length)
 }
 await db.batch(sql.map(s=>db.prepare(s)))
}
export function client(url){
 return async (path,cookie='',data,origin=url)=>{
  const r=await fetch(url+path,{redirect:'manual',headers:{cookie,origin},method:data?'POST':'GET',
   body:data instanceof FormData?data:data&&new URLSearchParams(data)})
  return {status:r.status,body:await r.text(),location:r.headers.get('location'),cookie:r.headers.get('set-cookie')?.split(';')[0],queries:r.headers.get('X-Queries')}
 }
}
