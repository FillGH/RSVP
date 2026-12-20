import baseline from '../migrations/0000_baseline.sql'
import order from '../migrations/0001_order.sql'
import activities from '../migrations/0002_activities.sql'
import choices from '../migrations/0003_choices.sql'

// Only the bundled, ordered CREATE statements are executable, never catalog text.
const definitions=[baseline,order,activities,choices]
 .flatMap(file=>file.split(';')).map(sql=>sql.trim()).filter(Boolean)
 .map(sql=>{
  const match=sql.match(/^CREATE (?:TABLE|INDEX) IF NOT EXISTS ([a-z0-9_]+)\s/)
  if(!match)throw Error('Unexpected RSVP schema statement')
  return {name:match[1],sql}
 })
const canonical=sql=>sql.replace(' IF NOT EXISTS','').replace(/\s+/g,' ').trim()

async function missing(db){
 const {results}=await db.prepare(`SELECT name,sql FROM sqlite_master
  WHERE lower(name) IN (${definitions.map(()=>'?').join(',')})`).bind(...definitions.map(d=>d.name)).all()
 const present=new Map(results.map(r=>[r.name.toLowerCase(),r.sql]))
 return definitions.filter(({name,sql})=>{
  if(!present.has(name))return true
  if(canonical(present.get(name)||'')!==canonical(sql))throw Error('Incompatible RSVP schema: '+name)
  return false
 })
}

let ready=false
export async function init(db){
 if(ready)return
 const pending=await missing(db)
 if(pending.length){
  // Concurrent cold starts can safely encounter an already-created object.
  await db.batch(pending.map(({sql})=>db.prepare(sql)))
  if((await missing(db)).length)throw Error('Incomplete RSVP schema')
 }
 ready=true
}
