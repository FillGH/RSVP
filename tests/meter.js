import app from '../src/worker.js'
export default {async fetch(request,env){
 let queries=0
 const DB={
  prepare(sql){
   const wrap=stmt=>({
    stmt,bind:(...args)=>wrap(stmt.bind(...args)),
    first(...args){queries++;return stmt.first(...args)},
    all(){queries++;return stmt.all()},
    run(){queries++;return stmt.run()}
   })
   return wrap(env.DB.prepare(sql))
  },
  batch(stmts){queries+=stmts.length;return env.DB.batch(stmts.map(q=>q.stmt))}
 }
 const r=await app.fetch(request,{...env,DB})
 r.headers.set('X-Queries',String(queries))
 return r
}}
