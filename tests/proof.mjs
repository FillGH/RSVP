import assert from 'node:assert/strict'
import {runtime} from './local.mjs'
const {db,stop}=await runtime()
try{
 const q=s=>db.prepare(s)
 await db.batch([q('CREATE TABLE parent(id INTEGER PRIMARY KEY)'),
  q('CREATE TABLE child(id INTEGER PRIMARY KEY, ref INTEGER REFERENCES parent(id), ok INTEGER CHECK(ok=1))'),
  q('INSERT INTO parent VALUES(1)'),q('INSERT INTO child VALUES(1,1,1)')])
 for(const [values,reason] of [['2,2,0',/CHECK/],['1,2,1',/UNIQUE/],['2,3,1',/FOREIGN KEY/]]){
  await assert.rejects(db.batch([q('INSERT INTO parent VALUES(2)'),q(`INSERT INTO child VALUES(${values})`)]),reason)
  for(const table of ['parent','child'])assert.equal(await q(`SELECT count(*) AS n FROM ${table}`).first('n'),1)
  console.log(reason.source,'rollback PASS')
 }
}finally{await stop()}
